/**
 * Minimal OpenRouter chat client with streaming. No SDK, no framework: it
 * runs in Convex actions (and could run anywhere `fetch` streams).
 */

export interface ChatMessage {
  content: string;
  role: "system" | "user" | "assistant";
}

interface ChatUsage {
  completionTokens: number;
  costUsd: number | null;
  promptTokens: number;
}

export interface ChatResult {
  model: string;
  text: string;
  usage: ChatUsage | null;
}

interface StreamOptions {
  apiKey: string;
  fetchImpl?: typeof fetch;
  maxTokens: number;
  messages: ChatMessage[];
  models: string[];
  onDelta?: (textSoFar: string) => void | Promise<void>;
  signal?: AbortSignal;
  siteUrl?: string;
}

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

interface StreamChunk {
  choices?: { delta?: { content?: string } }[];
  error?: { message?: string };
  model?: string;
  usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
}

/** Parses one SSE `data:` line; returns null for comments and `[DONE]`. */
export function parseSseLine(line: string): StreamChunk | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("data:")) {
    return null;
  }
  const data = trimmed.slice(5).trim();
  if (data === "[DONE]" || data === "") {
    return null;
  }
  try {
    return JSON.parse(data) as StreamChunk;
  } catch {
    return null;
  }
}

interface Accumulator {
  model: string;
  text: string;
  usage: ChatUsage | null;
}

/** Folds one stream chunk into the running result. */
function absorb(acc: Accumulator, chunk: StreamChunk | null) {
  if (!chunk) {
    return;
  }
  if (chunk.error) {
    throw new Error(`OpenRouter: ${chunk.error.message ?? "stream error"}`);
  }
  acc.model = chunk.model ?? acc.model;
  acc.text += chunk.choices?.[0]?.delta?.content ?? "";
  if (chunk.usage) {
    acc.usage = {
      promptTokens: chunk.usage.prompt_tokens ?? 0,
      completionTokens: chunk.usage.completion_tokens ?? 0,
      costUsd: typeof chunk.usage.cost === "number" ? chunk.usage.cost : null,
    };
  }
}

/**
 * Streams a completion, calling `onDelta` with the text so far. Usage and
 * cost come from the final chunk, which OpenRouter always sends.
 */
export async function streamChat(options: StreamOptions): Promise<ChatResult> {
  const doFetch = options.fetchImpl ?? fetch;
  const response = await doFetch(ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${options.apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": options.siteUrl ?? "https://oddpair.vercel.app",
      "X-Title": "OddPair",
    },
    body: JSON.stringify({
      model: options.models[0],
      models: options.models,
      messages: options.messages,
      max_tokens: options.maxTokens,
      temperature: 0.9,
      stream: true,
    }),
    signal: options.signal,
  });
  if (!(response.ok && response.body)) {
    const detail = await response.text().catch(() => "");
    throw new Error(`OpenRouter ${response.status}: ${detail.slice(0, 200)}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const acc: Accumulator = {
    text: "",
    model: options.models[0] ?? "",
    usage: null,
  };
  let buffer = "";
  // biome-ignore lint/performance/noAwaitInLoops: a stream is read chunk by chunk
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    buffer += decoder.decode(next.value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    const before = acc.text.length;
    for (const line of lines) {
      absorb(acc, parseSseLine(line));
    }
    if (acc.text.length > before && options.onDelta) {
      await options.onDelta(acc.text);
    }
  }
  return acc;
}

import { describe, expect, it } from "vitest";
import { estimateCostUsd } from "./config";
import { checkAiOutput, cleanPlayerInput } from "./moderation";
import { parseSseLine, streamChat } from "./openrouter";
import { parseStory, sceneSoFar, storyMessages } from "./story";

const SAMPLE = `SCENE: Pranto the fox and Rizu the rabbit find a glowing map tucked inside an old teapot at the market. The stall keeper winks and says it leads somewhere "only friends can find".
1) Follow the map into the misty woods
2) Ask the stall keeper for more clues
3) Trade the teapot for a picnic basket`;

describe("story format", () => {
  it("parses a scene and three choices", () => {
    expect(parseStory(SAMPLE, false)).toEqual({
      scene: expect.stringContaining("glowing map"),
      choices: [
        "Follow the map into the misty woods",
        "Ask the stall keeper for more clues",
        "Trade the teapot for a picnic basket",
      ],
    });
  });

  it("rejects broken output and accepts finales without choices", () => {
    expect(parseStory("Once upon a time", false)).toBeNull();
    expect(parseStory("SCENE: short", false)).toBeNull();
    expect(
      parseStory(`${SAMPLE.split("\n")[0]}\nTHE END`, true)?.choices
    ).toEqual([]);
  });

  it("streams only the scene while choices are still coming", () => {
    expect(sceneSoFar("SCENE: The fox ran")).toBe("The fox ran");
    expect(sceneSoFar(SAMPLE)).not.toContain("1)");
  });

  it("builds prompts with the heroes and history", () => {
    const messages = storyMessages({
      genre: "cozy",
      heroes: ["Pranto", "Rizu"],
      history: [
        { kind: "story", text: "A scene." },
        { kind: "pick", text: "Go left", by: "Rizu" },
      ],
      finale: false,
      turnsLeft: 2,
    });
    expect(messages[1]?.content).toContain("Rizu chose: Go left");
    expect(messages[1]?.content).toContain("2 choices remain");
  });
});

describe("moderation", () => {
  it("flags rude or unsafe output", () => {
    expect(checkAiOutput(SAMPLE)).toEqual({ ok: true });
    expect(checkAiOutput("what the shit")).toMatchObject({ ok: false });
    expect(checkAiOutput("a story about terrorism")).toMatchObject({
      ok: false,
      reason: "blocked-topic",
    });
  });

  it("cleans player input", () => {
    expect(cleanPlayerInput("  climb the <b>tree</b>  ")).toBe(
      "climb the b tree /b"
    );
    expect(cleanPlayerInput("x")).toBeNull();
  });
});

describe("openrouter client", () => {
  it("parses SSE lines", () => {
    expect(parseSseLine(": keep-alive")).toBeNull();
    expect(parseSseLine("data: [DONE]")).toBeNull();
    expect(
      parseSseLine('data: {"choices":[{"delta":{"content":"Hi"}}]}')
        ?.choices?.[0]?.delta?.content
    ).toBe("Hi");
  });

  it("streams text and reads usage from the last chunk", async () => {
    const body = [
      'data: {"model":"deepseek/x","choices":[{"delta":{"content":"SCENE: Hel"}}]}\n',
      'data: {"choices":[{"delta":{"content":"lo"}}]}\n',
      'data: {"choices":[],"usage":{"prompt_tokens":100,"completion_tokens":20,"cost":0.00004}}\n',
      "data: [DONE]\n",
    ].join("");
    const fakeFetch = (() =>
      Promise.resolve(
        new Response(body, { status: 200 })
      )) as unknown as typeof fetch;
    const seen: string[] = [];
    const result = await streamChat({
      apiKey: "k",
      models: ["deepseek/x"],
      messages: [],
      maxTokens: 10,
      fetchImpl: fakeFetch,
      onDelta: (text) => {
        seen.push(text);
      },
    });
    expect(result).toEqual({
      text: "SCENE: Hello",
      model: "deepseek/x",
      usage: { promptTokens: 100, completionTokens: 20, costUsd: 0.000_04 },
    });
    expect(seen.at(-1)).toBe("SCENE: Hello");
  });

  it("throws on HTTP errors", async () => {
    const fakeFetch = (() =>
      Promise.resolve(
        new Response("nope", { status: 401 })
      )) as unknown as typeof fetch;
    await expect(
      streamChat({
        apiKey: "k",
        models: ["m"],
        messages: [],
        maxTokens: 1,
        fetchImpl: fakeFetch,
      })
    ).rejects.toThrow("401");
  });
});

describe("costs", () => {
  it("estimates on the safe side for unknown models", () => {
    expect(estimateCostUsd("unknown/model", 1_000_000, 0)).toBe(2);
  });
});

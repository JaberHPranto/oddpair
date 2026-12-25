/**
 * Question import/export for the admin console. CSV columns:
 * deck,prompt,options,answer,pack,tags,couple — `options` and `tags` are
 * separated by "|", `answer` is the 0-based index of the right option.
 */
export interface QuestionRow {
  active: boolean;
  answer?: number;
  couple: boolean;
  deck: "this-or-that" | "know-me" | "trivia" | "daily";
  options: string[];
  pack?: string;
  prompt: string;
  tags: string[];
}

const NEEDS_QUOTES = /[",\n]/u;
const DECKS = new Set(["this-or-that", "know-me", "trivia", "daily"]);
const HEADER = [
  "deck",
  "prompt",
  "options",
  "answer",
  "pack",
  "tags",
  "couple",
] as const;

interface CsvState {
  cell: string;
  quoted: boolean;
  row: string[];
  rows: string[][];
}

function endCell(state: CsvState) {
  state.row.push(state.cell);
  state.cell = "";
}

function endRow(state: CsvState) {
  endCell(state);
  state.rows.push(state.row);
  state.row = [];
}

/** Handles one character inside quotes; returns how many extra characters it used. */
function readQuoted(state: CsvState, char: string, next: string): number {
  if (char === '"' && next === '"') {
    state.cell += '"';
    return 1;
  }
  if (char === '"') {
    state.quoted = false;
  } else {
    state.cell += char;
  }
  return 0;
}

/** Handles one character outside quotes; returns how many extra characters it used. */
function readPlain(state: CsvState, char: string, next: string): number {
  if (char === '"') {
    state.quoted = true;
  } else if (char === ",") {
    endCell(state);
  } else if (char === "\n" || char === "\r") {
    endRow(state);
    return char === "\r" && next === "\n" ? 1 : 0;
  } else {
    state.cell += char;
  }
  return 0;
}

/** Splits CSV text into rows, handling quotes, doubled quotes and newlines in quotes. */
export function parseCsv(text: string): string[][] {
  const state: CsvState = { rows: [], row: [], cell: "", quoted: false };
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    const next = text.charAt(index + 1);
    index += state.quoted
      ? readQuoted(state, char, next)
      : readPlain(state, char, next);
  }
  if (state.cell || state.row.length > 0) {
    endRow(state);
  }
  return state.rows.filter((cells) =>
    cells.some((value) => value.trim() !== "")
  );
}

function split(value: string | undefined) {
  return (value ?? "")
    .split("|")
    .map((item) => item.trim())
    .filter(Boolean);
}

function toRow(record: Record<string, unknown>): QuestionRow | null {
  const deck = String(record.deck ?? "").trim();
  if (!DECKS.has(deck)) {
    return null;
  }
  const options = Array.isArray(record.options)
    ? record.options.map(String)
    : split(String(record.options ?? ""));
  const tags = Array.isArray(record.tags)
    ? record.tags.map(String)
    : split(String(record.tags ?? ""));
  const answerText = String(record.answer ?? "").trim();
  return {
    deck: deck as QuestionRow["deck"],
    prompt: String(record.prompt ?? "").trim(),
    options,
    answer: answerText === "" ? undefined : Number(answerText),
    pack: String(record.pack ?? "").trim() || undefined,
    tags,
    couple: ["true", "yes", "1"].includes(
      String(record.couple ?? "")
        .trim()
        .toLowerCase()
    ),
    active: true,
  };
}

/** Reads JSON (an array of objects) or CSV with a header row. */
export function parseQuestions(text: string): {
  rows: QuestionRow[];
  skipped: number;
} {
  const trimmed = text.trim();
  let records: Record<string, unknown>[] = [];
  if (trimmed.startsWith("[")) {
    const parsed: unknown = JSON.parse(trimmed);
    records = Array.isArray(parsed)
      ? (parsed as Record<string, unknown>[])
      : [];
  } else {
    const [head, ...body] = parseCsv(trimmed);
    const keys = (head ?? []).map((key) => key.trim().toLowerCase());
    records = body.map((cells) =>
      Object.fromEntries(keys.map((key, index) => [key, cells[index] ?? ""]))
    );
  }
  const rows = records
    .map(toRow)
    .filter((row): row is QuestionRow => row !== null);
  return { rows, skipped: records.length - rows.length };
}

function csvCell(value: string) {
  return NEEDS_QUOTES.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function toCsv(rows: QuestionRow[]): string {
  const lines = rows.map((row) =>
    [
      row.deck,
      row.prompt,
      row.options.join("|"),
      row.answer ?? "",
      row.pack ?? "",
      row.tags.join("|"),
      row.couple,
    ]
      .map((value) => csvCell(String(value)))
      .join(",")
  );
  return [HEADER.join(","), ...lines].join("\n");
}

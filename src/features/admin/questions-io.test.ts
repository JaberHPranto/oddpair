import { describe, expect, it } from "vitest";
import { parseCsv, parseQuestions, toCsv } from "./questions-io";

describe("question import/export", () => {
  it("parses quoted CSV cells", () => {
    expect(parseCsv('a,"b, c","say ""hi"""\n1,2,3')).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });

  it("reads CSV and JSON and round-trips through CSV", () => {
    const csv =
      "deck,prompt,options,answer,pack,tags,couple\ntrivia,2+2?,3|4|5|6,1,general,math|easy,no\nnope,x,,,,,";
    const { rows, skipped } = parseQuestions(csv);
    expect(skipped).toBe(1);
    expect(rows[0]).toMatchObject({
      deck: "trivia",
      options: ["3", "4", "5", "6"],
      answer: 1,
      tags: ["math", "easy"],
      couple: false,
    });
    expect(parseQuestions(toCsv(rows)).rows).toEqual(rows);
    const json = JSON.stringify([
      {
        deck: "daily",
        prompt: "Best day?",
        options: [],
        tags: [],
        couple: true,
      },
    ]);
    expect(parseQuestions(json).rows[0]).toMatchObject({
      deck: "daily",
      couple: true,
    });
  });
});

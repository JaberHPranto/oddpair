// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const NOT_IN_DUO = /NOT_IN_DUO/u;
const ALREADY = /ALREADY_ANSWERED/u;

async function setup() {
  const t = convexTest(schema, modules);
  const as = (userId: Id<"users">) =>
    t.withIdentity({ subject: `${userId}|s`, issuer: "test" });
  const player = (username: string) =>
    t.run((ctx) =>
      ctx.db.insert("users", {
        role: "user",
        username,
        usernameLower: username,
        avatarCharacter: "fox",
        onboardedAt: 1,
      })
    );
  const [a, b, c] = await Promise.all([
    player("pranto"),
    player("rizu"),
    player("arif"),
  ]);
  const [userA, userB] = a < b ? [a, b] : [b, a];
  const duoId = await t.run((ctx) =>
    ctx.db.insert("duos", {
      userA,
      userB,
      winsA: 0,
      winsB: 0,
      draws: 0,
      lastPlayedAt: 1,
    })
  );
  return { t, as, a, b, c, duoId };
}

describe("daily question", () => {
  it("gives both the same prompt and hides the partner's answer until you answer", async () => {
    const { as, a, b, duoId } = await setup();
    const mine = await as(a).query(api.daily.today, { duoId });
    const theirs = await as(b).query(api.daily.today, { duoId });
    expect(mine.prompt).toBe(theirs.prompt);

    await as(b).mutation(api.daily.answer, { duoId, text: "Mango ice cream" });
    const before = await as(a).query(api.daily.today, { duoId });
    expect(before).toMatchObject({
      partnerAnswered: true,
      partnerAnswer: null,
    });

    await as(a).mutation(api.daily.answer, { duoId, text: "  The   lilies " });
    const after = await as(a).query(api.daily.today, { duoId });
    expect(after).toMatchObject({
      myAnswer: "The lilies",
      partnerAnswer: "Mango ice cream",
    });

    const journal = await as(b).query(api.daily.journal, { duoId });
    expect(journal[0]).toMatchObject({
      mine: "Mango ice cream",
      theirs: "The lilies",
    });
  });

  it("one answer per day, and only for duo members", async () => {
    const { as, a, c, duoId } = await setup();
    await as(a).mutation(api.daily.answer, { duoId, text: "Hi" });
    await expect(
      as(a).mutation(api.daily.answer, { duoId, text: "Again" })
    ).rejects.toThrow(ALREADY);
    await expect(as(c).query(api.daily.today, { duoId })).rejects.toThrow(
      NOT_IN_DUO
    );
  });
});

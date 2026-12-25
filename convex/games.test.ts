// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const REGISTERED_ONLY = /REGISTERED_ONLY/u;
const FORBIDDEN = /FORBIDDEN/u;

function setup() {
  const t = convexTest(schema, modules);
  const as = (userId: Id<"users">) =>
    t.withIdentity({ subject: `${userId}|s`, issuer: "test" });
  const player = (username: string, role: "user" | "superuser" = "user") =>
    t.run((ctx) =>
      ctx.db.insert("users", {
        role,
        username,
        usernameLower: username,
        avatarCharacter: "fox",
        onboardedAt: Date.now(),
      })
    );
  const guest = () =>
    t.run((ctx) =>
      ctx.db.insert("users", {
        isAnonymous: true,
        guestNickname: "Rizu",
        avatarCharacter: "bun",
      })
    );
  return { t, as, player, guest };
}

describe("phase 1 games on the server", () => {
  it("every playable game can be created and joined", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const rizu = await h.player("rizu");
    for (const gameId of [
      "higher-lower",
      "word-chain",
      "this-or-that",
      "know-me",
      "crazy-eights",
      "memory-match",
      "couple-trivia",
    ] as const) {
      // biome-ignore lint/performance/noAwaitInLoops: each game runs against the same test db in order
      const { sessionId, code } = await h
        .as(host)
        .mutation(api.sessions.create, {
          gameId,
          mode: "live",
          bestOf: 1,
          config: {},
        });
      await h.as(rizu).mutation(api.invites.join, { code: code as string });
      const view = await h.as(rizu).query(api.sessions.view, { sessionId });
      expect(view.status).toBe("playing");
      expect(view.board).not.toBeNull();
    }
  });

  it("injects the super user's custom words into Word Chain", async () => {
    const h = setup();
    const admin = await h.player("pranto", "superuser");
    await h
      .as(admin)
      .mutation(api.words.add, { first: "Front", second: "Porch" });
    const { sessionId } = await h.as(admin).mutation(api.sessions.create, {
      gameId: "word-chain",
      mode: "together",
      bestOf: 1,
      config: { turnSeconds: 0, extraPairs: ["cheat code"] },
    });
    const session = await h.t.run((ctx) => ctx.db.get(sessionId));
    expect(session?.config.extraPairs).toEqual(["front porch"]);
  });

  it("only the super user manages custom words", async () => {
    const h = setup();
    const user = await h.player("rizu");
    await expect(
      h.as(user).mutation(api.words.add, { first: "a", second: "b" })
    ).rejects.toThrow(FORBIDDEN);
  });

  it("guests can't join the Couple pack", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const { code } = await h.as(host).mutation(api.sessions.create, {
      gameId: "know-me",
      mode: "live",
      bestOf: 1,
      config: { pack: "couple", count: 5 },
    });
    await expect(
      h.as(await h.guest()).mutation(api.invites.join, { code: code as string })
    ).rejects.toThrow(REGISTERED_ONLY);
  });
});

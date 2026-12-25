// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { dhakaMonth } from "../src/lib/dhaka-time";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const NOT_ENOUGH = /NOT_ENOUGH_CREDITS/u;
const UNAVAILABLE = /AI_UNAVAILABLE/u;
const GUEST = /GUEST_NOT_ALLOWED/u;
const FORBIDDEN = /FORBIDDEN/u;

const GOOD = `SCENE: {FOX} and {BUN} find a glowing map tucked inside an old teapot at the night market, and the stall keeper winks.
1) Follow the map into the misty woods
2) Ask the stall keeper for clues
3) Swap the teapot for a picnic basket`;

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
        onboardedAt: 1,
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
  const credits = (userId: Id<"users">) =>
    as(userId).query(api.credits.mine, {});
  const session = (id: Id<"sessions">) => t.run((ctx) => ctx.db.get(id));
  return { t, as, player, guest, credits, session };
}

type H = ReturnType<typeof setup>;

async function startStory(h: H, host: Id<"users">, joiner: Id<"users">) {
  const { sessionId, code } = await h.as(host).mutation(api.sessions.create, {
    gameId: "story-spark",
    mode: "live",
    bestOf: 1,
    config: { genre: "cozy", turns: 3 },
  });
  await h.as(joiner).mutation(api.invites.join, { code: code as string });
  const row = await h.session(sessionId);
  return { sessionId, aiCallId: row?.aiCallId as Id<"aiCalls"> };
}

function settleGood(h: H, aiCallId: Id<"aiCalls">, raw = GOOD) {
  return h.t.mutation(internal.ai.settle, {
    aiCallId,
    ok: true,
    raw,
    heroes: ["pranto", "Rizu"],
    model: "deepseek/deepseek-v4-flash",
    promptTokens: 300,
    completionTokens: 120,
    costUsd: 0.0001,
  });
}

describe("credits", () => {
  it("starts with 20 a month and charges only the host", async () => {
    const h = setup();
    const [host, guest] = [await h.player("pranto"), await h.guest()];
    expect(await h.credits(host)).toMatchObject({ monthlyLeft: 20, bonus: 0 });
    const { aiCallId } = await startStory(h, host, guest);
    expect(aiCallId).toBeDefined();
    expect(await h.credits(host)).toMatchObject({ monthlyLeft: 18 });
    expect(await h.credits(guest)).toMatchObject({ signedIn: false });
  });

  it("spends monthly credits before bonus and refunds to the same buckets", async () => {
    const h = setup();
    const admin = await h.player("boss", "superuser");
    const host = await h.player("pranto");
    await h
      .as(admin)
      .mutation(api.credits.grantBonus, { userId: host, amount: 5 });
    await h.t.run(async (ctx) => {
      const row = await ctx.db
        .query("creditBalances")
        .withIndex("user", (q) => q.eq("userId", host))
        .unique();
      if (row) {
        await ctx.db.patch(row._id, { monthlyLeft: 1 });
      }
    });
    const { aiCallId } = await startStory(h, host, await h.guest());
    expect(await h.credits(host)).toMatchObject({ monthlyLeft: 0, bonus: 4 });
    await h.t.mutation(internal.ai.settle, {
      aiCallId,
      ok: false,
      error: "boom",
      heroes: ["a", "b"],
    });
    expect(await h.credits(host)).toMatchObject({ monthlyLeft: 1, bonus: 5 });
  });

  it("resets monthly credits in a new month without rollover, keeping bonus", async () => {
    const h = setup();
    const host = await h.player("pranto");
    await h.t.run((ctx) =>
      ctx.db.insert("creditBalances", {
        userId: host,
        month: "2000-01",
        monthlyLeft: 3,
        bonus: 7,
      })
    );
    expect(await h.credits(host)).toMatchObject({ monthlyLeft: 20, bonus: 7 });
  });

  it("only the super user grants credits, including to themselves", async () => {
    const h = setup();
    const admin = await h.player("boss", "superuser");
    const user = await h.player("pranto");
    await expect(
      h.as(user).mutation(api.credits.grantBonus, { userId: user, amount: 5 })
    ).rejects.toThrow(FORBIDDEN);
    await h
      .as(admin)
      .mutation(api.credits.grantBonus, { userId: admin, amount: 10 });
    expect(await h.credits(admin)).toMatchObject({ bonus: 10 });
  });
});

describe("AI games", () => {
  it("guests can't host and hosts need enough credits", async () => {
    const h = setup();
    const create = (userId: Id<"users">) =>
      h.as(userId).mutation(api.sessions.create, {
        gameId: "story-spark",
        mode: "live",
        bestOf: 1,
        config: {},
      });
    await expect(create(await h.guest())).rejects.toThrow(GUEST);
    const host = await h.player("pranto");
    await h.t.run((ctx) =>
      ctx.db.insert("creditBalances", {
        userId: host,
        month: dhakaMonth(Date.now()),
        monthlyLeft: 1,
        bonus: 0,
      })
    );
    await expect(create(host)).rejects.toThrow(NOT_ENOUGH);
  });

  it("applies a good scene with the players' names and records the cost", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const { sessionId, aiCallId } = await startStory(h, host, await h.guest());
    await settleGood(h, aiCallId);
    const view = await h.as(host).query(api.sessions.view, { sessionId });
    expect(view.board).toMatchObject({ phase: "choosing" });
    expect(JSON.stringify(view.board)).toContain("pranto and Rizu");
    const call = await h.t.run((ctx) => ctx.db.get(aiCallId));
    expect(call).toMatchObject({
      status: "done",
      costUsd: 0.0001,
      promptTokens: 300,
    });
  });

  it("charges 1 per turn after a pick, and never the other player", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const rizu = await h.player("rizu");
    const { sessionId, aiCallId } = await startStory(h, host, rizu);
    await settleGood(h, aiCallId);
    await h.as(host).mutation(api.sessions.move, {
      sessionId,
      payload: { type: "choose", index: 0 },
    });
    expect(await h.credits(host)).toMatchObject({ monthlyLeft: 17 });
    expect(await h.credits(rizu)).toMatchObject({ monthlyLeft: 20 });
  });

  it("players can't send AI moves themselves", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const { sessionId } = await startStory(h, host, await h.guest());
    await expect(
      h.as(host).mutation(api.sessions.move, {
        sessionId,
        payload: { type: "ai", text: "cheat", choices: [] },
      })
    ).rejects.toThrow("INVALID_MOVE");
  });

  it("flagged output is refunded and queued for review", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const { sessionId, aiCallId } = await startStory(h, host, await h.guest());
    await settleGood(h, aiCallId, GOOD.replace("glowing map", "shit map"));
    expect(await h.credits(host)).toMatchObject({ monthlyLeft: 20 });
    expect(
      (await h.as(host).query(api.sessions.view, { sessionId })).board
    ).toMatchObject({ phase: "error" });
    const queue = await h.t.run((ctx) =>
      ctx.db.query("moderationQueue").collect()
    );
    expect(queue).toHaveLength(1);
  });

  it("turns AI off for everyone once the monthly budget is spent", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const { aiCallId } = await startStory(h, host, await h.guest());
    await h.t.mutation(internal.ai.settle, {
      aiCallId,
      ok: true,
      raw: GOOD,
      heroes: ["a", "b"],
      costUsd: 5.01,
    });
    const status = await h.credits(host);
    expect(status.ai).toMatchObject({ available: false, reason: "budget" });
    await expect(
      h.as(host).mutation(api.sessions.create, {
        gameId: "story-spark",
        mode: "live",
        bestOf: 1,
        config: {},
      })
    ).rejects.toThrow(UNAVAILABLE);
  });

  it("ends a story politely, without charging, when the kill switch is on", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const { sessionId, aiCallId } = await startStory(h, host, await h.guest());
    await settleGood(h, aiCallId);
    await h.t.run((ctx) =>
      ctx.db.insert("appConfig", {
        key: "killSwitch",
        value: true,
        updatedAt: 1,
      })
    );
    await h.as(host).mutation(api.sessions.move, {
      sessionId,
      payload: { type: "choose", index: 1 },
    });
    const view = await h.as(host).query(api.sessions.view, { sessionId });
    expect(view.status).toBe("finished");
    expect(view.board).toMatchObject({
      endNote: expect.stringContaining("paused"),
    });
    expect(await h.credits(host)).toMatchObject({ monthlyLeft: 18 });
  });
});

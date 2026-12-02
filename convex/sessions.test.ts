// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const GUEST_NOT_ALLOWED = /GUEST_NOT_ALLOWED/u;
const INVITE_FULL = /INVITE_FULL/u;
const INVITE_EXPIRED = /INVITE_EXPIRED/u;
const INVITE_NOT_FOR_YOU = /INVITE_NOT_FOR_YOU/u;
const NOT_A_DUO = /NOT_A_DUO/u;
const NOT_A_PLAYER = /NOT_A_PLAYER/u;
const PROFILE_REQUIRED = /PROFILE_REQUIRED/u;
const NOT_YOUR_TURN = /Not your turn/u;

const CONFIG = { digits: 4, allowRepeats: false };

function setup() {
  const t = convexTest(schema, modules);
  const as = (userId: Id<"users">) =>
    t.withIdentity({ subject: `${userId}|session`, issuer: "test" });
  const player = (username: string) =>
    t.run((ctx) =>
      ctx.db.insert("users", {
        email: `${username}@example.com`,
        role: "user",
        username,
        usernameLower: username,
        avatarCharacter: "fox",
        onboardedAt: Date.now(),
      })
    );
  const guest = (nickname?: string) =>
    t.run((ctx) =>
      ctx.db.insert("users", {
        isAnonymous: true,
        guestNickname: nickname,
        avatarCharacter: "bun",
      })
    );
  const session = (id: Id<"sessions">) => t.run((ctx) => ctx.db.get(id));
  return { t, as, player, guest, session };
}

type Harness = ReturnType<typeof setup>;

async function startLinkGame(h: Harness, bestOf: 1 | 3 = 1) {
  const host = await h.player("pranto");
  const { sessionId, code } = await h.as(host).mutation(api.sessions.create, {
    gameId: "code-breaker",
    mode: "live",
    bestOf,
    config: CONFIG,
  });
  return { host, sessionId, code: code as string };
}

/** Plays one Code Breaker round where `winner` cracks the code first. */
async function playRound(
  h: Harness,
  sessionId: Id<"sessions">,
  users: [Id<"users">, Id<"users">],
  winner: 0 | 1,
  round: number
) {
  const move = (seat: 0 | 1, payload: object) =>
    h.as(users[seat]).mutation(api.sessions.move, { sessionId, payload });
  await move(0, { type: "secret", code: "1234" });
  await move(1, { type: "secret", code: "5678" });
  const starter = (round % 2) as 0 | 1;
  const second = (1 - starter) as 0 | 1;
  const cracking = ["5678", "1234"] as const;
  const guessFor = (seat: 0 | 1) => (seat === winner ? cracking[seat] : "9087");
  await move(starter, { type: "guess", code: guessFor(starter) });
  return move(second, { type: "guess", code: guessFor(second) });
}

describe("creating games", () => {
  it("guests can't host", async () => {
    const h = setup();
    const g = await h.guest("Rizu");
    await expect(
      h.as(g).mutation(api.sessions.create, {
        gameId: "code-breaker",
        mode: "live",
        bestOf: 1,
        config: CONFIG,
      })
    ).rejects.toThrow(GUEST_NOT_ALLOWED);
  });

  it("one-phone games start at once and the host plays both seats", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const { sessionId, code } = await h.as(host).mutation(api.sessions.create, {
      gameId: "code-breaker",
      mode: "together",
      bestOf: 1,
      config: CONFIG,
    });
    expect(code).toBeNull();
    const me = h.as(host);
    await me.mutation(api.sessions.move, {
      sessionId,
      seat: 0,
      payload: { type: "secret", code: "1234" },
    });
    await me.mutation(api.sessions.move, {
      sessionId,
      seat: 1,
      payload: { type: "secret", code: "5678" },
    });
    const view = await me.query(api.sessions.view, { sessionId, asSeat: 1 });
    expect(view.board).toMatchObject({
      mySecret: "5678",
      opponentSecret: null,
    });
    expect(view.players[1]).toBeNull();
  });
});

describe("invites", () => {
  it("shows the invite to signed-out visitors without private data", async () => {
    const h = setup();
    const { code } = await startLinkGame(h);
    const info = await h.t.query(api.invites.lookup, {
      code: code.toLowerCase(),
    });
    expect(info).toMatchObject({ status: "open", gameId: "code-breaker" });
    expect(JSON.stringify(info)).not.toContain("@example.com");
  });

  it("a guest with a nickname joins and the game starts; the seat is then full", async () => {
    const h = setup();
    const { sessionId, code } = await startLinkGame(h);
    const noName = await h.guest();
    await expect(
      h.as(noName).mutation(api.invites.join, { code })
    ).rejects.toThrow(PROFILE_REQUIRED);
    const g = await h.guest("Rizu");
    await h.as(g).mutation(api.invites.join, { code });
    expect((await h.session(sessionId))?.status).toBe("playing");

    const late = await h.guest("Third");
    await expect(
      h.as(late).mutation(api.invites.join, { code })
    ).rejects.toThrow(INVITE_FULL);
    expect(await h.t.query(api.invites.lookup, { code })).toMatchObject({
      status: "full",
    });
  });

  it("expired invites can't be used", async () => {
    const h = setup();
    const { code } = await startLinkGame(h);
    await h.t.run(async (ctx) => {
      const invite = await ctx.db
        .query("invites")
        .withIndex("code", (q) => q.eq("code", code))
        .unique();
      if (invite) {
        await ctx.db.patch(invite._id, { expiresAt: Date.now() - 1 });
      }
    });
    const g = await h.guest("Rizu");
    await expect(h.as(g).mutation(api.invites.join, { code })).rejects.toThrow(
      INVITE_EXPIRED
    );
  });

  it("outsiders can't see or move in a game", async () => {
    const h = setup();
    const { sessionId, code } = await startLinkGame(h);
    await h.as(await h.guest("Rizu")).mutation(api.invites.join, { code });
    const outsider = await h.player("arif");
    await expect(
      h.as(outsider).query(api.sessions.view, { sessionId })
    ).rejects.toThrow(NOT_A_PLAYER);
  });
});

describe("playing", () => {
  it("never sends the opponent's secret, and enforces turns", async () => {
    const h = setup();
    const { host, sessionId, code } = await startLinkGame(h);
    const g = await h.guest("Rizu");
    await h.as(g).mutation(api.invites.join, { code });
    await h.as(host).mutation(api.sessions.move, {
      sessionId,
      payload: { type: "secret", code: "1234" },
    });
    await h.as(g).mutation(api.sessions.move, {
      sessionId,
      payload: { type: "secret", code: "5678" },
    });

    const guestView = await h.as(g).query(api.sessions.view, { sessionId });
    expect(guestView.board).toMatchObject({
      mySecret: "5678",
      opponentSecret: null,
    });
    expect(JSON.stringify(guestView)).not.toContain("1234");

    await expect(
      h.as(g).mutation(api.sessions.move, {
        sessionId,
        payload: { type: "guess", code: "1234" },
      })
    ).rejects.toThrow(NOT_YOUR_TURN);
  });

  it("finishes a best-of-1, reveals secrets and creates a duo for two players", async () => {
    const h = setup();
    const { host, sessionId, code } = await startLinkGame(h);
    const rizu = await h.player("rizu");
    await h.as(rizu).mutation(api.invites.join, { code });
    const result = await playRound(h, sessionId, [host, rizu], 1, 0);
    expect(result).toEqual({ roundOver: true, matchOver: true });

    const view = await h.as(host).query(api.sessions.view, { sessionId });
    expect(view).toMatchObject({ status: "finished", winner: 1 });
    expect(view.board).toMatchObject({ opponentSecret: "5678" });

    const duos = await h.as(host).query(api.duos.mine, {});
    expect(duos).toHaveLength(1);
    expect(duos[0]).toMatchObject({ myWins: 0, theirWins: 1 });
  });

  it("games with guests never create duos", async () => {
    const h = setup();
    const { host, sessionId, code } = await startLinkGame(h);
    const g = await h.guest("Rizu");
    await h.as(g).mutation(api.invites.join, { code });
    await playRound(h, sessionId, [host, g], 0, 0);
    expect(await h.as(host).query(api.duos.mine, {})).toHaveLength(0);
  });

  it("plays a best-of-3 across rounds, swapping who starts", async () => {
    const h = setup();
    const { host, sessionId, code } = await startLinkGame(h, 3);
    const rizu = await h.player("rizu");
    await h.as(rizu).mutation(api.invites.join, { code });

    expect(await playRound(h, sessionId, [host, rizu], 0, 0)).toEqual({
      roundOver: true,
      matchOver: false,
    });
    const mid = await h.as(host).query(api.sessions.view, { sessionId });
    expect(mid).toMatchObject({
      round: 1,
      roundWins: [1, 0],
      status: "playing",
    });

    await playRound(h, sessionId, [host, rizu], 0, 1);
    expect(
      await h.as(host).query(api.sessions.view, { sessionId })
    ).toMatchObject({
      status: "finished",
      winner: 0,
      roundWins: [2, 0],
    });
  });

  it("leaving early is a loss", async () => {
    const h = setup();
    const { host, sessionId, code } = await startLinkGame(h);
    const rizu = await h.player("rizu");
    await h.as(rizu).mutation(api.invites.join, { code });
    await h.as(host).mutation(api.sessions.forfeit, { sessionId });
    expect(await h.session(sessionId)).toMatchObject({
      winner: 1,
      endReason: "forfeit",
    });
  });

  it("async games time out against whoever owes the move", async () => {
    const h = setup();
    const host = await h.player("pranto");
    const { sessionId, code } = await h.as(host).mutation(api.sessions.create, {
      gameId: "code-breaker",
      mode: "async",
      bestOf: 1,
      config: CONFIG,
    });
    const rizu = await h.player("rizu");
    await h.as(rizu).mutation(api.invites.join, { code: code as string });
    await h.as(host).mutation(api.sessions.move, {
      sessionId,
      payload: { type: "secret", code: "1234" },
    });
    await h.t.mutation(internal.sessions.timeoutTurn, {
      sessionId,
      round: 0,
      step: 1,
    });
    expect(await h.session(sessionId)).toMatchObject({
      winner: 0,
      endReason: "timeout",
    });
  });
});

describe("rematches and series", () => {
  it("keeps a series score across rematches, including with guests", async () => {
    const h = setup();
    const { host, sessionId, code } = await startLinkGame(h);
    const g = await h.guest("Rizu");
    await h.as(g).mutation(api.invites.join, { code });
    await playRound(h, sessionId, [host, g], 0, 0);

    const { sessionId: second } = await h
      .as(g)
      .mutation(api.sessions.rematch, { sessionId });
    expect(await h.session(second)).toMatchObject({
      status: "waiting",
      awaitingSeat: 0,
    });
    await h.as(host).mutation(api.sessions.respondToRematch, {
      sessionId: second,
      accept: true,
    });
    await playRound(h, second, [host, g], 1, 0);

    const view = await h.as(g).query(api.sessions.view, { sessionId: second });
    expect(view.series).toEqual({ wins: [1, 1], draws: 0, games: 2 });
  });
});

describe("direct challenges", () => {
  async function duoPair(h: Harness) {
    const { host, sessionId, code } = await startLinkGame(h);
    const rizu = await h.player("rizu");
    await h.as(rizu).mutation(api.invites.join, { code });
    await playRound(h, sessionId, [host, rizu], 0, 0);
    return { host, rizu };
  }

  it("only duo partners can be challenged, and only they can accept", async () => {
    const h = setup();
    const { host, rizu } = await duoPair(h);
    const stranger = await h.player("arif");
    await expect(
      h.as(host).mutation(api.sessions.create, {
        gameId: "code-breaker",
        mode: "async",
        bestOf: 1,
        config: CONFIG,
        challengeUserId: stranger,
      })
    ).rejects.toThrow(NOT_A_DUO);

    const { code } = await h.as(host).mutation(api.sessions.create, {
      gameId: "code-breaker",
      mode: "async",
      bestOf: 1,
      config: CONFIG,
      challengeUserId: rizu,
    });
    await expect(
      h.as(stranger).mutation(api.invites.join, { code: code as string })
    ).rejects.toThrow(INVITE_NOT_FOR_YOU);

    const cards = await h.as(rizu).query(api.invites.myChallenges, {});
    expect(cards).toHaveLength(1);
    expect(cards[0]?.from).toMatchObject({ displayName: "pranto" });

    await h.as(rizu).mutation(api.invites.decline, {
      inviteId: cards[0]?.id as Id<"invites">,
    });
    expect(await h.as(rizu).query(api.invites.myChallenges, {})).toHaveLength(
      0
    );
  });
});

describe("guest upgrade", () => {
  it("moves a guest's games into their Google account and creates the duo", async () => {
    const h = setup();
    const { host, sessionId, code } = await startLinkGame(h);
    const g = await h.guest("Rizu");
    await h.as(g).mutation(api.invites.join, { code });
    await playRound(h, sessionId, [host, g], 1, 0);

    const { token } = await h.as(g).mutation(api.users.createGuestClaim, {});
    const rizu = await h.player("rizu");
    expect(await h.as(rizu).mutation(api.users.claimGuest, { token })).toEqual({
      moved: 1,
    });

    expect((await h.session(sessionId))?.seat1).toBe(rizu);
    expect(await h.t.run((ctx) => ctx.db.get(g))).toBeNull();
    const duos = await h.as(rizu).query(api.duos.mine, {});
    expect(duos[0]).toMatchObject({ myWins: 1, theirWins: 0 });
    // A used token does nothing.
    expect(await h.as(rizu).mutation(api.users.claimGuest, { token })).toEqual({
      moved: 0,
    });
  });
});

describe("favorites", () => {
  it("saves pinned games in order without duplicates", async () => {
    const h = setup();
    const me = h.as(await h.player("pranto"));
    await me.mutation(api.favorites.set, {
      gameIds: ["word-chain", "code-breaker", "word-chain"],
    });
    expect(await me.query(api.favorites.mine, {})).toEqual([
      "word-chain",
      "code-breaker",
    ]);
  });
});

// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

function setup() {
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
        email: `${username}@example.com`,
      })
    );
  const guest = () =>
    t.run((ctx) =>
      ctx.db.insert("users", {
        isAnonymous: true,
        guestNickname: "G",
        avatarCharacter: "bun",
      })
    );
  return { t, as, player, guest };
}

type H = ReturnType<typeof setup>;

/** A finished Memory-free game: host forfeits, so `joiner` wins. */
async function playAndLose(
  h: H,
  host: Id<"users">,
  joiner: Id<"users">,
  gameId: "code-breaker" | "this-or-that" = "code-breaker"
) {
  const { sessionId, code } = await h.as(host).mutation(api.sessions.create, {
    gameId,
    mode: "live",
    bestOf: 1,
    config: {},
  });
  await h.as(joiner).mutation(api.invites.join, { code: code as string });
  await h.as(host).mutation(api.sessions.forfeit, { sessionId });
  return sessionId;
}

describe("ranks", () => {
  it("gives 3 for a win and 0 for a loss, this month and all time", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    await playAndLose(h, a, b);
    const month = await h.as(a).query(api.ranks.board, { period: "month" });
    expect(
      month.entries.map((entry) => [entry.player?.displayName, entry.points])
    ).toEqual([
      ["rizu", 3],
      ["pranto", 0],
    ]);
    expect(month.me).toMatchObject({ rank: 2, points: 0 });
    const perGame = await h
      .as(a)
      .query(api.ranks.board, { period: "all", gameId: "code-breaker" });
    expect(perGame.entries[0]).toMatchObject({ points: 3, wins: 1 });
  });

  it("counts at most 5 games per opponent per day", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    for (let index = 0; index < 6; index += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: games happen one after another
      await playAndLose(h, a, b);
    }
    const board = await h.as(b).query(api.ranks.board, { period: "all" });
    expect(board.me).toMatchObject({ points: 15, wins: 5 });
  });

  it("never counts guests or cooperative games", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    await playAndLose(h, a, await h.guest());
    await playAndLose(h, a, b, "this-or-that");
    expect(
      (await h.as(a).query(api.ranks.board, { period: "all" })).entries
    ).toHaveLength(0);
  });

  it("hides players who opt out, but still shows them their own rank", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    await playAndLose(h, a, b);
    await h.as(b).mutation(api.users.updateSettings, {
      patch: { showOnLeaderboard: false },
    });
    const board = await h.as(b).query(api.ranks.board, { period: "all" });
    expect(board.entries.map((entry) => entry.player?.displayName)).toEqual([
      "pranto",
    ]);
    expect(board.me).toMatchObject({ points: 3, hidden: true });
  });
});

describe("stats", () => {
  it("summarises the duo: head-to-head, per game and streaks", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    await playAndLose(h, a, b);
    await playAndLose(h, a, b);
    const [duo] = await h.as(b).query(api.duos.mine, {});
    const stats = await h
      .as(b)
      .query(api.stats.duo, { duoId: duo?.id as Id<"duos"> });
    expect(stats).toMatchObject({
      headToHead: { mine: 2, theirs: 0, draws: 0 },
      streak: { result: "win", length: 2 },
      bestStreak: 2,
    });
    expect((await h.as(b).query(api.stats.mine, {}))?.totals).toMatchObject({
      games: 2,
      wins: 2,
    });
  });
});

describe("reactions", () => {
  it("allows 10 per 30 seconds", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    const { sessionId, code } = await h.as(a).mutation(api.sessions.create, {
      gameId: "code-breaker",
      mode: "live",
      bestOf: 1,
      config: {},
    });
    await h.as(b).mutation(api.invites.join, { code: code as string });
    for (let index = 0; index < 10; index += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: rate limit is about order
      await h.as(a).mutation(api.reactions.send, { sessionId, sticker: "🔥" });
    }
    expect(
      await h.as(a).mutation(api.reactions.send, { sessionId, sticker: "🔥" })
    ).toMatchObject({ ok: false });
    const events = await h.t.run((ctx) =>
      ctx.db.query("abuseEvents").collect()
    );
    expect(events[0]).toMatchObject({ kind: "reaction-rate-limit", userId: a });
    expect(
      await h.as(b).query(api.reactions.recent, { sessionId })
    ).toHaveLength(6);
  });
});

describe("highlights", () => {
  it("saves one moment per game for both players", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    const sessionId = await playAndLose(h, a, b);
    const first = await h
      .as(a)
      .mutation(api.highlights.save, { sessionId, lines: ["Close one!"] });
    const second = await h
      .as(b)
      .mutation(api.highlights.save, { sessionId, lines: ["Again"] });
    expect(second).toBe(first);
    const list = await h.as(b).query(api.highlights.mine, {});
    expect(list[0]).toMatchObject({
      title: "Code Breaker: @rizu won",
      lines: ["Close one!"],
    });
  });
});

describe("account", () => {
  it("exports data and deletes the account", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    await playAndLose(h, a, b);
    const data = await h.as(a).query(api.users.exportData, {});
    expect(data.account.email).toBe("pranto@example.com");
    expect(data.results).toHaveLength(1);
    await h.as(a).mutation(api.users.deleteAccount, { confirm: "DELETE" });
    expect(await h.t.run((ctx) => ctx.db.get(a))).toBeNull();
    expect(await h.as(b).query(api.duos.mine, {})).toHaveLength(0);
  });
});

describe("share pages", () => {
  it("creates a public page with only public names, and removing it hides it", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    const sessionId = await playAndLose(h, a, b);
    const publicId = await h
      .as(b)
      .mutation(api.shares.create, { sessionId, lines: ["Close one"] });
    const page = await h.t.query(api.shares.get, { publicId });
    expect(page).toMatchObject({
      title: "rizu beat pranto",
      names: ["pranto", "rizu"],
    });
    expect(JSON.stringify(page)).not.toContain("@example.com");
    await h.as(a).mutation(api.shares.remove, { sessionId });
    expect(await h.t.query(api.shares.get, { publicId })).toBeNull();
  });
});

describe("looks", () => {
  it("counts finished games and unlocks by progress", async () => {
    const h = setup();
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    const before = await h.as(a).query(api.looks.mine, {});
    expect(before?.progress.games).toBe(0);
    await expect(
      h.as(a).mutation(api.looks.set, {
        look: { pattern: "dots", accessory: "none" },
      })
    ).rejects.toThrow("Dots unlocks when you finish 1 game");

    await playAndLose(h, a, b);
    await playAndLose(h, a, b, "this-or-that");
    const after = await h.as(a).query(api.looks.mine, {});
    expect(after?.progress).toMatchObject({
      games: 2,
      distinctGames: 2,
      partners: 1,
    });
    await h.as(a).mutation(api.looks.set, {
      look: { pattern: "dots", accessory: "none" },
    });
    const board = await h.as(b).query(api.ranks.board, { period: "all" });
    const me = board.entries.find(
      (entry) => entry.player?.displayName === "pranto"
    );
    expect(me?.player?.look).toEqual({ pattern: "dots", accessory: "none" });
  });

  it("returns nothing for guests", async () => {
    const h = setup();
    const g = await h.guest();
    expect(await h.as(g).query(api.looks.mine, {})).toBeNull();
  });
});

describe("memories", () => {
  async function savedHighlight(h: H) {
    const [a, b] = await Promise.all([h.player("pranto"), h.player("rizu")]);
    const sessionId = await playAndLose(h, a, b);
    const highlightId = await h
      .as(a)
      .mutation(api.highlights.save, { sessionId, lines: ["What a game"] });
    return { a, b, highlightId };
  }

  it("attaches a photo for both players and refuses non-images", async () => {
    const h = setup();
    const { a, b, highlightId } = await savedHighlight(h);
    const photo = await h.t.run((ctx) =>
      ctx.storage.store(new Blob(["fake jpeg"], { type: "image/jpeg" }))
    );
    await h.as(b).mutation(api.highlights.attachPhoto, {
      highlightId,
      storageId: photo,
    });
    const [mine] = await h.as(a).query(api.highlights.mine, {});
    expect(mine?.photoUrl).toBeTruthy();

    const svg = await h.t.run((ctx) =>
      ctx.storage.store(new Blob(["<svg/>"], { type: "image/svg+xml" }))
    );
    await expect(
      h.as(a).mutation(api.highlights.attachPhoto, {
        highlightId,
        storageId: svg,
      })
    ).rejects.toThrow();
  });

  it("only members can add photos", async () => {
    const h = setup();
    const { highlightId } = await savedHighlight(h);
    const stranger = await h.player("someone");
    await expect(
      h.as(stranger).mutation(api.highlights.photoUploadUrl, { highlightId })
    ).rejects.toThrow();
  });

  it("deletes the highlight and photo once neither player keeps it", async () => {
    const h = setup();
    const { a, b, highlightId } = await savedHighlight(h);
    const photo = await h.t.run((ctx) =>
      ctx.storage.store(new Blob(["x"], { type: "image/png" }))
    );
    await h.as(a).mutation(api.highlights.attachPhoto, {
      highlightId,
      storageId: photo,
    });
    await h.as(a).mutation(api.highlights.remove, { highlightId });
    expect(await h.t.run((ctx) => ctx.db.get(highlightId))).not.toBeNull();
    await h.as(b).mutation(api.highlights.remove, { highlightId });
    expect(await h.t.run((ctx) => ctx.db.get(highlightId))).toBeNull();
    expect(await h.t.run((ctx) => ctx.storage.getUrl(photo))).toBeNull();
  });
});

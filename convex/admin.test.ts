// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
const FORBIDDEN = /FORBIDDEN/u;
const INVALID = /INVALID/u;

async function setup() {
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
        email: `${username}@x.com`,
      })
    );
  const admin = await player("boss", "superuser");
  const user = await player("pranto");
  return { t, as, player, admin, user };
}

describe("admin access", () => {
  it("refuses normal players on every admin function", async () => {
    const { as, user } = await setup();
    const me = as(user);
    await expect(me.query(api.admin.overview.stats, {})).rejects.toThrow(
      FORBIDDEN
    );
    await expect(
      me.query(api.admin.users.search, { text: "" })
    ).rejects.toThrow(FORBIDDEN);
    await expect(
      me.mutation(api.admin.config.set, { key: "killSwitch", value: true })
    ).rejects.toThrow(FORBIDDEN);
    await expect(me.query(api.admin.ai.costs, {})).rejects.toThrow(FORBIDDEN);
    await expect(me.query(api.admin.abuse.overview, {})).rejects.toThrow(
      FORBIDDEN
    );
    await expect(me.query(api.admin.flags.list, {})).rejects.toThrow(FORBIDDEN);
    await expect(me.query(api.admin.announcements.list, {})).rejects.toThrow(
      FORBIDDEN
    );
    await expect(me.query(api.admin.content.list, {})).rejects.toThrow(
      FORBIDDEN
    );
  });
});

describe("config", () => {
  it("validates, saves, audits and rolls back", async () => {
    const { t, as, admin } = await setup();
    const boss = as(admin);
    await expect(
      boss.mutation(api.admin.config.set, {
        key: "monthlyAllowance",
        value: -5,
      })
    ).rejects.toThrow(INVALID);
    await boss.mutation(api.admin.config.set, {
      key: "monthlyAllowance",
      value: 30,
    });
    await boss.mutation(api.admin.config.set, {
      key: "monthlyAllowance",
      value: 40,
    });
    let list = await boss.query(api.admin.config.list, {});
    expect(
      list.fields.find((field) => field.key === "monthlyAllowance")?.value
    ).toBe(40);
    await boss.mutation(api.admin.config.rollback, {
      historyId: list.history[0]?.id as Id<"configHistory">,
    });
    list = await boss.query(api.admin.config.list, {});
    expect(
      list.fields.find((field) => field.key === "monthlyAllowance")?.value
    ).toBe(30);
    const log = await t.run((ctx) => ctx.db.query("auditLog").collect());
    expect(log.filter((row) => row.action === "config.set")).toHaveLength(3);
    expect(
      (await boss.query(api.credits.mine, {})) as { monthlyLeft: number }
    ).toMatchObject({ monthlyLeft: 30 });
  });

  it("turning a game off calls off its open games", async () => {
    const { as, admin, user } = await setup();
    const { sessionId } = await as(user).mutation(api.sessions.create, {
      gameId: "code-breaker",
      mode: "live",
      bestOf: 1,
      config: {},
    });
    const result = await as(admin).mutation(api.admin.config.setGameEnabled, {
      gameId: "code-breaker",
      enabled: false,
    });
    expect(result.ended).toBe(1);
    expect(
      (await as(user).query(api.sessions.view, { sessionId })).status
    ).toBe("cancelled");
    await expect(
      as(user).mutation(api.sessions.create, {
        gameId: "code-breaker",
        mode: "live",
        bestOf: 1,
        config: {},
      })
    ).rejects.toThrow("GAME_DISABLED");
  });
});

describe("users", () => {
  it("searches, suspends (signing out) and deletes", async () => {
    const { t, as, admin, user } = await setup();
    const boss = as(admin);
    expect(
      (await boss.query(api.admin.users.search, { text: "@PRAN" }))[0]?.username
    ).toBe("pranto");
    await t.run((ctx) =>
      ctx.db.insert("authSessions", {
        userId: user,
        expirationTime: Date.now() + 1000,
      })
    );
    await boss.mutation(api.admin.users.setSuspended, {
      userId: user,
      suspended: true,
    });
    expect(await t.run((ctx) => ctx.db.get(user))).toMatchObject({
      role: "suspended",
    });
    expect(
      await t.run((ctx) => ctx.db.query("authSessions").collect())
    ).toHaveLength(0);
    await boss.mutation(api.admin.users.deleteUser, {
      userId: user,
      confirm: "DELETE",
    });
    expect(await t.run((ctx) => ctx.db.get(user))).toBeNull();
  });
});

describe("content", () => {
  it("validates questions, imports with row errors and feeds games", async () => {
    const { t, as, admin, user } = await setup();
    const boss = as(admin);
    const result = await boss.mutation(api.admin.content.importMany, {
      questions: [
        {
          deck: "this-or-that",
          prompt: "",
          options: ["Rain", "Shine"],
          tags: ["weather"],
          couple: false,
          active: true,
        },
        {
          deck: "trivia",
          prompt: "2+2?",
          options: ["3", "4", "5", "6"],
          answer: 9,
          tags: [],
          couple: false,
          active: true,
        },
      ],
    });
    expect(result).toMatchObject({ added: 1, errors: [{ row: 2 }] });
    const { sessionId } = await as(user).mutation(api.sessions.create, {
      gameId: "this-or-that",
      mode: "together",
      bestOf: 1,
      config: { count: 5 },
    });
    const session = await t.run((ctx) => ctx.db.get(sessionId));
    expect(session?.config.extra).toEqual([
      { prompt: "Which one?", options: ["Rain", "Shine"] },
    ]);
  });
});

describe("flags and announcements", () => {
  it("rolls out flags to named players and shows announcements by audience", async () => {
    const { as, admin, user } = await setup();
    const boss = as(admin);
    await boss.mutation(api.admin.flags.save, {
      key: "new-home",
      enabled: true,
      percentage: 0,
      roles: [],
      usernames: ["pranto"],
    });
    expect(await as(user).query(api.flags.mine, {})).toEqual(["new-home"]);
    expect(await boss.query(api.flags.mine, {})).toEqual([]);

    await boss.mutation(api.admin.announcements.save, {
      title: "Story Spark is here",
      body: "**New:** write stories together.",
      audience: "players",
      startsAt: Date.now() - 1000,
      pinned: true,
    });
    await boss.mutation(api.admin.announcements.save, {
      title: "Later",
      body: "Not yet",
      audience: "all",
      startsAt: Date.now() + 60_000,
      pinned: false,
    });
    const live = await as(user).query(api.announcements.current, {});
    expect(live.map((row) => row.title)).toEqual(["Story Spark is here"]);
  });
});

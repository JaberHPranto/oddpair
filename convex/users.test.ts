// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { GUEST_RETENTION_MS } from "./guests";
import schema from "./schema";

const CONSENT_REQUIRED_ERROR = /CONSENT_REQUIRED/u;
const GUEST_NOT_ALLOWED_ERROR = /GUEST_NOT_ALLOWED/u;
const INVALID_USERNAME_ERROR = /INVALID_USERNAME/u;
const NOT_A_GUEST_ERROR = /NOT_A_GUEST/u;
const UNAUTHENTICATED_ERROR = /UNAUTHENTICATED/u;
const USERNAME_TAKEN_ERROR = /USERNAME_TAKEN/u;

const modules = import.meta.glob("./**/*.ts");

function setup() {
  const t = convexTest(schema, modules);
  const asUser = (userId: Id<"users">) =>
    t.withIdentity({ subject: `${userId}|session-1`, issuer: "test" });
  const createPlayer = (email: string) =>
    t.run((ctx) => ctx.db.insert("users", { email, role: "user" }));
  const createGuest = () =>
    t.run((ctx) => ctx.db.insert("users", { isAnonymous: true }));
  return { t, asUser, createPlayer, createGuest };
}

const onboarding = {
  username: "Pranto_Fox",
  avatarCharacter: "fox" as const,
  ageConfirmed: true,
  termsAccepted: true,
};

describe("completeOnboarding", () => {
  it("saves a lowercase username, character and consent to the account", async () => {
    const { t, asUser, createPlayer } = setup();
    const id = await createPlayer("pranto@example.com");

    await asUser(id).mutation(api.users.completeOnboarding, onboarding);

    const user = await t.run((ctx) => ctx.db.get(id));
    expect(user).toMatchObject({
      username: "pranto_fox",
      usernameLower: "pranto_fox",
      avatarCharacter: "fox",
    });
    expect(user?.onboardedAt).toBeTypeOf("number");
    expect(user?.ageConfirmedAt).toBeTypeOf("number");
  });

  it("can be retried without creating another account or losing data", async () => {
    const { t, asUser, createPlayer } = setup();
    const id = await createPlayer("pranto@example.com");
    const me = asUser(id);

    await me.mutation(api.users.completeOnboarding, onboarding);
    const first = await t.run((ctx) => ctx.db.get(id));
    await me.mutation(api.users.completeOnboarding, {
      ...onboarding,
      avatarCharacter: "fox-cool",
    });
    const second = await t.run((ctx) => ctx.db.get(id));
    const users = await t.run((ctx) => ctx.db.query("users").collect());

    expect(users).toHaveLength(1);
    expect(second?.avatarCharacter).toBe("fox-cool");
    expect(second?.onboardedAt).toBe(first?.onboardedAt);
  });

  it("rejects a username someone else has, in any case", async () => {
    const { asUser, createPlayer } = setup();
    const pranto = await createPlayer("pranto@example.com");
    const rizu = await createPlayer("rizu@example.com");
    await asUser(pranto).mutation(api.users.completeOnboarding, onboarding);

    await expect(
      asUser(rizu).mutation(api.users.completeOnboarding, {
        ...onboarding,
        username: "PRANTO_FOX",
      })
    ).rejects.toThrow(USERNAME_TAKEN_ERROR);
  });

  it("requires age confirmation and terms", async () => {
    const { asUser, createPlayer } = setup();
    const id = await createPlayer("pranto@example.com");
    await expect(
      asUser(id).mutation(api.users.completeOnboarding, {
        ...onboarding,
        termsAccepted: false,
      })
    ).rejects.toThrow(CONSENT_REQUIRED_ERROR);
  });

  it("rejects rude or reserved usernames", async () => {
    const { asUser, createPlayer } = setup();
    const id = await createPlayer("pranto@example.com");
    await expect(
      asUser(id).mutation(api.users.completeOnboarding, {
        ...onboarding,
        username: "admin",
      })
    ).rejects.toThrow(INVALID_USERNAME_ERROR);
  });

  it("is not available to guests or signed-out callers", async () => {
    const { t, asUser, createGuest } = setup();
    const guest = await createGuest();
    await expect(
      asUser(guest).mutation(api.users.completeOnboarding, onboarding)
    ).rejects.toThrow(GUEST_NOT_ALLOWED_ERROR);
    await expect(
      t.mutation(api.users.completeOnboarding, onboarding)
    ).rejects.toThrow(UNAUTHENTICATED_ERROR);
  });
});

describe("usernameStatus", () => {
  it("reports taken, invalid and available names", async () => {
    const { t, asUser, createPlayer } = setup();
    const id = await createPlayer("pranto@example.com");
    await asUser(id).mutation(api.users.completeOnboarding, onboarding);

    expect(
      await t.query(api.users.usernameStatus, { username: "pranto_fox" })
    ).toEqual({
      available: false,
      problem: "taken",
    });
    expect(await t.query(api.users.usernameStatus, { username: "ab" })).toEqual(
      {
        available: false,
        problem: "too-short",
      }
    );
    expect(
      await t.query(api.users.usernameStatus, { username: "@Rizu" })
    ).toEqual({
      available: true,
      username: "rizu",
    });
  });
});

describe("viewer", () => {
  it("returns the email only to its owner, and null when signed out", async () => {
    const { t, asUser, createPlayer } = setup();
    const id = await createPlayer("pranto@example.com");

    expect(await t.query(api.users.viewer, {})).toBeNull();
    expect(await asUser(id).query(api.users.viewer, {})).toMatchObject({
      kind: "player",
      email: "pranto@example.com",
      onboarded: false,
    });
  });
});

describe("setGuestProfile", () => {
  it("lets a guest pick a nickname and character", async () => {
    const { t, asUser, createGuest } = setup();
    const guest = await createGuest();
    await asUser(guest).mutation(api.users.setGuestProfile, {
      nickname: "  Rizu ",
      avatarCharacter: "bun",
    });
    expect(await t.run((ctx) => ctx.db.get(guest))).toMatchObject({
      guestNickname: "Rizu",
      avatarCharacter: "bun",
    });
  });

  it("is only for guests", async () => {
    const { asUser, createPlayer } = setup();
    const id = await createPlayer("pranto@example.com");
    await expect(
      asUser(id).mutation(api.users.setGuestProfile, {
        nickname: "Pranto",
        avatarCharacter: "fox",
      })
    ).rejects.toThrow(NOT_A_GUEST_ERROR);
  });
});

describe("deleteStaleGuests", () => {
  it("removes guests older than 7 days and keeps players and recent guests", async () => {
    const { t, createGuest, createPlayer } = setup();
    const oldGuest = await createGuest();
    const player = await createPlayer("pranto@example.com");
    const sessionId = await t.run((ctx) =>
      ctx.db.insert("authSessions", { userId: oldGuest, expirationTime: 0 })
    );

    const later = Date.now() + GUEST_RETENTION_MS + 1000;
    const recentGuest = await t.run((ctx) =>
      ctx.db.insert("users", { isAnonymous: true })
    );
    const result = await t.mutation(internal.guests.deleteStaleGuests, {
      now: later,
    });

    expect(result.deleted).toBe(2);
    expect(await t.run((ctx) => ctx.db.get(oldGuest))).toBeNull();
    expect(await t.run((ctx) => ctx.db.get(sessionId))).toBeNull();
    expect(await t.run((ctx) => ctx.db.get(player))).not.toBeNull();
    expect(recentGuest).toBeDefined();
  });
});

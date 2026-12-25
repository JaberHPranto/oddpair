import { dhakaMonth, dhakaMonthStart } from "../../src/lib/dhaka-time";
import { query } from "../_generated/server";
import { aiAvailability } from "../lib/budget";
import { requireSuperUser } from "../lib/viewer";

const DAY = 24 * 60 * 60 * 1000;

/** Headline numbers for the admin overview. */
export const stats = query({
  args: {},
  handler: async (ctx) => {
    await requireSuperUser(ctx);
    const now = Date.now();
    const monthStart = dhakaMonthStart(now);
    const [users, invites, duos, ledger, budget] = await Promise.all([
      ctx.db.query("users").order("desc").take(5000),
      ctx.db.query("invites").order("desc").take(5000),
      ctx.db.query("duos").order("desc").take(5000),
      ctx.db.query("creditLedger").order("desc").take(10_000),
      aiAvailability(ctx),
    ]);
    const players = users.filter((user) => !user.isAnonymous);
    const recentInvites = invites.filter(
      (invite) => invite._creationTime > now - 30 * DAY
    );
    const monthLedger = ledger.filter((row) => row.at >= monthStart);
    const net = (kind: "spend" | "refund") =>
      monthLedger
        .filter((row) => row.kind === kind)
        .reduce((sum, row) => sum + row.fromMonthly + row.fromBonus, 0);
    return {
      month: dhakaMonth(now),
      ai: budget,
      creditsSpent: -(net("spend") + net("refund")),
      players: players.length,
      guests: users.length - players.length,
      signups7: players.filter((user) => user._creationTime > now - 7 * DAY)
        .length,
      signups30: players.filter((user) => user._creationTime > now - 30 * DAY)
        .length,
      invitesSent30: recentInvites.length,
      invitesJoined30: recentInvites.filter(
        (invite) => invite.status === "used"
      ).length,
      activeDuos7: duos.filter((duo) => duo.lastPlayedAt > now - 7 * DAY)
        .length,
      totalDuos: duos.length,
    };
  },
});

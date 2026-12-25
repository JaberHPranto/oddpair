import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

/** Records a super-user change. Every admin mutation calls this. */
export async function audit(
  ctx: MutationCtx,
  actorId: Id<"users">,
  action: string,
  target?: string,
  detail?: unknown
) {
  await ctx.db.insert("auditLog", {
    actorId,
    action,
    target,
    detail: detail ?? null,
    at: Date.now(),
  });
}

/** Logs a refused or suspicious request for the abuse screen. */
export async function logAbuse(
  ctx: MutationCtx,
  kind: string,
  userId?: Id<"users">,
  detail?: string
) {
  await ctx.db.insert("abuseEvents", { kind, userId, detail, at: Date.now() });
}

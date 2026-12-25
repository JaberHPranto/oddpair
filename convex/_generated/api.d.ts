/* eslint-disable */
  /**
   * Generated `api` utility.
   *
   * THIS CODE IS AUTOMATICALLY GENERATED.
   *
   * To regenerate, run `npx convex dev`.
   * @module
   */
  
  import type { ApiFromModules, FilterApi, FunctionReference } from "convex/server";
  import type * as admin_abuse from "../admin/abuse.js";
import type * as admin_ai from "../admin/ai.js";
import type * as admin_announcements from "../admin/announcements.js";
import type * as admin_config from "../admin/config.js";
import type * as admin_content from "../admin/content.js";
import type * as admin_flags from "../admin/flags.js";
import type * as admin_overview from "../admin/overview.js";
import type * as admin_users from "../admin/users.js";
import type * as ai from "../ai.js";
import type * as announcements from "../announcements.js";
import type * as auth from "../auth.js";
import type * as credits from "../credits.js";
import type * as crons from "../crons.js";
import type * as daily from "../daily.js";
import type * as duos from "../duos.js";
import type * as favorites from "../favorites.js";
import type * as flags from "../flags.js";
import type * as guests from "../guests.js";
import type * as highlights from "../highlights.js";
import type * as http from "../http.js";
import type * as invites from "../invites.js";
import type * as lib_accounts from "../lib/accounts.js";
import type * as lib_ai_flow from "../lib/ai-flow.js";
import type * as lib_audit from "../lib/audit.js";
import type * as lib_budget from "../lib/budget.js";
import type * as lib_commit from "../lib/commit.js";
import type * as lib_config from "../lib/config.js";
import type * as lib_credits from "../lib/credits.js";
import type * as lib_guest_limit from "../lib/guest-limit.js";
import type * as lib_memories from "../lib/memories.js";
import type * as lib_notify from "../lib/notify.js";
import type * as lib_play from "../lib/play.js";
import type * as lib_progress from "../lib/progress.js";
import type * as lib_results from "../lib/results.js";
import type * as lib_roles from "../lib/roles.js";
import type * as lib_viewer from "../lib/viewer.js";
import type * as looks from "../looks.js";
import type * as presence from "../presence.js";
import type * as push from "../push.js";
import type * as ranks from "../ranks.js";
import type * as reactions from "../reactions.js";
import type * as sessions from "../sessions.js";
import type * as shares from "../shares.js";
import type * as stats from "../stats.js";
import type * as subscriptions from "../subscriptions.js";
import type * as users from "../users.js";
import type * as words from "../words.js";

  /**
   * A utility for referencing Convex functions in your app's API.
   *
   * Usage:
   * ```js
   * const myFunctionReference = api.myModule.myFunction;
   * ```
   */
  declare const fullApi: ApiFromModules<{
    "admin/abuse": typeof admin_abuse,
"admin/ai": typeof admin_ai,
"admin/announcements": typeof admin_announcements,
"admin/config": typeof admin_config,
"admin/content": typeof admin_content,
"admin/flags": typeof admin_flags,
"admin/overview": typeof admin_overview,
"admin/users": typeof admin_users,
"ai": typeof ai,
"announcements": typeof announcements,
"auth": typeof auth,
"credits": typeof credits,
"crons": typeof crons,
"daily": typeof daily,
"duos": typeof duos,
"favorites": typeof favorites,
"flags": typeof flags,
"guests": typeof guests,
"highlights": typeof highlights,
"http": typeof http,
"invites": typeof invites,
"lib/accounts": typeof lib_accounts,
"lib/ai-flow": typeof lib_ai_flow,
"lib/audit": typeof lib_audit,
"lib/budget": typeof lib_budget,
"lib/commit": typeof lib_commit,
"lib/config": typeof lib_config,
"lib/credits": typeof lib_credits,
"lib/guest-limit": typeof lib_guest_limit,
"lib/memories": typeof lib_memories,
"lib/notify": typeof lib_notify,
"lib/play": typeof lib_play,
"lib/progress": typeof lib_progress,
"lib/results": typeof lib_results,
"lib/roles": typeof lib_roles,
"lib/viewer": typeof lib_viewer,
"looks": typeof looks,
"presence": typeof presence,
"push": typeof push,
"ranks": typeof ranks,
"reactions": typeof reactions,
"sessions": typeof sessions,
"shares": typeof shares,
"stats": typeof stats,
"subscriptions": typeof subscriptions,
"users": typeof users,
"words": typeof words,
  }>;
  export declare const api: FilterApi<typeof fullApi, FunctionReference<any, "public">>;
  export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, "internal">>;
  
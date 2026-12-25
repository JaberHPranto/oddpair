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
  import type * as ai from "../ai.js";
import type * as auth from "../auth.js";
import type * as credits from "../credits.js";
import type * as crons from "../crons.js";
import type * as daily from "../daily.js";
import type * as duos from "../duos.js";
import type * as favorites from "../favorites.js";
import type * as guests from "../guests.js";
import type * as highlights from "../highlights.js";
import type * as http from "../http.js";
import type * as invites from "../invites.js";
import type * as lib_ai_flow from "../lib/ai-flow.js";
import type * as lib_budget from "../lib/budget.js";
import type * as lib_commit from "../lib/commit.js";
import type * as lib_config from "../lib/config.js";
import type * as lib_credits from "../lib/credits.js";
import type * as lib_notify from "../lib/notify.js";
import type * as lib_play from "../lib/play.js";
import type * as lib_results from "../lib/results.js";
import type * as lib_roles from "../lib/roles.js";
import type * as lib_viewer from "../lib/viewer.js";
import type * as presence from "../presence.js";
import type * as push from "../push.js";
import type * as ranks from "../ranks.js";
import type * as reactions from "../reactions.js";
import type * as sessions from "../sessions.js";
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
    "ai": typeof ai,
"auth": typeof auth,
"credits": typeof credits,
"crons": typeof crons,
"daily": typeof daily,
"duos": typeof duos,
"favorites": typeof favorites,
"guests": typeof guests,
"highlights": typeof highlights,
"http": typeof http,
"invites": typeof invites,
"lib/ai-flow": typeof lib_ai_flow,
"lib/budget": typeof lib_budget,
"lib/commit": typeof lib_commit,
"lib/config": typeof lib_config,
"lib/credits": typeof lib_credits,
"lib/notify": typeof lib_notify,
"lib/play": typeof lib_play,
"lib/results": typeof lib_results,
"lib/roles": typeof lib_roles,
"lib/viewer": typeof lib_viewer,
"presence": typeof presence,
"push": typeof push,
"ranks": typeof ranks,
"reactions": typeof reactions,
"sessions": typeof sessions,
"stats": typeof stats,
"subscriptions": typeof subscriptions,
"users": typeof users,
"words": typeof words,
  }>;
  export declare const api: FilterApi<typeof fullApi, FunctionReference<any, "public">>;
  export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, "internal">>;
  
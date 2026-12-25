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
  import type * as auth from "../auth.js";
import type * as crons from "../crons.js";
import type * as daily from "../daily.js";
import type * as duos from "../duos.js";
import type * as favorites from "../favorites.js";
import type * as guests from "../guests.js";
import type * as http from "../http.js";
import type * as invites from "../invites.js";
import type * as lib_play from "../lib/play.js";
import type * as lib_roles from "../lib/roles.js";
import type * as lib_viewer from "../lib/viewer.js";
import type * as presence from "../presence.js";
import type * as sessions from "../sessions.js";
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
    "auth": typeof auth,
"crons": typeof crons,
"daily": typeof daily,
"duos": typeof duos,
"favorites": typeof favorites,
"guests": typeof guests,
"http": typeof http,
"invites": typeof invites,
"lib/play": typeof lib_play,
"lib/roles": typeof lib_roles,
"lib/viewer": typeof lib_viewer,
"presence": typeof presence,
"sessions": typeof sessions,
"users": typeof users,
"words": typeof words,
  }>;
  export declare const api: FilterApi<typeof fullApi, FunctionReference<any, "public">>;
  export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, "internal">>;
  
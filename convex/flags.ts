import { flagOn } from "../src/features/admin/flags";
import { query } from "./_generated/server";
import { getViewer } from "./lib/viewer";

/** Feature flag keys that are on for the viewer. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const [user, flags] = await Promise.all([
      getViewer(ctx),
      ctx.db.query("featureFlags").collect(),
    ]);
    const who = {
      id: user?._id ?? null,
      role: user?.isAnonymous ? "guest" : (user?.role ?? "guest"),
    };
    return flags.filter((flag) => flagOn(flag, who)).map((flag) => flag.key);
  },
});

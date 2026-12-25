import { fetchQuery } from "convex/nextjs";
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType,
} from "convex/server";

/**
 * Reads a public Convex query on the server (link previews, metadata).
 * Returns null when the backend isn't configured or the call fails, so
 * pages and previews fall back to generic text instead of erroring.
 */
export async function serverQuery<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query>
): Promise<FunctionReturnType<Query> | null> {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return null;
  }
  try {
    return await fetchQuery(query, args);
  } catch {
    return null;
  }
}

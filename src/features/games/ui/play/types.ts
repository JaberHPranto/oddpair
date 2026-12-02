import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../../../convex/_generated/api";

export type SessionView = FunctionReturnType<typeof api.sessions.view>;

/** What every game board gets from the play screen. */
export interface BoardProps {
  names: [string, string];
  /** Sends a move; resolves to an error message or null. */
  onMove: (payload: unknown) => Promise<string | null>;
  /** The seat this phone is acting as right now. */
  seat: 0 | 1;
  view: SessionView;
}

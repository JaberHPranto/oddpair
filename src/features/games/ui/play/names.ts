import type { SessionView } from "./types";

/** Display names for both seats from this phone's point of view. */
export function seatNames(view: SessionView): [string, string] {
  if (view.mode === "together") {
    const host = view.players[0]?.displayName;
    return [host ? `@${host}` : "Player 1", "Player 2"];
  }
  const label = (seat: 0 | 1) => {
    const player = view.players[seat];
    if (!player) {
      return "Waiting…";
    }
    const base =
      player.kind === "guest"
        ? (player.displayName ?? "Guest")
        : `@${player.displayName}`;
    return view.mySeat === seat ? `${base} (you)` : base;
  };
  return [label(0), label(1)];
}

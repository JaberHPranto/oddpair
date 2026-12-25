import { GAMES } from "./catalog";

/** One-phone games that run fully in the browser: no AI, nothing on the server. */
export const OFFLINE_GAMES = GAMES.filter(
  (game) =>
    game.playable &&
    !game.usesAi &&
    (game.modes as readonly string[]).includes("together")
);

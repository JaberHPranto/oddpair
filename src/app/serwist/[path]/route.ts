import { createSerwistRoute } from "@serwist/turbopack";
import { OFFLINE_GAMES } from "@/features/games/offline-games";

const BUILD = Date.now().toString(36);

/**
 * Builds and serves the service worker. Serwist precaches the build output
 * and everything in public/ (art, sounds, icons); these extra entries are
 * the pages that must work with no connection.
 */
export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } =
  createSerwistRoute({
    swSrc: "src/app/sw.ts",
    useNativeEsbuild: false,
    additionalPrecacheEntries: [
      { url: "/offline", revision: BUILD },
      ...OFFLINE_GAMES.map((game) => ({
        url: `/local/${game.id}`,
        revision: BUILD,
      })),
    ],
  });

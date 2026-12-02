"use client";

import { useMutation, useQuery } from "convex/react";
import { useCallback, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { api } from "../../../../convex/_generated/api";
import type { GameId } from "../catalog";

interface Favorites {
  ids: GameId[];
  save: (ids: GameId[]) => void;
}

function useLiveFavorites(): Favorites {
  const ids = useQuery(api.favorites.mine) ?? [];
  const set = useMutation(api.favorites.set).withOptimisticUpdate(
    (store, args) => {
      store.setQuery(api.favorites.mine, {}, args.gameIds);
    }
  );
  const save = useCallback(
    (next: GameId[]) => {
      set({ gameIds: next }).catch(() => undefined);
    },
    [set]
  );
  return { ids, save };
}

function useLocalFavorites(): Favorites {
  const [ids, setIds] = useState<GameId[]>(["code-breaker"]);
  return { ids, save: setIds };
}

/** Pinned games, saved to the account (or kept locally in preview mode). */
export const useFavorites: () => Favorites = hasBackend
  ? useLiveFavorites
  : useLocalFavorites;

"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Starburst } from "@/components/ui/starburst";
import { Sticker } from "@/components/ui/sticker";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import type { AvatarCharacterId } from "@/features/accounts/characters";
import {
  AVATAR_CHARACTERS,
  isAvatarCharacterId,
} from "@/features/accounts/characters";
import { checkNickname, describeNameProblem } from "@/features/accounts/names";
import { useViewer } from "@/features/accounts/use-viewer";
import { cn } from "@/lib/cn";
import { api } from "../../../convex/_generated/api";
import { getGame, MODE_LABELS } from "../games/catalog";
import { GameGlyph } from "../games/ui/game-glyph";
import { formatInviteCode } from "./code";

const CLOSED: Record<string, string> = {
  "not-found": "We couldn't find that invite",
  expired: "This invite has expired",
  full: "This game is already full",
  cancelled: "This game was called off",
  "not-for-you": "This challenge is for someone else",
  "registered-only": "This game needs a free account",
};

function joinError(error: unknown) {
  if (error instanceof ConvexError) {
    const { code } = error.data as { code?: string };
    if (code === "REGISTERED_ONLY") {
      return CLOSED["registered-only"] as string;
    }
    if (code?.startsWith("INVITE_")) {
      return (
        CLOSED[
          code.replace("INVITE_", "").toLowerCase().replaceAll("_", "-")
        ] ?? "Can't join this game"
      );
    }
  }
  return "Couldn't join. Try again.";
}

function GuestForm({
  onSubmit,
  pending,
}: {
  onSubmit: (nickname: string, character: AvatarCharacterId) => void;
  pending: boolean;
}) {
  const [nickname, setNickname] = useState("");
  const [character, setCharacter] = useState<AvatarCharacterId>("bun");
  const check = checkNickname(nickname);

  const onName = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setNickname(event.target.value),
    []
  );
  const onFace = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    if (isAvatarCharacterId(event.target.value)) {
      setCharacter(event.target.value);
    }
  }, []);
  const submit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      if (check.ok) {
        onSubmit(check.value, character);
      }
    },
    [character, check, onSubmit]
  );

  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          YOUR NICKNAME
        </span>
        <input
          autoComplete="nickname"
          className="border-ink font-heading h-12 rounded-full border-3 bg-white px-5 font-bold outline-none"
          maxLength={16}
          onChange={onName}
          placeholder="Rizu"
          value={nickname}
        />
        {nickname && !check.ok ? (
          <span className="text-coral-text px-2 text-sm font-extrabold">
            {describeNameProblem(check.problem)}
          </span>
        ) : null}
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-xs font-extrabold tracking-[0.15em]">
          PICK A FACE
        </legend>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {AVATAR_CHARACTERS.map((option) => (
            <label className="shrink-0 cursor-pointer" key={option.id}>
              <input
                aria-label={option.label}
                checked={character === option.id}
                className="peer sr-only"
                name="face"
                onChange={onFace}
                type="radio"
                value={option.id}
              />
              <CharacterAvatar
                className={cn(
                  "peer-focus-visible:ring-sky peer-focus-visible:ring-3",
                  character === option.id
                    ? "ring-ink ring-3 ring-offset-2"
                    : "opacity-70"
                )}
                id={option.id}
                size={48}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <Button
        block
        disabled={!check.ok || pending}
        raised
        size="lg"
        tone="ink"
        type="submit"
      >
        {pending ? "Joining…" : "Join as guest"}
      </Button>
      <p className="text-ink-muted text-center text-xs font-semibold">
        Guests can't use AI games or save scores. Sign up after the game to keep
        it.
      </p>
    </form>
  );
}

function Live({ code }: { code: string }) {
  const router = useRouter();
  const info = useQuery(api.invites.lookup, { code });
  const viewer = useViewer();
  const { signIn } = useAuthActions();
  const join = useMutation(api.invites.join);
  const setGuestProfile = useMutation(api.users.setGuestProfile);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const guestDraft = useRef<{
    nickname: string;
    character: AvatarCharacterId;
  } | null>(null);
  const next = `/j/${code}`;

  const doJoin = useCallback(async () => {
    setPending(true);
    setError(null);
    try {
      const { sessionId } = await join({ code });
      router.replace(`/game/${sessionId}` as Route);
    } catch (caught) {
      setError(joinError(caught));
      setPending(false);
    }
  }, [code, join, router]);

  // Already seated (reopened the link) or own invite: go to the game.
  useEffect(() => {
    if (
      info &&
      "sessionId" in info &&
      info.sessionId &&
      (info.status === "joined" || info.status === "own-invite")
    ) {
      router.replace(`/game/${info.sessionId}` as Route);
    }
  }, [info, router]);

  // After anonymous sign-in completes, save the guest profile and join.
  useEffect(() => {
    const draft = guestDraft.current;
    if (viewer.status !== "guest" || !draft) {
      return;
    }
    guestDraft.current = null;
    setGuestProfile({
      nickname: draft.nickname,
      avatarCharacter: draft.character,
    })
      .then(doJoin)
      .catch((caught) => {
        setError(joinError(caught));
        setPending(false);
      });
  }, [doJoin, setGuestProfile, viewer.status]);

  const playAsGuest = useCallback(
    async (nickname: string, character: AvatarCharacterId) => {
      setPending(true);
      guestDraft.current = { nickname, character };
      if (viewer.status === "guest") {
        await setGuestProfile({ nickname, avatarCharacter: character });
        guestDraft.current = null;
        await doJoin();
        return;
      }
      await signIn("anonymous").catch(() => {
        setPending(false);
        setError(
          "Couldn't start a guest session. Try again in a bit, or continue with Google."
        );
      });
    },
    [doJoin, setGuestProfile, signIn, viewer.status]
  );

  const google = useCallback(() => {
    signIn("google", {
      redirectTo: `/welcome?next=${encodeURIComponent(next)}`,
    }).catch(() => undefined);
  }, [next, signIn]);

  if (info === undefined) {
    return <p className="mt-10 text-center font-bold">Loading invite…</p>;
  }
  if (info.status !== "open") {
    if (info.status === "joined" || info.status === "own-invite") {
      return <p className="mt-10 text-center font-bold">Opening your game…</p>;
    }
    return (
      <Card
        className="mt-10 flex flex-col items-center gap-4 p-6 text-center"
        tone="paper"
      >
        <Sticker name="duo-oops" size={150} />
        <h1 className="font-display text-[26px] leading-none">
          {CLOSED[info.status] ?? "Can't join"}
        </h1>
        <p className="font-semibold">Ask for a new link or code.</p>
        <Link className="font-heading font-bold underline" href={"/" as Route}>
          What's OddPair?
        </Link>
      </Card>
    );
  }

  const game = getGame(info.gameId);
  const host = info.host.displayName ?? "Someone";

  return (
    <div className="flex flex-col gap-5">
      <Card
        className="relative flex flex-col items-center gap-2 p-5 text-center"
        shadow="lg"
        tone={game.tone}
      >
        <span className="font-bold">@{host} challenged you to</span>
        <GameGlyph game={game} size={72} />
        <h1 className="font-display text-[32px] leading-none">{game.name}</h1>
        <span className="text-sm font-bold">
          {MODE_LABELS[info.mode].title} · about {game.minutes} min · code{" "}
          {formatInviteCode(info.code ?? code)}
        </span>
        <Starburst
          className="absolute -top-6 -right-3 rotate-12"
          lines={["VS!"]}
          tone="sun"
        />
      </Card>
      <p className="font-semibold">{game.howTo}</p>

      {error ? (
        <p className="text-coral-text font-extrabold" role="alert">
          {error}
        </p>
      ) : null}

      {viewer.status === "ready" ? (
        <Button
          block
          disabled={pending}
          onClick={doJoin}
          raised
          size="lg"
          tone="coral"
        >
          {pending ? "Joining…" : "Join game"}
        </Button>
      ) : null}
      {viewer.status === "needs-onboarding" ? (
        <Link
          className="border-ink bg-coral shadow-hard-sm font-heading flex h-14 items-center justify-center rounded-full border-3 font-bold"
          href={`/welcome?next=${encodeURIComponent(next)}` as Route}
        >
          Pick a username to join
        </Link>
      ) : null}
      {viewer.status === "signed-out" || viewer.status === "guest" ? (
        <>
          {viewer.status === "signed-out" ? (
            <>
              <Button block onClick={google} raised size="lg" tone="paper">
                Continue with Google
              </Button>
              <span className="text-center text-xs font-extrabold tracking-[0.15em]">
                OR PLAY AS A GUEST
              </span>
            </>
          ) : null}
          {info.guestsAllowed ? (
            <GuestForm onSubmit={playAsGuest} pending={pending} />
          ) : (
            <p className="text-center font-bold">
              This pack is for two signed-in players. Continue with Google to
              join.
            </p>
          )}
        </>
      ) : null}
    </div>
  );
}

/** `/j/<code>`: who invited you, to what, and how to join. */
export function InvitePage({ code }: { code: string }) {
  if (!hasBackend) {
    return (
      <p className="mt-10 text-center font-bold">
        Invites need the backend to be configured.
      </p>
    );
  }
  return <Live code={code} />;
}

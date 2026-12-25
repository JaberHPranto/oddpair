"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import {
  AVATAR_CHARACTERS,
  getAvatarCharacter,
} from "@/features/accounts/characters";
import type { Look } from "@/features/accounts/looks";
import { useViewer } from "@/features/accounts/use-viewer";
import { api } from "../../../../convex/_generated/api";

type CharacterId = Parameters<typeof getAvatarCharacter>[0];

function CharacterOption({
  id,
  onPick,
}: {
  id: CharacterId;
  onPick: (id: CharacterId) => void;
}) {
  const onClick = useCallback(() => onPick(id), [id, onPick]);
  return (
    <button
      aria-label={getAvatarCharacter(id).label}
      className="flex flex-col items-center gap-1"
      onClick={onClick}
      type="button"
    >
      <CharacterAvatar id={id} size={64} />
      <span className="text-[11px] font-extrabold">
        {getAvatarCharacter(id).label}
      </span>
    </button>
  );
}

function AvatarButton({
  character,
  look,
}: {
  character: CharacterId;
  look?: Look | null;
}) {
  const setAvatar = useMutation(api.users.setAvatar);
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);
  const pick = useCallback(
    (id: CharacterId) => {
      setOpen(false);
      setAvatar({ avatarCharacter: id }).catch(() => undefined);
    },
    [setAvatar]
  );
  return (
    <>
      <button
        aria-label="Change character"
        className="relative"
        onClick={show}
        type="button"
      >
        <CharacterAvatar id={character} look={look} size={72} />
        <span
          aria-hidden="true"
          className="border-ink bg-sun absolute -right-1 -bottom-1 rounded-full border-2 px-1.5 text-xs font-extrabold"
        >
          ✎
        </span>
      </button>
      <Sheet label="Choose your character" onClose={hide} open={open}>
        <span className="text-xs font-extrabold tracking-[0.15em]">
          CHOOSE YOUR CHARACTER
        </span>
        <div className="grid grid-cols-4 gap-3">
          {AVATAR_CHARACTERS.map((option) => (
            <CharacterOption id={option.id} key={option.id} onPick={pick} />
          ))}
        </div>
      </Sheet>
    </>
  );
}

function Header({
  name,
  character,
  look,
  editable = false,
}: {
  name: string;
  character: CharacterId;
  look?: Look | null;
  editable?: boolean;
}) {
  return (
    <header className="flex items-center gap-3">
      {editable ? (
        <AvatarButton character={character} look={look} />
      ) : (
        <CharacterAvatar id={character} look={look} size={72} />
      )}
      <div className="flex flex-1 flex-col">
        <h1 className="font-heading text-[22px] font-extrabold">{name}</h1>
        <span className="text-sm font-semibold">
          {getAvatarCharacter(character).label} player
        </span>
      </div>
    </header>
  );
}

function LiveHeader() {
  const state = useViewer();
  if (state.status !== "ready") {
    return null;
  }
  const { viewer } = state;
  const name =
    viewer.kind === "guest"
      ? (viewer.guestNickname ?? "Guest")
      : `@${viewer.username}`;
  return (
    <Header
      character={viewer.avatarCharacter ?? "fox"}
      editable
      look={viewer.look}
      name={name}
    />
  );
}

export function ProfileHeader() {
  return hasBackend ? (
    <LiveHeader />
  ) : (
    <Header character="fox" name="@pranto_fox" />
  );
}

function LiveSignOut() {
  const { signOut } = useAuthActions();
  const router = useRouter();
  const onClick = useCallback(async () => {
    await signOut();
    router.replace("/sign-in");
  }, [signOut, router]);
  return (
    <Button block onClick={onClick} tone="paper">
      Sign out
    </Button>
  );
}

export function SignOutButton() {
  return hasBackend ? <LiveSignOut /> : null;
}

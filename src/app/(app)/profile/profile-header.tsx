"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import { getAvatarCharacter } from "@/features/accounts/characters";
import { useViewer } from "@/features/accounts/use-viewer";

function Header({
  name,
  character,
}: {
  name: string;
  character: Parameters<typeof getAvatarCharacter>[0];
}) {
  return (
    <header className="flex items-center gap-3">
      <CharacterAvatar id={character} size={72} />
      <div className="flex flex-1 flex-col">
        <span className="font-heading text-[22px] font-extrabold">{name}</span>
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
  return <Header character={viewer.avatarCharacter ?? "fox"} name={name} />;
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

"use client";

import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { CharacterAvatar } from "@/features/accounts/character-avatar";
import type { AvatarCharacterId } from "@/features/accounts/characters";
import {
  AVATAR_CHARACTERS,
  isAvatarCharacterId,
} from "@/features/accounts/characters";
import { describeNameProblem, USERNAME_MAX } from "@/features/accounts/names";
import { useViewer } from "@/features/accounts/use-viewer";
import { cn } from "@/lib/cn";
import { safeNext } from "@/lib/safe-next";
import { api } from "../../../../convex/_generated/api";

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

function UsernameHint({ username }: { username: string }) {
  const debounced = useDebounced(username, 300);
  const status = useQuery(
    api.users.usernameStatus,
    debounced ? { username: debounced } : "skip"
  );
  if (!username) {
    return <span className="text-ink-muted">3–15 letters, numbers or _</span>;
  }
  if (status === undefined || debounced !== username) {
    return <span className="text-ink-muted">Checking…</span>;
  }
  if (status.available) {
    return (
      <span className="text-mint-text font-extrabold">
        @{status.username} is yours
      </span>
    );
  }
  return (
    <span className="text-coral-text font-extrabold">
      {status.problem === "taken"
        ? "Already taken"
        : describeNameProblem(status.problem)}
    </span>
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof ConvexError) {
    const { code } = error.data as { code?: string };
    if (code === "USERNAME_TAKEN") {
      return "Someone just took that username. Try another.";
    }
    if (code === "INVALID_USERNAME") {
      return "That username isn't allowed.";
    }
  }
  return "Something went wrong. Please try again.";
}

function Form() {
  const router = useRouter();
  const state = useViewer();
  const next = safeNext(useSearchParams().get("next"));
  const complete = useMutation(api.users.completeOnboarding);
  const [username, setUsername] = useState("");
  const [character, setCharacter] = useState<AvatarCharacterId>("fox");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (state.status === "signed-out") {
      router.replace("/sign-in");
    } else if (state.status === "ready") {
      router.replace(next);
    }
  }, [state.status, router, next]);

  const onSubmit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      setPending(true);
      setError(null);
      try {
        await complete({
          username,
          avatarCharacter: character,
          ageConfirmed,
          termsAccepted,
        });
        router.replace(next);
      } catch (caught) {
        setError(errorMessage(caught));
        setPending(false);
      }
    },
    [complete, username, character, ageConfirmed, termsAccepted, router, next]
  );
  const onUsername = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setUsername(event.target.value.toLowerCase()),
    []
  );
  const onCharacter = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    if (isAvatarCharacterId(value)) {
      setCharacter(value);
    }
  }, []);
  const onAge = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setAgeConfirmed(event.target.checked),
    []
  );
  const onTerms = useCallback(
    (event: ChangeEvent<HTMLInputElement>) =>
      setTermsAccepted(event.target.checked),
    []
  );

  const canSubmit =
    username.length > 0 && ageConfirmed && termsAccepted && !pending;

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit}>
      <label className="flex flex-col gap-2">
        <span className="text-xs font-extrabold tracking-[0.15em]">
          USERNAME
        </span>
        <span className="border-ink shadow-hard-sm flex h-14 items-center gap-1 rounded-full border-3 bg-white px-5">
          <span className="font-heading text-ink-muted font-bold">@</span>
          <input
            autoCapitalize="none"
            autoComplete="username"
            autoCorrect="off"
            className="font-heading w-full bg-transparent font-bold outline-none"
            maxLength={USERNAME_MAX + 1}
            onChange={onUsername}
            placeholder="pranto_fox"
            spellCheck={false}
            value={username}
          />
        </span>
        <span aria-live="polite" className="px-2 text-sm font-semibold">
          <UsernameHint username={username} />
        </span>
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-xs font-extrabold tracking-[0.15em]">
          CHARACTER
        </legend>
        <div className="grid grid-cols-4 gap-3">
          {AVATAR_CHARACTERS.map((option) => (
            <label
              className={cn(
                "rounded-tile flex cursor-pointer flex-col items-center gap-1 p-1",
                character === option.id && "bg-ink/10"
              )}
              key={option.id}
            >
              <input
                checked={character === option.id}
                className="peer sr-only"
                name="character"
                onChange={onCharacter}
                type="radio"
                value={option.id}
              />
              <CharacterAvatar
                className="peer-focus-visible:ring-sky peer-checked:shadow-hard-sm ring-offset-2 peer-focus-visible:ring-3"
                id={option.id}
                size={64}
              />
              <span className="text-[11px] font-extrabold">{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3">
        <label className="flex items-start gap-3 font-semibold">
          <input
            checked={ageConfirmed}
            className="accent-ink mt-1 size-5"
            onChange={onAge}
            type="checkbox"
          />
          I'm 13 or older
        </label>
        <label className="flex items-start gap-3 font-semibold">
          <input
            checked={termsAccepted}
            className="accent-ink mt-1 size-5"
            onChange={onTerms}
            type="checkbox"
          />
          <span>
            I agree to the{" "}
            <Link className="underline" href="/terms" target="_blank">
              terms
            </Link>{" "}
            and{" "}
            <Link className="underline" href="/privacy" target="_blank">
              privacy policy
            </Link>
          </span>
        </label>
      </div>

      {error ? (
        <p className="text-coral-text font-extrabold" role="alert">
          {error}
        </p>
      ) : null}

      <Button
        block
        disabled={!canSubmit}
        raised
        size="lg"
        tone="coral"
        type="submit"
      >
        {pending ? "Saving…" : "Let's play"}
      </Button>
    </form>
  );
}

export function OnboardingForm() {
  if (!hasBackend) {
    return (
      <p className="font-semibold">
        Onboarding needs the backend to be configured.
      </p>
    );
  }
  return <Form />;
}

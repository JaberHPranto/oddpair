import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Sticker } from "@/components/ui/sticker";
import { GoogleSignIn } from "./google-sign-in";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <Sticker name="duo-hey" size={200} />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[34px] leading-none">Hey there!</h1>
        <p className="text-ink-soft max-w-[300px] font-semibold">
          Sign in to keep your games, highlights and AI credits safe on your
          Google account.
        </p>
      </div>
      <Suspense>
        <GoogleSignIn />
      </Suspense>
      <p className="text-ink-muted max-w-[300px] text-xs font-semibold">
        Got an invite link? Open it to join as a guest, no account needed. By
        signing in you agree to our{" "}
        <Link className="underline" href="/terms">
          terms
        </Link>{" "}
        and{" "}
        <Link className="underline" href="/privacy">
          privacy policy
        </Link>
        .
      </p>
    </div>
  );
}

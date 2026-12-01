import type { Metadata } from "next";
import { AuthGate } from "@/features/accounts/auth-gate";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/** Game screens: no tab bar, and guests are allowed (only into their own games). */
export default function GameLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto min-h-dvh max-w-[480px] px-[18px] pt-4 pb-10">
      <AuthGate allowGuests>{children}</AuthGate>
    </main>
  );
}

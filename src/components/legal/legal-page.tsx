import Link from "next/link";
import type { ReactNode } from "react";

/** Shared layout for the terms and privacy pages. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex max-w-[640px] flex-col gap-5 px-5 py-10">
      <Link className="font-heading py-3 font-bold underline" href="/">
        ← OddPair
      </Link>
      <h1 className="font-display text-[36px] leading-none">{title}</h1>
      <p className="text-ink-muted text-sm font-semibold">
        Last updated {updated}
      </p>
      <div className="[&_h2]:font-heading flex flex-col gap-4 leading-relaxed [&_h2]:mt-2 [&_h2]:text-lg [&_h2]:font-extrabold [&_ul]:list-disc [&_ul]:pl-5">
        {children}
      </div>
    </main>
  );
}

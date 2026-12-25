import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Pages that work with no connection: no auth, no backend. */
export default function LocalLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto min-h-dvh max-w-[480px] px-[18px] pt-5 pb-10">
      {children}
    </main>
  );
}

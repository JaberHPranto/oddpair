import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="font-heading text-3xl font-extrabold">Admin console</h1>
      <p className="text-ink-soft mt-2 font-medium">
        Super-user tools arrive in M6.
      </p>
    </main>
  );
}

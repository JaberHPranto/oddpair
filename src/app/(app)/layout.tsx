import type { Metadata } from "next";
import { TabBar } from "@/components/ui/tab-bar";
import { AuthGate } from "@/features/accounts/auth-gate";

/** The logged-in app is not for search engines. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto min-h-dvh max-w-[480px] px-[18px] pt-5 pb-28">
      <AuthGate>{children}</AuthGate>
      <TabBar />
    </div>
  );
}

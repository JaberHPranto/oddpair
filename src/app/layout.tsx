import type { Metadata, Viewport } from "next";
import { ConvexClientProvider } from "@/components/providers/convex-provider";
import { PwaShell } from "@/features/pwa/pwa-shell";
import { cn } from "@/lib/cn";
import { getSiteUrl } from "@/lib/site-url";
import { bowlby, outfit, unbounded } from "./fonts";
import "./globals.css";

const DESCRIPTION =
  "Two-player games for you and your person. Pick a game, send a link, play together on one phone or two.";

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "OddPair · Two-player games for you and your person",
    template: "%s · OddPair",
  },
  description: DESCRIPTION,
  applicationName: "OddPair",
  openGraph: {
    type: "website",
    siteName: "OddPair",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "OddPair", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#fff1da",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      className={cn(
        bowlby.variable,
        unbounded.variable,
        outfit.variable,
        "antialiased"
      )}
      lang="en"
    >
      <body className="min-h-dvh">
        <PwaShell>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </PwaShell>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { Sticker } from "@/components/ui/sticker";

export const metadata: Metadata = {
  title: "About",
  description: "Why OddPair exists and who makes it.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About OddPair",
    description: "Why OddPair exists and who makes it.",
    images: [
      { url: "/opengraph-image", width: 1200, height: 630, alt: "OddPair" },
    ],
  },
};

export default function AboutPage() {
  return (
    <LegalPage title="About" updated="25 December 2026">
      <Sticker name="duo-cozy" size={180} />
      <p>
        OddPair started as a little app for two people who wanted something fun
        to do together when they weren't in the same room. It grew into a place
        for any two people to play: partners, best friends, siblings,
        long-distance pals.
      </p>
      <h2>What makes it different</h2>
      <ul>
        <li>Everything is made for exactly two players.</li>
        <li>
          Your opponent doesn't need an account: send a link, code or QR and
          they're in.
        </li>
        <li>
          Play live, take turns whenever you like, or pass one phone back and
          forth.
        </li>
        <li>The fox and the rabbit are drawn just for OddPair.</li>
      </ul>
      <h2>Free, with a small AI corner</h2>
      <p>
        Every game is free. The AI storyteller costs money to run, so it uses
        credits: every signed-in player gets 20 a month, and AI games take a
        break if the monthly budget runs out.
      </p>
      <h2>Made by</h2>
      <p>OddPair is a small hobby project made in Dhaka, Bangladesh.</p>
    </LegalPage>
  );
}

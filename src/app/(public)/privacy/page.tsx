import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What OddPair stores and why.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="1 December 2026">
      <h2>What we store</h2>
      <ul>
        <li>
          From Google: your account ID, name, email and photo. We use these only
          to sign you in and keep your account. Other players never see them.
        </li>
        <li>
          What you choose: your username and character, and guest nicknames.
        </li>
        <li>
          What you play: games, scores, highlights, reactions and AI credit use.
        </li>
      </ul>
      <h2>What other players see</h2>
      <p>Your username, character, and the games you play with them.</p>
      <h2>AI games</h2>
      <p>
        Prompts for AI games are sent to an AI provider through OpenRouter to
        generate the game. Don't put personal details in them.
      </p>
      <h2>Guests</h2>
      <p>
        Guest accounts and their data are deleted after 7 days unless you sign
        in.
      </p>
      <h2>Where it lives</h2>
      <p>
        Data is stored with Convex and the site is hosted on Vercel. We don't
        sell data or show ads.
      </p>
      <h2>Deleting your account</h2>
      <p>You can ask for your account and data to be deleted at any time.</p>
    </LegalPage>
  );
}

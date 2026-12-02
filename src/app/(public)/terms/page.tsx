import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms",
  description: "The rules for using OddPair.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="1 December 2026">
      <p>
        OddPair is a small hobby project. By using it you agree to these terms.
        If you don't agree, please don't use it.
      </p>
      <h2>Who can use it</h2>
      <p>You must be 13 or older. Guests can join games from an invite link.</p>
      <h2>Be decent</h2>
      <ul>
        <li>
          Pick a username that isn't rude, hateful or pretending to be someone
          else.
        </li>
        <li>Don't harass the people you play with or try to break the app.</li>
        <li>Don't use the AI games to make harmful content.</li>
      </ul>
      <p>We may rename, suspend or remove accounts that break these rules.</p>
      <h2>AI credits</h2>
      <p>
        Signed-in players get free monthly AI credits. Credits have no cash
        value, don't roll over, and AI games may pause when the monthly budget
        runs out.
      </p>
      <h2>No guarantees</h2>
      <p>
        OddPair is provided as is. It may change, break or shut down, and we
        aren't liable for lost games, scores or anything else.
      </p>
      <h2>Changes</h2>
      <p>We may update these terms. The date above shows the latest version.</p>
    </LegalPage>
  );
}

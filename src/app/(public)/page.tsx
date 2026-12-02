import Image from "next/image";
import Link from "next/link";
import { Starburst } from "@/components/ui/starburst";

const STEPS = [
  { label: "Pick a game", tone: "bg-mint" },
  { label: "Send a link", tone: "bg-sun" },
  { label: "Play together", tone: "bg-bubblegum" },
] as const;

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col gap-6 px-5 py-8">
      <Image
        alt="OddPair"
        className="mx-auto h-auto w-[260px]"
        height={310}
        priority
        src="/art/logo-big.webp"
        width={745}
      />
      <div className="relative">
        <Image
          alt="Fox and rabbit high-fiving"
          className="rounded-card border-ink shadow-hard-lg h-auto w-full border-3"
          height={313}
          priority
          src="/art/banner-highfive.webp"
          width={594}
        />
        <Starburst
          className="absolute -top-6 -right-3 rotate-12"
          lines={["LET'S", "PLAY!"]}
          tone="sun"
        />
      </div>
      <h1 className="font-heading text-center text-2xl font-extrabold">
        Game night for two
      </h1>
      <p className="text-ink-soft text-center font-medium">
        Word games, number duels, card games and AI stories, made for exactly
        two players. On one phone or two.
      </p>
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map((step) => (
          <li
            className={`rounded-tile border-ink border-3 px-2 py-2.5 text-center text-sm font-extrabold ${step.tone}`}
            key={step.label}
          >
            {step.label}
          </li>
        ))}
      </ol>
      <Link
        className="border-ink bg-ink font-heading flex h-14 items-center justify-center rounded-full border-3 font-bold text-white"
        href="/play"
      >
        Start playing
      </Link>
    </main>
  );
}

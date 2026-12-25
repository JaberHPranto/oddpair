import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Pill } from "@/components/ui/chip";
import { Starburst } from "@/components/ui/starburst";
import { Sticker } from "@/components/ui/sticker";
import { GAMES } from "@/features/games/catalog";
import { GameGlyph } from "@/features/games/ui/game-glyph";
import { absoluteUrl } from "@/lib/site-url";

const DESCRIPTION =
  "Free two-player games for you and your favourite person. Pick a game, send a link, code or QR, and play on one phone or two.";

export const metadata: Metadata = {
  title: { absolute: "OddPair · Two-player games, played with a link" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: "OddPair · Two-player games, played with a link",
    description: DESCRIPTION,
    url: "/",
    images: [
      { url: "/opengraph-image", width: 1200, height: 630, alt: "OddPair" },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OddPair",
    description: DESCRIPTION,
  },
};

const STEPS = [
  {
    title: "Pick a game",
    text: "Puzzles, words, cards, couple quizzes and an AI storyteller.",
    sticker: "duo-thinking",
    tone: "mint",
  },
  {
    title: "Invite them",
    text: "Send a link, read out a 6-letter code or show a QR. Guests don't need an account.",
    sticker: "duo-wave",
    tone: "sun",
  },
  {
    title: "Play together",
    text: "Live on two phones, taking turns whenever, or passing one phone around.",
    sticker: "duo-highfive",
    tone: "bubblegum",
  },
] as const;

const FEATURES = [
  {
    title: "Duos & ranks",
    text: "Head-to-head records, streaks and a monthly leaderboard.",
    sticker: "duo-celebrate",
  },
  {
    title: "Daily question",
    text: "One question a day with each duo. Answers unlock when you've both replied.",
    sticker: "duo-cozy",
  },
  {
    title: "AI stories",
    text: "Write a story together with an AI storyteller. 20 free credits every month.",
    sticker: "duo-cards",
  },
  {
    title: "No app store",
    text: "Add it to your home screen. Works on iPhone and Android.",
    sticker: "duo-gaming",
  },
] as const;

const SCREENS = [
  {
    src: "/screens/home.webp",
    alt: "Home screen with your games and a challenge",
  },
  { src: "/screens/games.webp", alt: "Games list with pinned favourites" },
  { src: "/screens/setup.webp", alt: "Game setup with modes and options" },
] as const;

const FAQ = [
  {
    q: "Is it free?",
    a: "Yes. Every game is free. AI games use credits, and everyone gets 20 a month.",
  },
  {
    q: "Does the other person need an account?",
    a: "No. They can join from your link as a guest, and sign up later to keep their games.",
  },
  {
    q: "Is this only for couples?",
    a: "No. It started as a couple app, but it's for any two people: friends, siblings, long-distance pals.",
  },
] as const;

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "OddPair",
  url: absoluteUrl("/"),
  description: DESCRIPTION,
  applicationCategory: "GameApplication",
  operatingSystem: "Any (web browser)",
  browserRequirements: "Requires JavaScript",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  inLanguage: "en",
};

function Cta({
  children,
  href,
  tone = "coral",
}: {
  children: string;
  href: "/play" | "/join";
  tone?: "coral" | "paper";
}) {
  return (
    <Link
      className={`border-ink shadow-hard font-heading flex h-14 flex-1 items-center justify-center rounded-full border-3 px-6 text-lg font-extrabold ${tone === "coral" ? "bg-coral" : "bg-white"}`}
      href={href}
    >
      {children}
    </Link>
  );
}

export default function LandingPage() {
  const games = GAMES.filter((game) => game.playable);
  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-14 px-5 py-6">
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD from our own constant, serialised by JSON.stringify
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(JSON_LD).replaceAll("<", "\\u003c"),
        }}
        type="application/ld+json"
      />
      <header className="flex items-center justify-between">
        <Image
          alt="OddPair"
          className="h-10 w-auto"
          height={152}
          priority
          src="/art/logo-pill.webp"
          width={475}
        />
        <Link
          className="font-heading py-3 font-extrabold underline"
          href="/play"
        >
          Open the app
        </Link>
      </header>

      <section className="grid items-center gap-8 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <h1 className="font-display text-[44px] leading-[0.95] md:text-[64px]">
            Two-player games, played with a link
          </h1>
          <p className="text-ink-soft text-lg font-semibold">{DESCRIPTION}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Cta href="/play">Start playing</Cta>
            <Cta href="/join" tone="paper">
              I have a code
            </Cta>
          </div>
        </div>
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
      </section>

      <section aria-labelledby="how" className="flex flex-col gap-5">
        <h2 className="font-display text-[34px] leading-none" id="how">
          How it works
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <Card className="flex h-full flex-col gap-2 p-4" tone={step.tone}>
                <Sticker decorative name={step.sticker} size={110} />
                <h3 className="font-heading text-xl font-extrabold">
                  {index + 1}. {step.title}
                </h3>
                <p className="font-semibold">{step.text}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="games" className="flex flex-col gap-5">
        <h2 className="font-display text-[34px] leading-none" id="games">
          {games.length} games and counting
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <li
              className="border-ink shadow-hard-sm flex items-center gap-3 rounded-[20px] border-3 bg-white p-3"
              key={game.id}
            >
              <GameGlyph game={game} size={56} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-heading font-extrabold">{game.name}</span>
                <span className="text-ink-soft text-sm font-semibold">
                  {game.tagline}
                </span>
              </span>
              {game.usesAi ? <Pill tone="grape">AI ✦</Pill> : null}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="screens" className="flex flex-col gap-5">
        <h2 className="font-display text-[34px] leading-none" id="screens">
          Made for your phone
        </h2>
        <section
          aria-label="App screenshots"
          className="flex gap-4 overflow-x-auto pb-2"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: axe requires a scrollable region to be keyboard reachable
          tabIndex={0}
        >
          {SCREENS.map((screen) => (
            <Image
              alt={screen.alt}
              className="border-ink shadow-hard h-auto w-[230px] shrink-0 rounded-[28px] border-3"
              height={1480}
              key={screen.src}
              src={screen.src}
              width={780}
            />
          ))}
        </section>
      </section>

      <section aria-labelledby="features" className="grid gap-4 md:grid-cols-4">
        <h2 className="sr-only" id="features">
          Features
        </h2>
        {FEATURES.map((feature) => (
          <Card
            className="flex flex-col gap-2 p-4"
            key={feature.title}
            shadow="sm"
            tone="white"
          >
            <Sticker decorative name={feature.sticker} size={80} />
            <h3 className="font-heading text-lg font-extrabold">
              {feature.title}
            </h3>
            <p className="text-sm font-semibold">{feature.text}</p>
          </Card>
        ))}
      </section>

      <section aria-labelledby="faq" className="flex flex-col gap-3">
        <h2 className="font-display text-[34px] leading-none" id="faq">
          Questions
        </h2>
        {FAQ.map((item) => (
          <details
            className="border-ink rounded-[18px] border-3 bg-white p-4"
            key={item.q}
          >
            <summary className="font-heading cursor-pointer font-extrabold">
              {item.q}
            </summary>
            <p className="mt-2 font-semibold">{item.a}</p>
          </details>
        ))}
      </section>

      <section className="flex flex-col items-center gap-4 text-center">
        <Sticker name="duo-cheer" size={160} />
        <h2 className="font-display text-[34px] leading-none">
          Ready for round one?
        </h2>
        <div className="flex w-full max-w-md">
          <Cta href="/play">Start playing</Cta>
        </div>
      </section>

      <footer className="border-ink flex flex-wrap justify-center gap-3 border-t-2 border-dashed pt-3 text-sm font-bold [&_a]:px-2 [&_a]:py-3">
        <Link href="/about">About</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
      </footer>
    </main>
  );
}

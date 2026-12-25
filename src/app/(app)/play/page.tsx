import type { Metadata } from "next";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip, Pill } from "@/components/ui/chip";
import { Starburst } from "@/components/ui/starburst";
import { Sticker } from "@/components/ui/sticker";
import { HomeSection } from "@/features/home/home-section";

export const metadata: Metadata = { title: "Home" };

const CATEGORIES = ["All", "Word", "Puzzle", "Couple", "Cards"] as const;

const TILES = [
  { name: "Word Chain", note: "Front → Door → Bell", tone: "mint" },
  { name: "Code Breaker", note: "Crack the 4 digits", tone: "coral" },
  { name: "Higher or Lower", note: "Guess 1 to 100", tone: "sun" },
  { name: "Story Spark", note: "AI adventure", tone: "grape" },
] as const;

export default function PlayPage() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">Home</h1>
      <header className="flex h-13 items-center gap-2.5">
        <Image
          alt=""
          aria-hidden
          height={44}
          src="/art/app-icon.webp"
          width={44}
        />
        <Image
          alt="OddPair"
          className="h-10 w-auto"
          height={152}
          priority
          src="/art/logo-pill.webp"
          width={475}
        />
      </header>

      <HomeSection
        preview={
          <Card
            className="relative mt-2 flex flex-col gap-3 p-4"
            shadow="lg"
            tone="grape"
          >
            <div className="flex gap-3">
              <div className="flex flex-1 flex-col gap-1">
                <span className="text-[11px] font-extrabold tracking-[0.15em]">
                  TONIGHT&apos;S DUEL
                </span>
                <span className="font-heading text-[22px] leading-tight font-extrabold">
                  Code
                  <br />
                  Breaker
                </span>
                <Pill className="self-start" tone="paper">
                  Round 2
                </Pill>
              </div>
              <Sticker
                className="-mt-1.5 -mr-1.5"
                name="duo-faceoff"
                size={136}
              />
            </div>
            <Button block size="lg">
              Continue game
            </Button>
            <Starburst
              className="absolute -top-7 left-32 -rotate-12"
              lines={["YOUR", "TURN!"]}
              tone="sky"
            />
          </Card>
        }
      />

      <div className="flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((category, index) => (
          <Chip key={category} selected={index === 0}>
            {category}
          </Chip>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        {TILES.map((tile) => (
          <Card
            className="flex flex-col gap-1 p-3"
            key={tile.name}
            tone={tile.tone}
          >
            <span className="font-extrabold">{tile.name}</span>
            <span className="text-xs font-semibold">{tile.note}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}

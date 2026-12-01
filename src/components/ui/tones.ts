/** Colour tones shared by buttons, cards, chips and tiles. */
export const TONE_BG = {
  ink: "bg-ink text-white",
  paper: "bg-paper text-ink",
  white: "bg-white text-ink",
  coral: "bg-coral text-ink",
  sun: "bg-sun text-ink",
  mint: "bg-mint text-ink",
  sky: "bg-sky text-ink",
  grape: "bg-grape text-ink",
  bubblegum: "bg-bubblegum text-ink",
  tangerine: "bg-tangerine text-ink",
  lime: "bg-lime text-ink",
} as const;

export type Tone = keyof typeof TONE_BG;

/**
 * Love Language Quiz content, written for OddPair. Ten either/or questions:
 * every pair of the five languages appears exactly once, so each language
 * can score 0 to 4.
 */

export const LOVE_LANGUAGES = [
  "words",
  "time",
  "gifts",
  "service",
  "touch",
] as const;
export type LoveLanguage = (typeof LOVE_LANGUAGES)[number];

export const LOVE_LANGUAGE_INFO: Record<
  LoveLanguage,
  { name: string; blurb: string }
> = {
  words: {
    name: "Kind words",
    blurb: 'Compliments, thank-yous and "I\'m proud of you" fill your cup.',
  },
  time: {
    name: "Quality time",
    blurb: "Undivided attention: phones down, just the two of you.",
  },
  gifts: {
    name: "Thoughtful gifts",
    blurb: "A small surprise that shows they were thinking of you.",
  },
  service: {
    name: "Helping hands",
    blurb: "Someone taking a chore off your plate says it all.",
  },
  touch: {
    name: "Closeness",
    blurb: "Hugs, holding hands, sitting close: being near matters.",
  },
};

export interface LoveLanguageQuestion {
  options: readonly [
    { text: string; language: LoveLanguage },
    { text: string; language: LoveLanguage },
  ];
}

export const LOVE_LANGUAGE_QUESTIONS: readonly LoveLanguageQuestion[] = [
  {
    options: [
      { text: "A note saying why they appreciate me", language: "words" },
      { text: "A whole evening together, no phones", language: "time" },
    ],
  },
  {
    options: [
      { text: "A small surprise picked just for me", language: "gifts" },
      { text: 'Hearing "you did amazing today"', language: "words" },
    ],
  },
  {
    options: [
      { text: "Being told they're proud of me", language: "words" },
      {
        text: "Them sorting out something I'd been dreading",
        language: "service",
      },
    ],
  },
  {
    options: [
      { text: "A long hug after a hard day", language: "touch" },
      { text: "A sweet message out of nowhere", language: "words" },
    ],
  },
  {
    options: [
      { text: "A walk where we just talk", language: "time" },
      { text: "A souvenir they brought back for me", language: "gifts" },
    ],
  },
  {
    options: [
      { text: "Them making me dinner when I'm tired", language: "service" },
      { text: "Cooking dinner together", language: "time" },
    ],
  },
  {
    options: [
      { text: "Watching a film side by side, close", language: "touch" },
      { text: "Planning a trip together", language: "time" },
    ],
  },
  {
    options: [
      { text: "My favourite snack, waiting for me", language: "gifts" },
      {
        text: "Them handling an errand so I don't have to",
        language: "service",
      },
    ],
  },
  {
    options: [
      { text: "Holding hands while we walk", language: "touch" },
      { text: "A gift that shows they really listen", language: "gifts" },
    ],
  },
  {
    options: [
      { text: "Help with something on my to-do list", language: "service" },
      { text: "Leaning on each other on the sofa", language: "touch" },
    ],
  },
];

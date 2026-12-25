import type { ChatMessage } from "./openrouter";

/**
 * Story Spark prompts and output format. The model writes a short scene,
 * then three choices, in a fixed plain-text shape that's easy to stream and
 * to validate.
 */

export const STORY_GENRES = {
  cozy: "a cozy, heartwarming slice-of-life story",
  adventure: "a light-hearted adventure",
  mystery: "a gentle mystery with clues",
  silly: "a silly, absurd comedy",
} as const;

export type StoryGenre = keyof typeof STORY_GENRES;

export interface StoryContext {
  finale: boolean;
  genre: StoryGenre;
  heroes: [string, string];
  /** Story so far: scenes and the picks between them. */
  history: { kind: "story" | "pick"; text: string; by?: string }[];
  turnsLeft: number;
}

const SYSTEM = [
  "You are the storyteller for Story Spark, a two-player game for friends and couples (ages 13+).",
  "Keep everything friendly and PG: no violence beyond cartoon peril, no romance beyond sweet, no swearing.",
  "The two heroes are a fox and a rabbit, played by the two players; use their names.",
  "Write in simple, vivid English. Each scene is 60–110 words.",
].join(" ");

const FORMAT = [
  "Reply in exactly this format:",
  "SCENE: <the next scene>",
  "1) <choice one, under 12 words>",
  "2) <choice two, under 12 words>",
  "3) <choice three, under 12 words>",
].join("\n");

const FINALE_FORMAT =
  "Reply in exactly this format:\nSCENE: <a satisfying ending, 60–110 words>\nTHE END";

export function storyMessages(context: StoryContext): ChatMessage[] {
  const [fox, bun] = context.heroes;
  const setup = `Write ${STORY_GENRES[context.genre]}. The heroes are ${fox} (the fox) and ${bun} (the rabbit).`;
  const history = context.history
    .map((entry) =>
      entry.kind === "story"
        ? `Scene: ${entry.text}`
        : `${entry.by} chose: ${entry.text}`
    )
    .join("\n");
  let task = `Continue from the last choice. ${context.turnsLeft} choices remain before the ending.`;
  if (context.history.length === 0) {
    task = "Open the story.";
  } else if (context.finale) {
    task = "Wrap up the story with an ending that pays off the last choice.";
  }
  return [
    { role: "system", content: SYSTEM },
    {
      role: "user",
      content: [setup, history, task, context.finale ? FINALE_FORMAT : FORMAT]
        .filter(Boolean)
        .join("\n\n"),
    },
  ];
}

const SCENE = /SCENE:\s*(?<scene>[\s\S]*?)(?=\n\s*1\)|\n\s*THE END|$)/iu;
const CHOICE = /^\s*[1-3]\)\s*(?<choice>.+)$/gmu;
const SCENE_LABEL = /SCENE:/iu;
const SCENE_END = /\n\s*1\)|\n\s*THE END/iu;

/** The scene text alone, for streaming before the choices arrive. */
export function sceneSoFar(raw: string): string {
  const start = raw.search(SCENE_LABEL);
  const body = start >= 0 ? raw.slice(start + 6) : raw;
  return body.split(SCENE_END)[0]?.trim() ?? "";
}

export interface ParsedScene {
  choices: string[];
  scene: string;
}

/** Validates the model output; null if it didn't follow the format. */
export function parseStory(raw: string, finale: boolean): ParsedScene | null {
  const scene = raw.match(SCENE)?.groups?.scene?.trim() ?? "";
  if (scene.length < 20 || scene.length > 1200) {
    return null;
  }
  if (finale) {
    return { scene, choices: [] };
  }
  const choices = [...raw.matchAll(CHOICE)]
    .map((match) => (match.groups?.choice ?? "").trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 3);
  return choices.length === 3 ? { scene, choices } : null;
}

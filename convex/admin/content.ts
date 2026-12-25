import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { audit } from "../lib/audit";
import { requireSuperUser } from "../lib/viewer";

const vDeck = v.union(
  v.literal("this-or-that"),
  v.literal("know-me"),
  v.literal("trivia"),
  v.literal("daily")
);
const vQuestion = v.object({
  deck: vDeck,
  prompt: v.string(),
  options: v.array(v.string()),
  answer: v.optional(v.number()),
  pack: v.optional(v.string()),
  tags: v.array(v.string()),
  couple: v.boolean(),
  active: v.boolean(),
});

type Question = typeof vQuestion.type;

/** How many options each deck needs, and whether it has a right answer. */
const RULES = {
  "this-or-that": { options: 2, answer: false },
  "know-me": { options: 4, answer: false },
  trivia: { options: 4, answer: true },
  daily: { options: 0, answer: false },
} as const;

function cleanQuestion(raw: Question): Question {
  const rule = RULES[raw.deck];
  const prompt = raw.prompt.trim().slice(0, 300);
  const options = raw.options
    .map((option) => option.trim().slice(0, 100))
    .filter(Boolean);
  const tags = [
    ...new Set(raw.tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)),
  ].slice(0, 10);
  if (prompt.length < 3 && raw.deck !== "this-or-that") {
    throw new ConvexError({
      code: "INVALID_QUESTION",
      message: "Write a question",
    });
  }
  if (options.length !== rule.options) {
    throw new ConvexError({
      code: "INVALID_QUESTION",
      message: `This deck needs ${rule.options} options`,
    });
  }
  const answer = rule.answer ? raw.answer : undefined;
  if (
    rule.answer &&
    !(
      Number.isInteger(answer) &&
      (answer as number) >= 0 &&
      (answer as number) < options.length
    )
  ) {
    throw new ConvexError({
      code: "INVALID_QUESTION",
      message: "Pick the right answer",
    });
  }
  return { ...raw, prompt: prompt || "Which one?", options, answer, tags };
}

export const list = query({
  args: { deck: v.optional(vDeck) },
  handler: async (ctx, { deck }) => {
    await requireSuperUser(ctx);
    const rows = deck
      ? await ctx.db
          .query("questions")
          .withIndex("deck", (q) => q.eq("deck", deck))
          .collect()
      : await ctx.db.query("questions").collect();
    return rows.map(({ _id, _creationTime, ...rest }) => ({
      id: _id,
      ...rest,
    }));
  },
});

export const save = mutation({
  args: { id: v.optional(v.id("questions")), question: vQuestion },
  handler: async (ctx, { id, question }) => {
    const admin = await requireSuperUser(ctx);
    const clean = cleanQuestion(question);
    if (id) {
      await ctx.db.patch(id, clean);
    } else {
      id = await ctx.db.insert("questions", { ...clean, at: Date.now() });
    }
    await audit(ctx, admin._id, "content.save", id, { deck: clean.deck });
    return id;
  },
});

export const remove = mutation({
  args: { id: v.id("questions") },
  handler: async (ctx, { id }) => {
    const admin = await requireSuperUser(ctx);
    await ctx.db.delete(id);
    await audit(ctx, admin._id, "content.remove", id);
  },
});

/** Bulk import (from CSV or JSON parsed in the browser). Bad rows are skipped and reported. */
export const importMany = mutation({
  args: { questions: v.array(vQuestion) },
  handler: async (ctx, { questions }) => {
    const admin = await requireSuperUser(ctx);
    const errors: { row: number; message: string }[] = [];
    let added = 0;
    for (const [index, question] of questions.slice(0, 1000).entries()) {
      try {
        // biome-ignore lint/performance/noAwaitInLoops: inserts in file order
        await ctx.db.insert("questions", {
          ...cleanQuestion(question),
          at: Date.now(),
        });
        added += 1;
      } catch (error) {
        const message =
          error instanceof ConvexError
            ? String((error.data as { message?: string }).message)
            : "Invalid row";
        errors.push({ row: index + 1, message });
      }
    }
    await audit(ctx, admin._id, "content.import", undefined, {
      added,
      failed: errors.length,
    });
    return { added, errors };
  },
});

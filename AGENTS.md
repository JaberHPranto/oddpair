<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## OddPair conventions

- Plan and progress live in `MILESTONES.md`; tick items as they land.
- Single Next.js repo (no monorepo), pnpm, TypeScript strict.
- Feature folders: `src/features/<feature>/`; each game in `src/features/games/<id>/` with a pure `engine.ts` (no React or Convex imports) shared by the client and `convex/`.
- Public routes live in `src/app/(public)/` (SEO, previews); the app lives in `src/app/(app)/` and is `noindex`.
- Never hard-code the domain: build absolute URLs with `src/lib/site-url.ts` (`absoluteUrl`, `inviteUrl`), driven by `NEXT_PUBLIC_SITE_URL`.
- Design tokens are in `src/app/globals.css` (`ink`, `paper`, `coral`, `sun`, `mint`, `sky`, `grape`, `bubblegum`, `tangerine`, `lime`; `font-display`, `font-heading`, `font-sans`; `shadow-hard*`). Reuse `src/components/ui/*` before adding new primitives.
- AI calls only from Convex actions; OpenRouter key lives in Convex env. Credit and permission checks are enforced on the server.
- Before pushing: `pnpm check` (lint, typecheck, test, knip) and `pnpm build`.

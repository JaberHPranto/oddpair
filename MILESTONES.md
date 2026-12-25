# OddPair — Milestones & Checklist

Source of truth for build progress. Spec: _Couple Games Platform — Product Spec (SRS)_.
Tick items as they land (`- [x]`). Each milestone ends with a demo-able build.

**Legend:** 🔒 server-side enforcement required · 🧪 needs tests · 📱 check on iPhone + Android

---

## Waiting on Pranto (owner tasks)

These need your accounts, so they can't be done from the repo:

- [ ] Create the Convex project: `npx convex dev` (regenerates `convex/_generated`, which is currently generated offline)
- [ ] Set up Convex Auth keys: `npx @convex-dev/auth` (sets `JWT_PRIVATE_KEY`, `JWKS`, `SITE_URL`)
- [ ] Google Cloud OAuth client; redirect URI `https://<deployment>.convex.site/api/auth/callback/google`
- [ ] Convex env vars: `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `SUPER_USER_EMAIL`, later `OPENROUTER_API_KEY`, VAPID keys
- [ ] Import the repo into Vercel; set `NEXT_PUBLIC_SITE_URL=https://oddpair.vercel.app` and `NEXT_PUBLIC_CONVEX_URL`
- [ ] Listen to `public/sounds` and say if any sound should change
- [ ] OpenRouter: create a key with a $5 monthly credit limit, set `OPENROUTER_API_KEY` in Convex, try Story Spark with both default models and pick one (see docs/SETUP.md §6)
- [ ] Paste an invite link and a shared result into WhatsApp, Messenger, Instagram DMs and X; check the previews
- [ ] Web Push: `npx web-push generate-vapid-keys`, set the keys (docs/SETUP.md §5b)
- [ ] Security owner tasks in [docs/SECURITY.md](docs/SECURITY.md): 2-step verification on every account, separate dev/prod Convex deployments, header and SSL checks after deploy
- [ ] Run the backend e2e flows once (docs/TESTING.md, "Running the backend flow specs") and check a live move feels under 300 ms
- [ ] Production deploy 🎉 (the last M8 item)

## M0 · Foundations

Goal: an empty but deployable app with tooling, CI and the design system in place.

- [x] Next.js (App Router) + TypeScript strict, single repo with pnpm (no monorepo)
- [x] Route groups: `src/app/(public)/` (landing, legal, `j/[code]`, `s/[id]`), `src/app/(app)/` (client-rendered app), `src/app/admin/`
- [x] Feature folders: `src/features/<feature>/`, game rules in `src/features/games/<id>/engine.ts`, AI logic in `src/lib/ai/`, `convex/` at repo root
- [x] Ultracite/Biome, Lefthook, commitlint, Knip
- [ ] Convex project (dev + prod deployments), env vars documented in `.env.example`
- [ ] Convex env vars: `OPENROUTER_API_KEY`, Google OAuth credentials, VAPID keys, `SUPER_USER_EMAIL`
- [x] `NEXT_PUBLIC_SITE_URL` (starts as `https://oddpair.vercel.app`); one `siteUrl()` helper used for invite links, QR codes, OG images, sitemap and OAuth redirects — no hard-coded domains 🧪
- [x] CI (GitHub Actions): lint, typecheck, unit tests, Knip on every PR
- [ ] Vercel project with preview deploys per PR; Convex deploy wired into the Vercel build
- [x] Design tokens: palette, Bowlby One / Unbounded / Outfit, 3 px borders, hard shadows, radii
- [x] Base components: Button, IconButton, Card, Pill, Chip, Toggle, PillTabBar, Sticker, Starburst, ProgressBar
- [x] Asset pipeline: stickers + illustrations exported to WebP, app icon (512) + Apple touch icon (manifest icons land with the PWA work in M8)
- [x] Haptics helper (`vibrate`) with patterns, off switch and iOS no-op
- [x] Sound kit: original synthesized SFX + music loop (`scripts/audio`), `playSound` / `startMusic`

## M1 · Accounts, guests & roles

Goal: anyone can sign in with Google; invited people can play as guests.

- [x] Convex Auth: Google provider for users, Anonymous provider for guests
- [x] Roles: superuser, user, suspended; super user set from `SUPER_USER_EMAIL` 🔒
- [x] Guest sessions: nickname + avatar, limited to the game they were invited to (and rematches) 🔒 🧪
- [x] Guest → Google upgrade merges the guest's games, duo and highlights into the new account 🧪
- [x] Guest data cleanup after 7 days (scheduled job)
- [x] Shared guards: `requireUser`, `requirePlayer` (not guest), `requireOnboardedPlayer`, `requireSuperUser` 🔒 🧪
- [x] Game guards: `requireSessionPlayer` (+ duo check on challenges) 🔒 🧪
- [x] Onboarding after Google sign-in: unique username (3–15 chars, a–z 0–9 _), avatar character picker, 13+ checkbox, terms acceptance 🔒 🧪
- [x] Never expose Google name, email or photo to other players (queries return username + avatar only) 🔒 🧪
- [x] Accounts keyed to the Google account's permanent ID (OAuth `sub`) via Convex Auth, never the email; same Google account on any device = same user 🔒 🧪
- [x] All tables reference the internal user ID; no data keyed by email 🔒
- [x] Onboarding saved to the account on first sign-in; abandoned onboarding resumes, never creates a second account 🧪
- [x] Guest upgrade into an existing Google account merges data into it in one transaction 🧪
- [x] Minimal profanity word list for usernames, guest nicknames and reaction text 🧪
- [x] Screens: Sign in, Choose username & character, Terms, Privacy
- [x] Splash screen (landed with the PWA shell in M8)
- [x] Sign-in rate limits 🔒 (Google rate-limits its own flow; new guest accounts capped at 300/hour)
- [ ] Check Google consent screen domain (custom domain needs Convex Pro) — owner task

## M2 · Game shell, invites & duos

Goal: start any game, invite one person, play, see who won.

- [x] Game module interface: meta, modes, config schema, `initState`, `applyMove`, `isFinished`, `score`
- [x] Engines as pure TS (no React/Convex imports), shared by client (preview) and Convex (authority) 🧪
- [x] Tables: `games`, `gameConfigs`, `gameInvites`, `sessions`, `moves`, `duos`, `presence`
- [x] Game invites: link `/j/<code>`, 6-char code, QR; one seat; expires after 24 h or on start 🔒 🧪
- [x] Invite join page: signed-in users join directly; others choose Google or Play as guest
- [x] + button sheet: Start a game / Join with code; "Have a code?" link on Home
- [x] Join with code screen: 6 boxes (no O/0, I/1), paste, scan QR; invalid/expired code errors 🔒 🧪
- [x] Game setup "Play with" step: your duos (online status) + "Invite someone new"
- [x] Direct challenges to duos: push + Home challenge card with Accept / Decline; expire after 24 h (live: 10 min) 🔒 🧪
- [x] Play again / rematch re-challenges the same player with the same settings
- [x] Duos: created when two logged-in players finish a game together; many duos per user 🧪
- [x] Mode: Together (one phone) with hand-over screen hiding secrets
- [x] Mode: Duo live (two phones) via reactive queries 📱
- [x] Mode: Duo async with 48 h turn expiry via scheduler with turn push
- [x] Secrets stored server-side only, revealed at game end 🔒 🧪
- [x] Seeded randomness per session (replayable)
- [x] Presence heartbeat (online / in session / typing)
- [x] Live session score on every game screen; series score across rematches ("Best of 3: 2–1") 🧪
- [x] Screens: Game setup (mode, options, invite), Lobby, Result (winner, round breakdown, rematch, save highlight)
- [x] 5-tab bar: Home · Games · New game (raised centre) · Ranks · Profile
- [x] Favorites: star/pin games per user, drag to reorder

## M3 · Phase 1 games (rule-based) ✅

Goal: 9 rule-based launch games playable end to end. Each game = engine + tests + UI + config defaults.

- [x] Code Breaker (digits 3–5, repeats toggle, per-digit marks) 🧪 — built in M2 as the reference game
- [x] Higher or Lower (range config, auto hints, role swap) 🧪
- [x] Word Chain (compound/phrase list, accept/challenge, turn timer) 🧪
- [x] This or That (prompt deck, agreement reveal) 🧪
- [x] How Well Do You Know Me (answer + guess rounds; Couple: both logged in) 🧪
- [x] Daily Question (per duo, one prompt/day, unlock when both answer, journal) 🧪
- [x] Crazy Eights Duo (deck, shedding rules, custom deck art) 🧪
- [x] Memory Match (board sizes, themed card sets) 🧪
- [x] Couple Trivia (curated packs, head-to-head scoring) 🧪
- [x] Bundled compound list + super-user custom words (admin → Games & words)

## M4 · Social layer ✅

Goal: the parts that make each duo feel like theirs.

- [x] Reactions: sticker tray (Quick reactions + Duo + Mood packs), pop-over animation + sound + haptic
- [x] Reaction rate limit (10 per 30 s) 🔒
- [x] Duo page: head-to-head totals, per-game wins, streaks, recent games + replay, highlights, Daily Question journal 🔒
- [x] Highlights: "Save this moment" on the result screen (board, drawing, answer, story) 🔒
- [x] Global leaderboard (Ranks): registered users only; win 3 / draw 1 / loss 0; leaving early = loss 🔒 🧪
- [x] Anti-farming: only games where both players are registered count; max 5 counted games per opponent per day 🔒 🧪
- [x] Leaderboard views: This month (resets on the 1st) + All time, per-game filter, top 50 + your rank pinned 🧪
- [x] "Show me on leaderboards" toggle in Profile
- [x] Personal stats across duos on Profile
- [x] Web Push (VAPID, Node action): your turn, invite joined, daily question, reactions 📱
- [x] Quiet hours per user
- [x] Profile & settings: avatar, your duos, stats, sound/haptics/music toggles, leaderboard visibility, export data, delete account, sign out

## M5 · Credits & AI ✅

Goal: AI games on a monthly credit allowance that can't run up the bill.

- [x] Tables: `creditBalances`, `creditLedger` (append-only), `aiCalls`
- [x] Monthly allowance: 20 credits per user, reset on the 1st at 00:00 Asia/Dhaka, no rollover (scheduled job) 🧪
- [x] Bonus credits: never expire, spent after monthly; granted by super user (console + DB script) 🔒 🧪
- [x] Per-game credit costs in config (Story Spark start 2, turn 1; others per spec)
- [x] `src/lib/ai/`: framework-agnostic OpenRouter client, prompts, cost maths, output checks 🧪
- [ ] Test DeepSeek and GLM on Story Spark prompts (quality, speed, cost per turn); pick the default model (owner task: needs the OpenRouter key; default is `deepseek/deepseek-v4-flash`, then `z-ai/glm-5.3-flash`)
- [x] `ai.request` mutation: logged-in host only (no guests), not suspended, game AI on, kill switch, rate limit, global backstop, enough credits → deduct + schedule 🔒 🧪
- [x] Host pays; the other player (user or guest) is never charged 🔒 🧪
- [x] `ai.run` internal action calls OpenRouter (key in Convex env only; clients can't call it) 🔒
- [x] `ai.settle` internal mutation: record tokens + USD cost; refund credits on failure or moderation block 🧪
- [x] Global AI budget ($5/month): track total USD spend per month from `aiCalls` 🔒 🧪
- [x] Budget used up → AI games disabled app-wide until the 1st (00:00 Asia/Dhaka): `ai.request` refuses without charging, AI game cards show "resting until <date>", in-progress AI sessions end with a friendly message 🔒 🧪
- [x] Monthly job re-enables AI games on reset; alerts to super user at 50/80/100%
- [ ] Credit limit set on the OpenRouter key itself as an outside hard stop (owner task, OpenRouter dashboard)
- [x] Input limits, output moderation, schema validation; flagged output → review queue
- [x] Credit balance in the UI; "not enough credits" and "log in to play AI games" states
- [x] Response cache (game + prompt hash) where safe
- [x] Story Spark: chunked text to Convex so both phones see it live; character-led choices; save as highlight 📱

## M6 · Admin console (desktop-first) ✅

Goal: run the app without touching code.

- [x] Super-user-only route + server checks on every admin function; audit log entry per change 🔒
- [x] Overview: AI spend vs backstop, credits spent, sign-ups, invites sent vs joined, active duos
- [x] Users: search, view duos and activity, suspend, revoke sessions, delete
- [x] Credits: balances and ledger per user, grant/remove bonus credits (incl. self), default monthly allowance
- [x] AI cost monitoring: by game, model; tokens in/out; cost per credit; kill switch
- [x] Games & config: enable/disable, schema-driven config editor (incl. credit costs) with rollback
- [x] Questions & content: CRUD, tags, Couple flag, CSV/JSON import/export, sticker packs
- [x] Rate limits & abuse: edit limits, blocked requests, moderation review queue, new-account signals
- [x] Feature flags: boolean / percentage, target by role or user
- [x] Announcements: markdown + image, audience, schedule, pin

## M7 · Public site, SEO & sharing ✅

Goal: people find OddPair, and shared links look great in chat apps.

- [x] Landing page: hero with fox & rabbit, how it works (pick, invite, play), game list, screenshots, CTA
- [x] About, privacy and terms pages
- [x] Metadata API on every public route: title, description, canonical, Open Graph, Twitter card
- [x] `next/og` preview images for invite links ("Pranto challenged you to Code Breaker")
- [x] Share cards `/s/<id>`: public result page + preview image ("Rizu beat Pranto 3–2"), opt-in per game 🔒
- [x] `sitemap.xml`, `robots.txt`; app and admin routes `noindex`
- [x] Structured data (`WebApplication`) on the landing page
- [ ] Test previews in WhatsApp, Messenger, Instagram DMs and X 📱 (owner task, needs the live site)

## M8 · PWA polish & launch

Goal: installed on phones and used by real duos.

- [x] Serwist: manifest, icons, splash, theme colour; installable on iOS + Android 📱
- [x] Offline shell + cached engines/assets; one-phone games fully offline (`/offline`, `/local/<game>`)
- [x] "New version, tap to refresh" banner (no reload mid-game)
- [x] What's new sheet from announcements
- [x] Empty states (no games, no duos, not ranked yet) and offline states
- [x] Accessibility pass: contrast AA, 44 px targets, labels on icon buttons (axe clean on every page, in the smoke specs)
- [x] Performance: landing LCP ≈ 0.4 s on emulated slow 4G + 4× CPU (local build); live move < 300 ms to confirm on the deployed backend
- [x] Playwright e2e: sign in → invite → guest joins → Code Breaker → result → sign up to keep it
- [x] Playwright e2e: start Story Spark → credits deducted (refund on failure covered by `convex/ai.test.ts`)
- [x] Security review ([docs/SECURITY.md](docs/SECURITY.md)): auth guards, guest scope, credit ledger, CSP/headers, secrets, upload checks
- [ ] Production deploy 🎉

---

## Phase 2 · More games & depth

- [x] Secret Word Duel
- [x] First & Last
- [x] Hangman Duo
- [x] Truth or Dare: Couples (sweet + funny deck)
- [x] Love Language Quiz
- [x] Doodle Guess (canvas + stroke sync)
- [x] Draw Together
- [x] Connect Four
- [x] Dots and Boxes
- [x] Battleship Hearts
- [x] Speed Tap / Reflex
- [x] Sliding Puzzle (with the app's art; photo puzzles wait for photo uploads)
- [x] Characters: milestone unlocks (7 patterns, 6 accessories, progress on Profile)
- [ ] Character outfits: needs your outfit art; slots into the same unlock list in `src/features/accounts/looks.ts`
- [ ] Memories extras: photo uploads, "On this day", memory export
- [ ] Paid credit packs (if needed)
- [ ] Product analytics (invites sent vs joined, duo return rate)
- [ ] Custom domain (env + Google OAuth update only)

## Phase 3 · AI expansion

- [ ] AI Trivia Generator (cached packs)
- [ ] Emoji Riddle
- [ ] AI Date Night Planner
- [ ] Two Truths and a Lie (AI host)
- [ ] Debate Club
- [ ] Spot the Difference
- [ ] Simon Says Sequence

---

## Definition of done (every item)

- Works on iPhone Safari (installed PWA) and Android Chrome
- Server enforces every permission and credit rule the UI implies
- Engine logic covered by unit tests; no `any`, no Knip warnings
- Matches the final design (OddPair canvas · Final style)

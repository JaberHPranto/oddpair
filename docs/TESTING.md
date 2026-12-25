# Feature testing flows

How to check each milestone works, by hand and with the automated suite. Run the automated checks first; the manual flows cover what tests can't (real devices, Google sign-in, two phones).

- Status: ✅ built · 🚧 in progress · ⏳ not built yet (flows describe the intended behaviour)
- Devices: **A** = your phone (or desktop), **B** = a second phone or a private window signed in as someone else.
- Where a step says _DB_, check the Convex dashboard → **Data**.

## Before every milestone

```bash
pnpm check   # lint, typecheck, unit + Convex tests, Knip
pnpm build
```

Then run `npx convex dev` and `pnpm dev`, and follow the milestone's flows. Use **iPhone Safari** and **Android Chrome** for anything marked 📱.

---

## M0 · Foundations ✅

**Automated:** `src/lib/site-url.test.ts`, `src/lib/feedback/haptics.test.ts`, `src/components/ui/toggle.test.tsx`, `src/lib/feedback/sound.test.ts`.

| #   | Flow                                                                        | Expected                                                                                |
| --- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 0.1 | Open `/`                                                                    | Landing renders with Bowlby/Unbounded/Outfit fonts, fox & rabbit art, no console errors |
| 0.2 | Open `/play`, `/games`, `/ranks`, `/profile`                                | Tab bar on each, active tab highlighted, centre + is raised                             |
| 0.3 | View source of `/`                                                          | `og:image` and canonical use `NEXT_PUBLIC_SITE_URL`                                     |
| 0.4 | Change `NEXT_PUBLIC_SITE_URL` in `.env.local`, restart, view `/sitemap.xml` | All URLs use the new domain                                                             |
| 0.5 | `/robots.txt`                                                               | App, auth and admin routes disallowed                                                   |
| 0.6 | Profile → toggle **Sounds & haptics** on (Android)                          | A tap sound plays and the phone vibrates briefly                                        |
| 0.7 | Profile → toggle **Music** on, then off                                     | Chiptune loop starts quietly; stops when toggled off or when leaving Profile            |
| 0.8 | Open a PR                                                                   | CI runs lint, typecheck, tests, Knip and build, all green                               |

## M1 · Accounts, guests & roles ✅

**Automated:** `convex/users.test.ts` (onboarding, uniqueness, consent, guests, cleanup, email privacy), `src/features/accounts/names.test.ts`, `src/lib/moderation/profanity.test.ts`.

**Setup:** Convex + Google configured ([SETUP.md](./SETUP.md) §3–5).

| #    | Flow                                                                                             | Expected                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| 1.1  | Signed out, open `/play`                                                                         | Redirected to `/sign-in`                                                                             |
| 1.2  | `/sign-in` → **Continue with Google** → pick account                                             | Back on `/welcome`                                                                                   |
| 1.3  | _DB_ `users` + `authAccounts`                                                                    | One user; one `authAccounts` row with `provider: "google"` and your Google id in `providerAccountId` |
| 1.4  | On `/welcome`, type `Admin`, `ab`, `odd pair`, a rude word                                       | Hints: reserved / too short / only letters, numbers and _ / please pick another name                 |
| 1.5  | Type a free name                                                                                 | "@name is yours" in green                                                                            |
| 1.6  | Leave the checkboxes unticked                                                                    | **Let's play** disabled                                                                              |
| 1.7  | Pick a character, tick both boxes, submit                                                        | Lands on `/play`; Profile shows `@name`, the character and "<Character> player"                      |
| 1.8  | Close the tab mid-onboarding, reopen `/play`                                                     | Sent back to `/welcome`; _DB_ still one user                                                         |
| 1.9  | **B**: sign in with another Google account, try A's username in UPPERCASE                        | "Already taken"                                                                                      |
| 1.10 | Sign out on A, sign in again (or on another device)                                              | Same user, straight to `/play`, no onboarding                                                        |
| 1.11 | Sign in with the `SUPER_USER_EMAIL` account                                                      | _DB_ `role: "superuser"`; others are `"user"`                                                        |
| 1.12 | _DB_ set a user's `role` to `"suspended"`, reload as them                                        | Protected calls fail with `SUSPENDED`                                                                |
| 1.13 | Profile → **Sign out**                                                                           | Back on `/sign-in`; `/play` redirects again                                                          |
| 1.14 | Network tab: look at any query result about another player                                       | No `email`, `name` or `image` fields                                                                 |
| 1.15 | Dashboard → Functions → run `guests:deleteStaleGuests` with `{ "now": <8 days from now in ms> }` | Old guests and their sessions removed; Google users untouched                                        |
| 1.16 | `/terms`, `/privacy`                                                                             | Pages render, linked from sign-in and onboarding                                                     |

## M2 · Game shell, invites & duos ✅

**Automated:** `convex/sessions.test.ts` (create, join rules, expiry, secrets never sent, best-of, forfeit, async timeout, rematch + series, challenges, guest upgrade, favorites), `src/features/games/code-breaker/engine.test.ts`, `src/features/games/rng.test.ts`, `src/features/invites/code.test.ts`.

Code Breaker is the only playable game so far; use it for every flow below.

| #    | Flow                                                                                   | Expected                                                                                        |
| ---- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| 2.1  | **A**: + → **Start a game** → pick a game → mode **Duo live** → **Invite someone new** | Lobby with link, 6-char code and QR                                                             |
| 2.2  | Copy the link, open it on **B** (signed out)                                           | Invite page: "<A> challenged you to <game>" with **Continue with Google** and **Play as guest** |
| 2.3  | **B**: Play as guest → nickname + character                                            | Joins the lobby; A sees B appear without refreshing                                             |
| 2.4  | **C** (third device) opens the same link                                               | "This game is full"                                                                             |
| 2.5  | Open the link again after the game starts, or after 24 h                               | "This invite has expired"                                                                       |
| 2.6  | **B**: + → **Join with code** → type the code in lowercase, with O/0 or I/1            | Code normalises; invalid characters rejected; valid code joins                                  |
| 2.7  | Join with a made-up code                                                               | "We couldn't find that code"                                                                    |
| 2.8  | Scan the QR on **B**                                                                   | Opens the invite page                                                                           |
| 2.9  | Play to the end                                                                        | Both see the same result, round breakdown and live session score                                |
| 2.10 | **Play again**                                                                         | Same opponent and settings; series score shows "Best of 3: 1–0"                                 |
| 2.11 | Two signed-in players finish a game                                                    | _DB_ one `duos` row; both see each other under "Play with" with online status                   |
| 2.12 | **A** challenges the duo from game setup                                               | **B** gets a Home challenge card (and push from M4); Accept starts, Decline clears              |
| 2.13 | Leave a challenge for 24 h (live: 10 min)                                              | Card disappears; _DB_ invite expired                                                            |
| 2.14 | Mode **Together** on one phone                                                         | Hand-over screen hides secrets between turns                                                    |
| 2.15 | Mode **Duo async**: move, close app on B                                               | B's turn persists; reopening shows the current state                                            |
| 2.16 | Network tab during a secret-based game                                                 | The opponent's secret is never in a query result until the end                                  |
| 2.17 | Games tab → star a game, drag favorites                                                | Pinned on top; order kept after reload and on another device                                    |
| 2.18 | Guest tries any other game or page                                                     | Only the invited game and rematches are allowed                                                 |

## M3 · Phase 1 games ✅

**Automated:** each `src/features/games/<id>/engine.test.ts` covers setup, legal/illegal moves, win/draw detection and scoring.

For **each** game: play once in every supported mode (Together / Duo live / Duo async), once to a win, once to a draw where possible, and try one illegal move.

| Game                    | Specific checks                                                                   |
| ----------------------- | --------------------------------------------------------------------------------- |
| Code Breaker            | 3/4/5 digits; repeats toggle; per-digit marks correct                             |
| Higher or Lower         | Range config respected; hints; roles swap next round                              |
| Word Chain              | Compounds accepted; challenge flow; turn timer forfeits                           |
| This or That            | Both answers hidden until both chose; agreement %                                 |
| How Well Do You Know Me | Answer then guess rounds; Couple mode needs both logged in                        |
| Daily Question          | One prompt per duo per day; unlocks only after both answer; journal keeps history |
| Crazy Eights Duo        | Shuffle is seeded; eights change suit; hand hidden from opponent                  |
| Memory Match            | All board sizes; card sets load; turn passes on miss                              |
| Couple Trivia           | Pack loads; head-to-head scoring; no answer leak in network tab                   |
| Word list               | Super user adds a custom word; it's accepted in Word Chain                        |

## M4 · Social layer ✅

**Automated:** `convex/social.test.ts` (3/1/0 points, 5-a-day cap, guests and cooperative games never count, hidden players, duo stats and streaks, reaction rate limit, shared highlights, export + delete), `src/lib/quiet-hours.test.ts`, `src/features/games/replay.test.ts`.

**Setup for push:** `npx web-push generate-vapid-keys`; put the public key in `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (Vercel + `.env.local`) and `VAPID_PUBLIC_KEY`, the private key in `VAPID_PRIVATE_KEY` (Convex).

| #    | Flow                                                     | Expected                                                             |
| ---- | -------------------------------------------------------- | -------------------------------------------------------------------- |
| 4.1  | Send reactions during a game                             | Pop-over + sound + haptic on both phones                             |
| 4.2  | Send 11 reactions in 30 s                                | 11th refused with a friendly message                                 |
| 4.3  | Duo page                                                 | Head-to-head totals, per-game wins, streak, recent games, highlights |
| 4.4  | Result → **Save this moment**                            | Appears in Highlights for both players                               |
| 4.5  | Win / draw / lose between registered players             | Ranks: +3 / +1 / +0; leaving early counts as a loss                  |
| 4.6  | Play 6 games vs the same opponent in a day               | Only 5 count; games with a guest never count                         |
| 4.7  | On the 1st (or move the clock in tests)                  | "This month" resets; "All time" doesn't                              |
| 4.8  | Turn off "Show me on leaderboards"                       | You disappear from Ranks; your own rank still shows to you           |
| 4.9  | 📱 Install the PWA, allow notifications, get "your turn" | Push arrives on iOS (installed) and Android                          |
| 4.10 | Set quiet hours                                          | No pushes inside the window                                          |
| 4.11 | Export data / delete account                             | Export downloads your data; delete removes it and signs you out      |

## M5 · Credits & AI ✅

**Automated:** `convex/ai.test.ts` (20 a month, monthly-then-bonus spending, refunds to the same buckets, new-month reset without rollover, super-user grants, guests can't host, host pays and the other player never does, AI moves can't be faked, flagged output refunded and queued, budget cutoff, kill switch), `src/lib/ai/ai.test.ts` (stream parsing, usage/cost, story format, moderation), `src/features/games/story-spark/engine.test.ts`.

| #    | Flow                                                      | Expected                                                                              |
| ---- | --------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| 5.1  | New user, Profile                                         | 20 / 20 credits                                                                       |
| 5.2  | Start Story Spark as host                                 | Credits drop by the configured cost; guest/opponent is not charged                    |
| 5.3  | Guest tries to start an AI game                           | "Log in to play AI games"                                                             |
| 5.4  | Spend down to 0                                           | "Not enough credits"; nothing charged                                                 |
| 5.5  | Super user grants +10 bonus                               | Bonus spent only after the monthly allowance                                          |
| 5.6  | Force an OpenRouter failure (bad key in dev)              | Turn fails gracefully; credits refunded; _DB_ `creditLedger` shows refund             |
| 5.7  | Set the monthly budget to a tiny amount in dev, play once | AI games show "resting until 1 <month>"; no charge; in-progress session ends politely |
| 5.8  | Run the monthly reset job                                 | Allowances back to 20, AI re-enabled, bonus kept                                      |
| 5.9  | 📱 Story Spark on two phones                              | Text streams on both at once                                                          |
| 5.10 | Check `aiCalls`                                           | Tokens and USD cost recorded per call                                                 |

## M6 · Admin console ✅

**Automated:** `convex/admin.test.ts` (every admin function refuses normal players; config validation, audit and rollback; turning a game off calls off its games; search, suspend + sign-out, delete; question import with row errors feeding games; flags by player; announcements by audience and schedule), `src/features/admin/*.test.ts` (config schema, rollout buckets, CSV/JSON import-export), `src/components/ui/markdown.test.tsx`.

Open `/admin` signed in as the `SUPER_USER_EMAIL` account.

| #   | Flow                               | Expected                                             |
| --- | ---------------------------------- | ---------------------------------------------------- |
| 6.1 | Open `/admin` as a normal user     | Refused (and server functions refuse too)            |
| 6.2 | As super user: Overview            | AI spend vs budget, sign-ups, invites sent vs joined |
| 6.3 | Suspend a user, revoke sessions    | They're signed out and can't act                     |
| 6.4 | Grant bonus credits to yourself    | Balance updates; audit log entry                     |
| 6.5 | Disable a game                     | Hidden from Games; existing sessions end cleanly     |
| 6.6 | Edit a game config, then roll back | Change applies, rollback restores                    |
| 6.7 | Kill switch on AI                  | AI games disabled instantly                          |
| 6.8 | Import questions from CSV          | Questions appear with tags                           |
| 6.9 | Schedule an announcement           | Shows at the set time to the chosen audience         |

## M7 · Public site, SEO & sharing ✅

**Automated:** share pages in `convex/social.test.ts` (public names only, removable). Preview images are rendered by `src/lib/og.tsx`; open `/opengraph-image`, `/j/<code>/opengraph-image` and `/s/<id>/opengraph-image` to see them.

| #   | Flow                                                                    | Expected                                                                 |
| --- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 7.1 | Lighthouse on `/` (mobile)                                              | SEO 100, LCP < 2.5 s                                                     |
| 7.2 | Paste an invite link in WhatsApp, Messenger, Instagram DM, X 📱         | Preview: "<name> challenged you to <game>" with image                    |
| 7.3 | Share a result (opt-in)                                                 | `/s/<id>` preview "Rizu beat Pranto 3–2"; turning share off makes it 404 |
| 7.4 | [Rich Results Test](https://search.google.com/test/rich-results) on `/` | `WebApplication` detected                                                |
| 7.5 | `/sitemap.xml`, `/robots.txt`                                           | Public pages listed; app/admin excluded                                  |

## M8 · PWA polish & launch ✅

| #   | Flow                                                       | Expected                                                                                                                                    |
| --- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 8.1 | 📱 Add to Home Screen on iOS and Android                   | Icon, splash, theme colour; opens standalone                                                                                                |
| 8.2 | Airplane mode, open the app                                | Offline shell; Together mode playable; syncs after reconnecting                                                                             |
| 8.3 | Deploy a new version mid-game                              | "New version, tap to refresh" banner; no reload mid-game                                                                                    |
| 8.4 | New account, no games                                      | Friendly empty states everywhere                                                                                                            |
| 8.5 | Accessibility: VoiceOver / TalkBack through sign-in → game | All buttons labelled; 44 px targets; contrast AA                                                                                            |
| 8.6 | `pnpm build && pnpm e2e`                                   | Smoke: every page loads with no axe violations, headers, manifest, offline Code Breaker. Flow specs skip unless `E2E_BACKEND=1` (see below) |
| 8.7 | Security review checklist ([SECURITY.md](SECURITY.md))     | Guards on every function, guest scope, ledger integrity, CSP headers, no secrets in client bundle                                           |

### Running the backend flow specs

1. Point `.env.local` at a dev Convex deployment and run `pnpm build`.
2. Save a signed-in host once: `E2E_SAVE_AUTH=1 pnpm exec playwright test auth.setup --headed`, then finish Google sign-in in the window. The state goes to `e2e/.auth/host.json` (git-ignored).
3. Run `E2E_BACKEND=1 pnpm e2e`. It covers invite → guest joins → Code Breaker → result → "Sign up to keep it", and Story Spark spending 2 credits. The host needs at least 2 credits.

Set `E2E_CHROME=/path/to/chrome` to use an installed Chrome instead of Playwright's download, or `E2E_BASE_URL` to test a deployed site.

---

## Phase 2 · More games & depth

| #     | Flow                                                               | Expected                                                                                             |
| ----- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| P2.1  | Connect Four, Dots and Boxes on one phone                          | No hand-over; four in a row / most boxes wins; closing a box gives another turn                      |
| P2.2  | Hangman Duo and Secret Word Duel, two phones                       | Hidden words never show on the other phone until the end; the second player always gets a reply turn |
| P2.3  | First & Last                                                       | Word must start with the last letter; challenge makes the last word's author lose; timer passes      |
| P2.4  | Battleship Hearts                                                  | Shuffle until happy, hide; hits show 💘, found hearts get outlined; theirs show on your small grid   |
| P2.5  | Speed Tap on two phones                                            | Tapping on red is "too soon" and loses; faster tap scores; both see the same delay                   |
| P2.6  | Truth or Dare (each deck), Love Language Quiz                      | Nobody wins; Love Language shows both bar charts and who guessed right on the result screen          |
| P2.7  | Doodle Guess and Draw Together, two phones                         | Strokes appear on the other phone; drawer sees the word, guesser doesn't; finished drawing on result |
| P2.8  | Sliding Puzzle                                                     | Same scramble for both; fewest moves wins; giving up loses to solving                                |
| P2.9  | Profile → Looks                                                    | Locked items show what unlocks them and a progress bar; after finishing a game, Dots unlocks         |
| P2.10 | Wear a pattern + accessory, open Ranks and a game                  | The look shows everywhere your avatar does                                                           |
| P2.11 | Save a moment, add a photo (try a big phone photo)                 | Photo shows on both players' highlight; the stored file is under 3 MB and has no location data       |
| P2.12 | Duo → Memory book → Print / Download                               | Print preview hides the tab bar and buttons; the file has moments and journal entries                |
| P2.13 | On this day (set a highlight's `at` back a month in the dashboard) | "A month ago today" card on Home and the duo page                                                    |

---

## Reporting a bug

Note the milestone/flow number (e.g. **2.6**), device + browser, what you expected and what happened, and a screenshot. If it's backend, include the Convex **Logs** entry.

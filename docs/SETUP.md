# Setup guide

How to get OddPair running on your machine, connect the backend, and deploy it.

- [1. Prerequisites](#1-prerequisites)
- [2. Run the UI (no backend)](#2-run-the-ui-no-backend)
- [3. Connect Convex](#3-connect-convex)
- [4. Google sign-in](#4-google-sign-in)
- [5. Convex Auth keys and env vars](#5-convex-auth-keys-and-env-vars)
- [6. AI (Story Spark)](#6-ai-story-spark)
- [6b. Become the super user](#6b-become-the-super-user)
- [7. Deploy to Vercel](#7-deploy-to-vercel)
- [8. Day-to-day commands](#8-day-to-day-commands)
- [9. Project layout](#9-project-layout)
- [10. Troubleshooting](#10-troubleshooting)

---

## 1. Prerequisites

| Tool             | Version    | Notes                                                            |
| ---------------- | ---------- | ---------------------------------------------------------------- |
| Node.js          | 22 LTS     | Same as CI                                                       |
| pnpm             | 10+        | `corepack enable` then `corepack prepare pnpm@latest --activate` |
| Git              | any recent | Lefthook installs git hooks on `pnpm install`                    |
| A Google account | —          | For the Google Cloud OAuth client                                |
| Convex account   | free tier  | [dashboard.convex.dev](https://dashboard.convex.dev)             |
| Vercel account   | Hobby      | For hosting                                                      |

Optional, only to regenerate the sound kit: Python 3 with `numpy`, and `ffmpeg`.

## 2. Run the UI (no backend)

```bash
git clone https://github.com/JaberHPranto/oddpair.git
cd oddpair
pnpm install
cp .env.example .env.local
pnpm dev
```

Open http://localhost:3000.

With `NEXT_PUBLIC_CONVEX_URL` empty, the app runs as a **UI preview**: every screen renders with sample data, the auth gate is off, and the sign-in button says "Sign-in needs the backend". This is enough for design work.

## 3. Connect Convex

```bash
npx convex dev
```

On first run it asks you to log in and create a project. Name it `oddpair`. It then:

- creates a **dev deployment** and writes `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` to `.env.local`
- regenerates `convex/_generated` (replacing the offline copy committed so far)
- pushes the schema and functions, and keeps watching for changes

Keep it running in its own terminal next to `pnpm dev`.

> `convex/_generated` is committed. If you can't reach Convex (e.g. in a sandbox), run `node scripts/convex-codegen-offline.mjs` after adding or renaming a module in `convex/`.

## 4. Google sign-in

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a project called **OddPair**.
2. **APIs & Services → OAuth consent screen**
   - User type: **External**
   - App name: OddPair, support email: yours
   - Scopes: the defaults (`openid`, `email`, `profile`)
   - Publish the app when you're ready for people other than test users.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   - Application type: **Web application**
   - **Authorized redirect URIs:** your Convex _HTTP Actions_ URL plus the callback path:

     ```
     https://<your-deployment>.convex.site/api/auth/callback/google
     ```

     Find `<your-deployment>` in the Convex dashboard → Settings → URL & Deploy Key ("HTTP Actions URL", ending in `.convex.site`, **not** `.convex.cloud`).
   - Add one redirect URI for the **dev** deployment and one for the **prod** deployment.
4. Copy the **Client ID** and **Client secret**.

## 5. Convex Auth keys and env vars

Generate the signing keys and set `SITE_URL` (run once per deployment):

```bash
npx @convex-dev/auth
```

When asked for the site URL use `http://localhost:3000` for dev. For prod use the Vercel URL (`https://oddpair.vercel.app`).

Then set the rest in the Convex dashboard → **Settings → Environment Variables**, or from the CLI:

```bash
npx convex env set AUTH_GOOGLE_ID "<client id>"
npx convex env set AUTH_GOOGLE_SECRET "<client secret>"
npx convex env set SUPER_USER_EMAIL "you@gmail.com"
```

| Variable                                | Where                        | Needed from                        |
| --------------------------------------- | ---------------------------- | ---------------------------------- |
| `NEXT_PUBLIC_SITE_URL`                  | `.env.local` + Vercel        | M0                                 |
| `NEXT_PUBLIC_CONVEX_URL`                | `.env.local` (auto) + Vercel | M1                                 |
| `SITE_URL`                              | Convex                       | M1 (set by `npx @convex-dev/auth`) |
| `JWT_PRIVATE_KEY`, `JWKS`               | Convex                       | M1 (set by `npx @convex-dev/auth`) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`  | Convex                       | M1                                 |
| `SUPER_USER_EMAIL`                      | Convex                       | M1                                 |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Convex                       | M4 (push)                          |
| `OPENROUTER_API_KEY`                    | Convex                       | M5 (AI)                            |

Secrets live **only** in Convex. Nothing secret goes in a `NEXT_PUBLIC_` variable.

## 5b. Push notifications (VAPID keys)

```bash
npx web-push generate-vapid-keys
npx convex env set VAPID_PUBLIC_KEY "<public key>"
npx convex env set VAPID_PRIVATE_KEY "<private key>"
```

Put the public key in `.env.local` (and later Vercel) as `NEXT_PUBLIC_VAPID_PUBLIC_KEY`. Use the same pair for dev and prod, or a separate pair per deployment.

## 6. AI (Story Spark)

1. Create a key at [openrouter.ai/keys](https://openrouter.ai/keys) and give it a **credit limit** of about $5/month. That's the outside hard stop; the app has its own $5 budget too.
2. `npx convex env set OPENROUTER_API_KEY "<key>"`
3. Play Story Spark a few times. The default models are `deepseek/deepseek-v4-flash`, then `z-ai/glm-5.3-flash` as a fallback. To try another, add a row in the Convex dashboard → **Data → appConfig**: `{ key: "models", value: ["z-ai/glm-5.3-flash"], updatedAt: 0 }` (the admin console edits this too).
4. Watch cost per turn in **Data → aiCalls** (`costUsd`).

Other knobs in `appConfig` (all optional): `monthlyAllowance` (20), `monthlyBudgetUsd` (5), `requestsPerHour` (40), `killSwitch` (false), `creditCosts` (`{ "story-spark": { start: 2, turn: 1 } }`), `maxOutputTokens` (400).

## 6b. Become the super user

Sign in with the Google account whose email matches `SUPER_USER_EMAIL`. The role is set on every sign-in, so if you add the variable later just sign out and back in. Check it in the Convex dashboard → **Data → users**: your row has `role: "superuser"`.

## 7. Deploy to Vercel

1. In the Convex dashboard, switch to the **prod** deployment and repeat steps 4–6 for it: separate redirect URI, `npx @convex-dev/auth --prod` (set `SITE_URL=https://oddpair.vercel.app`), and every `npx convex env set … --prod`.
2. Convex dashboard (prod) → **Settings → URL & Deploy Key → Generate a production deploy key**.
3. Vercel → **Add New → Project** → import `JaberHPranto/oddpair`.
4. **Build command** (deploys Convex functions, then builds Next.js):

   ```
   npx convex deploy --cmd 'pnpm build'
   ```
5. **Environment variables** (Production):
   - `CONVEX_DEPLOY_KEY` = the prod deploy key
   - `NEXT_PUBLIC_SITE_URL` = `https://oddpair.vercel.app`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` = the VAPID public key (same as Convex's `VAPID_PUBLIC_KEY`)

   `npx convex deploy` sets `NEXT_PUBLIC_CONVEX_URL` for the build itself.
6. Deploy. For preview deployments, add a **preview** deploy key under the Preview environment if you want each PR to get its own backend.

**Changing the domain later:** update `NEXT_PUBLIC_SITE_URL` in Vercel, `SITE_URL` in Convex, and the Google consent screen. Invite links, QR codes, the sitemap and previews all follow automatically.

## 8. Day-to-day commands

| Command                                   | What it does                                             |
| ----------------------------------------- | -------------------------------------------------------- |
| `pnpm dev`                                | Next.js dev server                                       |
| `npx convex dev`                          | Push Convex functions on save, regenerate types          |
| `pnpm check`                              | Lint + typecheck + tests + Knip (what CI runs)           |
| `pnpm test`                               | Vitest (unit + Convex function tests)                    |
| `pnpm format`                             | Biome auto-fix                                           |
| `pnpm build`                              | Production build                                         |
| `node scripts/convex-codegen-offline.mjs` | Regenerate `convex/_generated` without network           |
| `scripts/audio/encode.sh`                 | Regenerate `public/sounds` from `scripts/audio/synth.py` |

Git hooks: pre-commit runs Biome and the typecheck; commit messages follow Conventional Commits with a **lowercase** subject (`feat: add invite page`).

## 9. Project layout

```
convex/                 Backend: schema, queries, mutations, actions, crons
  lib/                  Guards (viewer.ts), role rules
  _generated/           Generated types (do not edit)
src/app/
  (public)/             Landing, terms, privacy, invite links — indexed
  (auth)/               Sign-in, onboarding — noindex
  (app)/                The app (tabs) — noindex, behind the auth gate
  admin/                Super-user console
src/features/<name>/    Feature code (accounts, games/<id>, …)
src/components/ui/      Design-system components
src/lib/                Framework-agnostic helpers (site URL, feedback, moderation, ai)
public/art, public/sounds
scripts/                Codegen + audio generators
docs/                   This guide and the testing flows
```

Code imported by both Next.js and Convex uses **relative** imports (Convex ignores the `@/` path alias).

## 10. Troubleshooting

| Symptom                                  | Fix                                                                                                      |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| "Sign-in needs the backend"              | `NEXT_PUBLIC_CONVEX_URL` is empty; run `npx convex dev` and restart `pnpm dev`.                          |
| Google says `redirect_uri_mismatch`      | The redirect URI must be the `.convex.site` URL + `/api/auth/callback/google`, for the right deployment. |
| Signed in but bounced back to `/sign-in` | `JWT_PRIVATE_KEY`/`JWKS`/`SITE_URL` missing; rerun `npx @convex-dev/auth`.                               |
| Not super user                           | Email must match `SUPER_USER_EMAIL` exactly (case doesn't matter); sign out and in again.                |
| Type errors about `api.*`                | Types are stale; run `npx convex dev` (or the offline codegen script).                                   |
| `LayoutProps` not found                  | Run `pnpm typecheck` (it runs `next typegen` first).                                                     |
| Commit rejected by commitlint            | Lowercase the subject: `feat: add x`, not `feat: Add x`.                                                 |

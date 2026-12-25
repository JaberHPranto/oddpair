# OddPair security review

Reviewed 25 Dec 2026 at the M8 milestone, against the Vivasoft pre-release
checklist. Re-run the checks at the bottom before each release.

## Summary

| Severity | Finding                                                                                        | Status                                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| High     | `@convex-dev/auth` < 0.0.99 had two critical advisories (phone takeover, password brute force) | Fixed: upgraded to 0.0.99. OddPair uses neither flow, so it was not exploitable here                                     |
| Medium   | Anonymous sign-in had no cap, so a script could mint guest accounts in a loop                  | Fixed: 300 new guests per hour across the app (`convex/lib/guest-limit.ts`)                                              |
| Medium   | Invite codes came from `Math.random`                                                           | Fixed: `crypto.getRandomValues`, unbiased mapping                                                                        |
| Medium   | CI: no `permissions`, actions on mutable tags, checkout token left on disk                     | Fixed: `contents: read`, actions pinned to commit SHAs, `persist-credentials: false`, `pnpm audit` step                  |
| Medium   | `ws` and `semver` (transitive) had DoS advisories                                              | Fixed: pnpm overrides; `pnpm audit --prod` is clean                                                                      |
| Low      | CSP allows `'unsafe-inline'` scripts                                                           | Accepted: Next.js inline bootstrap scripts need it without nonces. Revisit with nonce-based CSP (costs static rendering) |
| Info     | Game seeds use `Math.random` inside Convex mutations                                           | Accepted: Convex seeds it per mutation on the server and the seed never reaches clients                                  |

## Checklist

### Auth guards

- [x] Every public Convex query, mutation and action calls a guard
      (`requireUser`, `requirePlayer`, `requireOnboardedPlayer`,
      `requireSuperUser`, or a seat/duo membership check). Only two are public on
      purpose: `reactions.packs` (sticker pack names) and `shares.get` (a result
      page someone chose to share, looked up by an 80-bit random id).
- [x] Admin functions in `convex/admin/*` all start with `requireSuperUser`;
      config changes, credit grants, suspensions and deletions write `auditLog`.
- [x] Accounts are tied to Google's permanent `sub`; name, email and photo are
      never returned by public functions (`toPublicProfile`).
- [x] Suspended users are refused by `requireUser` (and so every guard built on it); admins can revoke sessions.

### Guest scope

- [x] Guests can only join from a live invite, can't start AI games, can't join
      the Couple pack (`REGISTERED_ONLY`), never appear on Ranks and are deleted
      after 7 days.
- [x] New guest accounts are capped per hour; old counters are swept nightly.

### Credit ledger and AI budget

- [x] Credits move only through `spendCredits`, `refundCredits` (idempotent per
      AI call) and `adjustBonus` (audited); every change writes `creditLedger`.
- [x] Players can't send server move types (`ai`, `ai-error`,
      `ai-unavailable`).
- [x] The $5 monthly budget is checked before each AI call and AI games switch
      off at 100%.
- [x] AI output goes through `checkAiOutput`; player text through
      `cleanPlayerInput`. Prompts keep player text in the user role, never the system prompt.

### Headers and browser

- [x] CSP with `frame-ancestors 'none'`, `form-action` limited to self and Google,
      connect-src limited to Convex; nosniff, `X-Frame-Options: DENY`,
      Referrer-Policy, Permissions-Policy, HSTS (2 years), COOP; no `X-Powered-By`.
      Header check grade: A.
- [x] Raw HTML is set in two places only: JSON-LD from a constant (with `<`
      escaped) and the QR SVG produced by the `qrcode` library from our own URL.
      Announcement markdown renders a safe subset with no raw HTML.

### Secrets

- [x] Secret scan of `src`, `convex`, `scripts`, `docs` and `e2e`: no real
      secrets (all hits were field names). Git history has no OpenRouter keys or
      private keys.
- [x] The client only reads `NEXT_PUBLIC_CONVEX_URL`, `NEXT_PUBLIC_SITE_URL` and
      `NEXT_PUBLIC_VAPID_PUBLIC_KEY`. OpenRouter, VAPID private key, Google secret
      and JWT keys live only in Convex env vars.

### Uploads

- [x] Announcement images: super user only, ≤ 2 MB, image types only, SVG
      refused (it can carry script).
- [x] Highlight photos: only the two players who kept the highlight can add
      one; the phone shrinks it to 1600 px and re-encodes it as JPEG (which
      drops EXIF, including GPS); the server allows JPEG, PNG and WebP up to
      3 MB and deletes anything else. Photos are deleted with the highlight
      once neither player keeps it, and with the account. Storage URLs are
      long and unguessable but not signed, so anyone given the link can open it.

### Dependencies and build

- [x] `pnpm-lock.yaml` committed; CI installs with `--frozen-lockfile`.
- [x] `pnpm audit --prod` clean; CI fails on high or critical.

## Owner tasks before launch

- [ ] Turn on 2-step verification (passkey or security key) for the GitHub,
      Vercel, Convex, Google Cloud and OpenRouter accounts.
- [ ] Set the OpenRouter key's own spend limit to $5 as a second stop.
- [ ] Use separate Convex deployments (and keys) for dev and production.
- [ ] Check the Google OAuth consent screen shows OddPair and the right domain.
- [ ] After deploying, run securityheaders.com and the SSL Labs test on
      oddpair.vercel.app.

## Re-running the checks

```bash
pnpm audit --prod
pnpm check
pnpm build && pnpm e2e        # smoke specs include headers and axe
curl -sI https://oddpair.vercel.app/ | grep -iE "content-security|strict-transport|x-frame"
```

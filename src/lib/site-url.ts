/**
 * Single source of truth for the public site URL.
 *
 * Every absolute link (invite links, QR codes, Open Graph images, sitemap,
 * OAuth redirects) must be built with these helpers, never with a hard-coded
 * domain. Switching to a custom domain is then just a change to
 * `NEXT_PUBLIC_SITE_URL` (plus the Google OAuth redirect settings).
 */

const LOCAL_FALLBACK = "http://localhost:3000";

function parseSiteUrl(raw: string | undefined): URL {
  const value = raw?.trim() || LOCAL_FALLBACK;

  let url: URL;
  try {
    url = new URL(value);
  } catch (error) {
    throw new Error(`NEXT_PUBLIC_SITE_URL is not a valid URL: "${value}"`, {
      cause: error,
    });
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`NEXT_PUBLIC_SITE_URL must use http or https: "${value}"`);
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error(
      `NEXT_PUBLIC_SITE_URL must be an origin without a path, query or hash: "${value}"`
    );
  }

  return url;
}

/** The site origin, e.g. `https://oddpair.vercel.app` (no trailing slash). */
export function getSiteUrl(
  raw: string | undefined = process.env.NEXT_PUBLIC_SITE_URL
): URL {
  return parseSiteUrl(raw);
}

const LEADING_SEPARATORS = /^[/\\]+/u;

/** Absolute URL for a path on this site, e.g. `absoluteUrl("/play")`. */
export function absoluteUrl(
  path = "/",
  raw: string | undefined = process.env.NEXT_PUBLIC_SITE_URL
): string {
  // Collapse leading slashes/backslashes so "//evil.example" stays a path.
  const normalised = `/${path.replace(LEADING_SEPARATORS, "")}`;
  const site = getSiteUrl(raw);
  const url = new URL(normalised, site);
  if (url.origin !== site.origin) {
    throw new Error(`Path resolves outside the site: ${path}`);
  }
  return url.toString();
}

const INVITE_CODE = /^[A-HJ-NP-Z2-9]{6}$/u;

/** Public join link for a game invite code, e.g. `https://…/j/K7Q2XM`. */
export function inviteUrl(
  code: string,
  raw: string | undefined = process.env.NEXT_PUBLIC_SITE_URL
): string {
  const normalised = code.replace(/[\s·-]/gu, "").toUpperCase();
  if (!INVITE_CODE.test(normalised)) {
    throw new Error(`Invalid invite code: "${code}"`);
  }
  return absoluteUrl(`/j/${normalised}`, raw);
}

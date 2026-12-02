import localFont from "next/font/local";

/** Heavy display face for logos, scores and big headings. */
export const bowlby = localFont({
  src: "./fonts/BowlbyOne-Regular.woff2",
  weight: "400",
  variable: "--font-bowlby",
  display: "swap",
});

/** Extended face for screen titles and buttons. */
export const unbounded = localFont({
  src: "./fonts/Unbounded-Variable.woff2",
  weight: "200 900",
  variable: "--font-unbounded",
  display: "swap",
});

/** Body and UI text. */
export const outfit = localFont({
  src: "./fonts/Outfit-Variable.woff2",
  weight: "100 900",
  variable: "--font-outfit",
  display: "swap",
});

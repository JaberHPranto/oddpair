import type { CSSProperties, ReactNode } from "react";
import type { AccessoryId, PatternId } from "./looks";

const HEART =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20'%3E%3Cpath d='M10 16s-6-3.6-6-8a3.2 3.2 0 0 1 6-1.6A3.2 3.2 0 0 1 16 8c0 4.4-6 8-6 8z' fill='white' fill-opacity='.45'/%3E%3C/svg%3E\")";
const CONFETTI =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Crect x='3' y='4' width='5' height='2' fill='%23ff5a5f' transform='rotate(30 5 5)'/%3E%3Crect x='14' y='15' width='5' height='2' fill='%235b8def' transform='rotate(-25 16 16)'/%3E%3Ccircle cx='18' cy='6' r='1.6' fill='%23ffcf3f'/%3E%3Ccircle cx='6' cy='18' r='1.6' fill='%232ec4a6'/%3E%3C/svg%3E\")";

/** Background layers for each pattern, drawn over the character's colour. */
export const PATTERN_STYLE: Record<PatternId, CSSProperties> = {
  plain: {},
  dots: {
    backgroundImage:
      "radial-gradient(circle, rgb(255 255 255 / 0.5) 22%, transparent 24%)",
    backgroundSize: "22% 22%",
  },
  stripes: {
    backgroundImage:
      "repeating-linear-gradient(45deg, rgb(255 255 255 / 0.4) 0 12%, transparent 12% 24%)",
  },
  checker: {
    backgroundImage:
      "conic-gradient(rgb(0 0 0 / 0.12) 25%, transparent 0 50%, rgb(0 0 0 / 0.12) 0 75%, transparent 0)",
    backgroundSize: "33.4% 33.4%",
  },
  hearts: { backgroundImage: HEART, backgroundSize: "34% 34%" },
  sunburst: {
    backgroundImage:
      "repeating-conic-gradient(rgb(255 255 255 / 0.4) 0 15deg, transparent 15deg 30deg)",
  },
  confetti: { backgroundImage: CONFETTI, backgroundSize: "40% 40%" },
};

const INK = "#1d1b2e";
const STROKE = {
  stroke: INK,
  strokeWidth: 2.5,
  strokeLinejoin: "round",
} as const;

/** Original accessory drawings, 32×32, thick ink outline. */
const ACCESSORY_ART: Record<Exclude<AccessoryId, "none">, ReactNode> = {
  bow: (
    <>
      <path {...STROKE} d="M16 16 5 9v14l11-7Z" fill="#ff5a5f" />
      <path {...STROKE} d="m16 16 11-7v14l-11-7Z" fill="#ff5a5f" />
      <circle {...STROKE} cx="16" cy="16" fill="#ff8fa3" r="3.5" />
    </>
  ),
  flower: (
    <>
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse
          {...STROKE}
          cx="16"
          cy="8.5"
          fill="#ffffff"
          key={angle}
          rx="4.5"
          ry="6"
          transform={`rotate(${angle} 16 16)`}
        />
      ))}
      <circle {...STROKE} cx="16" cy="16" fill="#ffcf3f" r="4.5" />
    </>
  ),
  shades: (
    <>
      <path {...STROKE} d="M3 12h26" fill="none" />
      <path
        {...STROKE}
        d="M4 12h10l-1 7a3 3 0 0 1-3 2H7a3 3 0 0 1-3-3Z"
        fill={INK}
      />
      <path
        {...STROKE}
        d="M18 12h10v6a3 3 0 0 1-3 3h-3a3 3 0 0 1-3-2Z"
        fill={INK}
      />
      <path
        d="M7 14.5h3M21 14.5h3"
        stroke="#ffffff"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
    </>
  ),
  party: (
    <>
      <path {...STROKE} d="M16 3 7 28h18L16 3Z" fill="#5b8def" />
      <path d="M11 17h10M9 23h14" stroke="#ffcf3f" strokeWidth="3" />
      <circle {...STROKE} cx="16" cy="3.5" fill="#ff5a5f" r="2.5" />
    </>
  ),
  crown: (
    <path {...STROKE} d="m4 24-1-14 7 5 6-9 6 9 7-5-1 14H4Z" fill="#ffcf3f" />
  ),
  star: (
    <path
      {...STROKE}
      d="m16 3 3.9 8 8.6 1.1-6.3 6 1.6 8.6L16 22.6 8.2 26.7l1.6-8.6-6.3-6 8.6-1.1L16 3Z"
      fill="#ffcf3f"
    />
  ),
};

export function AccessoryArt({ id, size }: { id: AccessoryId; size: number }) {
  if (id === "none") {
    return null;
  }
  return (
    <svg aria-hidden="true" height={size} viewBox="0 0 32 32" width={size}>
      {ACCESSORY_ART[id]}
    </svg>
  );
}

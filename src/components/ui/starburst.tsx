import { cn } from "@/lib/cn";

/** 12-point comic starburst outline (viewBox 0 0 100 100). */
const POINTS =
  "98,50 84.8,59.3 91.6,74 75.5,75.5 74,91.6 59.3,84.8 50,98 40.7,84.8 26,91.6 24.5,75.5 8.4,74 15.2,59.3 2,50 15.2,40.7 8.4,26 24.5,24.5 26,8.4 40.7,15.2 50,2 59.3,15.2 74,8.4 75.5,24.5 91.6,26 84.8,40.7";

const FILL = {
  sun: "fill-sun",
  sky: "fill-sky",
  bubblegum: "fill-bubblegum",
  coral: "fill-coral",
  mint: "fill-mint",
} as const;

interface StarburstProps {
  className?: string;
  /** One or two short lines, e.g. ["YOUR", "TURN!"]. */
  lines: [string] | [string, string];
  size?: number;
  tone?: keyof typeof FILL;
}

export function Starburst({
  lines,
  tone = "sun",
  size = 84,
  className,
}: StarburstProps) {
  const [first, second] = lines;
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none", className)}
      height={size}
      viewBox="0 0 100 100"
      width={size}
    >
      <polygon
        className={cn("stroke-ink", FILL[tone])}
        points={POINTS}
        strokeLinejoin="round"
        strokeWidth={3.5}
      />
      <text
        className="fill-ink font-display"
        fontSize={second ? 15 : 22}
        textAnchor="middle"
        x={50}
        y={second ? 47 : 58}
      >
        {first}
      </text>
      {second ? (
        <text
          className="fill-ink font-display"
          fontSize={15}
          textAnchor="middle"
          x={50}
          y={64}
        >
          {second}
        </text>
      ) : null}
    </svg>
  );
}

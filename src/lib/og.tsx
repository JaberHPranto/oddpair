import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/** Link-preview images (Open Graph). 1200×630, the size every app expects. */
export const OG_SIZE = { width: 1200, height: 630 };

type Art = "duo-faceoff" | "duo-highfive" | "duo-celebrate" | "banner-highfive";

const ASSETS = join(process.cwd(), "src/app/og-assets");

async function dataUri(file: string) {
  const bytes = await readFile(join(ASSETS, file));
  return `data:image/png;base64,${bytes.toString("base64")}`;
}

async function fonts() {
  const [display, heavy, body] = await Promise.all([
    readFile(join(ASSETS, "bowlby-one.woff")),
    readFile(join(ASSETS, "outfit-800.woff")),
    readFile(join(ASSETS, "outfit-600.woff")),
  ]);
  return [
    {
      name: "Bowlby",
      data: display,
      weight: 400 as const,
      style: "normal" as const,
    },
    {
      name: "Outfit",
      data: heavy,
      weight: 800 as const,
      style: "normal" as const,
    },
    {
      name: "Outfit",
      data: body,
      weight: 600 as const,
      style: "normal" as const,
    },
  ];
}

/** The OddPair card: cream background, ink border, big title, art on the right. */
export async function ogCard({
  kicker,
  title,
  subtitle,
  art = "duo-faceoff",
  tone = "#ffd23f",
}: {
  kicker: string;
  title: string;
  subtitle?: string;
  art?: Art;
  tone?: string;
}) {
  const [artUri, logoUri, fontList] = await Promise.all([
    dataUri(`${art}.png`),
    dataUri("logo-pill.png"),
    fonts(),
  ]);
  const titleSize = title.length > 22 ? 58 : 76;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: "#fff1da",
        padding: 40,
        fontFamily: "Outfit",
        color: "#1e1e24",
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          border: "8px solid #1e1e24",
          borderRadius: 48,
          background: tone,
          boxShadow: "14px 14px 0 #1e1e24",
          padding: "48px 56px",
          alignItems: "center",
          gap: 32,
        }}
      >
        <div
          style={{ display: "flex", flexDirection: "column", flex: 1, gap: 18 }}
        >
          {/* biome-ignore lint/performance/noImgElement: next/og renders plain img tags */}
          <img
            alt=""
            height={64}
            src={logoUri}
            style={{ objectFit: "contain", alignSelf: "flex-start" }}
            width={200}
          />
          <div style={{ fontSize: 34, fontWeight: 800 }}>{kicker}</div>
          <div
            style={{
              fontFamily: "Bowlby",
              fontSize: titleSize,
              lineHeight: 1.02,
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div style={{ fontSize: 30, fontWeight: 600 }}>{subtitle}</div>
          ) : null}
        </div>
        {/* biome-ignore lint/performance/noImgElement: next/og renders plain img tags */}
        <img
          alt=""
          height={330}
          src={artUri}
          style={{ objectFit: "contain" }}
          width={420}
        />
      </div>
    </div>,
    { ...OG_SIZE, fonts: fontList }
  );
}

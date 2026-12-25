import { OG_SIZE, ogCard } from "@/lib/og";

export const alt =
  "OddPair: two-player games for you and your favourite person";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    kicker: "Two-player games",
    title: "Play together, wherever you are",
    subtitle: "Invite with a link, code or QR. Free.",
    art: "banner-highfive",
  });
}

"use client";

import { useMutation } from "convex/react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sticker } from "@/components/ui/sticker";
import { formatInviteCode } from "@/features/invites/code";
import { inviteUrl } from "@/lib/site-url";
import { api } from "../../../../../convex/_generated/api";
import type { Id } from "../../../../../convex/_generated/dataModel";
import { getGame, MODE_LABELS } from "../../catalog";
import type { SessionView } from "./types";

function useQrSvg(text: string) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    QRCode.toString(text, {
      type: "svg",
      margin: 1,
      color: { dark: "#1e1e24", light: "#ffffff" },
    })
      .then((markup) => live && setSvg(markup))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [text]);
  return svg;
}

function useCountdown(until: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!until) {
    return null;
  }
  const left = Math.max(0, until - now);
  const hours = Math.floor(left / 3_600_000);
  const minutes = Math.floor((left % 3_600_000) / 60_000);
  const seconds = Math.floor((left % 60_000) / 1000);
  return hours > 0
    ? `${hours}h ${String(minutes).padStart(2, "0")}m`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Host waiting for someone: code, link, QR and share. */
export function HostLobby({ view }: { view: SessionView }) {
  const router = useRouter();
  const cancel = useMutation(api.sessions.cancel);
  const code = view.inviteCode ?? "";
  const link = code ? inviteUrl(code) : "";
  const qr = useQrSvg(link || "about:blank");
  const left = useCountdown(view.inviteExpiresAt);
  const [copied, setCopied] = useState(false);
  const game = getGame(view.gameId);
  const challenged = view.inviteKind === "challenge";

  const share = useCallback(async () => {
    const text = `Play ${game.name} with me on OddPair`;
    if (navigator.share) {
      await navigator
        .share({ title: "OddPair", text, url: link })
        .catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(link).catch(() => undefined);
    setCopied(true);
  }, [game.name, link]);

  const onCancel = useCallback(async () => {
    await cancel({ sessionId: view.id as Id<"sessions"> });
    router.replace("/play" as Route);
  }, [cancel, router, view.id]);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-[30px] leading-none">
        {challenged ? "Challenge sent" : "Invite a player"}
      </h1>
      <p className="text-ink-soft font-semibold">
        {game.name} · {MODE_LABELS[view.mode].title} ·{" "}
        {view.bestOf === 1 ? "1 round" : `best of ${view.bestOf}`}
      </p>

      {challenged ? null : (
        <Card
          className="flex flex-col items-center gap-3 p-5 text-center"
          tone="sun"
        >
          <span className="text-xs font-extrabold tracking-[0.15em]">
            GAME CODE
          </span>
          <span className="font-display text-[44px] leading-none tracking-wider">
            <span aria-hidden="true">{formatInviteCode(code)}</span>
            <span className="sr-only">{code.split("").join(" ")}</span>
          </span>
          {qr ? (
            <span
              aria-label="QR code for the invite link"
              className="border-ink size-44 overflow-hidden rounded-2xl border-3 bg-white"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG generated locally by the qrcode library from our own URL
              dangerouslySetInnerHTML={{ __html: qr }}
              role="img"
            />
          ) : (
            <span className="size-44" />
          )}
          <span className="max-w-full truncate text-sm font-bold">
            {link.replace("https://", "")}
          </span>
          <Button block onClick={share} raised size="lg" tone="ink">
            {copied ? "Link copied!" : "Share link"}
          </Button>
        </Card>
      )}

      <Card className="flex items-center gap-3 p-3" shadow="sm" tone="white">
        <Sticker decorative name="duo-loading" size={64} />
        <span className="flex flex-col">
          <span className="font-heading font-extrabold">
            {challenged
              ? "Challenge sent! Waiting for them…"
              : "Waiting for a player…"}
          </span>
          {left ? (
            <span className="text-ink-muted text-sm font-bold">
              Expires in {left}
            </span>
          ) : null}
        </span>
      </Card>

      <Button onClick={onCancel} tone="paper">
        Cancel game
      </Button>
    </div>
  );
}

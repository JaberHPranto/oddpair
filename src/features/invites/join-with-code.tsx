"use client";

import { useQuery } from "convex/react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { hasBackend } from "@/components/providers/convex-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { api } from "../../../convex/_generated/api";
import {
  filterInviteInput,
  INVITE_CODE_LENGTH,
  normaliseInviteCode,
} from "./code";

const STATUS_TEXT: Record<string, string> = {
  "not-found": "We couldn't find that code",
  expired: "That code has expired",
  full: "That game is already full",
  cancelled: "That game was called off",
  "not-for-you": "That challenge is for someone else",
  "own-invite": "That's your own game",
};

interface Detector {
  detect: (source: ImageBitmapSource) => Promise<{ rawValue: string }[]>;
}
type DetectorConstructor = new (options: { formats: string[] }) => Detector;

function getDetector(): DetectorConstructor | null {
  const candidate = (globalThis as { BarcodeDetector?: DetectorConstructor })
    .BarcodeDetector;
  return candidate ?? null;
}

const CODE_IN_URL = /\/j\/(?<code>[A-Za-z0-9]{6})/u;

/** Camera QR scanning where the browser supports BarcodeDetector (Android Chrome). */
function QrScanner({
  onCode,
  onClose,
}: {
  onCode: (code: string) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const Detector = getDetector();
    if (!Detector) {
      return;
    }
    const detector = new Detector({ formats: ["qr_code"] });
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    const scan = async () => {
      if (!video.current) {
        return;
      }
      const found = await detector.detect(video.current).catch(() => []);
      const code = found[0]?.rawValue.match(CODE_IN_URL)?.groups?.code;
      if (code) {
        onCode(code);
      }
    };
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
      } catch {
        onClose();
        return;
      }
      if (video.current) {
        video.current.srcObject = stream;
        await video.current.play().catch(() => undefined);
      }
      timer = setInterval(scan, 400);
    };
    start();
    return () => {
      if (timer) {
        clearInterval(timer);
      }
      for (const track of stream?.getTracks() ?? []) {
        track.stop();
      }
    };
  }, [onClose, onCode]);

  return (
    <div className="flex flex-col gap-2">
      <video
        className="border-ink aspect-square w-full rounded-[20px] border-3 object-cover"
        muted
        playsInline
        ref={video}
      />
      <Button onClick={onClose} tone="paper">
        Stop scanning
      </Button>
    </div>
  );
}

function CodeStatus({ code }: { code: string }) {
  const info = useQuery(api.invites.lookup, { code });
  if (info === undefined) {
    return <span className="text-ink-muted">Checking…</span>;
  }
  if (info.status === "open" || info.status === "joined") {
    return <span className="text-mint-text font-extrabold">Found it!</span>;
  }
  return (
    <span className="text-coral-text font-extrabold">
      {STATUS_TEXT[info.status] ?? "Can't join"}
    </span>
  );
}

/** Six boxes (no O/0, I/1), paste and QR scan. Hands off to `/j/<code>`. */
export function JoinWithCode() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [scanning, setScanning] = useState(false);
  const [canScan, setCanScan] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const code = normaliseInviteCode(value);

  useEffect(() => {
    setCanScan(Boolean(getDetector()) && Boolean(navigator.mediaDevices));
    input.current?.focus();
  }, []);

  const onChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setValue(filterInviteInput(event.target.value));
  }, []);
  const paste = useCallback(async () => {
    const text = await navigator.clipboard.readText().catch(() => "");
    const fromUrl = text.match(CODE_IN_URL)?.groups?.code;
    setValue(filterInviteInput(fromUrl ?? text));
  }, []);
  const go = useCallback(
    (raw: string) => {
      const found = normaliseInviteCode(raw);
      if (found) {
        router.push(`/j/${found}` as Route);
      }
    },
    [router]
  );
  const submit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      go(value);
    },
    [go, value]
  );
  const startScan = useCallback(() => setScanning(true), []);
  const stopScan = useCallback(() => setScanning(false), []);
  const focusInput = useCallback(() => input.current?.focus(), []);
  const missing = INVITE_CODE_LENGTH - value.length;

  return (
    <form className="flex flex-col gap-5" onSubmit={submit}>
      <header className="flex items-center gap-3">
        <Link
          aria-label="Back"
          className="font-heading -ml-2 flex size-11 items-center justify-center text-2xl font-extrabold"
          href={"/play" as Route}
        >
          ←
        </Link>
        <div>
          <h1 className="font-display text-[30px] leading-none">
            Join with code
          </h1>
          <p className="text-ink-soft font-semibold">
            Enter the 6-character game code
          </p>
        </div>
      </header>

      <label className="relative block">
        <span className="sr-only">Game code</span>
        <input
          aria-describedby="code-hint"
          autoCapitalize="characters"
          autoComplete="one-time-code"
          autoCorrect="off"
          className="absolute inset-0 opacity-0"
          inputMode="text"
          maxLength={12}
          onChange={onChange}
          ref={input}
          spellCheck={false}
          value={value}
        />
        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-1.5"
          onClick={focusInput}
        >
          {Array.from({ length: INVITE_CODE_LENGTH }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed six slots
            <span className="contents" key={index}>
              {index === 3 ? (
                <span className="font-display text-2xl">·</span>
              ) : null}
              <span
                className={cn(
                  "border-ink font-display flex h-14 w-12 items-center justify-center rounded-xl border-3 bg-white text-2xl",
                  index === value.length && "ring-sky ring-3"
                )}
              >
                {value.charAt(index)}
              </span>
            </span>
          ))}
        </div>
      </label>

      <div className="flex gap-2">
        <Button className="flex-1" onClick={paste} tone="paper">
          Paste
        </Button>
        {canScan ? (
          <Button className="flex-1" onClick={startScan} tone="paper">
            Scan QR
          </Button>
        ) : null}
      </div>
      {scanning ? <QrScanner onClose={stopScan} onCode={go} /> : null}

      <p className="text-sm font-semibold" id="code-hint">
        {code && hasBackend ? <CodeStatus code={code} /> : null}
        {code
          ? null
          : "Ask your friend for the code on their invite screen. Codes never use O, 0, I or 1."}
      </p>

      <Button
        block
        disabled={!code}
        raised
        size="lg"
        tone="coral"
        type="submit"
      >
        {code
          ? "Join game"
          : `Type ${missing} more character${missing === 1 ? "" : "s"}`}
      </Button>
    </form>
  );
}

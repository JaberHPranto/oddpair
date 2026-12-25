"use client";

import { SerwistProvider, useSerwist } from "@serwist/turbopack/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";

/** Never interrupt a game: updates and reloads wait for these routes to end. */
function inGame(pathname: string) {
  return pathname.startsWith("/game/") || pathname.startsWith("/local/");
}

function UpdateBanner() {
  const { serwist } = useSerwist();
  const pathname = usePathname();
  const [waiting, setWaiting] = useState(false);
  // Only reload when this tab tapped "refresh". The first install also fires
  // "controlling" (clientsClaim), and so does an update another tab
  // accepted; reloading then could land in the middle of a game.
  const requested = useRef<boolean>(false);

  useEffect(() => {
    if (!serwist) {
      return;
    }
    const onWaiting = () => setWaiting(true);
    const onControlling = () => {
      if (requested.current) {
        window.location.reload();
      }
    };
    serwist.addEventListener("waiting", onWaiting);
    serwist.addEventListener("controlling", onControlling);
    return () => {
      serwist.removeEventListener("waiting", onWaiting);
      serwist.removeEventListener("controlling", onControlling);
    };
  }, [serwist]);

  const refresh = useCallback(() => {
    requested.current = true;
    serwist?.messageSkipWaiting();
  }, [serwist]);
  if (!waiting || inGame(pathname)) {
    return null;
  }
  return (
    <div
      className="fixed inset-x-0 top-3 z-50 flex justify-center px-4"
      role="status"
    >
      <button
        className="border-ink bg-sun shadow-hard font-heading rounded-full border-3 px-5 py-2.5 font-extrabold"
        onClick={refresh}
        type="button"
      >
        ✨ New version, tap to refresh
      </button>
    </div>
  );
}

function OfflineBanner() {
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  if (!offline) {
    return null;
  }
  return (
    <div
      className="bg-ink fixed inset-x-0 top-0 z-50 flex justify-center gap-2 px-4 py-2 text-sm font-bold text-white"
      role="status"
    >
      You're offline.
      <Link className="underline" href="/offline">
        Play on one phone
      </Link>
    </div>
  );
}

/** Logo splash for a moment when the installed app opens. */
function Splash() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!standalone || sessionStorage.getItem("oddpair:splashed")) {
      return;
    }
    sessionStorage.setItem("oddpair:splashed", "1");
    setShow(true);
    const timer = setTimeout(() => setShow(false), 900);
    return () => clearTimeout(timer);
  }, []);
  if (!show) {
    return null;
  }
  return (
    <div
      aria-hidden="true"
      className="bg-paper fixed inset-0 z-[60] flex items-center justify-center"
    >
      <Image
        alt=""
        className="h-auto w-64"
        height={310}
        priority
        src="/art/logo-big.webp"
        width={745}
      />
    </div>
  );
}

/**
 * Registers the service worker (production only) and shows the update,
 * offline and splash layers on every page.
 */
export function PwaShell({ children }: { children: ReactNode }) {
  return (
    <SerwistProvider
      disable={process.env.NODE_ENV !== "production"}
      reloadOnOnline={false}
      swUrl="/serwist/sw.js"
    >
      <Splash />
      <OfflineBanner />
      {/* Reads the URL, which dynamic routes only know at request time. */}
      <Suspense>
        <UpdateBanner />
      </Suspense>
      {children}
    </SerwistProvider>
  );
}

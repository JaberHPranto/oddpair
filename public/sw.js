/* Minimal service worker until the PWA milestone: push only. */
importScripts("/push-sw.js");
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
);

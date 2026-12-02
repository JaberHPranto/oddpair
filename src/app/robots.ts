import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      // App and admin routes are crawlable on purpose: they carry
      // `noindex`, which crawlers can only see if they may fetch the page.
      allow: "/",
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}

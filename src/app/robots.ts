import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/sign-in",
        "/welcome",
        "/play",
        "/games",
        "/ranks",
        "/profile",
        "/admin",
      ],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}

import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://shanubuildfolio.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Admin console and the API proxy are not content. Note: robots.txt is
      // not an access control — admin routes are also auth-protected and the
      // console layout emits noindex/nofollow.
      disallow: ["/console", "/api-proxy"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

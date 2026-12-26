import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/organizer", "/api"],
    },
    sitemap: "https://reserviabd.com/sitemap.xml",
  };
}

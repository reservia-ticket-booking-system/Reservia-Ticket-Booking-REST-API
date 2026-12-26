import type { MetadataRoute } from "next";

const site = "https://reserviabd.com";
const pages = [
  "/",
  "/events",
  "/about",
  "/faq",
  "/contact",
  "/terms",
  "/refund",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((page) => ({ url: site + page }));
}

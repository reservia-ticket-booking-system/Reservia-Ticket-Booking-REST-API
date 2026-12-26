import type { MetadataRoute } from "next";
import { brandOrange, lightPage } from "@/styles/colors";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Reservia",
    short_name: "Reservia",
    description:
      "Pick a seat, pay with bKash and carry the ticket on your phone.",
    lang: "en",
    start_url: "/",
    display: "standalone",
    background_color: lightPage,
    theme_color: brandOrange,
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
      {
        src: "/icon/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

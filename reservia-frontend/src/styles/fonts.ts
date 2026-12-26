import {
  Bricolage_Grotesque,
  Inter,
  JetBrains_Mono,
  Noto_Sans_Bengali,
} from "next/font/google";
import localFont from "next/font/local";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  preload: false,
});

const bengali = Noto_Sans_Bengali({
  variable: "--font-bengali",
  subsets: ["bengali"],
  preload: false,
});

const taka = localFont({
  variable: "--font-taka",
  src: "./taka.woff2",
  weight: "100 900",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+09F3" }],
});

export const fontVariables = [bricolage, inter, jetbrains, taka, bengali]
  .map((font) => font.variable)
  .join(" ");

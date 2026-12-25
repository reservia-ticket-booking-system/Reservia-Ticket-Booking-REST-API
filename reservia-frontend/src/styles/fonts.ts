import {
  Bricolage_Grotesque,
  Inter,
  JetBrains_Mono,
  Noto_Sans_Bengali,
} from "next/font/google";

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

export const fontVariables = `${bricolage.variable} ${inter.variable} ${jetbrains.variable} ${bengali.variable}`;

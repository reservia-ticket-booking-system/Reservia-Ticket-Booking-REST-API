import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { ChatArea } from "@/components/chat/chat-area";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { OfflineNotice } from "@/components/states/offline-notice";
import { darkPage, lightPage } from "@/styles/colors";
import { fontVariables } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3001"),
  title: { default: "Reservia", template: "%s | Reservia" },
  description:
    "Pick a seat, pay online or with bKash and carry the ticket on your phone.",
  applicationName: "Reservia",
  appleWebApp: { title: "Reservia" },
  openGraph: { siteName: "Reservia", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: lightPage },
    { media: "(prefers-color-scheme: dark)", color: darkPage },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          {children}
          <Suspense>
            <ChatArea />
          </Suspense>
          <OfflineNotice />
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { OfflineNotice } from "@/components/states/offline-notice";
import { fontVariables } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Reservia", template: "%s | Reservia" },
  description: "Pick a seat, pay with bKash and carry the ticket on your phone.",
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
          <OfflineNotice />
        </ThemeProvider>
      </body>
    </html>
  );
}

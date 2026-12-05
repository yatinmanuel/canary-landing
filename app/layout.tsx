import type { Metadata, Viewport } from "next";
import React from "react";
import { preload } from "react-dom";

import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import BasicHeader from "@/components/basic/header";
import Footer from "@/components/footer";
import { Analytics } from "@/components/analytics/posthog";
import { WaitlistProvider } from "@/components/waitlist/waitlist";
import { pageMetadata, site } from "@/lib/site";

export const metadata: Metadata = {
  ...pageMetadata({}),
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s | ${site.name}` },
  applicationName: site.name,
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  // Pink is what Discord, Slack and iMessage use to tint the link card.
  themeColor: site.color,
  colorScheme: "dark light",
};

export default function RootLayout({
  children,
}: { children: React.ReactNode }) {
  // The two cuts nearly every line of text uses (body 400, headings 500), so
  // text paints in the real face with no swap shift.
  preload("/fonts/NeueHaasDisplayRoman.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  preload("/fonts/NeueHaasDisplayMedium.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <body className="relative flex min-h-screen flex-col bg-background">
        {/* Dark by default; the header toggle switches to light. */}
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-ghost focus:px-4 focus:py-2 focus:text-[14px] focus:text-white"
          >
            Skip to content
          </a>
          <WaitlistProvider>
          <BasicHeader />
          <main id="main" className="flex-grow">
            {children}
          </main>
          <Footer />
          </WaitlistProvider>
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}

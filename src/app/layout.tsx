import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Figtree, Geist_Mono } from "next/font/google";
import { AppToaster } from "@/components/duo/app-toaster";
import { ServiceWorker } from "@/components/duo/service-worker";
import { TooltipProvider } from "@/components/ui/tooltip";
import { storyFont } from "@/features/landing/fonts";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "DUO", template: "%s · DUO" },
  description: "A private space for two: video calls, chat, watching together and screen sharing, just for the two of you.",
  applicationName: "DUO",
  openGraph: { siteName: "DUO", type: "website", locale: "en" },
  twitter: { card: "summary_large_image" },
  // Private by default; the public pages (landing, sign-up, privacy) opt in to search engines.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#4b1322",
  colorScheme: "dark",
  // Draw under the notch and home bar; layouts pad themselves with env(safe-area-inset-*).
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Every page renders per request: required for the CSP nonce and per-user content.
  await connection();
  return (
    <html lang="en" className={`dark ${storyFont.variable} ${figtree.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <AppToaster />
        <ServiceWorker />
      </body>
    </html>
  );
}

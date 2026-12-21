import type { Metadata, Viewport } from "next";
import { DM_Mono, Geist_Mono, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { NavProgress } from "@/components/shell/NavProgress";
import { THEME_SCRIPT } from "@/components/shell/theme";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import "./globals.css";

const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" });
// The whole product uses the openapp.ai type: Inter for text, DM Mono for labels.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
});

const DESCRIPTION =
  "Find what you can win - competitions, hackathons, grants and earning streams checked against you - and let agents do the work.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Openapp",
  description: DESCRIPTION,
  applicationName: "Openapp",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Openapp",
    title: "Openapp - find what you can win",
    description: DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Openapp",
    description: DESCRIPTION,
  },
  appleWebApp: { title: "Openapp", capable: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "font-sans",
        geistMono.variable,
        inter.variable,
        dmMono.variable,
      )}
    >
      <head>
        {/* Light by default; sets dark before first paint if chosen. */}
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: fixed inline script, no user data */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <NavProgress />
        {children}
      </body>
    </html>
  );
}

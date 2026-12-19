import type { Metadata } from "next";
import { DM_Mono, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
});

export const metadata: Metadata = {
  title: "Openapp",
  description:
    "Brands fund campaigns, verified people post them, agents do the busywork.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={cn("font-sans", inter.variable, dmMono.variable)}
    >
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}

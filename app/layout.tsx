import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const geist = localFont({ src: "../public/brand/geist.woff2", weight: "100 900", variable: "--font-geist" });

export const metadata: Metadata = {
  title: "coldflow.ai",
  description: "Every repair, all the way to the invoice.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={geist.variable}>
      <body>{children}</body>
    </html>
  );
}

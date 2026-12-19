import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Tour } from "@/components/tour/Tour";
import { Sounds } from "@/components/ui/Sounds";
import "./globals.css";

const geist = localFont({ src: "../public/brand/geist.woff2", weight: "100 900", variable: "--font-geist" });

export const metadata: Metadata = {
  metadataBase: new URL("https://coldflow.murte.dev"),
  title: "coldflow.ai",
  description: "Every repair, all the way to the invoice.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#eaf2f6" };

/**
 * Old phones and laptops get the same screens without the costly parts: no live blur behind glass, no drifting light.
 * Decided before the first paint, from what the device says about itself.
 */
const LITE = `try{var n=navigator,d=document.documentElement;if((n.deviceMemory&&n.deviceMemory<=2)||(n.hardwareConcurrency&&n.hardwareConcurrency<=2)||matchMedia("(prefers-reduced-transparency: reduce)").matches||(n.connection&&n.connection.saveData))d.classList.add("lite");if(localStorage.getItem("language")==="fr")d.lang="fr"}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={geist.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: LITE }} />
        {children}
        <Tour />
        <Sounds />
      </body>
    </html>
  );
}

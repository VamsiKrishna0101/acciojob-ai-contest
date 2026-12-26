import "@fontsource-variable/anek-devanagari/wdth.css";
import "@fontsource-variable/anek-latin/wdth.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Genie by Twiggy",
  description: "Tell Genie what you feel like eating. It finds it, checks it is safe for you, and orders it.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}

import "@fontsource/hind/latin-400.css";
import "@fontsource/hind/latin-600.css";
import "@fontsource/hind/latin-ext-400.css";
import "@fontsource/hind/latin-ext-600.css";
import "@fontsource/hind/devanagari-400.css";
import "@fontsource/khand/latin-500.css";
import "@fontsource/khand/latin-600.css";
import "@fontsource/khand/latin-ext-600.css";
import "@fontsource/khand/devanagari-600.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Genie by Twiggy",
  description: "Tell Genie what you feel like eating. It finds it, checks it is safe for you, and orders it.",
};

export const viewport: Viewport = {
  themeColor: "#0e5a3c",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}

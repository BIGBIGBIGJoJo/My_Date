import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HK Date Weekly",
  description: "Weekly real-source date ideas for Hong Kong couples."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-HK">
      <body>{children}</body>
    </html>
  );
}

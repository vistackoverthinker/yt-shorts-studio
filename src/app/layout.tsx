import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShortsForge Studio — Long-Form YouTube to Monetizable Shorts & Reels",
  description:
    "Clip long-form YouTube videos into 9:16 Shorts & Reels with transformative commentary, YPP Reused Content compliance checks, and an automated YouTube Channel Generator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans">
        {children}
      </body>
    </html>
  );
}

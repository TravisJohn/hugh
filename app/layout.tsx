import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { EDITION } from "@/lib/brand/edition";
import PomodoroProvider from "@/components/learn/PomodoroProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const DESCRIPTION =
  "Bola helps accountants learn to build with AI, starting from the work they already know. Free while we build it.";

export const metadata: Metadata = {
  title: `${EDITION.name}: from traditional accounting to modern AI engineer`,
  description: DESCRIPTION,
  openGraph: {
    title:       `${EDITION.name}: from traditional accounting to modern AI engineer`,
    description: DESCRIPTION,
    siteName:    EDITION.name,
  },
  twitter: {
    card:        "summary",
    title:       `${EDITION.name}: from traditional accounting to modern AI engineer`,
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="h-full bg-[#0F172A] font-sans text-slate-100 antialiased">
        <PomodoroProvider>
          {children}
        </PomodoroProvider>
      </body>
    </html>
  );
}

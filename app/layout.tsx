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
  "Bola helps accountants add data and AI skills to the judgement they already have. Say where you are and where you want to be, and choose how to get there.";

export const metadata: Metadata = {
  title: `${EDITION.name}: learn data and AI by conversation`,
  description: DESCRIPTION,
  openGraph: {
    title:       `${EDITION.name}: learn data and AI by conversation`,
    description: DESCRIPTION,
    siteName:    EDITION.name,
  },
  twitter: {
    card:        "summary",
    title:       `${EDITION.name}: learn data and AI by conversation`,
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

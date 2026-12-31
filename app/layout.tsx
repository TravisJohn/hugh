import type { Metadata } from "next";
import { Fredoka, Inter } from "next/font/google";
import "./globals.css";
import { EDITION } from "@/lib/brand/edition";
import PomodoroProvider from "@/components/learn/PomodoroProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Headings only: round and heavy, like the mascot's outline. Body text stays in
// Inter, which keeps small text and numbers easy to read.
const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
});

const DESCRIPTION =
  "A growing set of light learning apps for accountants who want to get comfortable with data and AI. Talk it through with Boa, on source-checked courses, and prove it in your own words.";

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
    <html lang="en" className={`${inter.variable} ${fredoka.variable} h-full`}>
      <body className="h-full bg-[#0F172A] font-sans text-slate-100 antialiased">
        <PomodoroProvider>
          {children}
        </PomodoroProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { EDITION } from "@/lib/brand/edition";
import PomodoroProvider from "@/components/learn/PomodoroProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Headings, and all of the front page: a sturdy newspaper face. Body text inside
// the app stays in Inter, which keeps small text and numbers easy to read.
const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

const DESCRIPTION =
  "Bola helps accountants make the move to data and AI. Tell Boa where you are and where you want to be, and find the way of learning that suits you.";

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
    <html lang="en" className={`${inter.variable} ${schibsted.variable} h-full`}>
      <body className="h-full bg-[#0F172A] font-sans text-slate-100 antialiased">
        <PomodoroProvider>
          {children}
        </PomodoroProvider>
      </body>
    </html>
  );
}

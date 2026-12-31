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

export const metadata: Metadata = {
  title: `${EDITION.name}: learn data and AI by conversation`,
  description: "Bola teaches through conversation like a chatbot, keeps you to a source-checked syllabus the way a course does, and counts something as learned only once you've proven it in your own words.",
  openGraph: {
    title:       `${EDITION.name}: learn data and AI by conversation`,
    description: "For accountants moving into data or adding AI skills. Learn by talking it through, on a source-checked syllabus, and prove it in your own words.",
    siteName:    EDITION.name,
  },
  twitter: {
    card:        "summary",
    title:       `${EDITION.name}: learn data and AI by conversation`,
    description: "For accountants moving into data or adding AI skills. Learn by talking it through, on a source-checked syllabus, and prove it in your own words.",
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

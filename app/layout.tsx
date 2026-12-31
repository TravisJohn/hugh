import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PRODUCT } from "@/lib/brand/edition";
import PomodoroProvider from "@/components/learn/PomodoroProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const TITLE = `${PRODUCT}: a bunch of learning apps`;

const DESCRIPTION =
  "Learning apps for data, code, maths and AI, all in one place. Pick one and have a go.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    title:       TITLE,
    description: DESCRIPTION,
    siteName:    PRODUCT,
  },
  twitter: {
    card:        "summary",
    title:       TITLE,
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

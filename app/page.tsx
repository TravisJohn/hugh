import Wordmark from "@/components/brand/Wordmark";
import { EDITION } from "@/lib/brand/edition";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Mascot from "@/components/brand/Mascot";
import LevelWithYou from "@/components/landing/LevelWithYou";
import MascotChatter from "@/components/landing/MascotChatter";
import WaysToLearn from "@/components/landing/WaysToLearn";

function StartFree() {
  return (
    <Link
      href="/signup"
      className="rounded-2xl bg-sky-500 px-10 py-4 font-display text-lg font-semibold text-white shadow-lg shadow-sky-500/20 transition-all hover:bg-sky-400 hover:shadow-sky-400/30"
    >
      Start free
    </Link>
  );
}

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/home");

  return (
    <div className="min-h-screen bg-[#0A0F1E] text-slate-100">

      {/* ── Breathing background orbs — fixed so they persist while scrolling ── */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="animate-breathe absolute top-0 left-0 h-[600px] w-[600px] -translate-x-1/3 -translate-y-1/3 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="animate-breathe-delayed absolute bottom-0 right-0 h-[700px] w-[700px] translate-x-1/3 translate-y-1/3 rounded-full bg-violet-500/12 blur-3xl" />
        <div className="animate-breathe-slow absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[500px] rounded-full bg-sky-400/8 blur-3xl" />
      </div>

      {/* ── Nav ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-[#0A0F1E]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Wordmark edition className="whitespace-nowrap text-base sm:text-xl" />
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-slate-700 px-3 py-2 sm:px-4 text-sm text-slate-300 transition-all hover:border-slate-500 hover:bg-slate-800/60 hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-lg bg-sky-500 px-3 py-2 sm:px-4 text-sm font-semibold text-white transition-all hover:bg-sky-400"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative pb-16 pt-8">
        <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 text-center">
          <p className="rounded-full border border-sky-400/40 bg-sky-400/10 px-5 py-2 font-display text-base font-medium text-sky-300">
            Built for {EDITION.audience}
          </p>

          <MascotChatter />

          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight text-slate-100 sm:text-5xl md:text-6xl">
            Your job is changing.{" "}
            <span className="block bg-gradient-to-r from-sky-400 to-violet-400 bg-clip-text text-transparent">
              Let&apos;s learn it together.
            </span>
          </h1>

          <p className="max-w-xl text-lg leading-relaxed text-slate-300">
            Bola is a growing set of light learning apps, all in one place, for
            accountants who want to get comfortable with data and AI.
          </p>

          <StartFree />
        </div>
      </section>

      <LevelWithYou />
      <WaysToLearn />

      {/* ── More on the way: no names or dates (PRD-bola.md) ──────────── */}
      <section className="px-6 pb-24 pt-10">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 rounded-3xl border border-slate-700/60 bg-slate-800/40 px-6 py-12 text-center">
          <Mascot size={190} mood="thinking" />
          <h2 className="font-display text-3xl font-semibold text-white sm:text-4xl">More on the way</h2>
          <p className="max-w-lg text-base leading-relaxed text-slate-300 sm:text-lg">
            Boa is busy with the next app. What&apos;s here now is free, with a
            monthly limit on how much you can use the AI.
          </p>
          <StartFree />
        </div>
      </section>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="border-t border-white/5 py-10">
        <div className="mx-auto max-w-5xl px-6 flex items-center justify-between">
          <span className="font-display text-sm text-slate-600">{EDITION.name}</span>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="text-xs text-slate-600 transition-colors hover:text-slate-400">
              Privacy
            </Link>
            <p className="text-xs text-slate-700">Free for now</p>
          </div>
        </div>
      </footer>

    </div>
  );
}

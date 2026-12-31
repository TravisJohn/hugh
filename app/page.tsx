import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowDown, CreditCard, EyeOff, Route, Trash2, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { EDITION } from "@/lib/brand/edition";
import { BEFORE_YOU_SIGN_UP } from "@/lib/brand/journey";
import BrandMark from "@/components/brand/BrandMark";
import Wordmark from "@/components/brand/Wordmark";
import Journey from "@/components/landing/Journey";

const GRID = "bg-[linear-gradient(to_right,rgba(148,180,230,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,180,230,0.07)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]";
const PRIMARY = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] font-semibold text-white shadow-[0_6px_24px_rgba(37,99,235,0.4)] transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-sky-300";
const NAV_LINK = "flex min-h-11 items-center text-slate-300 transition-colors hover:text-white";

/** Facts, not badges: each one must be true today and match /privacy. */
const FACTS: readonly { icon: LucideIcon; title: string; detail: string }[] = [
  { icon: CreditCard, title: "Free for now",       detail: "No card needed" },
  { icon: EyeOff,     title: "No adverts",         detail: "And no third-party trackers" },
  { icon: Route,      title: "Four ways to learn", detail: "In any order you like" },
  { icon: Trash2,     title: "Leave when you like", detail: "Delete your account any time" },
];

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/home");

  return (
    <div className="min-h-screen bg-[#070C18] text-slate-200">
      <header className="sticky top-0 z-50 border-b border-[#1A2540] bg-[#070C18]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1264px] items-center justify-between px-4 py-3 sm:px-5 md:px-8">
          <div className="flex items-center gap-2.5">
            <span className="max-[374px]:hidden"><BrandMark /></span>
            <Wordmark edition className="whitespace-nowrap text-base max-[420px]:text-sm sm:text-lg" />
          </div>
          <nav aria-label="On this page" className="hidden gap-8 text-sm lg:flex">
            <a href="#journey" className={NAV_LINK}>Your route</a>
            <a href="#before" className={NAV_LINK}>Before you sign up</a>
            <Link href="/privacy" className={NAV_LINK}>Privacy</Link>
          </nav>
          <div className="flex shrink-0 items-center gap-3 text-sm sm:gap-5">
            <Link href="/login" className={NAV_LINK}>Sign in</Link>
            <Link href="/signup" className={`min-h-11 px-3.5 sm:px-5 ${PRIMARY}`}>Sign up</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative px-4 pb-16 pt-14 sm:px-5 md:px-8 md:pt-20">
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${GRID}`} />
          <div className="relative mx-auto max-w-[1200px]">
            <div className="mx-auto max-w-3xl text-center">
              <p className="inline-block rounded-full border border-[#28406B] bg-[#0F1D38] px-4 py-1.5 text-sm font-medium text-sky-300">
                Built for {EDITION.audience.toLowerCase()}
              </p>
              <h1 className="mt-6 text-[clamp(2.25rem,5.2vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white text-balance">
                Your job is changing.{" "}
                <span className="block">Let&apos;s <span className="bg-gradient-to-r from-[#38D0EE] to-[#4C8DFF] bg-clip-text pr-[0.05em] text-transparent">learn it together</span><span className="-ml-[0.05em]">.</span></span>
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-slate-300 text-pretty">
                You have years of judgement that software doesn&apos;t. Bola helps you add
                data and AI skills to it, starting from how you work today.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link href="/signup" className={`min-h-12 px-7 ${PRIMARY}`}>Start free</Link>
                <a href="#journey" className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#35518A] bg-[#0F1D38] px-7 font-semibold text-white transition-colors hover:border-[#5C82C9] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-sky-300">
                  See your route <ArrowDown size={17} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div id="journey" className="mt-14 scroll-mt-24 md:mt-16">
              <h2 className="sr-only">Your route</h2>
              <Journey />
            </div>

            <ul className="mt-8 grid gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
              {FACTS.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex items-center gap-4 rounded-lg border border-[#1E2D4A] bg-[#0C1425] px-4 py-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#12284B] text-[#6CB4FF]"><Icon size={19} aria-hidden="true" /></span>
                  <span>
                    <span className="block font-semibold text-white">{title}</span>
                    <span className="block text-sm text-slate-400">{detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="before" className="border-t border-[#1A2540] bg-[#0A1120] px-5 py-16 md:px-8 md:py-24">
          <div className="mx-auto max-w-[1200px]">
            <h2 id="before" className="scroll-mt-24 text-[clamp(1.9rem,3.4vw,2.75rem)] font-bold leading-tight tracking-[-0.025em] text-white">Before you sign up</h2>
            <dl className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
              {BEFORE_YOU_SIGN_UP.map(({ question, answer }) => (
                <div key={question}>
                  <dt className="text-xl font-semibold tracking-tight text-white">{question}</dt>
                  <dd className="mt-2 max-w-prose text-lg leading-relaxed text-slate-300">{answer}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-12 flex flex-wrap items-center gap-x-7 gap-y-3">
              <Link href="/signup" className={`min-h-12 px-7 ${PRIMARY}`}>Start free</Link>
              <Link href="/privacy" className="flex min-h-11 items-center font-semibold text-sky-300 underline underline-offset-4 hover:text-white">Read our privacy page</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#1A2540] px-5 py-6 text-sm text-slate-400 md:px-8">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between">
          <span>{EDITION.name}</span>
          <Link href="/privacy" className="flex min-h-11 items-center hover:text-white">Privacy</Link>
        </div>
      </footer>
    </div>
  );
}

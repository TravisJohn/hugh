import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EDITION } from "@/lib/brand/edition";
import BrandMark from "@/components/brand/BrandMark";
import Wordmark from "@/components/brand/Wordmark";
import Journey from "@/components/landing/Journey";

const GRID = "bg-[linear-gradient(to_right,rgba(148,180,230,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,180,230,0.07)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]";
const PRIMARY = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] font-semibold text-white shadow-[0_6px_24px_rgba(37,99,235,0.4)] transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-sky-300";
const NAV_LINK = "flex min-h-11 items-center text-slate-300 transition-colors hover:text-white";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/home");

  return (
    <div className="flex min-h-screen flex-col bg-[#070C18] text-slate-200">
      <header className="sticky top-0 z-50 border-b border-[#1A2540] bg-[#070C18]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1264px] items-center justify-between px-4 py-3 sm:px-5 md:px-8">
          <div className="flex items-center gap-2.5">
            <span className="max-[374px]:hidden"><BrandMark /></span>
            <Wordmark edition className="whitespace-nowrap text-base max-[420px]:text-sm sm:text-lg" />
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm sm:gap-5">
            <Link href="/login" className={NAV_LINK}>Sign in</Link>
            <Link href="/signup" className={`min-h-11 px-3.5 sm:px-5 ${PRIMARY}`}>Sign up</Link>
          </div>
        </div>
      </header>

      <main className="relative flex flex-1 flex-col justify-center px-4 py-12 sm:px-5 md:px-8 md:py-9">
        <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${GRID}`} />
        <div className="relative mx-auto w-full max-w-[1000px]">
          <div className="text-center">
            <h1 className="text-[clamp(2.25rem,5.4vw,4rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
              <span className="block text-balance">From traditional accounting</span>{" "}
              <span className="block text-balance">to <span className="bg-gradient-to-r from-[#38D0EE] to-[#4C8DFF] bg-clip-text pr-[0.05em] text-transparent">modern AI engineer</span></span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-slate-300 text-pretty">
              You know the work. Now learn to build the AI that helps do it.
            </p>
            <Link href="/signup" className={`mt-7 min-h-13 px-9 text-lg ${PRIMARY}`}>Start free</Link>
            <p className="mt-3.5 text-slate-400">Free while we build it. No card needed.</p>
          </div>
          <div className="mt-10"><Journey /></div>
        </div>
      </main>

      <footer className="border-t border-[#1A2540] px-5 py-3 text-sm text-slate-400 md:px-8">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between">
          <span>{EDITION.name}</span>
          <Link href="/privacy" className="flex min-h-11 items-center hover:text-white">Privacy</Link>
        </div>
      </footer>
    </div>
  );
}

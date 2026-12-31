import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EDITION } from "@/lib/brand/edition";
import Mascot from "@/components/brand/Mascot";
import Wordmark from "@/components/brand/Wordmark";
import Journey from "@/components/landing/Journey";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/home");

  return (
    <div className="min-h-screen bg-white font-display text-[#16264D]">
      <header className="sticky top-0 z-50 border-b-2 border-[#16264D] bg-white">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between px-5 py-3 md:px-8">
          <Wordmark edition onLight className="whitespace-nowrap text-base sm:text-xl" />
          <div className="flex shrink-0 items-center gap-1 text-sm font-semibold sm:gap-3 sm:text-base">
            <Link href="/login" className="flex min-h-11 items-center px-2 underline-offset-4 hover:underline sm:px-3">Sign in</Link>
            <Link href="/signup" className="flex min-h-11 items-center rounded-lg bg-[#16264D] px-4 text-white transition-colors hover:bg-[#2563C9]">Sign up</Link>
          </div>
        </div>
      </header>

      <main>
        <Journey />

        <section className="bg-[#2563C9] px-5 text-white md:px-8">
          <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-6 pt-14 md:flex-row md:pt-0">
            <div className="text-center md:py-20 md:text-left">
              <h2 className="text-[clamp(2.25rem,4.6vw,4rem)] font-extrabold leading-none tracking-[-0.03em] text-balance">Ready when you are.</h2>
              <p className="mt-4 text-lg sm:text-xl">Free for now, while we build it.</p>
              <Link href="/signup" className="mt-8 inline-flex min-h-14 items-center rounded-xl bg-[#FFCB3D] px-8 text-lg font-bold text-[#16264D] transition-colors hover:bg-white">
                Start free
              </Link>
            </div>
            <Mascot size={320} mood="celebrating" className="-mb-2 h-64 w-64 md:h-80 md:w-80" />
          </div>
        </section>
      </main>

      <footer className="bg-[#16264D] px-5 py-8 text-white md:px-8">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between text-sm">
          <span className="font-semibold">{EDITION.name}</span>
          <Link href="/privacy" className="flex min-h-11 items-center underline-offset-4 hover:underline">Privacy</Link>
        </div>
      </footer>
    </div>
  );
}

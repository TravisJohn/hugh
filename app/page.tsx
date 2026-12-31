import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SIGN_UP_OPEN, SIGN_UP_SOON } from "@/lib/auth/signUp";
import { PRODUCT } from "@/lib/brand/edition";
import Wordmark from "@/components/brand/Wordmark";
import MascotChatter from "@/components/landing/MascotChatter";
import AppShelf from "@/components/shelf/AppShelf";

const GRID = "bg-[linear-gradient(to_right,rgba(148,180,230,0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,180,230,0.07)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:linear-gradient(to_bottom,#000_55%,transparent)]";
const NAV_LINK = "flex min-h-11 items-center text-slate-300 transition-colors hover:text-white";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/home");

  return (
    <div className="min-h-screen bg-[#070C18] text-slate-200">
      <header className="sticky top-0 z-50 border-b border-[#1A2540] bg-[#070C18]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Wordmark className="text-xl" />
          <div className="flex shrink-0 items-center gap-4 text-sm sm:gap-5">
            {!SIGN_UP_OPEN && <span className="text-slate-400">{SIGN_UP_SOON}</span>}
            <Link href="/login" className={NAV_LINK}>Sign in</Link>
            {SIGN_UP_OPEN && (
              <Link
                href="/signup"
                className="flex min-h-11 items-center rounded-lg bg-[#2563EB] px-5 font-semibold text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-sky-300"
              >
                Sign up
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="relative">
        <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[640px] ${GRID}`} />
        <section className="relative mx-auto grid max-w-6xl overflow-x-clip items-center gap-8 px-5 pb-10 pt-8 lg:grid-cols-2 lg:gap-6 lg:pb-12">
          <div className="text-center lg:order-first lg:text-left max-lg:order-last">
            <h1 className="text-balance pb-1 text-[clamp(2.5rem,5.2vw,4rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
              A bunch of <span className="text-sky-400">learning apps</span>
            </h1>
            <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-slate-300 lg:mx-0">
              Pick one and have a go. Most open straight away, no account needed.
            </p>
          </div>
          <div className="flex justify-center lg:justify-end"><MascotChatter /></div>
        </section>

        <section aria-label="The apps" className="relative mx-auto max-w-6xl px-5 pb-20">
          <AppShelf signedIn={false} />
        </section>
      </main>

      <footer className="border-t border-[#1A2540] py-3 text-sm text-slate-400">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5">
          <span>{PRODUCT}, a bunch of learning apps</span>
          <Link href="/privacy" className="flex min-h-11 items-center hover:text-white">Privacy</Link>
        </div>
      </footer>
    </div>
  );
}

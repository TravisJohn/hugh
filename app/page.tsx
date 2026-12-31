import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EDITION } from "@/lib/brand/edition";
import { BEFORE_YOU_SIGN_UP } from "@/lib/brand/journey";
import Wordmark from "@/components/brand/Wordmark";
import Journey from "@/components/landing/Journey";

export default async function LandingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/home");

  return (
    <div className="min-h-screen bg-white font-display text-[#14233F]">
      <header className="sticky top-0 z-50 border-b border-[#CBD4DF] bg-white">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between px-5 py-3 md:px-8">
          <Wordmark edition onLight className="whitespace-nowrap text-base sm:text-xl" />
          <div className="flex shrink-0 items-center gap-1 text-sm font-semibold sm:gap-3 sm:text-base">
            <Link href="/login" className="flex min-h-11 items-center px-2 underline-offset-4 hover:underline sm:px-3">Sign in</Link>
            <Link href="/signup" className="flex min-h-11 items-center rounded-md bg-[#14233F] px-4 text-white transition-colors hover:bg-[#2563C9]">Sign up</Link>
          </div>
        </div>
      </header>

      <main>
        <Journey />

        <section aria-labelledby="before" className="border-t border-[#CBD4DF] bg-[#F6F8F4] px-5 py-16 md:px-8 md:py-24">
          <div className="mx-auto max-w-[1240px]">
            <h2 id="before" className="text-[clamp(2rem,3.6vw,3.25rem)] font-semibold leading-tight tracking-[-0.025em]">Before you sign up</h2>
            <dl className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
              {BEFORE_YOU_SIGN_UP.map(({ question, answer }) => (
                <div key={question}>
                  <dt className="text-xl font-semibold tracking-tight">{question}</dt>
                  <dd className="mt-2 max-w-prose text-lg leading-relaxed text-[#14233F]/80">{answer}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/signup" className="inline-flex min-h-12 items-center rounded-md bg-[#14233F] px-7 text-lg font-semibold text-white transition-colors hover:bg-[#2563C9]">
                Start free
              </Link>
              <Link href="/privacy" className="flex min-h-11 items-center text-base font-semibold underline underline-offset-4 hover:text-[#2563C9]">Read our privacy page</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#14233F] px-5 py-8 text-white md:px-8">
        <div className="mx-auto flex max-w-[1240px] items-center justify-between text-sm">
          <span className="font-semibold">{EDITION.name}</span>
          <Link href="/privacy" className="flex min-h-11 items-center underline-offset-4 hover:underline">Privacy</Link>
        </div>
      </footer>
    </div>
  );
}

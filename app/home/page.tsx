import Link from "next/link";
import { Activity, NotebookPen } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { verifyUserAccess } from "@/lib/supabase/verify-access";
import { readProvisioning } from "@/lib/auth/requireProvisioned";
import { isProvisioned } from "@/lib/auth/provisioning";
import Mascot from "@/components/brand/Mascot";
import Wordmark from "@/components/brand/Wordmark";
import SignOutButton from "@/components/landing/SignOutButton";
import AppShelf from "@/components/shelf/AppShelf";
import HeaderUsage from "@/components/usage/HeaderUsage";

const TOOL = "inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#2A3F66] px-4 text-sm font-medium text-slate-200 transition-colors hover:border-[#4C8DFF] hover:text-white";

/**
 * Where everyone lands after signing in: the same shelf as the front page, plus
 * the two tools that hold their own records. It scrolls, because it is a list
 * that grows with every app (Architecture Rule 4).
 */
export default async function HomePage() {
  const supabase = await createClient();
  const { user } = await verifyUserAccess(supabase);

  // Notes is offered only to accounts that can open it (migration 050).
  const notesEnabled = isProvisioned(await readProvisioning(user.id), "notes");

  return (
    <div className="flex h-dvh flex-col bg-[#070C18] text-slate-200">
      <header className="shrink-0 border-b border-[#1A2540] px-5 py-2.5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Wordmark className="text-xl" />
          <div className="flex items-center gap-3 text-sm sm:gap-5">
            <HeaderUsage />
            <span className="hidden text-slate-400 md:block">{user.email}</span>
            {/* The only route to account deletion, which the privacy page promises. */}
            <Link href="/account" className="text-slate-300 transition-colors hover:text-white">Account</Link>
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-5 pb-16 pt-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <div className="flex items-center gap-4">
              <Mascot size={72} framing="head" mood="hello" />
              <h1 className="text-3xl font-bold tracking-tight text-white">Pick an app</h1>
            </div>
            <nav aria-label="Your tools" className="flex gap-3">
              {notesEnabled && <Link href="/notes" className={TOOL}><NotebookPen size={17} aria-hidden="true" />Notes</Link>}
              <Link href="/monitor" className={TOOL}><Activity size={17} aria-hidden="true" />Monitor</Link>
            </nav>
          </div>
          <AppShelf signedIn />
        </div>
      </main>
    </div>
  );
}

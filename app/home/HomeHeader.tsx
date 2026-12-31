import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Wordmark from "@/components/brand/Wordmark";
import HeaderUsage from "@/components/usage/HeaderUsage";
import SignOutButton from "@/components/landing/SignOutButton";

/** The bar across /home and /home/everything. */
export default function HomeHeader({ email, back = false }: { email: string; back?: boolean }) {
  return (
    <header className="relative flex shrink-0 items-center justify-between border-b border-slate-800 px-3 py-2 sm:px-8 sm:py-3">
      <div className="flex items-center gap-2">
        {back && (
          <Link href="/home" aria-label="Back to your suggestions" className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white">
            <ArrowLeft size={16} />
          </Link>
        )}
        <Wordmark className="text-lg" />
      </div>
      <div className="flex items-center gap-2 text-sm sm:gap-4">
        <HeaderUsage />
        <div className="hidden h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-sm font-semibold text-slate-300 sm:flex">
          {email[0]?.toUpperCase() ?? "?"}
        </div>
        <span className="hidden text-slate-500 sm:block">{email}</span>
        <span className="hidden text-slate-700 sm:block">|</span>
        {/* The only route to account deletion. A learner who cannot find it
            cannot exercise it, which would make the privacy policy that
            describes it untrue. */}
        <Link href="/account" className="text-slate-400 transition-colors hover:text-white">Account</Link>
        <span className="hidden text-slate-700 sm:block">|</span>
        <SignOutButton />
      </div>
    </header>
  );
}

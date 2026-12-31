"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Code2, MessageCircle, Scale } from "lucide-react";
import { pickHref, type Pick, type PickKind, type PickStatus } from "@/lib/meter/shelf";

const KINDS: Record<PickKind, { label: string; Icon: typeof Check; look: string }> = {
  boa:   { label: "Talk to Boa",  Icon: MessageCircle, look: "text-sky-300" },
  case:  { label: "Make the call", Icon: Scale,         look: "text-amber-300" },
  drill: { label: "Type it out",  Icon: Code2,         look: "text-emerald-300" },
};
const STATUS: Record<PickStatus, string> = { tried: "Tried", done: "Done", proved: "Proved" };

interface Props {
  pick:    Pick;
  area:    string;
  status:  PickStatus | null;
  /** The card to prove, when they've saved a session on it. */
  proveId: string | null;
}

export default function PickCard({ pick, area, status, proveId }: Props) {
  const router = useRouter();
  const [proving, setProving] = useState<"idle" | "opening" | "failed">("idle");
  const { label, Icon, look } = KINDS[pick.kind];

  // Proving opens only for a card in the last column, so put it there first.
  async function prove() {
    setProving("opening");
    try {
      const res = await fetch(`/api/tracker/milestones/${proveId}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ column: "done" }),
      });
      if (!res.ok) { setProving("failed"); return; }
      router.push(`/mastery/${proveId}?returnUrl=${encodeURIComponent("/home")}`);
    } catch {
      setProving("failed");
    }
  }

  return (
    <li className="relative flex min-h-24 flex-col gap-1 rounded-2xl border border-slate-700/80 bg-slate-800/50 p-3 transition-colors focus-within:border-sky-400 hover:border-sky-400/60 hover:bg-slate-800/80 sm:min-h-34 sm:p-4">
      <span className={`flex items-center gap-1.5 text-xs font-semibold ${look}`}>
        <Icon size={13} className="shrink-0" /> <span className={`truncate ${status ? "sr-only sm:not-sr-only" : ""}`}>{label}</span>
        {status && (
          <span className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] text-emerald-300">
            <Check size={11} /> {STATUS[status]}
          </span>
        )}
      </span>
      {/* The link covers the card, so the whole thing is the target. No
          prefetch: opening a card is a step the learner takes. */}
      <Link href={pickHref(pick)} prefetch={false} className="font-display text-sm font-semibold leading-snug text-slate-50 outline-none after:absolute after:inset-0 after:rounded-2xl sm:text-lg">
        {pick.title}
      </Link>
      <p className="hidden text-sm leading-snug text-slate-400 sm:block">{pick.blurb}</p>
      {/* Sits where the area line was, so a full shelf of these is no taller.
          Not on phones: proving is spoken, and that screen is desktop-only. */}
      {proveId ? (
        <button
          type="button"
          onClick={() => void prove()}
          disabled={proving === "opening"}
          className="relative z-10 -my-1 mt-auto hidden self-start py-1 text-left text-xs font-semibold text-emerald-300 underline-offset-2 transition-colors hover:text-emerald-200 hover:underline disabled:opacity-60 sm:block"
        >
          {proving === "failed" ? "Didn't open. Try again" : "Prove it in your own words"}
        </button>
      ) : (
        <p className="mt-auto hidden text-xs text-slate-500 sm:block">For {area}</p>
      )}
    </li>
  );
}

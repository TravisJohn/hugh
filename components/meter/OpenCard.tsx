"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2, RotateCcw } from "lucide-react";
import Mascot from "@/components/brand/Mascot";
import { useTrackStatusWatch } from "@/hooks/useTrackStatusWatch";
import type { OpenStep } from "@/lib/tracker/openCard";
import { addDays } from "@/utils/dates";

export type OpenAction =
  | Exclude<OpenStep, { kind: "ask" }>
  | { kind: "ask"; milestoneId: string; href: string; /** Still in Backlog, so this is the first time. */ fresh: boolean }
  | { kind: "unreadable" }
  | { kind: "refused"; message: string };

interface Props {
  title:  string | null;
  packId: string;
  action: OpenAction;
}

/** A board needs an end date. The shelf has no deadlines, so this one is far off. */
const NO_DEADLINE_DAYS = 365;

interface Problem {
  text:   string;
  /** What "Try again" does. `reload` lets the server look again and decide. */
  retry:  "reload" | "rebuild" | null;
}

function firstProblem(action: OpenAction): Problem | null {
  switch (action.kind) {
    case "refused":    return { text: action.message, retry: null };
    case "unreadable": return { text: "I couldn't check what you've already opened. Nothing is lost.", retry: "reload" };
    case "rebuild":    return { text: "Getting this ready stopped partway last time.", retry: "rebuild" };
    default:           return null;
  }
}

// The moment between tapping a suggestion and talking to Boa. Usually a few
// seconds the first time, and nothing at all after that.
export default function OpenCard({ title, packId, action }: Props) {
  const router = useRouter();
  const [problem, setProblem]   = useState<Problem | null>(() => firstProblem(action));
  const [building, setBuilding] = useState<string | null>(action.kind === "watch" ? action.goalId : null);
  const [asking, setAsking]     = useState(false);
  const [landed, setLanded]     = useState(false);
  const begun = useRef<OpenAction["kind"] | null>(null);

  useTrackStatusWatch({
    goalId:   building,
    // Off while a problem shows, so clearing it starts a fresh watch.
    active:   building !== null && problem === null && action.kind !== "ask",
    // The server finds the card on the new board and sends back an "ask".
    onReady:  () => { setLanded(true); router.refresh(); },
    onFailed: reason => {
      setProblem(reason === "failed"
        ? { text: "I couldn't get this ready.", retry: "rebuild" }
        : { text: "This is taking longer than it should.", retry: "reload" });
    },
  });

  // The board is ready, so the card should turn up at once. If it doesn't, say
  // so rather than wait for ever.
  useEffect(() => {
    if (!landed || action.kind === "ask") return;
    const timer = setTimeout(() => setProblem({ text: "This is taking longer than it should.", retry: "reload" }), 15_000);
    return () => clearTimeout(timer);
  }, [landed, action.kind]);

  useEffect(() => {
    // Once per action, so a re-render can't start a second board.
    if (begun.current === action.kind) return;
    begun.current = action.kind;

    if (action.kind === "ask") {
      const go = () => router.replace(action.href);
      if (!action.fresh) { go(); return; }
      // Marks it as tried on the shelf. If that fails the only loss is the
      // mark, so it never keeps anyone from Boa.
      fetch(`/api/tracker/milestones/${action.milestoneId}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ column: "learn" }),
      }).then(go, go);
      return;
    }

    if (action.kind === "start") {
      void fetch("/api/dashboard/goals", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ packId, end_date: addDays(NO_DEADLINE_DAYS) }),
      })
        .then(async res => {
          const data = await res.json().catch(() => ({})) as { goal?: { id: string }; error?: string };
          if (res.ok && data.goal) setBuilding(data.goal.id);
          else setProblem({ text: data.error ?? "I couldn't get this ready.", retry: "reload" });
        })
        .catch(() => setProblem({ text: "I couldn't be reached. Check your connection.", retry: "reload" }));
    }
  }, [action, packId, router]);

  async function tryAgain() {
    if (problem?.retry === "reload") { window.location.reload(); return; }
    const goalId = building ?? (action.kind === "rebuild" ? action.goalId : null);
    if (!goalId) return;
    setAsking(true);
    try {
      const res  = await fetch(`/api/dashboard/goals/${goalId}/retry`, { method: "POST" });
      const data = await res.json().catch(() => ({})) as { error?: string };
      if (!res.ok) { setProblem({ text: data.error ?? "I couldn't start again.", retry: "rebuild" }); return; }
      setBuilding(goalId);
      setProblem(null);
    } catch {
      setProblem({ text: "I couldn't be reached. Check your connection.", retry: "rebuild" });
    } finally {
      setAsking(false);
    }
  }

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 overflow-hidden bg-[#0A0F1E] px-6 text-center sm:h-screen">
      <Mascot size={150} mood={problem ? "dizzy" : "thinking"} label="Boa" />
      {title && <h1 className="max-w-md text-xl font-bold text-slate-100">{title}</h1>}
      {problem ? (
        <>
          <p role="alert" className="max-w-sm text-sm leading-relaxed text-slate-300">{problem.text}</p>
          <div className="flex items-center gap-3">
            {problem.retry && (
              <button
                type="button"
                onClick={() => void tryAgain()}
                disabled={asking}
                className="flex min-h-11 items-center gap-2 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-60"
              >
                {asking ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                Try again
              </button>
            )}
            <Link href="/home" className="flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-700 px-4 text-sm text-slate-300 transition-colors hover:border-slate-500">
              <ArrowLeft size={14} /> Back
            </Link>
          </div>
        </>
      ) : (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 size={14} className="animate-spin text-sky-400" />
          Boa is getting this ready…
        </p>
      )}
    </main>
  );
}

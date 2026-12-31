"use client";

import { useEffect, useState } from "react";
import { X, BookMarked, CheckCircle2, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { type LearningPoint, type CoveredPoint, type TranscriptMessage } from "@/types";
import PointTagSelect from "./PointTagSelect";

export interface SummaryData {
  story:    string;
  takeaway: string;
  title?:   string | null;
  /** What the session established — saved with the entry and quizzed from later. */
  covered?: CoveredPoint[] | null;
}

interface Props {
  topic:        string;
  data:         SummaryData | null;
  /**
   * Set when the write-up could not be produced. Deliberately its own prop
   * rather than a `story` saying so: this panel's whole job is to offer a
   * summary for SAVING, and a failure dressed as a story is a failure the
   * learner can file in their diary — the one place a review quiz may quote.
   */
  error?:       string | null;
  loading:      boolean;
  goalId?:      string;
  milestoneId?: string;
  /** The session itself, stored alongside the entry so it can be re-read. */
  transcript?:  TranscriptMessage[];
  /** Where to go once saved, when that isn't the board. */
  returnTo?:    string;
  onClose:      () => void;
}

export default function SummaryPanel({ topic, data, error, loading, goalId, milestoneId, transcript, returnTo, onClose }: Props) {
  const router = useRouter();
  const [saving, setSaving]       = useState(false);
  const [saved, setSaved]         = useState(false);
  const [saveError, setSaveError] = useState("");

  // The milestone's "What to understand" points, so the learner can tag this
  // summary to one of them. Only relevant for a milestone-scoped session.
  const [points, setPoints]   = useState<LearningPoint[]>([]);
  const [pointId, setPointId] = useState<string | null>(null);

  useEffect(() => {
    if (!milestoneId) return;
    let active = true;
    // No failure branch here, unlike ChecklistRail and MilestoneDrawer. Those
    // two RENDER the checklist, so an empty list there is a statement about
    // the card and has to be distinguishable from a failed build. This only
    // uses the points to offer an optional "tag this summary to a point"
    // selector, which simply does not appear — a missing convenience, not a
    // false claim.
    fetch(`/api/tracker/milestones/${milestoneId}/coverage`)
      .then(r => r.json())
      .then(d => { if (active) setPoints(d.learningPoints ?? []); })
      .catch(() => {});
    return () => { active = false; };
  }, [milestoneId]);

  async function handleSave() {
    if (!data || saving || saved) return;
    setSaving(true);
    setSaveError("");

    try {
      const res = await fetch("/api/learn/save-summary", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          topic,
          story:       data.story,
          takeaway:    data.takeaway,
          title:       data.title ?? undefined,
          // Sent so a session with no card still has a track to land on. Before
          // this the route had no idea which goal the learner was studying, so
          // a card-less save created a fresh, unreachable track instead.
          goalId,
          milestoneId,
          pointId,
          covered:     data.covered ?? null,
          transcript:  transcript ?? null,
        }),
      });

      // The route's own words when it has them: "there is nowhere to save this"
      // and "we could not save it" are different problems, and only one is
      // worth retrying.
      const result = await res.json() as { milestoneId?: string; error?: string };
      if (!res.ok) {
        setSaveError(result.error ?? "Couldn't save — please try again.");
        return;
      }
      setSaved(true);

      // Back to where they came from: the shelf, or the board with the card pulsing.
      const pulseId = result.milestoneId ?? milestoneId;
      if (returnTo) {
        setTimeout(() => router.push(returnTo), 800);
      } else if (goalId && pulseId) {
        setTimeout(() => router.push(`/study/${goalId}/track?pulse=${pulseId}`), 800);
      }
    } catch {
      setSaveError("Couldn't reach the server — please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex w-80 shrink-0 flex-col border-l border-slate-800 bg-slate-900/70 backdrop-blur-sm">

      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
        <div>
          <p className="text-sm font-semibold text-white">Session Summary</p>
          <p className="text-xs text-slate-500 truncate max-w-[180px]">{topic}</p>
        </div>
        <button
          onClick={onClose}
          className="text-slate-500 transition-colors hover:text-slate-300"
          aria-label="Close summary"
        >
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

        {loading && (
          <div className="flex flex-col items-center justify-center gap-3 py-14">
            <Loader2 size={22} className="animate-spin text-violet-400" />
            <p className="text-xs text-slate-500">Summarising your session…</p>
          </div>
        )}

        {/* No save footer renders beneath this, because `data` stays null on a
            failure — so there is nothing here that can be filed in the diary. */}
        {!loading && error && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-500/40 bg-red-500/8 px-4 py-3.5">
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
            <p className="text-sm leading-relaxed text-red-100/90">{error}</p>
          </div>
        )}

        {!loading && data && (
          <>
            {/* Narrative story */}
            <section>
              <p className="text-sm leading-relaxed text-slate-300">{data.story}</p>
            </section>

            {/* Key takeaway */}
            <section className="rounded-xl border border-violet-500/20 bg-violet-500/8 px-4 py-3.5">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={13} className="shrink-0 text-violet-400" />
                <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
                  Key Takeaway
                </span>
              </div>
              <p className="text-sm font-medium leading-relaxed text-violet-100">
                {data.takeaway}
              </p>
            </section>
          </>
        )}
      </div>

      {/* Save footer */}
      {!loading && data && (
        <div className="shrink-0 border-t border-slate-800 px-5 py-4 space-y-2">
          {saveError && (
            <p className="text-xs text-red-400">{saveError}</p>
          )}
          {!saved && points.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs text-slate-500">Tag to a learning point (optional)</p>
              <PointTagSelect points={points} value={pointId} onChange={setPointId} />
            </div>
          )}
          <button
            onClick={handleSave}
            disabled={saving || saved}
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-all ${
              saved
                ? "bg-green-500/15 text-green-400 cursor-default"
                : "bg-violet-600 text-white hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed"
            }`}
          >
            {saved ? (
              <><CheckCircle2 size={15} /> Saved. Taking you back…</>
            ) : saving ? (
              <><Loader2 size={15} className="animate-spin" /> Saving…</>
            ) : (
              <><BookMarked size={15} /> Save to my diary</>
            )}
          </button>
          {!saved && (
            <p className="text-center text-xs text-slate-600">
              Saves this session to your learning diary
            </p>
          )}
        </div>
      )}
    </div>
  );
}

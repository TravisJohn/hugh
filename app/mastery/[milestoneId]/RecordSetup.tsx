"use client";

import { AlertCircle, CheckCircle2, ClipboardCopy, Download, Loader2 } from "lucide-react";
import type { ReadRecord } from "@/lib/mastery/record";
import { SPOT_CHECK_SIZE, SPOT_CHECKS_PER_DAY } from "@/lib/mastery/record";

export type CopyState = "idle" | "copied" | "failed";

interface Props {
  alreadyMastered: boolean;
  /** The card's list is ready, so there is a brief to give and a card to check against. */
  ready:           boolean;
  onDownloadBrief: () => void;
  onCopyBrief:     () => void;
  copy:            CopyState;
  /** The page's own reading of what was pasted, before anything is sent. Null before a paste. */
  reading:         ReadRecord | null;
  /** How many of the card's topics the pasted record has words under. */
  answered:        number;
  total:           number;
  onPaste:         (text: string) => void;
  onCheck:         () => void;
  checking:        boolean;
  /** The spot check is spoken, so a browser that cannot hear can't take one. */
  canHear:         boolean;
  /** What went wrong with the last check. Shown where the learner is already looking. */
  error:           string | null;
  onTalkWithHugh:  () => void;
}

/** The one line under the paste box: what went wrong, else what Hugh made of the paste. */
function StatusLine({ error, reading, answered, total }: Pick<Props, "error" | "reading" | "answered" | "total">) {
  if (error) {
    return (
      <p role="alert" className="mt-1.5 flex min-h-[1.25rem] items-start gap-1.5 text-sm leading-snug text-red-400">
        <AlertCircle size={14} className="mt-0.5 shrink-0" />
        {error}
      </p>
    );
  }
  return (
    <p aria-live="polite" className="mt-1.5 min-h-[1.25rem] text-sm leading-snug">
      {reading?.ok && (
        <span className="text-green-300">
          {answered > 0 ? `A record for this card, with your words under ${answered} of ${total} topics.` : "A record for this card."}
        </span>
      )}
      {reading && !reading.ok && <span className="text-amber-300">{reading.message}</span>}
    </p>
  );
}

/**
 * The two steps of proving a card with the learner's own AI: give it the brief,
 * then paste back the record it prints. The pasted text is never shown, only
 * what Hugh made of it, and every message takes the place of another line
 * rather than adding one, so this screen never scrolls (Rule 4), even at 600px.
 */
export default function RecordSetup({
  alreadyMastered, ready, onDownloadBrief, onCopyBrief, copy, reading, answered, total,
  onPaste, onCheck, checking, canHear, error, onTalkWithHugh,
}: Props) {
  const canCheck = ready && canHear && !checking && reading?.ok === true;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-2 py-2 md:px-6">
      <div className="w-full max-w-lg space-y-3">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-100">
            {alreadyMastered ? "Practice Your Mastery" : "Profess Your Mastery"}
          </h1>
          <p className="mx-auto mt-1.5 text-sm leading-relaxed text-slate-400">
            Talk it through with your own AI, then bring back the record.{" "}
            {alreadyMastered
              ? "Your mastery is already locked in, so this is practice."
              : <>Pass with <span className="font-semibold text-slate-200">70%</span> or more and no wrong belief left standing.</>}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-500/30 bg-sky-500/[0.07] px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-300/80">1 · Talk it through with your AI</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-400">
            Give this brief to ChatGPT, Claude or Gemini and answer its questions.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              onClick={onDownloadBrief}
              disabled={!ready}
              className="flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2 text-sm font-semibold text-sky-300 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={14} />
              Download brief
            </button>
            <button
              onClick={onCopyBrief}
              disabled={!ready}
              className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                copy === "failed"
                  ? "border-red-500/40 text-red-300"
                  : "border-slate-700 text-slate-300 hover:border-slate-600 hover:text-slate-100"
              }`}
            >
              {copy === "copied" ? <CheckCircle2 size={14} className="text-green-400" />
                : copy === "failed" ? <AlertCircle size={14} />
                : <ClipboardCopy size={14} />}
              {copy === "copied" ? "Copied" : copy === "failed" ? "Couldn't copy: download it instead" : "Copy brief"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-700/60 bg-slate-800/40 px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">2 · Paste the record here</p>
          {/* Holds nothing: a paste is read, then the box stays empty for the next one. */}
          <textarea
            aria-label="Paste the record your AI printed"
            value=""
            onChange={() => {}}
            onPaste={e => { e.preventDefault(); onPaste(e.clipboardData.getData("text")); }}
            onDrop={e => { e.preventDefault(); onPaste(e.dataTransfer.getData("text")); }}
            rows={1}
            disabled={!ready || checking}
            placeholder={reading?.ok ? "Paste again to replace it" : "Click here and paste (Ctrl+V) the whole record"}
            className="mt-2 w-full resize-none overflow-hidden rounded-xl border border-dashed border-slate-600 bg-slate-900/50 px-3 py-2 text-sm text-slate-300 placeholder:text-slate-500 focus:border-sky-500/60 focus:outline-none disabled:opacity-50"
          />
          <StatusLine error={error} reading={reading} answered={answered} total={total} />
          <button
            onClick={onCheck}
            disabled={!canCheck}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 py-2.5 text-sm font-bold text-sky-300 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {checking && <Loader2 size={14} className="animate-spin" />}
            {checking ? "Hugh is reading your record…" : "Check my record"}
          </button>
          {canHear ? (
            <p className="mt-1.5 text-xs text-slate-500">
              A passing record gets a {SPOT_CHECK_SIZE}-topic spoken spot check. Up to {SPOT_CHECKS_PER_DAY} a day per card.
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-red-400">
              A passing record gets a spoken spot check, which needs Chrome or Edge.
            </p>
          )}
        </div>

        <p className="text-center text-xs text-slate-500">
          No AI of your own?{" "}
          <button
            onClick={onTalkWithHugh}
            disabled={!ready || checking}
            className="font-semibold text-slate-300 underline underline-offset-2 transition-colors hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Talk it through with Hugh
          </button>
        </p>
      </div>
    </div>
  );
}

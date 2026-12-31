"use client";

import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import Mascot from "@/components/brand/Mascot";
import { QUESTIONS, parseAnswers, type Answers, type Level } from "@/lib/meter/questions";

interface Props {
  /** Their first time, so say why she's asking and let them skip. */
  first:    boolean;
  onFinish: (answers: Answers) => void;
  onLeave:  () => void;
}

export default function Questions({ first, onFinish, onLeave }: Props) {
  const [step, setStep]   = useState(0);
  const [given, setGiven] = useState<Partial<Answers>>({});
  const question = QUESTIONS[step];

  function choose(level: Level) {
    const next = { ...given, [question.area]: level };
    setGiven(next);
    if (step < QUESTIONS.length - 1) { setStep(step + 1); return; }
    const answers = parseAnswers(next);
    if (answers) onFinish(answers);
  }

  return (
    <section className="flex w-full max-w-lg flex-col items-center gap-4 text-center sm:gap-5">
      <Mascot size={120} mood="hello" label="Boa" className="h-[clamp(72px,16vh,120px)] w-[clamp(72px,16vh,120px)]" />
      <p className="text-sm text-slate-400">
        {first ? "Five quick questions, so I can suggest things that suit you. No right answers." : "Changed how you work? Tell me again."}
      </p>

      <h1 key={question.area} aria-live="polite" className="font-display text-2xl font-semibold text-balance text-slate-50 sm:text-3xl">
        {question.text}
      </h1>

      <div className="flex w-full flex-col gap-2.5">
        {question.options.map((option, level) => (
          <button
            key={option}
            type="button"
            onClick={() => choose(level as Level)}
            className={`min-h-13 rounded-2xl border px-5 py-3 text-base font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              given[question.area] === level
                ? "border-sky-400 bg-sky-500/20 text-white"
                : "border-slate-700 bg-slate-800/70 text-slate-100 hover:border-sky-400/70 hover:bg-slate-800"
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      <div className="flex w-full items-center justify-between text-sm">
        <button
          type="button"
          onClick={() => setStep(step - 1)}
          disabled={step === 0}
          className="flex min-h-11 items-center gap-1.5 px-2 text-slate-400 transition-colors hover:text-white disabled:invisible"
        >
          <ArrowLeft size={14} /> Back
        </button>
        <span className="text-slate-500 tabular-nums">{step + 1} of {QUESTIONS.length}</span>
        <button type="button" onClick={onLeave} className="min-h-11 px-2 text-slate-400 transition-colors hover:text-white">
          {first ? "Skip" : "Cancel"}
        </button>
      </div>
    </section>
  );
}

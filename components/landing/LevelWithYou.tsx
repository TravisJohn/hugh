import Mascot from "@/components/brand/Mascot";

// Boa's honest talk about AI (PRD-bola.md). She must not promise the reader that
// their job is safe, or tell them it is doomed: nobody knows, and she says so.
const LINES: readonly string[] = [
  "AI is changing accounting work. How far it goes, nobody knows, and I won't pretend I do.",
  "You don't have to become a programmer. It helps to know how these models work, so you can tell when one is wrong.",
  "And you already question numbers for a living. That's a very good place to start.",
];

export default function LevelWithYou() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-8 px-6 md:flex-row md:gap-12">
        <Mascot size={210} mood="puppyEyes" className="shrink-0" />
        <div>
          <h2 className="text-center font-display text-3xl font-semibold text-white sm:text-4xl md:text-left">
            Can I be honest with you?
          </h2>
          <div className="mt-6 space-y-3">
            {LINES.map(line => (
              <p key={line} className="rounded-3xl rounded-tl-md border border-slate-700/60 bg-slate-800/60 px-5 py-4 text-base leading-relaxed text-slate-200 sm:text-lg">
                {line}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

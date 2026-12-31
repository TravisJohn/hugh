// ── The shelf: what Boa suggests ────────────────────────────────────────────
//
// Hand-picked things to try, each in one area of the meter. A suggestion is
// never a step: nothing has an order, a deadline or a lock (PRD-meter.md).
//
// Every entry must open something that exists; shelf.test.ts checks each one
// against the content. Things still being made go in COMING, never in PICKS.
// A Boa pick is never its board's first card: that one starts in Learn, so it
// would read as tried before anyone opened it (progress.ts).
//
// Pure: no I/O, no `server-only`.

import { areasToStartWith, type Answers, type Area, type Level } from "./questions";

export type PickKind = "boa" | "case" | "drill";

export interface Pick {
  id:    string;
  title: string;
  blurb: string;
  area:  Area;
  kind:  PickKind;
  /** boa: `packId:conceptId`. case: the case id. drill: the drill pack id. */
  ref:   string;
  /** The least modern answer in this area that it suits. */
  from:  Level;
}

export const PICKS: readonly Pick[] = [
  { id: "delete-nothing", area: "checking", kind: "boa",   from: 0, ref: "outlier-detection:dont_delete_blindly",
    title: "Before you delete anything", blurb: "An odd number turns up. What do you do first?" },
  { id: "fair-sample",    area: "checking", kind: "boa",   from: 0, ref: "sampling-and-surveys:probability_vs_nonprobability",
    title: "Pick a fair sample",         blurb: "Why the ones you happen to pick can mislead you." },
  { id: "mean-median",    area: "checking", kind: "boa",   from: 0, ref: "descriptive-statistics:skew_mean_median",
    title: "When the average misleads",  blurb: "One big invoice can move it. Here's how to notice." },
  { id: "fraud-spike",    area: "checking", kind: "case",  from: 1, ref: "neobank-fraud-spike",
    title: "The Fraud Spike",            blurb: "Fraud alerts tripled. Is the model broken?" },

  { id: "summer-slump",   area: "ahead",    kind: "case",  from: 0, ref: "yoy-seasonality",
    title: "The Summer Slump",           blurb: "July sales are 15% below June. Is it time to worry?" },
  { id: "read-a-trend",   area: "ahead",    kind: "boa",   from: 0, ref: "time-series-forecasting:time_series_patterns",
    title: "Read a trend over time",     blurb: "Tell a real change from the usual ups and downs." },
  { id: "forecast-miss",  area: "ahead",    kind: "case",  from: 1, ref: "energy-forecast",
    title: "The Forecast Miss",          blurb: "The forecast's error tripled in a week. Now what?" },

  { id: "99-model",       area: "ai",       kind: "case",  from: 0, ref: "accuracy-paradox",
    title: "The 99% Model",              blurb: "It's 99% accurate. Should you trust it?" },
  { id: "accuracy-hides", area: "ai",       kind: "boa",   from: 0, ref: "classification-metrics:accuracy",
    title: "What \u201caccurate\u201d can hide", blurb: "How a useless model can still score well." },
  { id: "wrong-tool",     area: "ai",       kind: "boa",   from: 1, ref: "neural-networks:when_not_nn",
    title: "When fancy AI is the wrong tool", blurb: "Sometimes the simpler model wins." },

  { id: "bad-feed",       area: "records",  kind: "case",  from: 1, ref: "data-quality-gate",
    title: "The Silent Corruption",      blurb: "A wrong number reached the executives. How?" },
  { id: "automation",     area: "repeat",   kind: "drill", from: 2, ref: "automation",
    title: "Automate it in Python",      blurb: "Short drills for jobs that should run themselves." },
];

/** Being made. Shown as a line of text, never as something to open. */
export const COMING: readonly { area: Area; title: string }[] = [
  { area: "records", title: "Tidy a messy spreadsheet" },
  { area: "repeat",  title: "Hand over the boring matching" },
  { area: "ai",      title: "Ask AI safely, with client data" },
];

export const SHELF_SIZE = 6;

/** What someone has done with a pick, by pick id. Absent means not opened. */
export type PickStatus = "tried" | "proved" | "done";
export type ShelfProgress = Readonly<Record<string, PickStatus>>;

/** Answers for someone who skipped the questions: only what suits anyone. */
const GENTLE: Answers = { records: 0, repeat: 0, checking: 0, ahead: 0, ai: 0 };

/**
 * Up to six suggestions. One from each area in turn, most traditional area
 * first, so a single area can't fill the shelf. Finished things go last, which
 * makes room for something new without hiding what was done.
 */
export function suggest(answers: Answers | null, progress: ShelfProgress = {}): Pick[] {
  const levels = answers ?? GENTLE;
  const queues = areasToStartWith(levels).map(area =>
    PICKS.filter(p => p.area === area && p.from <= levels[area]));

  const inTurn: Pick[] = [];
  for (let round = 0; queues.some(q => round < q.length); round++) {
    for (const queue of queues) if (round < queue.length) inTurn.push(queue[round]);
  }
  const finished = (p: Pick) => progress[p.id] === "proved" || progress[p.id] === "done";
  return [...inTurn.filter(p => !finished(p)), ...inTurn.filter(finished)].slice(0, SHELF_SIZE);
}

/** What is still being made for the areas where this person works the traditional way. */
export function comingFor(answers: Answers | null): string[] {
  const levels = answers ?? GENTLE;
  return COMING.filter(c => levels[c.area] < 2).map(c => c.title);
}

export function pickHref(pick: Pick): string {
  switch (pick.kind) {
    case "boa":   return `/open/${pick.ref.replace(":", "/")}`;
    case "case":  return `/cases/${pick.ref}`;
    case "drill": return `/code/drill?pack=${pick.ref}`;
  }
}

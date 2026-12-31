// ── The meter: five questions about how an accountant works today ───────────
//
// Answers place someone between traditional and modern (PRD-meter.md). They
// describe habits, not ability, so nothing here may read as a grade, and the
// meter moves only when they answer again. Fixed rules: no AI call, no cost.
//
// Pure: no I/O, no `server-only`.

export const AREAS = ["records", "repeat", "checking", "ahead", "ai"] as const;
export type Area = (typeof AREAS)[number];

/** 0 is the traditional way, 1 in between, 2 the modern way. */
export type Level = 0 | 1 | 2;
export type Answers = Record<Area, Level>;

export interface Question {
  area: Area;
  text: string;
  /** Traditional, in between, modern: the index is the level. */
  options: readonly [string, string, string];
}

export const QUESTIONS: readonly Question[] = [
  { area: "records",  text: "Where do your numbers live?",
    options: ["Paper and my own spreadsheets", "Shared spreadsheets", "One system everyone uses"] },
  { area: "repeat",   text: "How does month-end matching and copying get done?",
    options: ["By hand, every month", "Formulas and templates", "It mostly runs itself"] },
  { area: "checking", text: "How do you check a big list?",
    options: ["I pick a sample", "I filter and sort it", "Something flags the odd ones for me"] },
  { area: "ahead",    text: "What does next year's budget start from?",
    options: ["Last year, plus a bit", "Trends I work out myself", "A forecast with a range"] },
  { area: "ai",       text: "Do you use AI at work?",
    options: ["Not yet", "Now and then", "Often, and I check its work"] },
];

/** How Boa names an area in a sentence. */
export const AREA_NAMES: Record<Area, string> = {
  records:  "your records",
  repeat:   "repeat work",
  checking: "checking",
  ahead:    "looking ahead",
  ai:       "using AI",
};

export type Band = "traditional" | "between" | "modern";

export interface MeterReading {
  /** 0 (traditional) to 100 (modern). */
  position: number;
  band: Band;
}

export function readMeter(answers: Answers): MeterReading {
  const total = AREAS.reduce((sum, area) => sum + answers[area], 0);
  return {
    position: Math.round((total / (AREAS.length * 2)) * 100),
    band:     total <= 3 ? "traditional" : total <= 6 ? "between" : "modern",
  };
}

/** What Boa says about a reading. None of these may call a way of working bad. */
export const BAND_LINES: Record<Band, string> = {
  traditional: "You know the work by hand. Everything here builds on that.",
  between:     "You've started moving already. Let's keep going.",
  modern:      "You're well along. Pick whatever looks fun.",
};

/** Traditional areas first, in the order the questions are asked. */
export function areasToStartWith(answers: Answers): Area[] {
  return [...AREAS].sort((a, b) => answers[a] - answers[b]);
}

function isLevel(value: unknown): value is Level {
  return value === 0 || value === 1 || value === 2;
}

/** All five answers, or null. A partial set can't be placed on the meter. */
export function parseAnswers(value: unknown): Answers | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const { records, repeat, checking, ahead, ai } = raw;
  if (!isLevel(records) || !isLevel(repeat) || !isLevel(checking) || !isLevel(ahead) || !isLevel(ai)) return null;
  return { records, repeat, checking, ahead, ai };
}

/** What the browser may save: five answers, or that the questions were skipped. */
export function parseMeterBody(body: unknown): { answers: Answers | null } | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  const raw = body as Record<string, unknown>;
  if (raw.skipped === true && raw.answers === undefined) return { answers: null };
  const answers = parseAnswers(raw.answers);
  return answers ? { answers } : null;
}

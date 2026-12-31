// ── The front page's one message: traditional accounting to AI engineer ─────
//
// Wording only. The page has to be understood in a few seconds, so keep it to the
// headline, these pairs and one button. None of it may promise a job, or say a
// lesson can be opened before it can: the page says we are still building.

/** One thing the reader does today, and what it becomes. */
export interface Shift {
  now:  string;
  next: string;
}

export const SHIFTS: readonly Shift[] = [
  { now: "Match transactions by hand",   next: "Build a tool that matches them" },
  { now: "Look for errors line by line", next: "Train a model to flag them" },
  { now: "Write the same report again",  next: "Create an AI assistant that drafts it" },
];

/** How they get there. No order: Travis doesn't want a syllabus. */
export const WAYS = ["Ask questions", "Make decisions", "Build things", "Explain it back"] as const;

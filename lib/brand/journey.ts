// ── The journey on the front page: where I am, where I want to be, how ──────
//
// The reader is an accountant in mid-career deciding whether to trust this, so
// the tone is composed. The mascot is parked: she isn't on this page or named here.
//
// Wording only: nothing is saved or sent, and there is no AI call. The ways and
// their examples show what is being made, and the page says so. Don't word one
// as if it can be opened until it can.

export interface Place {
  id:    string;
  title: string;
  blurb: string;
  /** Shown when it's picked. It never makes a way of working sound bad. */
  note:  string;
}

/** Longest note that keeps to its space, so the page never jumps. */
export const MAX_NOTE = 100;

export const HERE = [
  { id: "hand",   title: "Mostly by hand",        blurb: "Paper files, tick marks and my own spreadsheets.",
    note:  "Then you know what sits behind every number. That's a strong place to start." },
  { id: "sheets", title: "Deep in spreadsheets",  blurb: "Formulas throughout, and one key file everything depends on.",
    note:  "You already think in data. The next step is smaller than it looks." },
  { id: "system", title: "In a finance system",   blurb: "It does a lot, but I still export things to check.",
    note:  "Keep that habit. Checking matters more as systems do more." },
  { id: "ai",     title: "Already using some AI", blurb: "Now and then, and I'm not sure when to trust it.",
    note:  "That doubt is useful. Knowing when to check is much of the skill." },
] as const satisfies readonly Place[];

export const THERE = [
  { id: "time",  title: "Less repeat work",       blurb: "Let software handle the matching and copying.",
    note:  "The judgement stays with you. The repetition doesn't have to." },
  { id: "spot",  title: "Catching things sooner", blurb: "See the exceptions before they become problems.",
    note:  "You know what normal looks like. That's how you spot what isn't." },
  { id: "ahead", title: "Seeing what's coming",   blurb: "A forecast with a range, not last year plus a percentage.",
    note:  "A range is more honest than a single number, and easier to defend." },
  { id: "ai",    title: "Using AI well",          blurb: "Know when it's right, and when it only sounds right.",
    note:  "AI can be confident and wrong. You'll want a way to test it." },
] as const satisfies readonly Place[];

export type HereId  = (typeof HERE)[number]["id"];
export type ThereId = (typeof THERE)[number]["id"];

export interface Way {
  id:      string;
  title:   string;
  blurb:   string;
  /** One example for each place someone might want to get to. */
  example: Record<ThereId, string>;
}

export const WAYS: readonly Way[] = [
  { id: "talk",   title: "Talk it through", blurb: "Ask in plain words, as many times as you need.",
    example: {
      time:  "What can I safely hand over to software?",
      spot:  "Why would one claim look so different?",
      ahead: "Is this a trend, or a seasonal month?",
      ai:    "Why can AI sound certain and still be wrong?",
    } },
  { id: "decide", title: "Make the call",   blurb: "Decide on a realistic case and see what follows.",
    example: {
      time:  "The auto-match says 100%. Do you sign it off?",
      spot:  "One claim is ten times the rest. What now?",
      ahead: "Sales fell 15% in a month. Do you escalate it?",
      ai:    "AI drafted the memo. What do you check first?",
    } },
  { id: "try",    title: "Try it yourself", blurb: "Short exercises on sample data. Nothing to break.",
    example: {
      time:  "Match two lists without going line by line.",
      spot:  "Find the exceptions in a list of 500.",
      ahead: "Turn three years of sales into a forecast.",
      ai:    "Ask the same question two ways and compare.",
    } },
  { id: "teach",  title: "Explain it back", blurb: "If you can explain it, you understand it.",
    example: {
      time:  "Tell a colleague what you still check, and why.",
      spot:  "Explain why you didn't just remove it.",
      ahead: "Give a range to a director who wants one number.",
      ai:    "Explain when you'd rely on it, and when not.",
    } },
];

/**
 * What a careful person asks first. Every answer must match /privacy and what the
 * app does today: this is the part of the page that earns trust or loses it.
 */
export const BEFORE_YOU_SIGN_UP: readonly { question: string; answer: string }[] = [
  { question: "What does it cost?",
    answer: "It's free for now, and we don't ask for a card. There is a monthly limit on how much you can use the AI." },
  { question: "What happens to what I type?",
    answer: "It's saved to your account, and parts of it go to the AI companies named on our privacy page so they can answer you. We don't sell it, and there are no adverts. You can delete your account at any time." },
  { question: "Can I use real client work?",
    answer: "Please don't. Keep client names, figures and documents out of it. You won't need them to learn." },
  { question: "Is this accounting advice?",
    answer: "No. Bola teaches data and AI skills. It doesn't advise on accounting, tax or audit, and it isn't an accredited qualification." },
];

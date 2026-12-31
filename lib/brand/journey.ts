// ── The journey on the front page: where I am, where I want to be, how ──────
//
// Wording only: nothing is saved or sent, and there is no AI call. The ways and
// their examples show what is being made, and the page says so. Don't word one
// as if it can be opened until it can.

import type { MascotMood } from "./mascot";

export interface Place {
  id:    string;
  title: string;
  blurb: string;
  /** What Boa says when it's picked. It never makes a way of working sound bad. */
  reply: string;
  mood:  MascotMood;
}

export const HERE = [
  { id: "hand",   title: "Mostly by hand",       blurb: "Paper, tick marks and my own spreadsheets.",
    reply: "Then you know what every number means. That's the hard part!", mood: "starstruck" },
  { id: "sheets", title: "Deep in spreadsheets", blurb: "Formulas everywhere, and one file nobody dares touch.",
    reply: "Everyone has that file. We'll be gentle with it.", mood: "awkward" },
  { id: "system", title: "In a proper system",   blurb: "It does a lot, but I still export things to check.",
    reply: "Good instinct. The checking is the part that stays yours.", mood: "smug" },
  { id: "ai",     title: "Already trying AI",    blurb: "Now and then, and I'm not sure I trust it.",
    reply: "Not trusting it yet? Very accountant of you. Keep that.", mood: "sideEye" },
] as const satisfies readonly Place[];

export const THERE = [
  { id: "time",  title: "Less repeat work",       blurb: "Let the matching and copying run itself.",
    reply: "Ooh, yes. Let's get your month-end back.", mood: "celebrating" },
  { id: "spot",  title: "Catching things sooner", blurb: "See the odd one out before it's a problem.",
    reply: "I love a good odd one out. Let's go looking.", mood: "hello" },
  { id: "ahead", title: "Seeing what's coming",   blurb: "A forecast with a range, not last year plus a bit.",
    reply: "Last year plus a bit... we've all done it. We can do better.", mood: "thinking" },
  { id: "ai",    title: "Using AI well",          blurb: "Know when it's right, and when it only sounds right.",
    reply: "It can sound very sure and be very wrong. I'll show you.", mood: "shocked" },
] as const satisfies readonly Place[];

export type HereId  = (typeof HERE)[number]["id"];
export type ThereId = (typeof THERE)[number]["id"];

export interface Way {
  id:      string;
  title:   string;
  blurb:   string;
  mood:    MascotMood;
  /** One example for each place someone might want to get to. */
  example: Record<ThereId, string>;
}

export const WAYS: readonly Way[] = [
  { id: "talk",   title: "Talk it through",  blurb: "Ask Boa, in plain words, as many times as you like.", mood: "hello",
    example: {
      time:  "What can I safely hand over to a machine?",
      spot:  "Why would one claim look so different from the rest?",
      ahead: "Is this a trend, or is it just July?",
      ai:    "How can AI sound so sure and be so wrong?",
    } },
  { id: "decide", title: "Make the call",    blurb: "Step into a real situation, choose, and see what happens.", mood: "thinking",
    example: {
      time:  "The automatic match says 100%. Do you sign it off?",
      spot:  "One claim is ten times the others. Delete it, or dig?",
      ahead: "Sales fell 15% in a month. Do you raise the alarm?",
      ai:    "AI wrote the memo in ten seconds. What do you check first?",
    } },
  { id: "try",    title: "Try it yourself",  blurb: "Small, hands-on, and nothing you can break.", mood: "tongueOut",
    example: {
      time:  "Match two lists without going line by line.",
      spot:  "Find the odd ones in a list of 500.",
      ahead: "Turn three years of sales into a forecast.",
      ai:    "Ask the same question two ways and compare.",
    } },
  { id: "teach",  title: "Explain it back",  blurb: "Say it in your own words. If you can teach it, you've got it.", mood: "puppyEyes",
    example: {
      time:  "Tell a colleague what you still check, and why.",
      spot:  "Explain why you didn't just delete it.",
      ahead: "Explain a range to a boss who wants one number.",
      ai:    "Explain when you'd trust it, and when you wouldn't.",
    } },
];

// ── The journey on the front page: where I am, where I want to be, how ──────
//
// The reader is an accountant in mid-career deciding whether to trust this, so
// Boa is a composed guide here: no jokes at the reader's expense, no funny faces.
//
// Wording only: nothing is saved or sent, and there is no AI call. The ways and
// their examples show what is being made, and the page says so. Don't word one
// as if it can be opened until it can.

import { MASCOT_NAME } from "./edition";
import type { MascotMood } from "./mascot";

export type ComposedMood = Extract<MascotMood, "idle" | "hello" | "thinking">;

export interface Place {
  id:    string;
  title: string;
  blurb: string;
  /** What Boa says when it's picked. It never makes a way of working sound bad. */
  reply: string;
  mood:  ComposedMood;
}

export const GREETING = `Hello, I'm ${MASCOT_NAME}, your guide here. Tell me where you are today and where you'd like to be.`;

/** Longest thing she can say without outgrowing the space kept for it. */
export const MAX_SPEECH = 100;

export const HERE = [
  { id: "hand",   title: "Mostly by hand",        blurb: "Paper files, tick marks and my own spreadsheets.",
    reply: "Then you know what sits behind every number. That's a strong place to start.", mood: "hello" },
  { id: "sheets", title: "Deep in spreadsheets",  blurb: "Formulas throughout, and one key file everything depends on.",
    reply: "You already think in data. The next step is smaller than it looks.", mood: "idle" },
  { id: "system", title: "In a finance system",   blurb: "It does a lot, but I still export things to check.",
    reply: "Keep that habit. Checking matters more as systems do more.", mood: "thinking" },
  { id: "ai",     title: "Already using some AI", blurb: "Now and then, and I'm not sure when to trust it.",
    reply: "That doubt is useful. Knowing when to check is much of the skill.", mood: "idle" },
] as const satisfies readonly Place[];

export const THERE = [
  { id: "time",  title: "Less repeat work",       blurb: "Let software handle the matching and copying.",
    reply: "The judgement stays with you. The repetition doesn't have to.", mood: "hello" },
  { id: "spot",  title: "Catching things sooner", blurb: "See the exceptions before they become problems.",
    reply: "You know what normal looks like. That's how you spot what isn't.", mood: "idle" },
  { id: "ahead", title: "Seeing what's coming",   blurb: "A forecast with a range, not last year plus a percentage.",
    reply: "A range is more honest than a single number, and easier to defend.", mood: "thinking" },
  { id: "ai",    title: "Using AI well",          blurb: "Know when it's right, and when it only sounds right.",
    reply: "AI can be confident and wrong. You'll want a way to test it.", mood: "thinking" },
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
  { id: "talk",   title: "Talk it through", blurb: "Ask Boa in plain words, as many times as you need.",
    example: {
      time:  "What can I safely hand over to software?",
      spot:  "Why would one claim look so different from the rest?",
      ahead: "Is this a trend, or a seasonal month?",
      ai:    "Why can AI sound certain and still be wrong?",
    } },
  { id: "decide", title: "Make the call",   blurb: "Work through a realistic situation, decide, and see what follows.",
    example: {
      time:  "The automatic match says 100%. Do you sign it off?",
      spot:  "One claim is ten times the others. Do you remove it, or investigate?",
      ahead: "Sales fell 15% in a month. Do you escalate it?",
      ai:    "AI drafted the memo in ten seconds. What do you check first?",
    } },
  { id: "try",    title: "Try it yourself", blurb: "Short exercises on sample data, so there's nothing to break.",
    example: {
      time:  "Match two lists without going line by line.",
      spot:  "Find the exceptions in a list of 500.",
      ahead: "Turn three years of sales into a forecast.",
      ai:    "Ask the same question two ways and compare the answers.",
    } },
  { id: "teach",  title: "Explain it back", blurb: "Put it in your own words. If you can explain it, you understand it.",
    example: {
      time:  "Tell a colleague what you still check, and why.",
      spot:  "Explain why you investigated instead of deleting it.",
      ahead: "Explain a range to a director who wants one number.",
      ai:    "Explain when you'd rely on it, and when you wouldn't.",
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

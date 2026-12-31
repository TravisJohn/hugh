// ── What Boa says on the front page ─────────────────────────────────────────
//
// She talks non-stop about what the app does. Wording and timing only: no AI
// call, nothing recorded. components/landing/MascotChatter.tsx plays it.
//
// Every line must be true today, for someone who has just signed up: Notes is off
// for new accounts, so she does not offer it. Do not let her promise accounting
// courses, or anything else that has not shipped, and keep COURSE_COUNT equal to the catalog
// (a test holds it).

import { MASCOT_NAME, PRODUCT } from "./edition";
import type { FunnyFace, MascotMood } from "./mascot";

/** How a line is said. Each has its own font, colours and bubble shape. */
export const TONES = ["say", "shout", "whisper", "think", "code"] as const;
export type Tone = (typeof TONES)[number];

export interface Line {
  text: string;
  tone: Tone;
  mood: MascotMood;
  /** Bigger letters, for a short line. */
  big?: boolean;
}

export const COURSE_COUNT = 16;

/** The most a bubble holds without outgrowing the space kept for it. */
export const MAX_CHARS: Record<Tone, number> = { say: 105, shout: 30, whisper: 80, think: 80, code: 32 };
export const MAX_BIG_CHARS = 30;

export const CHATTER: readonly Line[] = [
  { tone: "say",     mood: "hello",       big: true, text: `Hey, my name is ${MASCOT_NAME}!` },
  { tone: "say",     mood: "starstruck",  text: `Welcome to ${PRODUCT}! I'm so excited to learn data and AI with you.` },
  { tone: "shout",   mood: "celebrating", big: true, text: `${COURSE_COUNT} courses!` },
  { tone: "say",     mood: "idle",        text: "Statistics, forecasting, how AI models learn. Every syllabus is checked against real sources." },
  { tone: "think",   mood: "thinking",    text: "Hmm... what does a p\u2011value actually tell you?" },
  { tone: "say",     mood: "hello",       text: "Ask me! We chat it through until it clicks. That's sort of my whole thing." },
  { tone: "whisper", mood: "sideEye",     text: "psst... there are no silly questions in here" },
  { tone: "code",    mood: "smug",        text: 'print("hello, accountant!")' },
  { tone: "say",     mood: "idle",        text: "Timed Python and SQL drills, right in your browser. Your fingers will remember." },
  { tone: "shout",   mood: "shocked",     text: "Who approved this?!" },
  { tone: "say",     mood: "hello",       text: "Oh, that's a business case. You make the call, then see what an expert would do." },
  { tone: "whisper", mood: "puppyEyes",   text: "now explain it back to me? in your own words? pretty please?" },
  { tone: "say",     mood: "smug",        text: "That's how you prove you've got it. Nodding along doesn't count!" },
  { tone: "say",     mood: "celebrating", text: "Master a card and my little plant grows. Finish the course and it flowers!" },
  { tone: "think",   mood: "puzzled",     text: "What on earth is Redshift? Oh, I've got a cloud guide for that." },
  { tone: "say",     mood: "awkward",     text: "Debits and credits? You've got those. I'm here for the data bit." },
  { tone: "whisper", mood: "asleep",      text: "there's a focus timer too... on your break, I nap... zzz" },
  { tone: "shout",   mood: "tongueOut",   text: "Go on, poke me!" },
];

/** What she blurts out when poked, to match the face she pulls. */
export const POKED: Record<FunnyFace, Line> = {
  sideEye:    { tone: "say",     mood: "sideEye",    text: "Excuse me. I was talking." },
  smug:       { tone: "say",     mood: "smug",       text: "I know. I'm very pokeable." },
  shocked:    { tone: "shout",   mood: "shocked",    text: "Whoa! Hello!" },
  starstruck: { tone: "shout",   mood: "starstruck", text: "Do it again!" },
  puppyEyes:  { tone: "whisper", mood: "puppyEyes",  text: "was it something I said?" },
  dizzy:      { tone: "say",     mood: "dizzy",      text: "Ooh. Everything is a pie chart." },
  tongueOut:  { tone: "shout",   mood: "tongueOut",  text: "Bleh!" },
  awkward:    { tone: "say",     mood: "awkward",    text: "Ha. Ha. That tickles. Please continue." },
  asleep:     { tone: "whisper", mood: "asleep",     text: "five more minutes..." },
};

/** All she has to say, for a screen reader: the moving bubble is hidden from it. */
export const INTRODUCTION =
  `Hey, my name is ${MASCOT_NAME}! Welcome to ${PRODUCT}. Choose from ${COURSE_COUNT} source-checked courses, ` +
  "ask me anything about them, practise with timed Python and SQL drills, and work through business cases.";

const TYPE_MS: Record<Tone, number> = { say: 34, shout: 48, whisper: 52, think: 44, code: 58 };

/** The wait before the next character. She takes a breath at punctuation. */
export function typingDelay(tone: Tone, typed: string): number {
  const pause = /[.!?]$/.test(typed) ? 5 : /,$/.test(typed) ? 3 : 1;
  return TYPE_MS[tone] * pause;
}

/** How long a finished line stays up, so a slower reader can finish it. */
export function readingTime(text: string): number {
  return 1100 + text.length * 28;
}

/** The line after this one. She only introduces herself once. */
export function nextLine(index: number): number {
  return index + 1 < CHATTER.length ? index + 1 : 1;
}

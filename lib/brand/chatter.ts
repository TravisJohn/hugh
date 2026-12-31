// ── What Boa says on the front page ─────────────────────────────────────────
//
// She talks non-stop about what the app does. Wording and timing only: no AI
// call, nothing recorded. components/landing/MascotChatter.tsx plays it.
//
// She talks about the journey: where someone is, where they want to be, and the
// ways to get there. Do not let her promise accounting rules, a number of
// anything, or something that can't be opened yet.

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

/** The most a bubble holds without outgrowing the space kept for it. */
export const MAX_CHARS: Record<Tone, number> = { say: 105, shout: 30, whisper: 80, think: 80, code: 32 };
export const MAX_BIG_CHARS = 30;

export const CHATTER: readonly Line[] = [
  { tone: "say",     mood: "hello",       big: true, text: `Hey, my name is ${MASCOT_NAME}!` },
  { tone: "say",     mood: "starstruck",  text: "You know the numbers. I know my way around data and AI. We'd make a good team." },
  { tone: "think",   mood: "thinking",    text: "So... where are you at today?" },
  { tone: "whisper", mood: "sideEye",     text: "psst... still ticking things off on paper? no judgement" },
  { tone: "say",     mood: "idle",        text: "Tell me where you want to be. I'll show you a few ways to get there." },
  { tone: "shout",   mood: "shocked",     text: "No schedules!" },
  { tone: "say",     mood: "smug",        text: "Try a bit of this, a bit of that. Skip what you don't fancy." },
  { tone: "code",    mood: "tongueOut",   text: "=IF(stuck, ask_boa, carry_on)" },
  { tone: "say",     mood: "awkward",     text: "Debits and credits? You've got those. I'm here for the new bits." },
  { tone: "think",   mood: "puzzled",     text: "Will AI take your job? Let's look at what it can't do." },
  { tone: "whisper", mood: "puppyEyes",   text: "pick one on the left... then one on the right?" },
  { tone: "shout",   mood: "celebrating", text: "Go on, poke me!" },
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
  `Hey, my name is ${MASCOT_NAME}! Welcome to ${PRODUCT}. Tell me where you are today and where you want to be, ` +
  "and I'll show you a few ways to get there.";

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

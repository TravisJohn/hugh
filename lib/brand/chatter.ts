// ── What Boa says on the front page ─────────────────────────────────────────
//
// She talks non-stop about what the app does. Wording and timing only: no AI
// call, nothing recorded. components/landing/MascotChatter.tsx plays it.
//
// Every line must be true today, for someone who has just arrived: Notes is off
// for new accounts, so she does not offer it. Do not let her promise anything that
// has not shipped. She counts the apps from the shelf itself, and a test holds
// COURSE_COUNT to the catalog.

import { SHELF } from "@/lib/shelf/apps";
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
  { tone: "say",     mood: "starstruck",  text: `Welcome to ${PRODUCT}! It's a bunch of learning apps, all in one place. Pick one!` },
  { tone: "shout",   mood: "celebrating", big: true, text: `${SHELF.length} apps!` },
  { tone: "say",     mood: "idle",        text: "Watch an engine run, take it apart, and pick any piece to see what it does." },
  { tone: "code",    mood: "smug",        text: "git commit -m 'lit a star'" },
  { tone: "say",     mood: "hello",       text: "That's Git Galaxy. You type real Git commands, and every commit lights up a star." },
  { tone: "think",   mood: "thinking",    text: "Hmm... why is learning like walking downhill?" },
  { tone: "say",     mood: "idle",        text: "Math Primers shows you. Six short lessons on the maths behind machine learning." },
  { tone: "whisper", mood: "sideEye",     text: "psst... most of them don't even need an account" },
  { tone: "say",     mood: "hello",       text: `I'm in one too! ${COURSE_COUNT} courses, and we chat each one through until it clicks.` },
  { tone: "shout",   mood: "shocked",     text: "Who approved this?!" },
  { tone: "say",     mood: "idle",        text: "Oh, that's The Case Room. You make the call, then see what an expert would do." },
  { tone: "whisper", mood: "puppyEyes",   text: "I also have dbt drills... please somebody play the dbt drills" },
  { tone: "say",     mood: "celebrating", text: "Code Ninja starts with one little line. Then you grow a whole tree!" },
  { tone: "think",   mood: "puzzled",     text: "What on earth is Redshift? Oh, I've got a cloud guide for that." },
  { tone: "whisper", mood: "asleep",      text: "and there's a sleepy one with stars for bedtime... zzz" },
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
  `Hey, my name is ${MASCOT_NAME}! Welcome to ${PRODUCT}, a bunch of ${SHELF.length} learning apps in one place. ` +
  "Pick one below and have a go. Most open straight away, without an account.";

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

import { RECENT_LINES } from "@/lib/mastery/turnCheck";

/** Shared browser/server limits. Bytes, not characters, bound multilingual text too. */
export const TEXT_LIMITS = {
  requestBytes: 192 * 1024,
  messageBytes: 16 * 1024,
  transcriptBytes: 64 * 1024,
  promptBytes: 128 * 1024,
  topicBytes: 1600,
  contextBytes: 8 * 1024,
  answerBytes: 4 * 1024,
  /** A mastery record pasted from the learner's own AI: their words on every topic of one card. */
  recordBytes: 48 * 1024,
  answers: 5,
} as const;

export class TextInputError extends Error {
  constructor(message: string, public readonly status: 400 | 413 = 400) {
    super(message);
    this.name = "TextInputError";
  }
}

export const textBytes = (text: string): number => new TextEncoder().encode(text).byteLength;

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new TextInputError("Expected a JSON object.");
  return value as Record<string, unknown>;
}

function fields(value: Record<string, unknown>, allowed: string[]): void {
  if (Object.keys(value).some(key => !allowed.includes(key))) throw new TextInputError("Unexpected request field.");
}

function string(value: unknown, name: string, max: number, empty = false): string {
  if (typeof value !== "string" || (!empty && !value.trim())) throw new TextInputError(`${name} must be text${empty ? "" : " and cannot be empty"}.`);
  if (textBytes(value) > max) throw new TextInputError(`${name} is too long. Shorten it and try again.`, 413);
  return value;
}

export interface TextMessage { role: "user" | "assistant"; content: string }
/** Chat alone uses a recent window; summaries/assessments must keep all evidence. */
export function recentTextMessages(messages: TextMessage[], count: number): TextMessage[] {
  const recent = messages.slice(-count);
  let bytes = recent.reduce((n, m) => n + textBytes(m.content), 0);
  while (recent.length > 1 && (bytes > TEXT_LIMITS.transcriptBytes || recent[0].role === "assistant")) {
    bytes -= textBytes(recent.shift()!.content);
  }
  return recent;
}
export interface SessionMessage { role: "hugh" | "learner"; text: string }
interface AnswersBody { topic: string; answers: Array<{ question: string; answer: string }> }
export interface TextBodies {
  /** `milestoneId` names the card being asked about; a course card's prompt is then built on the server. */
  learn: { topic: string; messages: TextMessage[]; focusMode?: boolean; codeModeRequested?: boolean; milestoneId?: string };
  code: { messages: TextMessage[]; context: string };
  cloud: { provider: string; serviceId: string; messages: TextMessage[] };
  summary: { topic: string; messages: TextMessage[] };
  refine: AnswersBody;
  /** A typed topic with its refinement answers, or (narrow Learn) a catalog course. */
  goals: (AnswersBody & { end_date: string }) | PackGoalBody;
  session:
    | { phase: "start"; milestoneId: string }
    | { phase: "turn"; sessionId: string; said: string; recent: SessionMessage[]; focus: string | null; followUp: boolean }
    | { phase: "finish"; sessionId: string }
    | { phase: "record"; milestoneId: string; record: string };
}
export type TextRoute = keyof TextBodies;

/** Start a course from the catalog. The route checks the id against the catalog. */
export interface PackGoalBody { packId: string; end_date: string }

export function isPackGoalBody(body: TextBodies["goals"]): body is PackGoalBody {
  return "packId" in body;
}

/** A catalog id: lowercase letters, digits, - or _ (lib/packs/validate.ts). */
const PACK_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;

/** A checklist ref: `conceptId:n` on a course card, a learning point's id on an older one. */
const TOPIC_REF_BYTES = 128;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuid(value: unknown, name: string): string {
  const id = string(value, name, 36);
  if (!UUID.test(id)) throw new TextInputError(`Invalid ${name.toLowerCase()} ID.`);
  return id;
}

function endDate(b: Record<string, unknown>): string {
  const end_date = string(b.end_date, "End date", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end_date) || !Number.isFinite(Date.parse(end_date)) || new Date(end_date).toISOString().slice(0, 10) !== end_date) throw new TextInputError("End date must be a valid YYYY-MM-DD date.");
  return end_date;
}

function messages(value: unknown, max: number, session = false, allowEmpty = false): TextMessage[] | SessionMessage[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) throw new TextInputError("messages must be a non-empty array.");
  if (value.length > max) throw new TextInputError(`This conversation is too long (maximum ${max} messages). Start a shorter session.`, 413);
  let total = 0;
  const result = value.map(item => {
    const m = object(item);
    fields(m, session ? ["role", "text"] : ["role", "content"]);
    const roles = session ? ["hugh", "learner"] : ["user", "assistant"];
    if (typeof m.role !== "string" || !roles.includes(m.role)) throw new TextInputError("Invalid message role.");
    const text = string(session ? m.text : m.content, "Message", TEXT_LIMITS.messageBytes);
    total += textBytes(text);
    return session ? { role: m.role, text } : { role: m.role, content: text };
  });
  if (total > TEXT_LIMITS.transcriptBytes) throw new TextInputError("This conversation is too long. Shorten it or start a new session.", 413);
  return result as TextMessage[] | SessionMessage[];
}

function answers(body: Record<string, unknown>): AnswersBody {
  const topic = string(body.topic, "Topic", TEXT_LIMITS.topicBytes);
  const source = body.answers === undefined ? [] : body.answers;
  if (!Array.isArray(source)) throw new TextInputError("answers must be an array.");
  if (source.length > TEXT_LIMITS.answers) throw new TextInputError("At most five refinement answers are allowed.", 413);
  return { topic, answers: source.map(value => {
    const a = object(value);
    fields(a, ["question", "answer"]);
    return { question: string(a.question, "Question", 2048), answer: string(a.answer, "Answer", TEXT_LIMITS.answerBytes) };
  }) };
}

function parse(kind: TextRoute, value: unknown): TextBodies[TextRoute] {
  const b = object(value);
  switch (kind) {
    case "learn":
    case "summary": {
      fields(b, kind === "learn" ? ["topic", "messages", "focusMode", "codeModeRequested", "milestoneId"] : ["topic", "messages"]);
      for (const key of ["focusMode", "codeModeRequested"]) {
        if (b[key] !== undefined && typeof b[key] !== "boolean") throw new TextInputError(`${key} must be a boolean.`);
      }
      const milestoneId = b.milestoneId === undefined ? undefined : string(b.milestoneId, "Milestone", 36);
      return {
        topic: string(b.topic, "Topic", TEXT_LIMITS.topicBytes), messages: messages(b.messages, kind === "learn" ? 20 : 100) as TextMessage[],
        focusMode: b.focusMode as boolean | undefined, codeModeRequested: b.codeModeRequested as boolean | undefined,
        ...(milestoneId !== undefined ? { milestoneId } : {}),
      };
    }
    case "code":
      fields(b, ["messages", "context"]);
      return { messages: messages(b.messages, 12) as TextMessage[], context: string(b.context === undefined ? "" : b.context, "Code context", TEXT_LIMITS.contextBytes, true) };
    case "cloud":
      fields(b, ["provider", "serviceId", "messages"]);
      return { provider: string(b.provider, "Provider", 40), serviceId: string(b.serviceId, "Service", 100), messages: messages(b.messages, 12) as TextMessage[] };
    case "refine":
      fields(b, ["topic", "answers"]);
      return answers(b);
    case "goals": {
      // A course start carries no free text at all: a catalog id and a date.
      if ("packId" in b) {
        fields(b, ["packId", "end_date"]);
        const packId = string(b.packId, "Course", 64);
        if (!PACK_ID.test(packId)) throw new TextInputError("Course must be a catalog id.");
        return { packId, end_date: endDate(b) };
      }
      fields(b, ["topic", "answers", "end_date"]);
      return { ...answers(b), end_date: endDate(b) };
    }
    case "session": {
      if (b.phase === "start") {
        fields(b, ["phase", "milestoneId"]);
        return { phase: "start", milestoneId: uuid(b.milestoneId, "Milestone") };
      }
      if (b.phase === "turn") {
        fields(b, ["phase", "sessionId", "said", "recent", "focus", "followUp"]);
        if (typeof b.followUp !== "boolean") throw new TextInputError("followUp must be a boolean.");
        return {
          phase: "turn",
          sessionId: uuid(b.sessionId, "Session"),
          said: string(b.said, "What you said", TEXT_LIMITS.messageBytes),
          recent: messages(b.recent, RECENT_LINES, true, true) as SessionMessage[],
          // Which topic Hugh asked about. It only steers his next question; the
          // route ignores one that isn't on the card.
          focus: b.focus === null ? null : string(b.focus, "Topic", TOPIC_REF_BYTES),
          followUp: b.followUp,
        };
      }
      if (b.phase === "finish") {
        fields(b, ["phase", "sessionId"]);
        return { phase: "finish", sessionId: uuid(b.sessionId, "Session") };
      }
      if (b.phase === "record") {
        fields(b, ["phase", "milestoneId", "record"]);
        return {
          phase: "record",
          milestoneId: uuid(b.milestoneId, "Milestone"),
          record: string(b.record, "Your record", TEXT_LIMITS.recordBytes),
        };
      }
      throw new TextInputError("Invalid phase.");
    }
  }
}

export function parseTextBody<K extends TextRoute>(kind: K, value: unknown): TextBodies[K] {
  return parse(kind, value) as TextBodies[K];
}

/** Only ordinary text is supported: no tools, images, documents, thinking or streams. */
export interface TextCall {
  model: string;
  max_tokens: number;
  system?: string;
  messages: TextMessage[];
  cache_control?: { type: "ephemeral"; ttl?: "5m" | "1h" };
}
export type TextCallGuard = (call: TextCall, attempts?: number) => Promise<void>;

/** Conservative admission allowance, NOT a tokenizer: one token per UTF-8 byte
 * plus generous framing headroom. No chars/4 assumption or cache-read discount.
 * Bound the assembled prompt too, including trusted templates/database context.
 */
export function textReservation(call: TextCall, attempts = 1): number {
  const bytes = textBytes(call.system ?? "") + call.messages.reduce((n, m) => n + textBytes(m.content), 0);
  if (bytes > TEXT_LIMITS.promptBytes) throw new TextInputError("The conversation and its supporting context are too long. Use a shorter session or reduce the notes.", 413);
  if (!Number.isSafeInteger(attempts) || attempts < 1 || attempts > 2 || !Number.isSafeInteger(call.max_tokens) || call.max_tokens < 1 || call.max_tokens > 4096) throw new Error("Invalid text reservation configuration");
  return attempts * (bytes + 1024 + call.messages.length * 64 + call.max_tokens);
}

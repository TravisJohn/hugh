// The routes that record review and mastery results, exercised through their
// real handlers. Two separate fake clients stand in for the learner's own
// session and the service role, so each test can assert WHICH one wrote:
// since migration 058 a learner's session must never write a result.
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

type Result = { data: unknown; error: { message: string; code?: string } | null };

const mocks = vi.hoisted(() => ({
  userDb:    { from: vi.fn() },
  serviceDb: { from: vi.fn() },
  ai:        vi.fn(),
  claude:    vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/auth-helper", () => ({ getAuthenticatedUserId: async () => "alice" }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => mocks.userDb }));
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => mocks.serviceDb }));
vi.mock("@/lib/usage", () => ({ logUsage: vi.fn(), checkUsageAllowed: async () => ({ allowed: true }) }));
// The review quiz route calls the SDK directly rather than through textBudget.
vi.mock("@anthropic-ai/sdk", () => ({
  default: class { messages = { create: mocks.claude }; },
}));
vi.mock("@/lib/observability/record", () => ({ recordOperation: vi.fn() }));
vi.mock("@/lib/claude/prompts", () => ({ stripEmphasis: (s: string) => s }));
vi.mock("@/lib/claude/textRequest", () => ({
  readTextRequest: async (req: NextRequest) => ({ body: await req.json() }),
}));
vi.mock("@/lib/claude/textBudget", () => ({
  createTextMessage: mocks.ai,
  textBudgetResponse: () => null,
}));

import { PATCH } from "@/app/api/tracker/milestones/[id]/route";
import { POST as session } from "@/app/api/tracker/mastery/session/route";
import { POST as quizRoute } from "@/app/api/tracker/review/quiz/route";
import { POST as answerRoute } from "@/app/api/tracker/review/answer/route";
import { POST as submitRoute } from "@/app/api/tracker/review/submit/route";
import { recordOperation } from "@/lib/observability/record";
import { logUsage } from "@/lib/usage";
import { SPOT_CHECK_DONE_LINE, followUpLine, maxTurns, moveOnLine } from "@/lib/mastery/interview";

let userReplies: Result[];
let serviceReplies: Result[];
/** Every filter either client was asked for, in order, so a test can see which rows a write was aimed at. */
let filters: unknown[][];
const userUpdate = vi.fn();
const serviceUpdate = vi.fn();
const userInsert = vi.fn();
const serviceInsert = vi.fn();
const serviceDelete = vi.fn();
const userDelete = vi.fn();
const reply = (data: unknown): Result => ({ data, error: null });
const failure = (message: string, code?: string): Result => ({ data: null, error: { message, code } });

function fakeClient(replies: () => Result[], update: ReturnType<typeof vi.fn>, insert: ReturnType<typeof vi.fn>, del: ReturnType<typeof vi.fn>) {
  const next = () => {
    const r = replies().shift();
    if (!r) throw new Error("Unexpected database query");
    return Promise.resolve(r);
  };
  const filter = (name: string) => (...args: unknown[]) => { filters.push([name, ...args]); return chain; };
  const chain = {
    select: () => chain, eq: filter("eq"), order: () => chain, limit: () => chain,
    is: filter("is"), not: filter("not"), gte: filter("gte"), returns: () => chain,
    maybeSingle: next, single: next,
    then: (resolve: (r: Result) => unknown) => next().then(resolve),
    update, insert, delete: del,
  };
  update.mockReturnValue(chain);
  insert.mockReturnValue(chain);
  del.mockReturnValue(chain);
  return chain;
}

const CHECKLIST = [
  { id: "p1", text: "What VIF measures" }, { id: "p2", text: "When VIF is too high" },
  { id: "p3", text: "Dropping a predictor" }, { id: "p4", text: "Ridge regression" },
];
const owned = (over: Record<string, unknown> = {}) =>
  reply({ id: "card", title: "Collinearity", mastery_validated: false, concept_ids: null, learning_points: CHECKLIST, tracks: { user_id: "alice" }, ...over });
const notMine = reply({ id: "card", title: "Collinearity", mastery_validated: false, concept_ids: null, learning_points: CHECKLIST, tracks: { user_id: "bob" } });

function patch(body: unknown) {
  return PATCH(
    new NextRequest("http://localhost/api/tracker/milestones/card", {
      method: "PATCH", body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
    }),
    { params: Promise.resolve({ id: "card" }) },
  );
}

function sessionCall(body: object) {
  return session(new NextRequest("http://localhost/api/tracker/mastery/session", {
    method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
  }));
}
const startCall  = () => sessionCall({ phase: "start", milestoneId: "card" });
/** A turn answering Hugh's question on `focus`; by default his first question, on the first topic. */
const turnCall   = (said: string, focus: string | null = "p1", followUp = false) =>
  sessionCall({ phase: "turn", sessionId: "sess", said, recent: [], focus, followUp });
const finishCall = () => sessionCall({ phase: "finish", sessionId: "sess" });

/** The server's record of a session in progress. */
const heldSession = (over: Record<string, unknown> = {}) => reply({
  id: "sess", milestone_id: "card", topic_refs: ["p1", "p2", "p3", "p4"],
  covered: [], held: [], turns: 1, finished_at: null,
  created_at: "2026-11-09T00:00:00Z", record_covered: null, card_topic_count: null, ...over,
});

/** The check's reply, as Sonnet would send it. */
function checked(json: object) {
  mocks.ai.mockResolvedValue({
    content: [{ type: "text", text: JSON.stringify({ covered: [], stated: [], corrected: [], reply: "Go on.", ...json }) }],
    usage: { input_tokens: 10, output_tokens: 5 },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  userReplies = [];
  serviceReplies = [];
  filters = [];
  mocks.userDb.from.mockReturnValue(fakeClient(() => userReplies, userUpdate, userInsert, userDelete));
  mocks.serviceDb.from.mockReturnValue(fakeClient(() => serviceReplies, serviceUpdate, serviceInsert, serviceDelete));
});
afterEach(() => { vi.restoreAllMocks(); });

describe("milestone PATCH: results are not the browser's to write", () => {
  it("refuses a mastery result before touching the database", async () => {
    const res = await patch({ masteryValidated: true, masteryScore: 10 });
    expect(res.status).toBe(400);
    expect(mocks.userDb.from).not.toHaveBeenCalled();
    expect(mocks.serviceDb.from).not.toHaveBeenCalled();
  });

  it("refuses another learner's card even though the write would bypass RLS", async () => {
    userReplies.push(notMine);
    expect((await patch({ column: "learn" })).status).toBe(404);
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("reports a failed lookup as an error, not as a missing card", async () => {
    userReplies.push(failure("connection reset"));
    expect((await patch({ column: "learn" })).status).toBe(500);
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("writes a move with the service role, never with the learner's own session", async () => {
    userReplies.push(owned());
    serviceReplies.push(reply(null));
    expect((await patch({ column: "done" })).status).toBe(200);
    expect(serviceUpdate).toHaveBeenCalledWith({ kanban_column: "done", mastery_validated: false });
    expect(userUpdate).not.toHaveBeenCalled();
  });

  it("refuses a review pass before touching the database — only the graded quiz records one", async () => {
    const res = await patch({ reviewValidated: true });
    expect(res.status).toBe(400);
    expect(mocks.userDb.from).not.toHaveBeenCalled();
    expect(mocks.serviceDb.from).not.toHaveBeenCalled();
  });
});

// ── Review quiz ──────────────────────────────────────────────────────────────
const QZ   = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CARD = "11111111-1111-4111-8111-111111111111";
const NOTE = "Variance inflation factor measures how much collinearity inflates a coefficient's variance. " +
             "A VIF above ten is usually read as a warning sign worth investigating.";
const STORED = [
  { question: "What does VIF measure?", options: ["Bias", "Variance inflation", "Fit", "Skew"], correctIndex: 1,
    explanation: "It measures inflation.", source: "measures how much collinearity inflates" },
  { question: "Which VIF is a warning?", options: ["1", "2", "5", "Above ten"], correctIndex: 3,
    explanation: "Above ten is the warning.", source: "A VIF above ten is usually read as a warning" },
];
const quizRow = (over: Record<string, unknown> = {}) =>
  reply({ id: QZ, user_id: "alice", milestone_id: CARD, questions: STORED, ...over });

function post(route: (req: NextRequest) => Promise<Response>, path: string, body: unknown) {
  return route(new NextRequest(`http://localhost/api/tracker/review/${path}`, {
    method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
  }));
}

describe("review quiz generation: the answer key stays on the server", () => {
  beforeEach(() => {
    mocks.claude.mockResolvedValue({
      content: [{ type: "text", text: JSON.stringify(STORED) }],
      usage: { input_tokens: 10, output_tokens: 5 },
    });
  });

  it("stores the quiz with its key using the service role, and sends the browser only the questions", async () => {
    userReplies.push(owned({ id: CARD }), reply([{ title: "VIF", body: NOTE }]));
    serviceReplies.push(reply({ id: QZ }));
    const res = await post(quizRoute, "quiz", { milestoneId: CARD });
    const json = await res.json();
    expect(json).toEqual({ quizId: QZ, questions: STORED.map(({ question, options }) => ({ question, options })) });
    expect(JSON.stringify(json)).not.toMatch(/correctIndex|explanation|source/);
    expect(serviceInsert).toHaveBeenCalledWith({ user_id: "alice", milestone_id: CARD, questions: STORED });
    expect(userInsert).not.toHaveBeenCalled();
  });

  it("fails the request if the quiz cannot be stored — a quiz nobody can grade is worse than none", async () => {
    userReplies.push(owned({ id: CARD }), reply([{ title: "VIF", body: NOTE }]));
    serviceReplies.push(failure("permission denied"));
    const res = await post(quizRoute, "quiz", { milestoneId: CARD });
    expect(res.status).toBe(500);
    expect(logUsage).toHaveBeenCalledWith(expect.objectContaining({ model: "claude-sonnet-4-6", feature: "review/quiz" }));
  });

  it("reports a failed diary read as an error, not as a card with no notes", async () => {
    userReplies.push(owned({ id: CARD }), failure("connection reset"));
    expect((await post(quizRoute, "quiz", { milestoneId: CARD })).status).toBe(500);
    expect(mocks.claude).not.toHaveBeenCalled();
  });
});

describe("review answer: an answer is locked before its key is revealed", () => {
  it("locks the answer with the service role, then reveals that question only", async () => {
    serviceReplies.push(quizRow(), reply(null));
    const res = await post(answerRoute, "answer", { quizId: QZ, questionIndex: 1, choice: 3 });
    expect(await res.json()).toEqual({
      questionIndex: 1, choice: 3, correct: true, correctIndex: 3,
      explanation: "Above ten is the warning.", source: "A VIF above ten is usually read as a warning",
    });
    expect(serviceInsert).toHaveBeenCalledWith({ quiz_id: QZ, question_index: 1, choice: 3 });
    expect(mocks.userDb.from).not.toHaveBeenCalled();
  });

  it("reveals against the first locked answer when the question is answered again", async () => {
    serviceReplies.push(quizRow(), failure("duplicate key", "23505"), reply({ choice: 0 }));
    const res = await post(answerRoute, "answer", { quizId: QZ, questionIndex: 1, choice: 3 });
    expect(await res.json()).toMatchObject({ choice: 0, correct: false, correctIndex: 3 });
  });

  it("refuses another learner's quiz without locking or revealing anything", async () => {
    serviceReplies.push(quizRow({ user_id: "bob" }));
    expect((await post(answerRoute, "answer", { quizId: QZ, questionIndex: 0, choice: 1 })).status).toBe(404);
    expect(serviceInsert).not.toHaveBeenCalled();
  });

  it("refuses a question the quiz does not have", async () => {
    serviceReplies.push(quizRow());
    expect((await post(answerRoute, "answer", { quizId: QZ, questionIndex: 2, choice: 1 })).status).toBe(400);
    expect(serviceInsert).not.toHaveBeenCalled();
  });

  it("reports a failed lock as an error rather than revealing the key anyway", async () => {
    serviceReplies.push(quizRow(), failure("connection reset"));
    const res = await post(answerRoute, "answer", { quizId: QZ, questionIndex: 0, choice: 1 });
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toMatch(/correctIndex/);
  });

  it("reports a failed quiz lookup as an error, not as a missing quiz", async () => {
    serviceReplies.push(failure("connection reset"));
    expect((await post(answerRoute, "answer", { quizId: QZ, questionIndex: 0, choice: 1 })).status).toBe(500);
  });
});

describe("review submit: the server grades and records the pass", () => {
  const locked = (...choices: (number | null)[]) =>
    reply(choices.map((choice, question_index) => ({ question_index, choice })));

  it("records a pass with the service role, never with the learner's own session", async () => {
    serviceReplies.push(quizRow(), locked(1, 3), reply(null));
    const res = await post(submitRoute, "submit", { quizId: QZ, milestoneId: CARD });
    expect(await res.json()).toEqual({ total: 2, correct: 2, passed: true, record: "saved" });
    expect(serviceUpdate).toHaveBeenCalledWith({ review_validated: true });
    expect(mocks.userDb.from).not.toHaveBeenCalled();
  });

  it("records nothing when one answer is wrong", async () => {
    serviceReplies.push(quizRow(), locked(1, 2));
    expect(await (await post(submitRoute, "submit", { quizId: QZ, milestoneId: CARD })).json())
      .toEqual({ total: 2, correct: 1, passed: false, record: "skipped" });
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("does not pass a quiz submitted before every question was answered", async () => {
    serviceReplies.push(quizRow(), locked(1));
    expect(await (await post(submitRoute, "submit", { quizId: QZ, milestoneId: CARD })).json())
      .toMatchObject({ passed: false, record: "skipped" });
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("reports a pass it could not save, so the page can offer to save it again", async () => {
    serviceReplies.push(quizRow(), locked(1, 3), failure("permission denied"));
    const res = await post(submitRoute, "submit", { quizId: QZ, milestoneId: CARD });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ total: 2, correct: 2, passed: true, record: "failed" });
    expect(recordOperation).toHaveBeenCalledWith(expect.objectContaining({ operation: "quiz.submit", outcome: "failed" }));
  });

  it("refuses a quiz submitted against a card it was not generated for", async () => {
    serviceReplies.push(quizRow({ milestone_id: "22222222-2222-4222-8222-222222222222" }));
    expect((await post(submitRoute, "submit", { quizId: QZ, milestoneId: CARD })).status).toBe(404);
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("refuses another learner's quiz", async () => {
    serviceReplies.push(quizRow({ user_id: "bob" }));
    expect((await post(submitRoute, "submit", { quizId: QZ, milestoneId: CARD })).status).toBe(404);
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("does not grade on a dropped answers read, which would fail a learner who answered everything", async () => {
    serviceReplies.push(quizRow(), failure("connection reset"));
    expect((await post(submitRoute, "submit", { quizId: QZ, milestoneId: CARD })).status).toBe(500);
    expect(serviceUpdate).not.toHaveBeenCalled();
  });
});

describe("mastery start: the server opens the session and holds its list", () => {
  const noted = (count: number) => ({ data: null, error: null, count }) as Result;

  it("opens with the service role, sends the list with a turn per topic and a few spare, and spends nothing", async () => {
    userReplies.push(owned(), noted(2));
    serviceReplies.push(reply(null), reply({ id: "sess" }));
    const res = await startCall();
    expect(await res.json()).toEqual({
      sessionId: "sess",
      // An older card: its label is its whole item, so there is no summary to add.
      topics: CHECKLIST.map(p => ({ ref: p.id, label: p.text, summary: null })),
      turnsLeft: maxTurns(CHECKLIST.length),
    });
    expect(serviceInsert).toHaveBeenCalledWith({ user_id: "alice", milestone_id: "card", topic_refs: ["p1", "p2", "p3", "p4"] });
    expect(userInsert).not.toHaveBeenCalled();
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("abandons the last unfinished attempt, so ticks never carry into a new one", async () => {
    userReplies.push(owned(), noted(2));
    serviceReplies.push(reply(null), reply({ id: "sess" }));
    await startCall();
    expect(serviceDelete).toHaveBeenCalledOnce();
  });

  it("leaves a live spot check alone, so starting an interview can't hand back its try or redraw it", async () => {
    userReplies.push(owned(), noted(2));
    serviceReplies.push(reply(null), reply({ id: "sess" }));
    await startCall();
    expect(filters).toContainEqual(["is", "record_covered", null]);
  });

  it("does not open a session it could not clear the way for", async () => {
    userReplies.push(owned(), noted(2));
    serviceReplies.push(failure("permission denied"));
    expect((await startCall()).status).toBe(500);
    expect(serviceInsert).not.toHaveBeenCalled();
  });

  it("reports a session it could not store, rather than a list with nowhere to hold ticks", async () => {
    userReplies.push(owned(), noted(2));
    serviceReplies.push(reply(null), failure("disk full"));
    expect((await startCall()).status).toBe(500);
    expect(recordOperation).toHaveBeenCalledWith(expect.objectContaining({ outcome: "failed" }));
  });

  it("says an older card's list isn't ready, instead of opening a session with no topics", async () => {
    userReplies.push(owned({ learning_points: null }));
    expect((await startCall()).status).toBe(409);
    expect(mocks.serviceDb.from).not.toHaveBeenCalled();
  });

  it("refuses a card with no notes, and reports a failed count as an error, not as no notes", async () => {
    userReplies.push(owned(), noted(0));
    expect((await startCall()).status).toBe(422);
    userReplies.push(owned(), failure("timeout"));
    expect((await startCall()).status).toBe(500);
  });

  it("refuses another learner's card before opening anything", async () => {
    userReplies.push(notMine);
    expect((await startCall()).status).toBe(404);
    expect(mocks.serviceDb.from).not.toHaveBeenCalled();
  });

  it("reports a failed card lookup as an error, not as a missing card", async () => {
    userReplies.push(failure("timeout"));
    expect((await startCall()).status).toBe(500);
  });
});

describe("mastery turn: ticks are earned on the server and held there", () => {
  const SAID = "VIF tells you how much the variance of a coefficient is inflated";
  const QUOTE = "variance of a coefficient is inflated";

  it("holds a verified tick with the service role, and tells the page where it stands and what Hugh asks next", async () => {
    serviceReplies.push(heldSession({ covered: ["p2"], turns: 3 }), reply({ id: "sess" }));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    // p1 answered, p2 already covered, so the next open topic is p3.
    checked({ covered: [{ ref: "p1", quote: QUOTE }], asking: "p3", reply: "Good. What about dropping one?" });
    const res = await turnCall(SAID);
    expect(await res.json()).toEqual({
      reply: "Good. What about dropping one?", covered: ["p2", "p1"], heldCount: 0,
      turnsLeft: maxTurns(4) - 4, focus: "p3", followUp: false,
    });
    expect(serviceUpdate).toHaveBeenCalledWith({ covered: ["p2", "p1"], held: [], turns: 4 });
    expect(userUpdate).not.toHaveBeenCalled();
  });

  it("ticks nothing on a quote the learner never said, and records that it threw one out", async () => {
    serviceReplies.push(heldSession(), reply({ id: "sess" }));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    checked({ covered: [{ ref: "p1", quote: "words nobody ever said" }], asking: "p2" });
    expect((await (await turnCall(SAID)).json()).covered).toEqual([]);
    expect(recordOperation).toHaveBeenCalledWith(expect.objectContaining({ detail: { phase: "turn", rejected: 1, offScript: true } }));
  });

  it("follows up once on a topic the answer missed, in the model's words when it asks about that topic", async () => {
    serviceReplies.push(heldSession(), reply({ id: "sess" }));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    checked({ asking: "p1", reply: "What does it tell you about the coefficient?" });
    const body = await (await turnCall("um I'm not sure")).json();
    expect(body).toMatchObject({ reply: "What does it tell you about the coefficient?", focus: "p1", followUp: true });
  });

  it("moves on after the follow-up, even when that missed too, so one topic can't eat the session", async () => {
    serviceReplies.push(heldSession(), reply({ id: "sess" }));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    checked({ asking: "p2", reply: "Let's leave that. When is VIF too high?" });
    const body = await (await turnCall("still not sure", "p1", true)).json();
    expect(body).toMatchObject({ reply: "Let's leave that. When is VIF too high?", focus: "p2", followUp: false });
  });

  it("says its own line when the model asks about a different topic, so a quote thrown out can't skip one", async () => {
    serviceReplies.push(heldSession(), reply({ id: "sess" }));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    // The model thinks p1 was covered and moves on; the server throws the quote out and stays on p1.
    checked({ covered: [{ ref: "p1", quote: "words nobody ever said" }], asking: "p2", reply: "Great. Now, when is VIF too high?" });
    const body = await (await turnCall(SAID)).json();
    expect(body).toMatchObject({ reply: followUpLine("What VIF measures"), focus: "p1", followUp: true });
  });

  it("starts from the top when the page names a topic that isn't on this card", async () => {
    serviceReplies.push(heldSession({ covered: ["p1"] }), reply({ id: "sess" }));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    checked({});
    const body = await (await turnCall(SAID, "not-a-topic", true)).json();
    expect(body).toMatchObject({ reply: moveOnLine("When VIF is too high"), focus: "p2", followUp: false });
  });

  it("logs what the check cost, under the name the budget gate used", async () => {
    serviceReplies.push(heldSession(), reply({ id: "sess" }));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    checked({});
    await turnCall(SAID);
    expect(mocks.ai.mock.calls[0]![2]).toBe("mastery/session");
    expect(logUsage).toHaveBeenCalledWith(expect.objectContaining({ feature: "mastery/session", model: "claude-sonnet-4-6" }));
  });

  it("still logs the spend on a reply it cannot read, and fails the turn rather than ticking nothing", async () => {
    serviceReplies.push(heldSession());
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    mocks.ai.mockResolvedValue({ content: [{ type: "text", text: "not json" }], usage: { input_tokens: 10, output_tokens: 5 } });
    expect((await turnCall(SAID)).status).toBe(502);
    expect(logUsage).toHaveBeenCalled();
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("does not count a double-send twice", async () => {
    serviceReplies.push(heldSession(), reply(null));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    checked({});
    expect((await turnCall(SAID)).status).toBe(409);
  });

  it("reports a tick it could not hold, rather than showing one the server does not have", async () => {
    serviceReplies.push(heldSession(), failure("permission denied"));
    userReplies.push(owned(), reply([{ title: "Note", body: "x" }]));
    checked({ covered: [{ ref: "p1", quote: QUOTE }] });
    expect((await turnCall(SAID)).status).toBe(500);
    expect(recordOperation).toHaveBeenCalledWith(expect.objectContaining({ outcome: "failed" }));
  });

  it("spends nothing once the session has used all its turns", async () => {
    serviceReplies.push(heldSession({ turns: maxTurns(4) }));
    expect((await turnCall(SAID)).status).toBe(409);
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("spends nothing on a session that has finished", async () => {
    serviceReplies.push(heldSession({ finished_at: "2026-11-05T00:00:00Z" }));
    expect((await turnCall(SAID)).status).toBe(409);
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("spends nothing when every topic is covered and nothing needs taking back", async () => {
    serviceReplies.push(heldSession({ covered: ["p1", "p2", "p3", "p4"] }));
    userReplies.push(owned());
    const res = await turnCall(SAID);
    expect(res.status).toBe(200);
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("refuses a session that isn't this learner's before spending", async () => {
    serviceReplies.push(reply(null));
    expect((await turnCall(SAID)).status).toBe(404);
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("reports a failed session lookup as an error, not as a missing session", async () => {
    serviceReplies.push(failure("timeout"));
    expect((await turnCall(SAID)).status).toBe(500);
  });

  it("reports failed notes as an error on an older card, rather than checking without its authority", async () => {
    serviceReplies.push(heldSession());
    userReplies.push(owned(), failure("timeout"));
    expect((await turnCall(SAID)).status).toBe(500);
    expect(mocks.ai).not.toHaveBeenCalled();
  });
});

describe("mastery finish: the server adds up the ticks it holds and records the result", () => {
  it("validates a first pass at 70% with the service role, without a model call", async () => {
    serviceReplies.push(heldSession({ covered: ["p1", "p2", "p3"] }), reply(null), reply(null));
    userReplies.push(owned());
    expect(await (await finishCall()).json()).toEqual({
      score: 7, headline: "You covered 3 of 4 topics.", missed: ["Ridge regression"], corrections: [],
      covered: ["p1", "p2", "p3"], passed: true, record: "saved",
    });
    expect(serviceUpdate).toHaveBeenCalledWith({
      mastery_validated: true, mastery_score: 7, mastery_feedback: "You covered 3 of 4 topics. Not covered: Ridge regression.",
    });
    expect(userUpdate).not.toHaveBeenCalled();
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("records nothing on a first attempt under 70%", async () => {
    serviceReplies.push(heldSession({ covered: ["p1", "p2"] }), reply(null));
    userReplies.push(owned());
    expect(await (await finishCall()).json()).toMatchObject({ score: 5, passed: false, record: "skipped" });
    expect(serviceUpdate).not.toHaveBeenCalledWith(expect.objectContaining({ mastery_score: 5 }));
  });

  it("logs a practice run on a mastered card without touching the validated flag", async () => {
    serviceReplies.push(heldSession({ covered: ["p1"] }), reply(null), reply(null));
    userReplies.push(owned({ mastery_validated: true }));
    await finishCall();
    expect(serviceUpdate).toHaveBeenCalledWith({ mastery_score: 2, mastery_feedback: expect.stringContaining("1 of 4") });
  });

  it("gives the same result for the same ticks, every time", async () => {
    const run = async () => {
      serviceReplies.push(heldSession({ covered: ["p1", "p2", "p3"] }), reply(null), reply(null));
      userReplies.push(owned());
      return (await finishCall()).json();
    };
    expect(await run()).toEqual(await run());
  });

  it("reports a result it could not save, and leaves the session open so saving needs no repeat", async () => {
    serviceReplies.push(heldSession({ covered: ["p1", "p2", "p3", "p4"] }), failure("permission denied"));
    userReplies.push(owned());
    const res = await finishCall();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ score: 10, passed: true, record: "failed" });
    expect(serviceUpdate).toHaveBeenCalledOnce();
    expect(recordOperation).toHaveBeenCalledWith(expect.objectContaining({ outcome: "failed" }));
  });

  it("closes the session once the result is safe", async () => {
    serviceReplies.push(heldSession({ covered: ["p1", "p2", "p3", "p4"] }), reply(null), reply(null));
    userReplies.push(owned());
    await finishCall();
    expect(serviceUpdate).toHaveBeenLastCalledWith({ finished_at: expect.any(String) });
  });

  it("keeps the result when only closing the session fails", async () => {
    serviceReplies.push(heldSession({ covered: ["p1", "p2", "p3", "p4"] }), reply(null), failure("timeout"));
    userReplies.push(owned());
    expect(await (await finishCall()).json()).toMatchObject({ passed: true, record: "saved" });
  });

  it("refuses to finish with no turns, so opening a practice run can't replace a real score", async () => {
    serviceReplies.push(heldSession({ turns: 0 }));
    expect((await finishCall()).status).toBe(409);
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("refuses a session that has already finished", async () => {
    serviceReplies.push(heldSession({ finished_at: "2026-11-05T00:00:00Z" }));
    expect((await finishCall()).status).toBe(409);
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("refuses a session on another learner's card before recording anything", async () => {
    serviceReplies.push(heldSession({ covered: ["p1", "p2", "p3", "p4"] }));
    userReplies.push(notMine);
    expect((await finishCall()).status).toBe(404);
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("counts against the list the session began with, so trimming the checklist mid-session can't raise the share", async () => {
    serviceReplies.push(heldSession({ covered: ["p1"] }), reply(null));
    userReplies.push(owned({ learning_points: [CHECKLIST[0]] }));
    expect(await (await finishCall()).json()).toMatchObject({ score: 2, passed: false });
  });
});

// ── A record from the learner's own AI, and the spot check that confirms it ─

const RECORD = [
  "HUGH-RECORD v1 card",
  "## [p1] What VIF measures",
  "VIF tells you how much the variance of a coefficient is inflated",
  "## [p2] When VIF is too high above ten it is a warning",
  "people usually start to worry once it goes past ten",
  "## [p3] Dropping a predictor",
  "you can drop one of the correlated predictors and refit the model",
  "## [p4] Ridge regression",
  "(nothing)",
  "END-HUGH-RECORD",
].join("\n");
const P1 = "variance of a coefficient is inflated";
const P2 = "start to worry once it goes past ten";
const P3 = "drop one of the correlated predictors";

const recordCall = (record: string) => sessionCall({ phase: "record", milestoneId: "card", record });
const counted = (count: number) => ({ data: null, error: null, count }) as Result;
const notes = reply([{ title: "Note", body: "x" }]);

/** The server's record of a spot check: a draw from what the record showed, started just now. */
const spotSession = (over: Record<string, unknown> = {}) => heldSession({
  topic_refs: ["p1", "p2", "p3"], record_covered: ["p1", "p2", "p3"], card_topic_count: 4,
  created_at: new Date().toISOString(), turns: 1, ...over,
});

describe("mastery record: a pasted record is checked, and a passing one only starts a spot check", () => {
  it("draws a spot check from what the record showed, holds it on the server, and writes no result yet", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(0), reply(null), reply({ id: "spot" }));
    checked({ covered: [{ ref: "p1", quote: P1 }, { ref: "p2", quote: P2 }, { ref: "p3", quote: P3 }] });
    expect(await (await recordCall(RECORD)).json()).toEqual({
      verdict: "spot-check", score: 7, sessionId: "spot",
      // Names only: the spot check is asked without the course's sentences.
      topics: CHECKLIST.slice(0, 3).map(p => ({ ref: p.id, label: p.text, summary: null })),
      turnsLeft: 6, checksLeft: 2, minutes: 15,
    });
    expect(serviceInsert).toHaveBeenCalledWith({
      user_id: "alice", milestone_id: "card", topic_refs: ["p1", "p2", "p3"],
      record_covered: ["p1", "p2", "p3"], card_topic_count: 4,
    });
    expect(serviceUpdate).not.toHaveBeenCalledWith(expect.objectContaining({ mastery_score: expect.anything() }));
    expect(userUpdate).not.toHaveBeenCalled();
    expect(logUsage).toHaveBeenCalledWith(expect.objectContaining({ feature: "mastery/session", model: "claude-sonnet-4-6" }));
  });

  it("closes a live spot check on this card before drawing, so two draws are never open at once", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(1), reply(null), reply({ id: "spot" }));
    checked({ covered: [{ ref: "p1", quote: P1 }, { ref: "p2", quote: P2 }, { ref: "p3", quote: P3 }] });
    await recordCall(RECORD);
    expect(serviceUpdate).toHaveBeenCalledWith({ finished_at: expect.any(String) });
    expect(filters).toContainEqual(["not", "record_covered", "is", null]);
    expect(serviceUpdate.mock.invocationCallOrder[0]).toBeLessThan(serviceInsert.mock.invocationCallOrder[0]);
  });

  it("tells a record that would not pass what it is missing, and writes and draws nothing", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(0));
    checked({ covered: [{ ref: "p1", quote: P1 }] });
    expect(await (await recordCall(RECORD)).json()).toEqual({
      verdict: "not-yet", score: 2, headline: "You covered 1 of 4 topics.",
      missed: ["When VIF is too high", "Dropping a predictor", "Ridge regression"], corrections: [], covered: ["p1"],
    });
    expect(serviceInsert).not.toHaveBeenCalled();
    expect(serviceUpdate).not.toHaveBeenCalled();
  });

  it("ticks nothing on a quote that is not in the record", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(0));
    checked({ covered: [{ ref: "p1", quote: P1 }, { ref: "p2", quote: P2 }, { ref: "p3", quote: "ridge shrinks the coefficients towards zero" }] });
    expect(await (await recordCall(RECORD)).json()).toMatchObject({ verdict: "not-yet", covered: ["p1", "p2"] });
  });

  it("ticks nothing on a quote taken from a heading, which the learner's AI wrote, not the learner", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(0));
    checked({ covered: [{ ref: "p2", quote: "VIF is too high above ten it is a warning" }] });
    expect(await (await recordCall(RECORD)).json()).toMatchObject({ verdict: "not-yet", covered: [] });
  });

  it("refuses another card's record before spending anything, in its own words", async () => {
    userReplies.push(owned());
    const res = await recordCall(RECORD.replace("v1 card", "v1 other-card"));
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ problem: "wrong-card" });
    expect(mocks.ai).not.toHaveBeenCalled();
    expect(mocks.serviceDb.from).not.toHaveBeenCalled();
  });

  it("refuses once today's spot checks are used, before paying for the check", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(3));
    const res = await recordCall(RECORD);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/spot checks for today/);
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("counts only the last 24 hours' spot checks", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(3));
    await recordCall(RECORD);
    expect(filters).toContainEqual(["gte", "created_at", expect.any(String)]);
  });

  it("reports a failed count as an error, never as checks left", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(failure("timeout"));
    expect((await recordCall(RECORD)).status).toBe(500);
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("fails a garbled check, rather than telling the learner their record covered nothing", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(0));
    mocks.ai.mockResolvedValue({ content: [{ type: "text", text: "They did well." }], usage: { input_tokens: 10, output_tokens: 5 } });
    expect((await recordCall(RECORD)).status).toBe(502);
    expect(serviceInsert).not.toHaveBeenCalled();
    expect(logUsage).toHaveBeenCalled();
  });

  it("refuses a second spot check started at the same moment, rather than holding two draws", async () => {
    userReplies.push(owned(), notes);
    serviceReplies.push(counted(0), reply(null), failure("duplicate key", "23505"));
    checked({ covered: [{ ref: "p1", quote: P1 }, { ref: "p2", quote: P2 }, { ref: "p3", quote: P3 }] });
    expect((await recordCall(RECORD)).status).toBe(409);
  });

  it("refuses another learner's card before reading the record", async () => {
    userReplies.push(notMine);
    expect((await recordCall(RECORD)).status).toBe(404);
    expect(mocks.ai).not.toHaveBeenCalled();
  });
});

describe("the spot check's turns: few, timed, and never back over a topic", () => {
  const SAID = "VIF tells you how much the variance of a coefficient is inflated";

  it("refuses a turn once its minutes are up, and spends nothing", async () => {
    serviceReplies.push(spotSession({ created_at: new Date(Date.now() - 60 * 60_000).toISOString() }));
    const res = await turnCall(SAID);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/passed its 15 minutes/);
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("allows a question and one follow-up per drawn topic, and no more", async () => {
    serviceReplies.push(spotSession({ turns: 6 }));
    expect((await turnCall(SAID)).status).toBe(409);
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("tells the model it is a spot check, with no notes", async () => {
    serviceReplies.push(spotSession(), reply({ id: "sess" }));
    userReplies.push(owned(), notes);
    checked({ asking: "p1", reply: "Can you give me an example?" });
    await turnCall("not sure");
    const prompt = mocks.ai.mock.calls[0]![3].messages[0].content as string;
    expect(prompt).toContain("running a short spoken spot check");
    expect(prompt).toContain("Never go back to an earlier topic.");
  });

  it("ends after the last drawn topic's follow-up, instead of going back to one it missed", async () => {
    serviceReplies.push(spotSession({ covered: ["p2"] }), reply({ id: "sess" }));
    userReplies.push(owned(), notes);
    checked({ asking: "p1", reply: "Let's go back to the first one." });
    const body = await (await turnCall("no idea", "p3", true)).json();
    expect(body).toMatchObject({ focus: null, reply: SPOT_CHECK_DONE_LINE });
  });
});

describe("the spot check's finish: confirmed, the record's score is written; not, nothing is", () => {
  it("writes the record's score once every drawn topic held up, and says how it was earned", async () => {
    serviceReplies.push(spotSession({ covered: ["p1", "p2", "p3"] }), reply(null), reply(null));
    userReplies.push(owned());
    expect(await (await finishCall()).json()).toEqual({
      score: 7, headline: "You covered 3 of 4 topics.", missed: ["Ridge regression"], corrections: [],
      covered: ["p1", "p2", "p3"], passed: true, record: "saved",
      spotCheck: { confirmed: true, asked: ["What VIF measures", "When VIF is too high", "Dropping a predictor"], missed: [] },
    });
    expect(serviceUpdate).toHaveBeenCalledWith({
      mastery_validated: true, mastery_score: 7,
      mastery_feedback: "You covered 3 of 4 topics. Not covered: Ridge regression.\n\nConfirmed by a spot check on: What VIF measures; When VIF is too high; Dropping a predictor.",
    });
    expect(userUpdate).not.toHaveBeenCalled();
    expect(mocks.ai).not.toHaveBeenCalled();
  });

  it("writes nothing when a drawn topic did not hold up, even as practice on a mastered card", async () => {
    serviceReplies.push(spotSession({ covered: ["p1", "p3"] }), reply(null));
    userReplies.push(owned({ mastery_validated: true }));
    expect(await (await finishCall()).json()).toMatchObject({
      passed: false, record: "skipped",
      spotCheck: { confirmed: false, missed: ["When VIF is too high"] },
    });
    expect(serviceUpdate).not.toHaveBeenCalledWith(expect.objectContaining({ mastery_score: expect.anything() }));
    expect(serviceUpdate).toHaveBeenCalledWith({ finished_at: expect.any(String) });
  });

  it("counts a spot check left before its first answer as not confirmed, and writes nothing", async () => {
    serviceReplies.push(spotSession({ turns: 0 }), reply(null));
    userReplies.push(owned());
    expect(await (await finishCall()).json()).toMatchObject({ passed: false, spotCheck: { confirmed: false } });
    expect(serviceUpdate).not.toHaveBeenCalledWith(expect.objectContaining({ mastery_score: expect.anything() }));
  });

  it("scores against the card as it stood when the record was read", async () => {
    serviceReplies.push(spotSession({ covered: ["p1", "p2", "p3"], card_topic_count: 3 }), reply(null), reply(null));
    userReplies.push(owned());
    expect(await (await finishCall()).json()).toMatchObject({ score: 10, passed: true });
  });
});

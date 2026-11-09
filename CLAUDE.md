# CLAUDE.md — Hugh

## What is Hugh?
Hugh is an AI-powered **learning platform** for data and analytics. A learner
picks a topic, Hugh generates a track of milestone cards, and the learner works
through them — asking questions, keeping a learning diary, proving mastery out
loud, drilling code, and working business cases. Named after the first person who
interviewed the founder.

It began as a mock-interview trainer. That loop was deleted on 2026-08-24
along with the standalone `/tracker` board — both were legacy, and the second
had become the unhardened path into track generation. **The learning loop is
the product.** Its mic input (`useSpeechRecognition`) was never interview-only
and survives in `/mastery`.

Hugh stopped speaking on 2026-11-05. Realtime voice and ElevenLabs were both
removed: Claude has no live voice, and the owner no longer wanted the spoken
lines. In `/mastery`, the learner talks a card through with their own AI from a
brief Hugh gives them, pastes back the record, and confirms it in a short spoken
spot check; or Hugh asks about the topics himself, on screen, and the learner
answers out loud. The old path is on the `parked/voice-before-claude` tag. Past voice spend
stays in `/admin`, so `tts_chars`, `reserve_tts` and the old rates stay too.

`/learn` — a second, standalone "Focused Learning" chat with its own topic
picker — was deleted on 2026-08-31 for the same reason. Nothing in the app
linked to it (the `/home` grid points at `/home/learn`), so it was reachable
only by typing the URL, and a session saved from it created a `tracks` row with
no `goal_id` — which the board page can never find, because it looks a track up
BY its goal. Do not reintroduce a chat surface outside `/study/[goalId]/ask`.
`components/learn/` survives; it is what that page is built from.

### The surfaces
| Route | What it is |
|---|---|
| `/home` | Activity grid — the logged-in landing page |
| `/home/learn` → `/study/[goalId]` | Choose a course (one group at a time), then the goal's Kanban track |
| `/study/[goalId]/ask` | Ask Hugh — tutor chat, diary, focus timer |
| `/review/[milestoneId]` | Diary-grounded review quiz |
| `/mastery/[milestoneId]` | Prove mastery: the learner talks the card through with their own AI (ChatGPT, Claude or Gemini) from a brief Hugh gives them, and pastes back the record it prints. Sonnet ticks the topics the record explains; a record that would pass is confirmed by a 3-topic spoken spot check before the server records its score. Or, as the fallback, Hugh asks about each topic himself, with the course's own sentence on screen, and the learner answers by mic |
| `/code/start` · `/code/drill` · `/code` | Pattern map, timed fluency drills, free-form Python sandbox |
| `/cases` · `/cases/lab` | The Case Room (judgment cases) · Case Lab (long-form + CSV) |
| `/cloud` | Cloud-services reference — assistant, margin notes, and a review list |
| `/notes` | Screenshot + reasoning workspace with per-image Coach threads |
| `/monitor` | Monitor — hand-kept tracking: Skills · Job Applications (résumés/cover letters + applications) · Your Usage |
| `/admin` | Admin console — users, approvals, usage and cost |

The public landing page (`/`) presents three pillars — **Learn**, **Apply**
(code), **Show** (cases). All three are live; keep that page honest when a
pillar's scope changes.

## Tech Stack
| Layer | Tool |
|---|---|
| Frontend + Backend | Next.js 16 (App Router, Turbopack), React 19, deployed on Vercel |
| Database + Auth + Storage | Supabase (PostgreSQL + Supabase Auth) |
| LLM — Anthropic | Claude API (model per route — see Model Selection below) |
| LLM — OpenAI | Admin architecture assistant only |
| STT | Web Speech API (Chrome/Edge only) — a browser API, **not on-device**: Chrome sends the audio to Google |
| In-browser Python | Pyodide (`lib/code/pyodide.worker.ts`) — code drills and sandbox |
| In-browser SQL | DuckDB-WASM (`lib/code/duckdbClient.ts`) |
| Editor | CodeMirror (`@uiw/react-codemirror`) |
| Styling | Tailwind CSS v4 |

Route gating and session refresh live in **`proxy.ts`** — Next 16's rename of
`middleware.ts`. There is no `middleware.ts`; don't add one.

## Model Selection
Pick the model per route by the job, not a blanket default — input tokens are the
bulk of Claude spend, so cheap routes should use the cheap model:

- **`claude-sonnet-4-6`** ($3/$15 per MTok) — reasoning-heavy generation where
  quality matters: track generation, backlog priority, quiz generation, diary
  fact-check, learn/summarize, mastery's **turn check** (which topics a turn
  covered, and Hugh's next question) and **record check** (which topics a
  pasted record explains), document topic extraction, the Notes Coach (it reads screenshots), Notes summarise.
- **`claude-haiku-4-5`** ($1/$5 per MTok — 5× cheaper input) — classification and
  short, low-stakes generation: similarity checks, hints, 5-whys refinement
  questions, learn/chat, cloud/chat, code/chat, the topic-domain gate.
- **OpenAI** — `gpt-4o` for the admin architecture assistant, and nothing else.

When in doubt, default to Sonnet. Only move a route to Haiku after confirming the
output quality holds.

### Every route names its model once
A route must declare `const MODEL = "…"` (or bind a local, where the model varies
by phase) and use that **one** binding for both the API call and the usage log.
Never repeat the model string — the two must not be able to drift apart.

## Usage and cost accounting
Every route that spends tokens **must** call `logUsage` with its `model`. A route
that calls `enforceUsageGate` but never logs is a bug: it checks the learner's
budget and then spends against it invisibly.

- Rates live in `lib/pricing.ts` — pure and unit-tested. `lib/usage.ts` re-exports
  them for the existing importers.
- Cost is computed **per log row**, at that row's own model rate, and then summed.
  Never apply one blended rate to an aggregate: Hugh's models differ by up to 20×,
  so aggregate-then-price silently mis-states spend.
- Adding a model means adding it to `MODEL_RATES`. An unknown model falls back to
  the most expensive Claude rate, so unknown spend is over-stated, never hidden,
  and `logUsage` warns in dev.
- Retry loops accumulate tokens across attempts — a discarded attempt still costs
  money and must still be logged.
- A route gates and logs under **one `feature` name**. Logging a call gives its
  reservation back (migration 062); with a mismatch the claim stays held for its
  full 150 s, on top of the real spend, and learners are refused early
  (`lib/usageNames.test.ts`).
- Adding a Claude model also means adding its `@subscription` twin at $0 (a test
  fails otherwise) — see local plan mode below.

### Local plan mode (`npm run dev:subscription`)
The owner can run Hugh locally on their own Claude plan instead of the API key
(docs/claude-subscription-local-mode.md). Local only, owner only; a production
build with the flag set fails. What it asks of new code:
- In app code, get a Claude client from `claudeClient()` (`lib/claude/client.ts`),
  never `new Anthropic(...)`. Its `create` takes text in and text out only; a
  route that reads screenshots builds an `ImageCall` (`lib/claude/imageInput.ts`)
  and goes through `createImageMessage`. (The two offline operator scripts stay
  on the API key.)
- A route that calls Claude shows plan failures through `textBudgetResponse`
  or `planFailureResponse`.
- A route that pays OpenAI calls `paidServiceOffResponse` before
  its usage gate: the plan covers Claude only.

Guard tests read the routes and fail when any of these is missing.

**`learner_notes` is not the `/notes` workspace.** The margin (`lib/margin/`,
`components/margin/`, migration 045) is a plain textarea that saves — one note
per learner per thing-being-read, no images, no threads, no AI. `/notes` is
screenshot-first: a `notes` row has no body column at all, and every thread
hangs off an uploaded image read by a vision model. They answer different
questions and neither can carry the other's data model.

The margin is keyed `(surface, ref_id)`, not `(provider, service_id)` — Cloud
Skills is the first surface to have one, not the only one that should. Each row
snapshots its own `ref_label` and `ref_href`, refreshed on every save, so the
review list never needs a per-surface resolver to render a note. Adding a
surface means adding it to `MARGIN_SURFACES` in `types/margin.ts`; it is not a
migration. **The margin spends no tokens** — Cloud Skills browsing is a
zero-runtime-AI surface and the pad must not be what changes that.

**`activity_events` is not `usage_logs`.** Monitor's Usage view reads a separate
table that records *that a surface was used*, one row per learner per surface per
day. Do not merge the two. `usage_logs` records token spend, and three surfaces
spend nothing — Cases and Case Lab are static JSON, code drills run in Pyodide —
so their calendars would be permanently blank on `usage_logs` alone. Adding page
views to `usage_logs` would also corrupt the per-row per-model cost maths. The
two also speak different vocabularies: `usage_logs.feature` is route-level
(`learn/chat`), `activity_events.feature` is surface-level (`ask`).

## Environment Variables
All secrets live in `.env.local` (never committed). See `.env.example` for the
full list with notes on what each one gates.

- `NEXT_PUBLIC_` prefix → safe for client-side use
- All other keys → server-side only: read them from `/app/api/**` route handlers,
  Server Components, or `lib/**` modules marked `import "server-only"`

```
ANTHROPIC_API_KEY               # required
NEXT_PUBLIC_SUPABASE_URL        # required, public by design
NEXT_PUBLIC_SUPABASE_ANON_KEY   # required, public by design
SUPABASE_SERVICE_ROLE_KEY       # required, bypasses RLS — never expose
OPENAI_API_KEY                  # optional — gates the admin architecture assistant
OPENAI_MODEL                    # optional — admin architecture assistant
HUGH_ADMIN_URL                  # optional — admin architecture assistant
SUPABASE_ACCESS_TOKEN           # optional — only for scripts/run-migration.ts
HUGH_SUBSCRIPTION_OWNER_ID      # optional — local plan mode only: the one user it serves
HUGH_TEST_USER_PASSWORD         # optional — local test scripts only: the test learner's password
```

## Folder Structure
```
app/                        # Pages and API routes only — no business logic here
  api/                      # admin · architecture · auth · cases · cloud · code
                            # dashboard · learn · notes · tracker
  (auth)/                   # login, signup
  home/                     # activity grid + /home/learn topic picker
  study/[goalId]/           # track board, ask page
  review/ · mastery/        # milestone review quiz, prove-mastery
  code/ · cases/ · cloud/ · notes/ · admin/
  monitor/                  # Monitor — Skills · Applications · Usage (tabs, ?view=)
components/                 # one folder per surface, plus ui/ primitives and
                            # brand/ (HughOrb, the mascot)
lib/
  supabase/                 # client.ts (browser), server.ts (routes), service.ts
  claude/                   # prompts and parsers
  calendar.ts               # calendar-heatmap bucketing (pure, tested, shared)
  pricing.ts                # per-model rates (pure, tested)
  usage.ts                  # logging, quota gates (server-only)
  margin/                   # the margin: pure rules (tested) + server read
  brand/                    # the Orb: geometry and moods (pure, tested)
  tracker/ · learn/ · code/ · cases/ · case-lab/ · cloud/ · notes/ ·
  mastery/ · documents/ · askcode/ · pomodoro/ · architecture/ · monitor/
hooks/                      # useInterview, useNotes, usePomodoro, …
types/                      # Shared TypeScript interfaces
utils/                      # Pure helpers
supabase/migrations/        # Numbered SQL migration files
tools/architecture-dashboard/  # Local admin dashboard (built by predev/prebuild)
```

## Architecture Rules — Read These First

### 1. Never call external APIs from the client
Anthropic and OpenAI are server-side only. All calls go through
`/app/api/**` routes. The browser never sees these API keys.

### 2. One source of truth for session state
A screen's hook owns its state; components receive state and handlers via props
and do not fetch independently. `useNotes` / `useNotesLayout` own the Notes
workspace; `useTrackStatusWatch` owns "is this track built yet".

### 3. One track-build state machine
A track is built in exactly one shape, whatever started it:
```
pending → after() runs generateTrack → ready | failed
```
Watched by `useTrackStatusWatch` (Realtime + 3s poll + hard timeout). Three
routes drive it — `dashboard/goals`, `goals/document/approve`, and
`goals/[id]/retry` — and each must set `maxDuration`, gate the spend it
causes, and settle the status in both the success and failure branch. Do not
add a fourth path that generates a track synchronously; that was
`/api/tracker/generate`, and it was deleted for having no `maxDuration`, no
usage gate and no domain gate.

`generateTrack` takes either a topic (the model builds the milestones) or a
`{ kind: "pack", packId }` source (narrow Learn: the milestones are a reference
pack's authored cards, `lib/packs/track.ts`). A pack build makes no model call,
so `dashboard/goals` and `retry` skip the usage gate and the topic gate for it;
the catalog (`lib/packs/catalog.ts`) is its gate, and the rebuild ceiling still
holds. Both kinds share one board writer and one provenance row.

Whether a build is *still running* or *dead* is decided in one place:
`lib/tracker/buildState.ts` (pure, unit-tested). The card, the track page and
the retry route all read it, so the Rebuild button appears exactly where the
server would accept it. Never re-derive that rule inline.

### 4. No scroll on any screen
Every screen must fit within the viewport height. Use `h-screen`, flex column
layouts, and `min-h-0` on flex children to prevent overflow. If content risks
overflowing, reduce padding or font sizes — never add scroll.

**Exception — the two records tools, `/notes` and `/monitor`.** Both are
document-style tools rather than teaching surfaces: they hold a growing pile of
the learner's own material, so their panes scroll *internally* while the page
itself stays locked to the viewport (`h-screen`, no page scroll). Notes has three
panes (tree · screenshots · thread); Monitor has two per view. Six skills fit a
screen, but forty job applications and half a year of diary entries do not.

These are the only two screens permitted to scroll inside their panes, and the
exception is drawn at *records tools*, not at "screens with a lot on them". A
teaching surface that outgrows the viewport should lose padding or gain
pagination — never a scrollbar.

Those panes are also user-resizable and individually collapsible. The geometry
lives in `lib/notes/layout.ts` (pure, unit-tested) and is driven by
`useNotesLayout`; a collapsed pane becomes a clickable rail, never nothing. Pane
components take their width from the workspace wrapper — they must not set their
own widths.

The public landing page (`/`) is marketing, not an app screen, and scrolls
normally.

### 5. A failure must be distinguishable from a wait
No surface may show one message for "still working" and "broken". If a state
can end in failure, the failure needs its own copy and its own way out — a
retry that reuses the existing machine, not advice to refresh or to delete and
start over. Reads that fail are the same rule: never render a dropped query
error as empty data, because "you have nothing" and "we could not load it" are
different sentences to the person reading them.

### 6. TypeScript strict mode — no `any`
All components, hooks, API handlers, and utility functions are fully typed. The
codebase currently has zero `any` and zero `@ts-ignore` — keep it that way.

### 7. Pure logic goes in a testable module
Anything with real branching — layout geometry, scoring, parsing, pricing, heat —
belongs in a pure `lib/**` module with unit tests beside it, not inline in a
component or a route that imports `server-only`. See `lib/notes/layout.ts`,
`lib/code/heat.ts`, `lib/pricing.ts`.

## Supabase Conventions
- `lib/supabase/client.ts` in client components (`createBrowserClient`)
- `lib/supabase/server.ts` in API routes and server components (`createServerClient`)
- `lib/supabase/service.ts` for service-role work that must bypass RLS
- All schema changes go in `supabase/migrations/` as numbered SQL files
- Migrations are **forward-only** — there is no rollback tooling. Apply them via
  the Supabase Dashboard SQL editor, or `scripts/run-migration.ts` with
  `SUPABASE_ACCESS_TOKEN` set. Applying is a manual step: shipping code that
  depends on an unapplied migration will break at runtime.
- Row Level Security must be enabled on all tables
- **Results are server-written.** Since migration 058, a learner's own session
  cannot write `milestones.review_validated`, `mastery_validated`,
  `mastery_score` or `mastery_feedback`. The server records them with the
  service role after it grades (`lib/mastery/outcome.ts`,
  `lib/tracker/reviewGrading.ts`, `lib/tracker/milestonePatch.ts`). A
  learner's session may only UPDATE `kanban_column`, `position`,
  `learning_points`, `coverage` and `summary_doc(_at)`, and INSERT a card's
  basic fields. If a learner-written write starts failing, grant that one
  column in a new migration; never grant the table back. The milestone PATCH
  route accepts no results at all.
- **Mastery's ticks are server-held.** A tick is what writes the result, so since
  migration 063 they live in `mastery_sessions`, written only by
  `tracker/mastery/session`: RLS on, no learner policy, no learner privilege. A
  row holds which topics, never the learner's words, and expires after 7 days.
  Each tick must quote the learner, and the server checks the quote is in what
  they said (`lib/mastery/turnCheck.ts`).
- **A spot check is drawn and held by the server.** Since migration 064 a
  `mastery_sessions` row can be a spot check: `record_covered` (the topics a
  pasted record explained) and `card_topic_count`, set together or not at all.
  Its `topic_refs` are 3 drawn from `record_covered` on the server
  (`lib/mastery/record.ts`), never sent by the browser. A partial unique index
  allows one live spot check per learner per card, and only a confirmed one
  writes the record's score. The pasted record is read for one call and never
  stored, so the row still holds refs only.
- **A card's concepts are server-written.** `milestones.concept_ids`
  (migration 060) names the reference-pack concepts a course card teaches, as
  `packId:conceptId`. Grounding keys off it, so no learner grant ever includes
  it. Never ground a card in `learning_goals.pack_id`: learners can write
  `learning_goals`, so that column is display only.
- **A course card is judged against its syllabus.** `lib/packs/grounding.ts`
  is the one place a card's pack is read. Ask (`learn/chat`, given the
  card's `milestoneId`), mastery, the diary check and the review quiz all take the card's syllabus from it, rendered
  by `renderCardSyllabus` or as plain data; none of them imports a pack. On
  a course card, mastery criteria come from the pack's key points, never
  `learning_points`. A listed wrong belief left uncorrected fails the card
  whatever the score, and the feedback quotes the pack's correction and
  source. A card with no `concept_ids` keeps every old behaviour, except in
  mastery, where its checklist is its own `learning_points` (built on first
  open) and turns are judged against its notes. A course
  card whose pack can't be loaded is refused with its own message, never
  taught ungrounded.
- **The review answer key never reaches the browser.** Since migration 059 the
  quiz route stores each quiz with its key in `review_quizzes` and sends the
  questions only. `tracker/review/answer` locks one answer per question (the
  primary key is the lock) and only then reveals that question's key;
  `tracker/review/submit` grades the locked answers and writes the pass. Both
  tables have RLS on, no learner policy and no learner privilege — service
  role only. Do not add a learner read policy "for convenience"; it would
  publish the key.
- **Retention:** what a learner made (including `goal_answers`) is kept until
  they delete it. Only temporary or system records expire, by pg_cron jobs in
  migrations 052, 059 and 063. The windows live in `lib/retention.ts`, which `/privacy` renders
  and a test holds equal to the SQL — adding an expiry means changing both.

## Key Design Decisions
| Decision | Choice | Reason |
|---|---|---|
| Topic scope | Data/analytics only, LLM-judged gate at every entry point | Keeps tracks coherent; broader scope is a separate product |
| What Learn teaches | Concepts, not product surface. A topic naming a tool is accepted, and Hugh says up front it will teach the thinking behind it | Hugh teaches by conversation and cannot give hands-on practice. A track on which button to press dates on the next release and disappoints someone who came to learn the tool |
| Similarity check | LLM-judged (Claude), not string match | Handles paraphrasing correctly |
| Similarity threshold | >90% alignment = "used best answer" | Generous but meaningful |
| Review quizzes | Must quote verified diary lines | A quiz on untaught material is noise |
| Cases | Static JSON, zero runtime AI | Fast, cheap, portable; AI is used to author them offline |
| Cost accounting | Per-row, per-model | Models differ by up to 20×; one blended rate mis-states spend |
| Mastery's format | Two ways in. The default: Hugh gives the learner a brief (Markdown, built in the browser at no cost, `lib/mastery/brief.ts`) for their own AI, which interviews them topic by topic, gives no answers, and prints a `HUGH-RECORD` with the learner's words under each topic. They paste it back, and one Sonnet call ticks it under the same rules as a spoken turn. The fallback, "Talk it through with Hugh": Hugh asks about each topic in the card's order, follows up once when an answer misses it or states a wrong belief, then moves on. Skip moves on at no cost, and a topic passed over comes round again. Questions on screen, answers by mic, one turn per topic plus 4 | On 2026-11-09 the owner found Hugh's interview didn't click and asked for the learner's own AI to run the conversation, with Hugh validating and approving what comes back. A better conversationalist, and one call per record instead of one per turn. The brief never names a wrong belief. In Hugh's interview, which topic comes next is decided in code from the server's ticks (`lib/mastery/interview.ts`); Sonnet writes the question, and its line is used only when it asks about that topic, otherwise Hugh says a fixed one. Hugh never gives an answer |
| Mastery's spot check | A record that would pass is not taken on its word. The server draws 3 of the topics it explained, at random, holds the draw, and Hugh asks each by mic: names only, no course sentence, no Skip, one follow-up each, 2 turns per topic, 15 minutes from the draw. All three ticked with no wrong belief standing writes the record's score; anything else writes nothing. A course sentence read back (a quote mostly made of 6-word runs from it) earns no tick. Up to 3 spot checks per card per day, and leaving one counts as a try | The owner asked on 2026-11-09 for "a final approval or a test to determine the authenticity". A record is text anyone can write, so it proves nothing until the learner says it again unaided. The odds are stated plainly: someone who knows half the topics passes about 1 in 8. It is not proctored, and another tab is still open to them; the 15 minutes and the read-back rule only narrow that. One live spot check per card (a unique index) stops a learner sending several records to pick the easiest draw |
| Mastery's checklist | The panel lists topic names only (a `label` on each key point, at most 6 words and 44 characters) and highlights the one Hugh is asking about. Above the conversation, that topic's own course sentence is shown to help the learner gather their thoughts; an older card has none | The owner found names alone didn't help a learner gather their thoughts, and on 2026-11-09 chose the course's sentence over the learner's own summary: free, instant, source-checked, and no scrollbar. It can be read aloud for a tick, a trade-off the owner accepted. It sits by the question, not in the panel, because there the longest one pushes the tallest card past a 600px window. In a spot check the panel lists only the three drawn topics and no sentence is shown. Wrong beliefs and their corrections never reach the browser |
| Mastery's score | The share of the card's topics ticked, out of 10, rounded down, with no model call at Finish. A pass is 7+ with no listed wrong belief left standing. With a record, it is the share the record explained, written only once the spot check confirms it | The owner asked for it to be deterministic. Fixed: the list, ticks that never come off, the arithmetic, and that each tick quotes the learner. Not fixed: whether a sentence explains a topic correctly, which is Sonnet's call. A tick means "said something correct and specific", stricter than "touched" |

## DO NOT Build (deferred)
- Voice analysis: filler words, speech pace, volume, confidence scoring
- Phone layouts beyond Learn. `/home`, `/home/learn`, the track board and Ask
  Hugh have phone layouts (decided 2026-10-17). Review, mastery, code, cases,
  cloud, notes, monitor and admin stay desktop-only; mastery's Web Speech input
  works only in Chrome and Edge, so it cannot work on an iPhone anyway
- AssemblyAI / Whisper STT upgrade
- Case grading / sealed answer keys (Case Lab v2)
- Widening the topic gate beyond data/analytics — that's a separate app

## DO NOT Do (ever)
- Call Anthropic or OpenAI from client components
- Use the `any` TypeScript type
- Add scrollable containers to a teaching screen (see Rule 4 for the two
  records-tool exceptions)
- Hardcode API keys, or a model string in more than one place per route
- Spend tokens without calling `logUsage` with the model
- Swallow a Supabase `error` — an unchecked write is how a "ready" track shipped
  with an empty board
- Add a `middleware.ts` — this project uses `proxy.ts` (Next 16)

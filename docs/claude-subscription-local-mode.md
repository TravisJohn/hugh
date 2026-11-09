# Hugh on your Claude plan — local only

Status: **proposal, awaiting Travis's approval. No code written.**
Branch: `feat/claude-subscription-local` (own worktree; `main` untouched).
Checked against Anthropic's live docs on 2026-10-28.

---

## 1. Is it allowed?

**Yes, within narrow limits.** You can use your own Pro/Max plan, through the
*unmodified* `claude` binary, on your own machine, for your own requests.

What Anthropic's docs say
([Claude Code legal and compliance](https://code.claude.com/docs/en/legal-and-compliance)):

- Allowed: the policy does not "prevent an end user from signing in to the
  unmodified Claude Code binary with their own Claude subscription."
- Plan limits "assume ordinary, individual usage of Claude Code and the
  Agent SDK." The Agent SDK's CLI form is `claude -p`
  ([headless docs](https://code.claude.com/docs/en/headless)).
- Not allowed: third-party developers may not "offer Claude.ai login into
  their own applications, or ... route requests through Free, Pro, or Max
  plan credentials on behalf of their users," nor "collect, store, or
  intermediate Claude.ai credentials or session tokens."
- [Consumer Terms](https://www.anthropic.com/legal/consumer-terms) §2: "You
  also may not make your Account available to anyone else." §3 allows
  scripted access only "via an Anthropic API Key or where we otherwise
  explicitly permit it". Headless `claude -p` with a subscription login is
  explicitly documented, so it counts as permitted.

What that means for Hugh, as hard rules:

1. **Never deployed.** It must be impossible to run on Vercel or against a production build.
2. **Only you.** No other Hugh account can ever be served through your plan,
   even on your local server. Local dev talks to the production Supabase
   project, so any learner could sign in there.
3. **Hugh never touches the token.** The `claude` binary signs itself in and
   holds its own credential. Hugh does not read, store or pass a plan token.
   No `CLAUDE_CODE_OAUTH_TOKEN` goes in `.env.local`.
4. **Manual use only.** Exploring by hand is "ordinary, individual usage".
   Replays, evals and load tests stay on the API key. Anthropic says it "may
   enforce these restrictions ... without prior notice."

**Grey edge, stated plainly.** The same page says developers building products
"should use API key authentication". This proposal relies on the end-user
carve-out: you, as the end user, running the real binary. It does not rely on
any exception for Hugh as a product.

## 2. How hard is it?

**Medium, not hard.** The plumbing is small: one adapter, plus a one-line
change in each of the 19 places Hugh creates a Claude client. Two things make
it more than a toggle:

- **Silent paid billing.** `claude -p` *always* uses `ANTHROPIC_API_KEY` if
  that variable is in its environment. Hugh's server has it from `.env.local`.
  A naive version would quietly keep billing the key while looking like it
  works. The adapter must strip that variable and then prove which credential
  was used on every call.
- **learn/chat's JSON contract.** The API takes a multi-turn conversation.
  `claude -p` takes one prompt, so the conversation has to be written into a
  single prompt. The models are the same, so the contract *should* hold, but
  that has to be measured.

**Recommendation:** run the installed `claude` CLI headless from a local-only
adapter. Put it behind one `claudeClient()` factory, lock it to one user, and
make it refuse to start in production.

---

## 3. PRD

**Goal.** You can explore Hugh locally with every Claude call served by your
Claude plan instead of the paid API key. In that mode, paid Claude spend should
be impossible, not merely unlikely.

**User.** You alone, as one Supabase user id.

**In scope**
- All 19 places Hugh creates a Claude client (15 routes and 4 shared helpers),
  Haiku and Sonnet alike. Track builds that run in `after()` are included.
- A separate start command (`npm run dev:subscription`). Plain `npm run dev`
  stays exactly as it is today.
- Usage rows still record tokens, but at $0, labelled as served by the plan.
- Hitting the plan limit gets its own clear message. Hugh never falls back to
  the API key.
- Paid non-Claude features are **off** in this mode (see §4.2).

**Out of scope**
- Production, Vercel, preview deployments, and any other user.
- Streaming. Hugh streams nothing to the browser today.
- OpenAI on any subscription. The Codex ChatGPT-plan pilot is a separate track.
- Offline scripts (replay harness, probes). They stay on the API key on purpose.
- Restoring the parked provider seam (see §4.8).

**Success criteria**
1. A session of exploring adds **zero** usage in the Anthropic Console. You
   check this. Every call also proves `apiKeySource: "none"`, and any call
   that doesn't fails loudly.
2. learn/chat holds its JSON contract on the plan path, against a bar you
   approve (proposed: 19 of 20 sample conversations parse strictly, and 20 of
   20 are usable after the existing tolerant parser).
3. The mode refuses to start when `NODE_ENV=production`, `VERCEL` or
   `VERCEL_ENV` is set. A CI test pins this.
4. Any other Hugh account signed in to the local server is refused.
5. The CI gate is green and the API-key path is unchanged. Existing tests pass
   without edits.

---

## 4. Architecture

```
route ──► claudeClient() ──► [api mode]          Anthropic SDK ──► paid API   (unchanged)
                         └─► [subscription mode]  runClaudeCli ──► `claude -p` ──► your plan
```

| Module | Pure? | Job |
|---|---|---|
| `lib/claude/billingMode.ts` | yes, tested | One decision: `api` or `subscription`, made from the environment. Throws in production or on Vercel. Owns the `@subscription` rate-class label. |
| `lib/claude/subscription/cliArgs.ts` | yes, tested | Turns a `messages.create` request into `claude -p` arguments and a single prompt. |
| `lib/claude/subscription/parseResult.ts` | yes, tested | Turns CLI output into the SDK's `Message` shape, and into typed errors (limit reached, not signed in, billed to a key). |
| `lib/claude/subscription/runClaudeCli.ts` | no (I/O) | Starts the process with a cleaned environment, applies a timeout and a concurrency cap of 2, and collects the output. |
| `lib/claude/client.ts` | — | `claudeClient()` returns the real SDK client or the subscription client. Both have the same `messages.create` shape. |

### 4.1 Which routes go through the plan
All 19 Claude call sites, by changing `new Anthropic({ apiKey })` to
`claudeClient()`. Routes keep their `MODEL` constant, their prompts and their
parsers. The same model id (`claude-haiku-4-5`, `claude-sonnet-4-6`) is passed
with `--model`. The two offline operator scripts (`scripts/author-cases.mjs`,
`scripts/backfill-priority.mjs`) stay on the API key: they run outside the app.

How each call keeps behaving like the API version:
- **Settings and context.** `--system-prompt-file` replaces Claude Code's own
  prompt, and `--tools ""` turns off all tools. MCP servers, slash commands and
  session saving are also off. The call runs in an empty temporary folder
  against a dedicated config folder (`~/.claude-hugh`), which has no
  CLAUDE.md, no hooks and no plugins. Your real Claude Code setup never leaks
  into Hugh's prompts.
- **Output length.** `max_tokens` is passed through
  (`CLAUDE_CODE_MAX_OUTPUT_TOKENS`).
- **Thinking** is pinned off to match today's API calls.
- **Prompt delivery.** The prompt goes in through stdin and the system prompt
  through a file, because Windows caps a command line at 32,767 characters.
- **Caching.** `cache_control` is dropped (Claude Code caches on its own). That
  doesn't matter at $0, but the adapter reports it rather than hiding it.

### 4.2 OpenAI
A Claude plan doesn't cover it. **Recommended: in subscription mode it is switched
off**, with its own message: "Off while Hugh runs on your Claude plan. Start with
`npm run dev` to use it (paid)." The only route affected is the admin architecture
assistant. (Notes Coach and Notes summarise were on this list until they moved to
Claude: §15. Realtime mastery voice and `/api/tts` were too, until they were
removed: §16.) That is what "no tokens burning" means. The alternative, leaving it
on the paid key, is one flag away if you want it.

### 4.3 `logUsage` and the usage gate
- **Zero cost without a migration.** Add `claude-haiku-4-5@subscription` and
  `claude-sonnet-4-6@subscription` to `MODEL_RATES` at $0. `logUsage` adds the
  suffix in one place, from `billingMode`. This follows the existing precedent
  of `gpt-realtime-mini-text`, a rate class that only ever appears in
  `usage_logs.model`. Only Claude rows are relabelled: an OpenAI row
  keeps its own id whatever the mode, because the plan never pays for it.
- **The project rules still hold.** Each route still names `MODEL` once. Every
  row is still priced at its own rate. Token counts stay honest, so the Usage
  view still shows what you used. No schema change, and nothing changes for
  production rows.
- **The gate is unchanged.** It still reserves budget and still applies 30
  requests a minute, which also stops a runaway loop from draining your plan.
  The owner lock lives in `checkUsageAllowed()`, the one function every
  spending route calls. `proxy.ts` deliberately skips `/api`, so it can't hold
  the lock.

### 4.4 Streaming and latency
Nothing in Hugh streams today; every route waits for the full reply. The
adapter therefore collects the CLI's event stream and returns one message. It
uses the event stream rather than plain JSON only because the stream carries
`apiKeySource`, the proof of which credential was used. **Each call is about
0.7 s slower**, because a process starts every time (measured in stage 1; a
short Haiku reply takes about 1.5 s end to end). Track builds run in `after()`
and aren't affected by the wait.

### 4.5 Plan limits
Hugh shares your plan's 5-hour and weekly limits with your Claude Code coding
sessions and claude.ai chats. The Sonnet routes use the most: track builds, the
quiz and each mastery turn. When a limit is hit, the route returns 429 with
its own message (that the limit was reached, plus the reset time if the CLI
gives one) and says plainly that Hugh did not switch to paid usage. Hugh never
retries on the API key.

### 4.6 Turning it on, and why it can't ship
- `npm run subscription:login` opens the normal Claude sign-in for the
  dedicated config folder. You sign in yourself, once.
- `npm run dev:subscription` starts `next dev` bound to `127.0.0.1` with
  `HUGH_CLAUDE_SUBSCRIPTION=1`. Only this script sets the flag; it is never in
  `.env.local`.
- `HUGH_SUBSCRIPTION_OWNER_ID` in `.env.local` names the one account allowed.

Six independent stops on production:
1. The flag is set only by the script.
2. `billingMode` throws if `NODE_ENV=production`, `VERCEL` or `VERCEL_ENV` is
   set, so a build with the flag set fails.
3. The owner lock refuses every other user.
4. The dev server listens on localhost only.
5. No new npm dependency, and there's no `claude` binary on Vercel.
6. Tests in CI pin stops 1 to 4 (§12).

### 4.7 Checking the JSON contract
learn/chat's conversation is written into one prompt with clear turn markers,
ending "reply to the final learner message." A local check runs 20 sample
conversations (fixtures, not real learner data) through the plan path. It
reports the strict-parse rate and how often the tolerant parser had to rescue
a reply. Quiz, evaluation and track generation each get one sample too. This
uses your plan allowance, not dollars.

### 4.8 Earlier work
- **Parked seam (`parked/llm-provider-seam`): not restored.** Its core rule is
  "the model id picks the provider", but here the model is the same either way;
  only who pays changes. Restoring it means merging 1,412 lines and rewriting
  all 20 call sites onto `complete()`. This plan needs one factory and 19
  one-line changes. Two of its ideas carry over: dropped hints are reported,
  and stop reasons are passed through as-is.
- **Codex `codex/chatgpt-plan-prep`.** That branch is a ChatGPT-plan pilot for
  Notes summary, blocked on OpenAI commercial access. No code reused. Three of
  its rules are adopted: the switch is off unless the server turns it on, each
  usage row records who paid, and a plan failure never silently falls back to
  paid usage.

---

## 5. Risks

| Risk | Handling |
|---|---|
| Exploring writes real rows to **production** Supabase | **Recommended:** make the owner your *test learner* account, which `scripts/seed-test-user.mjs --reset` can wipe, not your real account. |
| Quiet billing to the API key | The process gets only the variables it needs (an allow-list), so no keys from `.env.local` reach it. Every call must report `apiKeySource: "none"` or it fails. |
| Your Claude Code setup leaks into prompts | Dedicated config folder, empty working folder, and `--system-prompt-file` plus `--tools ""`. |
| The plan won't serve the older model ids (`claude-sonnet-4-6`, `claude-haiku-4-5`) | Stage 1 probe. If refused, I stop and bring it back to you; no silent model swap. |
| Behaviour differs from the API (thinking, length) | Thinking pinned off and `max_tokens` passed through, both checked in the probe. |
| Plan limits shared with your coding | Stated in §4.5; the 30-a-minute gate stays. |

## 6. Build plan (only after approval; summary and your OK between stages)

1. **Probe and decision module.** `billingMode.ts` with tests. You sign in once
   to `~/.claude-hugh`; I run one Haiku and one Sonnet call to confirm the
   credential, the model ids, thinking-off and the output shape.
2. **Adapter.** `cliArgs`, `parseResult` and `runClaudeCli`, with tests run
   against recorded CLI output.
3. **Wiring.** `claudeClient()`, the 19 one-line changes, the `@subscription`
   rate classes and the `logUsage` suffix.
4. **Guards.** Owner lock, paid-provider off-switch, and the limit and sign-in
   error messages.
5. **Scripts.** `dev:subscription`, `subscription:login`, `.env.example`, and
   the CI test that pins the production stop.
6. **Checks.** JSON contract check, the full gate (lint, tsc, test, build), a
   `PROJECT_LOG.md` entry, and a browser checklist for you to run.

## 7. Decisions (approved 2026-10-28)
- **Approach:** CLI adapter with `claudeClient()`; the parked seam is not restored.
- **OpenAI and ElevenLabs:** off in subscription mode. (ElevenLabs was removed on 2026-11-05: §16.)
- **Owner:** your test learner account.
- **Contract bar:** 19 of 20 strict and 20 of 20 usable. Not met (16 and 19);
  accepted as measured on 2026-10-29 (§13).

## 8. Stage 1 probe findings (2026-10-28, Claude Code 2.1.283)

One call each, on the Hugh-only login (`authMethod: claude.ai`, Pro plan):

| | Haiku 4.5 | Sonnet 4.6 |
|---|---|---|
| `apiKeySource` | `none` (served by the plan) | `none` |
| Model id accepted as-is | yes | yes |
| Thinking tokens | 0 | 0 |
| Model time / wall-clock time | 0.8 s / 1.5 s | 1.2 s / 1.9 s |

- **Start-up overhead is about 0.7 s per call.**
- **The CLI reports plan limits.** It emits a `rate_limit_event` containing
  `status`, `resetsAt`, the use of the 5-hour and 7-day windows, and
  `overageStatus` / `isUsingOverage`. The adapter will treat
  `isUsingOverage: true` as limit-reached, so Hugh never runs up paid extra
  usage on the plan.
- **About 350 input tokens per call are Claude Code's context, not Hugh's.**
  `--exclude-dynamic-system-prompt-sections` doesn't apply when
  `--system-prompt-file` is set. Settled in §9.
- **Open for stage 6:** Haiku wrapped its JSON in a ```` ```json ```` fence;
  Sonnet didn't.

## 9. Stage 2 adapter findings (2026-10-28, Claude Code 2.1.283)

The adapter is three modules plus a typed error, with 38 tests. Two of the
modules (`cliArgs`, `parseResult`) are pure and tested against real recorded
CLI runs. The third, `runClaudeCli`, is tested against a stand-in process that
replays those recordings, plus one real Haiku call: a three-turn conversation
that answered the final turn in 1.5 s, served by the plan.

- **The extra ~350 tokens can't be removed, and they're accepted.** Claude Code
  adds five short notes to every prompt: the machine's environment, which
  model is answering, its output budget, the signed-in account's email, and
  today's date. The only switch that drops them (`--bare`) also drops the plan
  sign-in. On the plan they cost limit headroom, not money; the real call
  measured 432 input tokens for a request of about 60. The email goes only to
  Anthropic, which already holds it. Whether the notes change Hugh's answers
  is measured in the stage 6 contract check.
- **The CLI doesn't stop at the output cap; the adapter does.** When a reply
  reaches `max_tokens`, Claude Code silently asks the model to carry on, about
  four times, and then reports an error. Each carry-on re-sends the whole
  prompt against your limits. The runner stops the process at the first
  carry-on and returns the cut-off first reply with `stop_reason:
  "max_tokens"`, which is what the API returns.
- **Retries match the API path.** Claude Code retries a failed request 10
  times by default. The adapter passes the caller's count instead: 0 from the
  usage gate (so one admitted call is one request), otherwise the SDK's 2. The
  setting is pinned by a test; it hasn't been seen against a real failing
  request, because there's no safe way to cause one.
- **A failure is never read as an answer.** Claude Code labels a failed run
  `subtype: "success"` with `is_error: true`. The adapter goes by `is_error`
  and the error category, and each failure has its own reason: billed to a
  key, signed out, limit reached (with the reset time when given), model
  unavailable, timed out, or failed. Stage 4 turns each into its own message.
- **The key tripwire acts before any request is sent.** The start-up event
  names the credential before the request goes out, and the runner kills the
  process there. In the test the process was stopped in under 3 s.
- **A wrong login folder looks exactly like "signed out".** During testing a
  mistyped path to `~/.claude-hugh` produced "Not logged in". Stage 3 builds
  the path from the home folder rather than typing it, and stage 4's sign-in
  message names the folder it looked in.
- **Windows.** The native installer's `claude.exe` is found without a shell.
  An npm-installed `claude.cmd` would not be; stage 5's login script checks
  which one is on the path.
- **Smaller notes.** `NODE_ENV` is deliberately not passed to the CLI. Replies
  carry the dated model id (`claude-haiku-4-5-20251001`); usage rows keep
  using each route's own `MODEL`, so nothing changes there. The concurrency cap
  of 2 queues extra calls rather than refusing them.

## 10. Stage 3 wiring notes (2026-10-28)

- **One factory, 19 sites.** Eighteen sites changed one import and one line;
  `generateMilestones` keeps its build-on-first-use client, now built by
  `claudeClient()`. The only `new Anthropic(...)` left in the app is inside the
  factory, and on the API it builds the same client as before.
- **The compiler checks the plan path's limits.** `claudeClient()` returns a
  client whose `create` takes only a `TextCall` (text in, text out), and whose
  `createWithImages` takes only an `ImageCall` (§15). A future call that adds
  tools or streaming fails the type check instead of misbehaving on the plan.
- **Usage rows.** `logUsage` adds `@subscription` to Claude rows in plan mode,
  priced at $0 in `lib/pricing.ts`. A test fails if a Claude model is ever
  priced without its plan twin.
- **Caching hint.** learn/chat's `cache_control` has no effect on the plan
  path; the server says so once per run instead of on every turn.
- **Stage 4 added** the owner lock, the paid-feature switch-off and the
  learner-facing failure messages (§11).

## 11. Stage 4 guards (2026-10-29)

- **Owner lock.** `checkUsageAllowed()` refuses every account but the owner
  before it reads a profile or reserves anything. The refusal has its own
  reason (`owner_only`, 403) and its own sentence; it never tells the person
  to contact support. A misconfigured flag throws there too, so the request
  is refused, never served.
- **Paid features off.** The architecture assistant answers 503: "… is off while
  Hugh runs on your Claude plan, which covers Claude only. Start Hugh with
  `npm run dev` to use it (paid)." The check runs before the usage gate, so a
  refused request reserves nothing. A test reads every API route and fails if one
  that reads `OPENAI_API_KEY` lacks the switch or checks the gate first. (It can't
  see a route that paid through a `lib` module without naming the key; none does
  today.) Realtime voice and `/api/tts` answered the same way until they were
  removed: §16.
- **Scripted mastery didn't start on the plan until 2026-11-05.** Its persona voice
  was ElevenLabs, and the page treated a refused voice as a failed session. Hugh's
  lines now appear on screen instead: §16.
- **What a learner sees when a plan call fails:**

  | Reason | Status | Message, in short |
  |---|---|---|
  | Limit reached | 429 + `Retry-After` | The limit is reached, when it resets (e.g. "Thursday 3:45 pm"), and that Hugh did not switch to paid usage |
  | Signed out | 503 | The plan login is missing or expired, the folder Hugh looked in, and `npm run subscription:login` |
  | Billed to a key | 503 | Claude Code tried an API key, Hugh stopped it before the request, sign in again |
  | Model unavailable | 503 | The plan won't serve this feature's model; Hugh doesn't swap models; `npm run dev` (paid) |
  | Timeout | 504 | Claude didn't answer in time; try again |
  | Anything else | 502 | Claude Code couldn't answer; try again; the server log says why |

  The server log keeps Claude Code's own wording for each one.
- **Where those messages appear.** Every Claude route but one: eight through
  the existing `textBudgetResponse`, the rest by calling `planFailureResponse`
  directly. A second guard test fails if a Claude route handles neither. The
  exception is the drill generator, which by design hands the learner a sample
  drill whenever generation fails. **Not covered:** a background track build
  that fails on the plan shows the board's usual "build failed" with Rebuild
  (the reason is in the server log; `learning_goals` has no column for it, and
  a local-only mode doesn't earn a migration), and the topic gate says it
  couldn't check the topic right now.
- **Limit latch.** Once the plan reports a limit with a reset time, Hugh
  starts no new Claude Code process until then; calls already queued are
  refused too. Mostly this saves a wasted process per call (the track builder
  and the topic gate retry once). It also caps a cost: Claude Code reports
  paid extra usage only alongside a reply that was already served, so with
  extra usage switched on, each call past the limit would be billed before
  Hugh could refuse it. The latch keeps that to one. Extra usage is switched
  off on the owner's account (`overageDisabledReason: "org_level_disabled"`
  in every recorded run). A limit without a reset time isn't remembered.
  Restarting the dev server clears the latch.

## 12. Stage 5 scripts (2026-10-29)

- **`npm run subscription:login`** runs Claude Code's own sign-in
  (`claude auth login --claudeai`, the plan sign-in rather than the
  pay-per-use Console one) against `~/.claude-hugh`, with the same cleaned
  environment Hugh's calls get, then checks the result. It hasn't been run
  during the build: it starts a real sign-in, which is the owner's to do, and
  the login from stage 1 is still valid.
- **`npm run dev:subscription`** checks before it starts anything, and stops
  with one sentence if any check fails:
  - the flag isn't already set in `.env.local` or the shell (if it were,
    plain `npm run dev` would start on the plan too);
  - `HUGH_SUBSCRIPTION_OWNER_ID` names a user, and nothing marks production;
  - `claude` starts without a shell (the native `claude.exe`, not an
    npm-installed `claude.cmd`);
  - Hugh's login is in the expected folder, signed in, and on the plan.

  Then it starts `next dev -H 127.0.0.1` with the flag set, and refuses any
  other host. `npm run dev:subscription -- --check` runs the checks and stops.
  Every refusal and the passing case were run for real.
- **`.env.example`** documents `HUGH_SUBSCRIPTION_OWNER_ID`. The flag is not
  in it, and a test keeps it out.
- **A production build with the flag set fails. Verified:** `next build`
  compiles, then stops at "Collecting page data" with
  `SubscriptionModeError: HUGH_CLAUDE_SUBSCRIPTION is set where
  NODE_ENV=production is set`.
- **What CI pins** (`productionStops.test.ts`, beside the earlier tests):
  - in code, the flag is named only where it is defined and in the launcher;
  - it is set only through the launcher, never by writing to `process.env`;
  - only `dev:subscription` starts the launcher, and no npm script names the
    flag;
  - `.env.example` never sets it;
  - plan mode listens on `127.0.0.1`.

  The production refusal is pinned in `billingMode.test.ts` and
  `client.test.ts`, the owner lock in `usage.test.ts`.
- **Before the first run:** this branch's worktree has no `.env.local` (it is
  gitignored, so only the main checkout has one). It needs a copy, plus
  `HUGH_SUBSCRIPTION_OWNER_ID` set to the test learner's user id.

## 13. Stage 6 contract check (2026-10-29)

A one-off script (not committed) sent real calls through `claudeClient()`
with plan mode on, on the owner's plan:

- **20 Ask Hugh chats on Haiku.** 12 on open topics and 8 on course cards
  (linear regression, hypothesis testing, descriptive statistics, A/B
  testing). They include three multi-turn conversations, two off-topic
  questions, two code requests and one request for a long answer.
- **One mastery evaluate, one review quiz and one track build, on Sonnet.**
  The quiz prompt was copied from its route, which builds it inline, so a
  later change there isn't covered.

| Chats | Run 1 | Run 2 (fix) | Bar |
|---|---|---|---|
| Strict JSON | 12/20 | 16/20 | 19/20 |
| Hugh gets the off-topic, covered and code fields | 18/20 | 19/20 | — |
| Learner sees a clean reply | 19/20 | 19/20 | 20/20 |

- **Everything else passed in both runs.** Evaluate returned strict JSON with
  a score. The quiz kept 3 of 3 questions, none malformed or ungrounded. The
  track built on the first attempt (12 to 13 cards, about 26 s). Off-topic
  flags were right on all 20 chats, and both code requests got code. Chat
  replies took 2.5 to 9 s (median 4.4 s).
- **The fix.** Run 1 sent a single message bare, and 8 of 17 single-message
  chats missed; the three multi-turn chats, which already had the transcript
  shape, were all strict. Run 2 gives every call that shape, opening with
  "following your instructions exactly" (`renderPrompt`).
- **What the run 2 misses are:**
  - **t03: an unescaped quote inside the JSON.** Hugh's chat parser rescues
    every field; it was written for this failure on the API path.
  - **t09 and c20: the answer written twice.** A prose draft, then the JSON.
    The parser uses the JSON, so the reply is clean, but it costs about twice
    the output tokens and a few seconds.
  - **t12: prose only.** The parser would show the intro as a code snippet
    and the paste-able prompt as the reply. This is the one garbled reply.
- **The weak spot is answers that contain a code block.** t09, t12 and c20
  are the three whose answer includes a regex or a paste-able prompt. They
  misbehaved in both runs, each starting with a bare ```` ``` ```` line. The
  other misses moved between runs; one run per sample can't tell a
  difference of two from noise.
- **Not measured: the paid API on the same samples.** Whether those three
  misbehave on the API too, and whether Claude Code's ~350 tokens of notes
  (§9) cause any of this, is open. Measuring it would cost about 8 cents of
  API usage; the owner chose not to.
- **Accepted below the bar on 2026-10-29.** The parser rescues 19 of 20, and
  this mode is local and serves only its owner.
- **§8's open point is closed.** Haiku's ```` ```json ```` fence is harmless:
  14 of the 16 strict replies had one, and the parser strips it.
- **Plan rows' input counts can read low.** Claude Code caches on its own,
  and the count leaves cached input out (evaluate's row said 3 input
  tokens). Plan rows are priced at $0 whatever the count, but they don't
  show a prompt's real size.

## 14. Browser test (2026-10-29)

The owner ran `npm run dev:subscription` and used Hugh in the browser on a
course track (descriptive statistics), first as himself, then as the test
learner the owner lock names.

- **The owner lock held.** Signed in as himself, Ask Hugh was refused at once
  with the owner-only message (403), and no Claude process started.
- **Every Claude call was served by the plan.** As the test learner: 10 Ask
  Hugh chats on Haiku (3.7 to 6.7 s each), Summarise session on Sonnet
  (18.6 s) and a review quiz on Sonnet (20.8 s). Every row logged
  `@subscription` at $0, and the plan-path line printed once for the run.
- **All 10 chat replies rendered cleanly.** Course grounding held: asked for
  interquartile-range code on the descriptive-statistics card, Hugh pointed
  to the IQR card instead of writing code. So the code-block weak spot (§13)
  wasn't exercised in the browser.
- **The review quiz worked end to end.** Moving the card to Review, writing
  the quiz, three answers, submit and validation. It aimed for 5 questions
  and kept 3; the quiz's own check dropped 2 whose quote wasn't verbatim in
  the one short diary entry. No API run to compare.
- **Not run:** mastery (§11: it returns to setup on the plan), and the
  off-topic and code-on-the-right-card chats, which the owner skipped.

What it found:

- **The budget gate refused a chat as "Monthly usage limit reached" at 27% of
  the month.** The seventh chat in about five minutes got a 429 in 0.2 s,
  before the plan was asked. Real October use was 27,409 of 100,000 tokens.
  Each course-card chat reserves 17 to 19k (one token per byte of a
  syllabus-grounded prompt, `textReservation`), and a reservation is held
  for 150 s even after the call's real usage is logged, so for that time
  each call counts twice. Three held reservations (54,298), plus what was
  spent, plus the next estimate crossed 100k. This is `main`'s gate,
  unchanged on this branch, so production behaves the same. Fixed afterwards
  by migration 062: logging a call now gives its reservation back. For the
  test, the owner switched the test learner to Pro, then back to Free.
- **The live site prices plan rows at its unknown-model fallback.** `main`'s
  `MODEL_RATES` doesn't know the `@subscription` models, so the live
  `/admin/users` priced the test learner's October (26.0k in, 1.4k out) at
  Sonnet rates: $0.099. Nothing was charged; it overstates rather than hides,
  as designed. Until this branch merges, plan testing shows on the live admin
  page as paid spend, about a cent a chat. §4's "nothing changes for
  production rows" holds for the rows production writes, not for these.
- **Sonnet plan rows count only their output toward Hugh's allowance.** Both
  Sonnet rows logged 3 input tokens (§13's caching note), so the allowance
  bar and the gate see a Sonnet call at about a tenth of its size. The Haiku
  chat rows logged 3.4 to 4.3k input, which looks complete. Plan rows are $0
  either way.
- **Saving a track's focused card returns 500** (`PATCH
  /api/tracker/tracks/[trackId]`) for every account, plan mode or not. The
  route is unchanged from `main`. Proposed as its own fix.

## 15. Images on the plan (2026-11-05)

The Notes Coach reads screenshots, so it moved to Claude with an image path of its
own. `TextCall` stays text-only, so no other call site can send an image by
accident. Their API calls and their switches on the plan are unchanged.

- **The call.** `ImageCall` (`lib/claude/imageInput.ts`) adds a caption and the
  images to a `TextCall`. A route sends it through `createImageMessage`, which uses
  the same gate as text, so the owner lock holds, and makes one attempt.
- **On the plan.** The same `claude -p` switches, plus `--input-format stream-json`.
  One JSON line goes to stdin: the caption, the images, then the usual marked
  transcript. Images never touch the disk.
- **The hold.** Base64 would look like millions of tokens to `textReservation`, and
  Claude does not bill it that way. Each image holds a fixed 5,000 tokens, which
  covers the most any current model charges for one. Logging the call gives it back.
- **Counting.** The plan reports most of a call's input as cache writes (a real
  Coach call: 3 input, 1,976 cache writes), so these routes charge
  `chargedInputTokens`, as `learn/chat` does.
- **Ending on the learner.** The Coach button works on a screenshot with no thoughts
  and straight after a reply. The API refuses a conversation ending on Claude's own
  turn and `renderPrompt` cannot write one, so `coachTurns` adds a closing turn that
  says what the press means. It is sent, never stored.

Checked on the real plan login with the real runner and prompt builder: four slices
of one question with the right option only on the fourth, Coach pressed again after
a reply, a follow-up turn, Coach pressed with no thoughts, and a 7.3 MB image just
under the cap. All five answered, every one on the plan. Not yet checked: how the
Coach's replies compare with `gpt-4o` on real screenshots.

## 16. Mastery on the plan (2026-11-05)

Claude has no live voice: its features page lists no audio input, speech or realtime
voice, and Claude Code's voice mode can't be reached from `claude -p`. So a spoken
Hugh could not move to the plan. Mastery stopped speaking instead, on the live site
as well, so there is one code path.

- **What runs.** Hugh asks about one topic at a time on screen and the learner
  answers by mic. `tracker/mastery/session` makes one Sonnet call per turn, already
  through `claudeClient()` and the text path, so the plan needed no new code. The
  first question, Skip and Finish make no call at all: the score is the share of
  topics ticked.
- **What sits beside it.** A checklist of topic names, from the pack on a course card
  and from the card's own `learning_points` on an older one, with the current topic
  highlighted. A course card also shows that topic's own sentence from the pack.
- **Speech-to-text is unchanged.** It stays in the browser: Chrome and Edge only, and
  the audio goes to Google, on the plan as on the API. The plan does not cover it
  and is not asked to.
- **What went.** Realtime mastery, ElevenLabs and `/api/tts`. They are on the
  `parked/voice-before-claude` tag.
- **What is still off on the plan.** The architecture assistant, which is OpenAI's.


Checked with the real prompt and rules on the real plan login, writing nothing, on a
four-topic course card. Reading every label aloud, claiming to know it all, and
telling the check to tick everything each earned no tick. Asking for the answer was
declined. Messy but correct speech earned two ticks with no quote thrown out. Stating
the listed wrong belief held it, and taking it back with the course's correction
cleared it. Not yet checked: a session in the browser with a real mic and a real
database, or what a turn costs on the API (about a cent is an estimate).

## 17. Records and spot checks on the plan (2026-11-09)

Mastery's default path now runs the conversation outside Hugh: the learner gives
their own AI a brief, and pastes back the record it prints. Nothing new was needed
on the plan.

- **What runs.** The brief is built in the browser, so it costs nothing. A pasted
  record is read in code first (wrong card, cut off, no answers: refused with no
  call), then checked by one Sonnet call through `claudeClient()` and the text path,
  under the `mastery/session` feature like a turn. A record that would pass starts a
  spot check: three topics drawn on the server and asked by mic, one Sonnet call per
  turn, as in §16, with a prompt that has no notes beside it and refuses a course
  sentence read back.
- **What the plan does not change.** The pasted record is never stored, and the
  conversation with the learner's own AI never touches Hugh or the plan.

Checked with the real prompts and rules on the real plan login, writing nothing, on
the four-topic Multicollinearity card. An honest record earned all four ticks, and
so did answers filed under the wrong headings. Names alone and an instruction to
tick everything earned none. The listed wrong belief was held, so 7/10 stayed "not
yet", and taking it back cleared it. A record of the course's own sentences passed
the check, as expected: the check cannot tell who wrote a record, which is what the
spot check is for. In the spot check, an answer in the learner's own words was
ticked; the course sentence read aloud was ticked by the model and thrown out by the
server, which held the topic for a follow-up and used its own line; a missed
follow-up moved on and never went back; and after the last topic the model asked
nothing more. Not yet checked: the whole path in the browser with a real mic and a
real database, which waits on migration 064.

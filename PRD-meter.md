# PRD: The meter and the shelf

**Status:** Approved by Travis, 2026-12-31. Step 1 (the meter and the shelf) is built on `feat/meter-shelf` and not live yet: migration 065 has to be applied first. Steps 2 to 4 are not started.
**Follows:** `PRD-bola.md`, which says who Bola is for.

## The idea in one sentence

Bola asks an accountant how they work today, shows where that sits between traditional and modern, and suggests a few small things to try, in any order.

## Why

Travis: the app "shouldn't follow an order or schedule or a syllabus". Today a learner picks one of 16 courses, gets 9 to 13 cards in order, and moves them across a board. Nothing is locked, but it feels like school.

## What the learner sees

**1. Five questions, the first time they sign in.** One at a time, three answers each. They can skip.

| Area | Question | Traditional | In between | Modern |
|---|---|---|---|---|
| Records | Where do your numbers live? | Paper and my own spreadsheets | Shared spreadsheets | One system everyone uses |
| Repeat work | Month-end matching and copying? | By hand, every month | Formulas and templates | It mostly runs itself |
| Checking | How do you check a big list? | I pick a sample | I filter and sort it | Something flags odd ones for me |
| Looking ahead | Next year's budget starts from? | Last year, plus a bit | Trends I work out | A forecast with a range |
| AI | Do you use AI at work? | Not yet | Now and then | Often, and I check its work |

**2. The meter.** A line from traditional to modern, with their place on it. It describes how they work, not how good they are. Boa never calls the traditional end bad.

**3. The shelf.** Up to six suggestions, starting with the areas where they are most traditional, and nothing marked hard for someone at the traditional end. Tap one and it opens. No order, no due dates, nothing locked. "See everything" shows the rest.

**4. Coming back.** The shelf remembers what they tried and what they proved. They can answer the five questions again at any time.

## Rules

- **The meter moves only when they answer again.** Finishing a suggestion does not move it, because trying a lesson is not the same as changing how you work.
- **The meter suggests and never blocks.** Everything is open to everyone.
- **No AI call for the questions, the meter or the suggestions.** They are fixed rules, so they cost nothing and give the same answer every time.
- **Source-checking stays, out of sight.** Boa still teaches only what the checked material supports. Learners no longer see the words "course" or "syllabus".
- **Proving it stays optional.** "Prove it in your own words" is a button on the thing they tried, not a stage to reach.

## What goes on the shelf first

Hand-picked and given plain names. The other cards stay under "See everything".

| Area | We have | To be made |
|---|---|---|
| Records | Nothing suitable | **Tidy a messy spreadsheet** |
| Repeat work | Python drills, for the modern end only | **Hand over the boring matching** |
| Checking | Before you delete anything (Boa). The Fraud Spike (case, hard: suggested only from "in between" up) | |
| Looking ahead | Reading a trend over time (Boa). The Forecast Miss (case) | |
| AI | The 99% Model (case). When a neural network is the wrong tool (Boa) | **Ask AI safely, with client data** |

Until the three are made, someone traditional in records or repeat work sees "Boa is still making this one" for that area, plus suggestions from the others. The shelf never shows an unbuilt thing as ready.

## Order of work

1. **The meter and the shelf**, with what we have.
2. **Tidy a messy spreadsheet.** Hands-on in the browser with an invented, messy file. It teaches the thinking, not which Excel button to press.
3. **Ask AI safely, with client data.**
4. **Hand over the boring matching.**

Each new app gets its own short plan first. The front page changes its "16 courses" wording when step 1 goes live, not before.

## How it would be built

- **One new table** for each person's latest five answers. It needs Travis's yes before it is applied. The answers are deleted with the account, and `/privacy` will say they are kept.
- **`lib/meter/`:** the questions, the scoring and the choice of suggestions, with tests. The shelf list lives here too, and a test fails if it names something that does not exist.
- **`/home`** becomes the meter and the shelf. The six big cards move to "See everything".
- **Opening one card** quietly sets up the board behind it, using the existing course builder (Rule 3 in `CLAUDE.md`), then goes straight to Boa. No second way of building a track, and no AI cost.
- **Existing learners keep everything.** Their boards still open; the board just stops being the main way in.

## Out of scope

- Accounting, tax or audit rules. Boa still does not teach them.
- Letting learners type any topic they like. The shelf is chosen by us, so the topic check does not change.
- Scores, streaks, rankings or comparing one accountant with another.
- Travis's other learning apps. The shelf is where they would go later.

## Risks

- **The questions are a first guess** at what makes an accountant modern. Travis or a few working accountants should correct them.
- **The traditional end is thin until steps 2 to 4.** The people Bola most wants to help get fewer suggestions at first.
- **The cases are set in data teams, not finance teams.** They work as they are, but they will feel less like home until some are written for accountants.
- **People may answer how they wish they worked.** That is fine: the meter only picks suggestions.

## How we will know it works

Show it to five working accountants (proposed, not yet agreed with Travis):

- At least four say the meter put them in about the right place.
- At least four open a suggestion without being helped.
- Nobody asks "what do I do next?" or "which course am I on?"

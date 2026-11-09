// ── Mastery: the brief for the learner's own AI ─────────────────────────────
// A learner can talk a card through with whichever AI they like, by voice or
// text, on any device. This is the file they give it: how to interview them,
// the card's topics with the course's sentence for each, how Hugh scores, and
// the exact record to print at the end (record.ts reads it back).
//
// Built in the browser from the topics the page already has, so it costs
// nothing. Wrong beliefs and their corrections are not in it: they never reach
// the browser, and a list of mistakes to avoid would be a list of answers.
//
// Pure: no I/O, no `server-only`.

import { MASTERY_PASS_SCORE, MASTERY_SCORE_MAX } from "./outcome";
import {
  ANSWER_PLACEHOLDER, NOTHING_SAID, RECORD_END, SPOT_CHECK_SIZE, recordHeading, recordStartLine,
} from "./record";
import type { MasteryTopic } from "./topics";

function topicEntry(topic: MasteryTopic, n: number): string {
  return `${n}. ${topic.label}\n   What a good answer shows: ${topic.summary ?? topic.label}`;
}

/** The brief, as Markdown, for one card. The same topics always give the same file. */
export function masteryBrief(params: {
  cardTitle:   string;
  milestoneId: string;
  topics:      readonly MasteryTopic[];
}): string {
  const { cardTitle, milestoneId, topics } = params;
  const template = [
    recordStartLine(milestoneId),
    ...topics.flatMap(t => [recordHeading(t), ANSWER_PLACEHOLDER]),
    RECORD_END,
  ].join("\n");

  return `# Hugh mastery brief: ${cardTitle}

This file is for an AI assistant such as ChatGPT, Claude or Gemini. The learner has given it to you so you can run a short mastery conversation with them, then print a record they will take back to Hugh, the learning app they are studying with. Read all of it before you reply.

## Your job

You are interviewing the learner so they can show they understand "${cardTitle}". You are not teaching them.

- Ask about the topics below one at a time, in order, starting with the first.
- Ask them to explain each topic in their own words. Don't state the topic's point or hint at the answer.
- If an answer misses the point, gets something wrong or stays vague, ask one follow-up about what it left out, without saying what that is. Then move on, whatever the answer.
- Never explain anything and never give an answer, even if they ask. Tell them it can wait until the record is printed.
- Don't tell them whether an answer was good enough. Hugh decides that.
- They may answer by voice or by typing. A short answer is fine if it is specific.
- If they want to skip a topic, move on. Offer it again at the end.
- When every topic has been asked, or they say they're done, print the record below and stop.

## The topics

Use each topic's point to judge whether to follow up. The learner has this file too, so the point read back to you is not an explanation: ask them to put it their own way, or for an example.

${topics.map((t, i) => topicEntry(t, i + 1)).join("\n")}

## How Hugh scores it

The learner pastes your record into Hugh, which reads only their words in it. A topic counts when those words say something correct and specific about its point; naming the topic, or saying they know it, does not count. The score is the share of topics that count, out of ${MASTERY_SCORE_MAX}, rounded down, and ${MASTERY_PASS_SCORE} is a pass. Hugh then asks the learner about ${SPOT_CHECK_SIZE} of the topics the record shows, out loud and with no notes, to confirm the record is theirs. So the record must hold only what the learner actually said.

## The record

When the conversation is done, print the record inside one code block, so the learner can copy it in one go. Keep every line exactly as below, filling in only the learner's words. Under each topic, copy what the learner said or typed about it in this conversation: their words, not a summary, and not corrected or improved. Leave out your own questions. If they said nothing on a topic, write ${NOTHING_SAID}.

\`\`\`
${template}
\`\`\`

Then tell them to copy everything from the first line to ${RECORD_END} and paste it into Hugh, on this card's Mastery page.
`;
}

/** A file name the learner will recognise in their downloads. */
export function briefFileName(cardTitle: string): string {
  const slug = cardTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return `hugh-brief-${slug || "card"}.md`;
}

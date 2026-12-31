import { describe, expect, it } from "vitest";
import { STALL_MS } from "@/lib/tracker/buildState";
import type { TrackStatus } from "@/types";
import { askHref, openStep, type OpenGoal } from "./openCard";

const NOW  = Date.parse("2026-12-31T12:00:00Z");
const goal = (track_status: TrackStatus, ageMs = 1000): OpenGoal =>
  ({ id: "g1", track_status, track_started_at: new Date(NOW - ageMs).toISOString(), created_at: new Date(NOW - ageMs).toISOString() });

describe("opening one card", () => {
  it("goes straight to Boa when the learner already has the card, even beside a failed board", () => {
    expect(openStep(true, null, NOW)).toEqual({ kind: "ask" });
    expect(openStep(true, goal("failed"), NOW)).toEqual({ kind: "ask" });
  });

  it("starts a board the first time", () => {
    expect(openStep(false, null, NOW)).toEqual({ kind: "start" });
  });

  it("waits for a build already running, so a reload can't start a second", () => {
    expect(openStep(false, goal("pending"), NOW)).toEqual({ kind: "watch", goalId: "g1" });
  });

  it("offers a rebuild of a failed or stuck board instead of piling up new ones", () => {
    expect(openStep(false, goal("failed"), NOW)).toEqual({ kind: "rebuild", goalId: "g1" });
    expect(openStep(false, goal("pending", STALL_MS + 1), NOW)).toEqual({ kind: "rebuild", goalId: "g1" });
  });

  it("leaves a finished older board alone, because it may hold a diary", () => {
    expect(openStep(false, goal("ready"), NOW)).toEqual({ kind: "start" });
  });

  it("carries a title safely in the address", () => {
    expect(askHref("g1", "m1", "Loss & cost?")).toBe("/study/g1/ask?milestoneId=m1&milestone=Loss+%26+cost%3F&from=shelf");
  });
});

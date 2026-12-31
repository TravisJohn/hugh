"use client";

import { useState } from "react";
import type { Answers } from "@/lib/meter/questions";
import type { SavedAnswers } from "@/lib/meter/server";

/** `failed` keeps the answers on screen: a save that didn't land isn't a lost answer. */
export type SaveState = "idle" | "saving" | "failed";

// Owns /home: which of the questions or the shelf is showing, the answers the
// shelf is drawn from, and whether they are saved. The shelf appears at once
// and the save runs behind it, because nobody should wait to see it.
export function useMeter(saved: SavedAnswers) {
  const [answers, setAnswers] = useState<Answers | null>(saved.kind === "answered" ? saved.answers : null);
  const [asking, setAsking]   = useState(saved.kind === "new");
  const [save, setSave]       = useState<SaveState>("idle");
  // Cleared once they answer, since the shelf no longer depends on the read.
  const [unread, setUnread]   = useState(saved.kind === "unreadable");

  async function store(next: Answers | null) {
    setSave("saving");
    try {
      const res = await fetch("/api/meter", {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(next ? { answers: next } : { skipped: true }),
      });
      setSave(res.ok ? "idle" : "failed");
    } catch {
      setSave("failed");
    }
  }

  function finish(next: Answers | null) {
    setAnswers(next);
    setAsking(false);
    setUnread(false);
    void store(next);
  }

  return {
    answers, asking, save, unread,
    ask:       () => setAsking(true),
    cancel:    () => setAsking(false),
    finish,
    saveAgain: () => void store(answers),
  };
}

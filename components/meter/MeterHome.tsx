"use client";

import type { SavedAnswers } from "@/lib/meter/server";
import type { ShelfState } from "@/lib/meter/progress";
import { useMeter } from "@/hooks/useMeter";
import Questions from "./Questions";
import Shelf from "./Shelf";

interface Props {
  saved: SavedAnswers;
  /** Null when what they've tried couldn't be read. */
  shelf: ShelfState | null;
}

export default function MeterHome({ saved, shelf }: Props) {
  const meter = useMeter(saved);

  return (
    <main className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-3 py-3 sm:px-6">
      {meter.asking ? (
        // Only someone new can skip. Anyone else already has a shelf to go back to.
        <Questions
          first={saved.kind === "new" && meter.answers === null}
          onFinish={meter.finish}
          onLeave={saved.kind === "new" && meter.answers === null ? () => meter.finish(null) : meter.cancel}
        />
      ) : (
        <Shelf
          answers={meter.answers}
          state={shelf}
          unread={meter.unread}
          save={meter.save}
          onAsk={meter.ask}
          onSaveAgain={meter.saveAgain}
        />
      )}
    </main>
  );
}

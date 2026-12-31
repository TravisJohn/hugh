"use client";

// ── PointerGaze — Hugh's eyes follow the pointer ────────────────────────────
//
// Wrap a Hugh in this and his pupils track the pointer, in the moods that look
// straight ahead. Nothing is recorded or sent: it moves two CSS variables. It is
// not the "watching" mood, whose ring means Hugh is observing a learner's work.

import { useEffect, useRef, type ReactNode } from "react";
import { EYE, HUGH_FRAMES, lookAt, type HughFraming } from "@/lib/brand/hugh";

interface Props {
  children: ReactNode;
  /** The framing of the Hugh inside, so the gaze is measured from his eyes. */
  framing?: HughFraming;
  className?: string;
}

export default function PointerGaze({ children, framing = "full", className }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const frame = HUGH_FRAMES[framing];
    const eyeLine = (EYE.y - frame.y) / frame.size;
    let queued = 0;

    function follow(event: PointerEvent) {
      if (event.pointerType === "touch" || queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        const rect = el!.getBoundingClientRect();
        const look = lookAt(
          event.clientX - (rect.left + rect.width / 2),
          event.clientY - (rect.top + rect.height * eyeLine),
        );
        el!.style.setProperty("--hugh-look-x", `${look.x.toFixed(2)}px`);
        el!.style.setProperty("--hugh-look-y", `${look.y.toFixed(2)}px`);
      });
    }

    window.addEventListener("pointermove", follow, { passive: true });
    return () => {
      window.removeEventListener("pointermove", follow);
      cancelAnimationFrame(queued);
    };
  }, [framing]);

  return <div ref={box} className={className}>{children}</div>;
}

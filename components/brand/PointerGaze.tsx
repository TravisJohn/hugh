"use client";

// ── PointerGaze — her eyes follow the pointer ───────────────────────────────
//
// Wrap a Mascot in this and her pupils track the pointer, in the moods that look
// straight ahead. Nothing is recorded or sent: it moves two CSS variables. It is
// not the "watching" mood, whose glasses mean a learner's work is being observed.

import { useEffect, useRef, type ReactNode } from "react";
import { EYES, MASCOT_FRAMES, lookAt, type MascotFraming } from "@/lib/brand/mascot";

interface Props {
  children: ReactNode;
  /** The framing of the Mascot inside, so the gaze is measured from her eyes. */
  framing?: MascotFraming;
  className?: string;
}

export default function PointerGaze({ children, framing = "full", className }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const frame = MASCOT_FRAMES[framing];
    const eyeLine = (EYES.left.y - frame.y) / frame.size;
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
        el!.style.setProperty("--mascot-look-x", `${look.x.toFixed(2)}px`);
        el!.style.setProperty("--mascot-look-y", `${look.y.toFixed(2)}px`);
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

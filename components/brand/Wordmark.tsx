import { EDITION, PRODUCT } from "@/lib/brand/edition";

/**
 * The product's name as it appears in every header.
 *
 * One component, so the name and its lettering cannot drift between screens.
 * `edition` adds who this Bola is for, on the pages people meet first; screens
 * inside the app keep the short name. `onLight` is for pale backgrounds. Size and spacing come from the caller.
 */
export default function Wordmark({ className = "text-lg", edition = false, onLight = false }: { className?: string; edition?: boolean; onLight?: boolean }) {
  return (
    <span className={`font-display font-bold tracking-tight ${onLight ? "text-[#14233F]" : "text-white"} ${className}`}>
      {edition ? <>{PRODUCT} <span className={onLight ? "text-[#2563C9]" : "text-sky-400"}>for {EDITION.audience}</span></> : `${PRODUCT}.`}
    </span>
  );
}

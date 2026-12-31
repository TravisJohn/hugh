import { PRODUCT } from "@/lib/brand/edition";

/**
 * The product's name as it appears in every header.
 *
 * One component, so the name and its lettering cannot drift between screens.
 * Size and spacing come from the caller.
 */
export default function Wordmark({ className = "text-lg" }: { className?: string }) {
  return <span className={`font-display font-semibold tracking-tight text-white ${className}`}>{PRODUCT}.</span>;
}

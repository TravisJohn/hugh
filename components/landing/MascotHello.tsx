import PlayfulMascot from "@/components/brand/PlayfulMascot";
import PointerGaze from "@/components/brand/PointerGaze";
import { MASCOT_NAME, PRODUCT } from "@/lib/brand/edition";

/**
 * Boa introduces herself, in her own words, in a speech bubble drawn with her
 * cream belly and dark outline. Beside her on a wide screen, above her head on a
 * phone. The glow is scaled, so it must hold only the mascot: widening its box
 * makes a phone page slide sideways.
 */
export default function MascotHello() {
  return (
    <div className="flex flex-col-reverse items-center gap-6 sm:flex-row sm:gap-8">
      <div className="relative">
        <div className="absolute inset-0 scale-150 rounded-full bg-sky-400/10 blur-2xl" />
        <PointerGaze className="relative">
          <PlayfulMascot size={240} resting="hello" className="drop-shadow-2xl" />
        </PointerGaze>
      </div>

      <div className="animate-hello-in relative max-w-72 rounded-3xl border-[3px] border-[#16264D] bg-[#FDF3DF] px-6 py-5 text-left text-[#16264D] shadow-xl shadow-black/30 sm:-mt-20">
        {/* The bubble's tail: a turned square whose two outer edges carry the outline. */}
        <span
          aria-hidden="true"
          className="absolute -bottom-[11px] left-1/2 h-5 w-5 -translate-x-1/2 rotate-45 border-b-[3px] border-r-[3px] border-[#16264D] bg-[#FDF3DF] sm:bottom-auto sm:top-10 sm:-left-[11px] sm:translate-x-0 sm:border-r-0 sm:border-l-[3px]"
        />
        <p className="font-display text-2xl font-semibold leading-tight">Hey, my name is {MASCOT_NAME}!</p>
        <p className="mt-2 text-base leading-snug">
          Welcome to {PRODUCT}. I&apos;m so excited to learn data and AI with you.
        </p>
        <p className="mt-2 text-sm font-medium text-[#1F5FBF]">Go on, give me a poke.</p>
      </div>
    </div>
  );
}

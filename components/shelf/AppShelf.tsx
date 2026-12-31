import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SIGN_UP_OPEN } from "@/lib/auth/signUp";
import { SHELF, type ShelfApp } from "@/lib/shelf/apps";

// `relative` keeps each card's hidden screen-reader text inside it. Without that, the text
// escapes a scrolling shelf and stretches the page, which adds a second scrollbar.
const CARD = "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#1E2D4A] bg-[#0C1425] transition duration-200 hover:-translate-y-1 hover:border-[#4C8DFF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 motion-reduce:hover:translate-y-0";

function Card({ app, signedIn, eager }: { app: ShelfApp; signedIn: boolean; eager: boolean }) {
  const own = app.kind === "account";
  const body = (
    <>
      <Image
        src={`/shelf/${app.id}.webp`}
        alt=""
        width={640}
        height={400}
        loading={eager ? "eager" : "lazy"}
        sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
        className="aspect-[16/10] w-full border-b border-[#1E2D4A] object-cover object-top"
      />
      <span className="flex flex-1 flex-col gap-1.5 p-5">
        <span className="flex items-center justify-between gap-3">
          <span className="text-lg font-semibold text-white">{app.name}</span>
          {!own && <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-slate-500 transition-colors group-hover:text-sky-300" />}
          {own && !signedIn && <span className="shrink-0 rounded-full border border-[#2A3F66] px-2.5 py-0.5 text-xs text-slate-300">{SIGN_UP_OPEN ? "Free account" : "Opening soon"}</span>}
        </span>
        <span className="text-[15px] leading-snug text-slate-400">{app.blurb}</span>
        {!own && <span className="sr-only">Opens in a new tab.</span>}
      </span>
    </>
  );
  // The other apps have no way back to Bola of their own, so they get their own tab.
  return own
    ? <Link href={app.href} className={CARD}>{body}</Link>
    : <a href={app.href} target="_blank" rel="noopener" className={CARD}>{body}</a>;
}

/** Every app on the shelf. Signed-out visitors also see which ones need an account. */
export default function AppShelf({ signedIn }: { signedIn: boolean }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {SHELF.map((app, i) => (
        <li key={app.id}><Card app={app} signedIn={signedIn} eager={i < 3} /></li>
      ))}
    </ul>
  );
}

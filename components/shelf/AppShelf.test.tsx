import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { SIGN_UP_OPEN } from "@/lib/auth/signUp";
import { SHELF } from "@/lib/shelf/apps";
import AppShelf from "./AppShelf";

describe("AppShelf", () => {
  it("holds each card's hidden text inside the card, so /home never gets a second scrollbar", () => {
    const cards = renderToStaticMarkup(<AppShelf signedIn />).match(/<a [^>]*>/g) ?? [];
    expect(cards).toHaveLength(SHELF.length);
    for (const card of cards) expect(card).toMatch(/class="[^"]*\brelative\b/);
  });

  it("only offers a visitor a free account while sign-up is open", () => {
    const labels = (html: string, text: string) => html.split(`>${text}<`).length - 1;
    const visitor = renderToStaticMarkup(<AppShelf signedIn={false} />);
    const own = SHELF.filter(app => app.kind === "account").length;
    expect(labels(visitor, "Free account")).toBe(SIGN_UP_OPEN ? own : 0);
    expect(labels(visitor, "Opening soon")).toBe(SIGN_UP_OPEN ? 0 : own);
    expect(labels(renderToStaticMarkup(<AppShelf signedIn />), "Opening soon")).toBe(0);
  });
});

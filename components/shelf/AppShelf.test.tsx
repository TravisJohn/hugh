import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { SHELF } from "@/lib/shelf/apps";
import AppShelf from "./AppShelf";

describe("AppShelf", () => {
  it("holds each card's hidden text inside the card, so /home never gets a second scrollbar", () => {
    const cards = renderToStaticMarkup(<AppShelf signedIn />).match(/<a [^>]*>/g) ?? [];
    expect(cards).toHaveLength(SHELF.length);
    for (const card of cards) expect(card).toMatch(/class="[^"]*\brelative\b/);
  });
});

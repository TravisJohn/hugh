import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { HUGH_MOODS, type HughFraming } from "@/lib/brand/hugh";
import CoursePlant from "./CoursePlant";
import HughFigure from "./HughFigure";
import { hughIconSvg } from "./hughIcon";

const FRAMINGS: HughFraming[] = ["full", "head", "icon"];
const count = (text: string, part: string) => text.split(part).length - 1;

describe("HughFigure", () => {
  it.each(HUGH_MOODS)("%s: draws at every framing with no broken number", (mood) => {
    for (const framing of FRAMINGS) {
      expect(renderToStaticMarkup(<HughFigure mood={mood} framing={framing} growth={0.5} />)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("draws the ring only while watching", () => {
    for (const mood of HUGH_MOODS) {
      expect(count(renderToStaticMarkup(<HughFigure mood={mood} />), 'data-part="ring"')).toBe(mood === "watching" ? 1 : 0);
    }
  });

  it("carries the plant only when given a course's growth, so it never stands for nothing", () => {
    expect(renderToStaticMarkup(<HughFigure />)).not.toContain("data-stage");
    expect(renderToStaticMarkup(<HughFigure growth={0} />)).toContain('data-stage="seed"');
    expect(renderToStaticMarkup(<HughFigure growth={1} />)).toContain('data-stage="flower"');
  });
});

describe("CoursePlant", () => {
  it("says the count in words, so progress does not rest on the picture", () => {
    const text = renderToStaticMarkup(<CoursePlant mastered={5} total={12} />).replace(/<[^>]+>/g, "");
    expect(text).toBe("5 of 12 mastered");
  });
});

describe("the tab icon", () => {
  it("app/icon1.svg matches the drawing (run `npm run brand:icon` after changing it)", () => {
    const path = fileURLToPath(new URL("../../app/icon1.svg", import.meta.url));
    // Normalise line endings: a Windows checkout may hand the file back with CRLF.
    expect(readFileSync(path, "utf8").replace(/\r\n/g, "\n")).toBe(hughIconSvg());
  });
});

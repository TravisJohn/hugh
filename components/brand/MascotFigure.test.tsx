import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { MASCOT_FRAMES, MASCOT_MOODS, type MascotFraming } from "@/lib/brand/mascot";
import CoursePlant from "./CoursePlant";
import MascotFigure, { CONFETTI, DOTS } from "./MascotFigure";
import { mascotIconSvg } from "./mascotIcon";

const FRAMINGS: MascotFraming[] = ["full", "head", "icon"];

describe("MascotFigure", () => {
  it.each(MASCOT_MOODS)("%s: draws at every framing with no broken number", (mood) => {
    for (const framing of FRAMINGS) {
      expect(renderToStaticMarkup(<MascotFigure mood={mood} framing={framing} growth={0.5} />)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("draws the glasses only while watching, at every framing", () => {
    for (const framing of FRAMINGS) {
      const worn = MASCOT_MOODS.filter((mood) => renderToStaticMarkup(<MascotFigure mood={mood} framing={framing} />).includes('data-part="glasses"'));
      expect(worn).toEqual(["watching"]);
    }
  });

  it("gives each drawing on a page its own ids, so one cannot clip another", () => {
    const html = renderToStaticMarkup(<><MascotFigure /><MascotFigure framing="head" /></>);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, used] of html.matchAll(/(?:url\(#|href="#)([^)"]+)/g)) expect(ids).toContain(used);
  });

  it("shows the plant only when given a course's growth, so it never stands for nothing", () => {
    expect(renderToStaticMarkup(<MascotFigure />)).not.toContain("data-stage");
    expect(renderToStaticMarkup(<MascotFigure growth={0} />)).toContain('data-stage="seed"');
    expect(renderToStaticMarkup(<MascotFigure growth={1} />)).toContain('data-stage="flower"');
  });

  it("keeps the dots and confetti inside the frame", () => {
    const f = MASCOT_FRAMES.full;
    for (const [x, y] of [...DOTS, ...CONFETTI]) {
      expect(x).toBeGreaterThan(f.x + 40);
      expect(x).toBeLessThan(f.x + f.size - 40);
      expect(y).toBeGreaterThan(f.y + 40);
    }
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
    expect(readFileSync(path, "utf8").replace(/\r\n/g, "\n")).toBe(mascotIconSvg());
  });
});

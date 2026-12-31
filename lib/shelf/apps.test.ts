import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import { SHELF } from "./apps";

const PUBLIC = join(process.cwd(), "public");

describe("the shelf", () => {
  it("lists each app once, with a picture to show", () => {
    expect(new Set(SHELF.map(app => app.id)).size).toBe(SHELF.length);
    expect(SHELF.filter(app => !existsSync(join(PUBLIC, "shelf", `${app.id}.webp`)))).toEqual([]);
  });

  it("only offers a hosted app whose files are really here, so no card opens an error page", () => {
    const missing = SHELF.filter(app => app.kind === "hosted" && !existsSync(join(PUBLIC, app.href)));
    expect(missing).toEqual([]);
  });

  it("leaves no copied app off the shelf, where it would be public but unlisted", () => {
    const listed = SHELF.filter(app => app.kind === "hosted").map(app => app.id).sort();
    expect(readdirSync(join(PUBLIC, "apps")).sort()).toEqual(listed);
  });

  it("opens all five MathLab lessons and links each one back to the menu", () => {
    const root = join(PUBLIC, "apps", "mathlab");
    const menu = readFileSync(join(root, "index.html"), "utf8");
    for (const lesson of ["foundations", "vectors", "regression", "gradient", "backprop-stories"]) {
      expect(menu).toContain(`href="${lesson}/index.html"`);
      const page = readFileSync(join(root, lesson, "index.html"), "utf8");
      expect(page).toContain('href="../index.html"');
    }
  });

  it("opens Bola's own screens here and other addresses securely", () => {
    for (const app of SHELF) expect(app.href, app.id).toMatch(app.kind === "elsewhere" ? /^https:\/\// : /^\//);
  });

  it("keeps every blurb short enough for two lines on a card", () => {
    expect(SHELF.filter(app => app.blurb.length > 64)).toEqual([]);
  });
});

describe("what the copied apps leave out, because this repository is public", () => {
  const files = readdirSync(join(PUBLIC, "apps"), { recursive: true }).map(name => String(name).replaceAll("\\", "/"));

  it("has no private practice room and no personal-use font", () => {
    expect(files.filter(name => /drills|benitsuki/i.test(name))).toEqual([]);
  });

  it("has no database engine too big for Git", () => {
    const big = files.filter(name => statSync(join(PUBLIC, "apps", name)).size > 5_000_000);
    expect(big).toEqual([]);
  });
});

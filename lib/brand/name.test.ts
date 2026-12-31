import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, it, expect } from "vitest";
import { EDITION, MASCOT_NAME, PRODUCT } from "./edition";

// Until 2026-12-31 the product was called Hugh. Comments, saved-data keys and
// setting names still say so on purpose; nothing a person reads, and nothing
// sent to the model, may. The privacy page names it once, for people who signed
// up under the old name.
const ALLOWED = new Set([join("app", "privacy", "page.tsx")]);
const TEXT = new Set([
  ts.SyntaxKind.StringLiteral, ts.SyntaxKind.NoSubstitutionTemplateLiteral, ts.SyntaxKind.JsxText,
  ts.SyntaxKind.TemplateHead, ts.SyntaxKind.TemplateMiddle, ts.SyntaxKind.TemplateTail,
]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** The readable text in a file that still uses the old name. Comments are not text. */
function oldNameIn(file: string): string[] {
  const text = readFileSync(file, "utf8");
  if (!/\bHugh\b/.test(text)) return [];
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const hits: string[] = [];
  const visit = (node: ts.Node): void => {
    if (TEXT.has(node.kind) && /\bHugh\b/.test(text.slice(node.pos, node.end))) {
      const own = node.kind === ts.SyntaxKind.JsxText ? text.slice(node.pos, node.end) : node.getText(source);
      if (/\bHugh\b/.test(own)) hits.push(own.trim().slice(0, 80));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return hits;
}

describe("the product has one name", () => {
  it("says Bola everywhere a person or the model reads, never the old name", () => {
    const root = process.cwd();
    const hits = ["app", "components", "hooks", "lib"].flatMap(dir => sourceFiles(join(root, dir)))
      .filter(file => !ALLOWED.has(relative(root, file)))
      .flatMap(file => oldNameIn(file).map(hit => `${relative(root, file)}: ${hit}`));
    expect(hits).toEqual([]);
  });

  it("builds the edition's name from the product and its audience", () => {
    expect(EDITION.name).toBe(`${PRODUCT} for ${EDITION.audience}`);
  });
});

describe("the tutor has her own name", () => {
  it("is Boa wherever she speaks or is asked, so she never introduces herself as the app", () => {
    // "Ask Bola to add a subject" is a request to the app, not a question for her.
    const asTutor = new RegExp(`(?:\\bI'm|\\bI am|[Yy]ou are|\\b[Aa]sk) ${PRODUCT}\\b(?! to)`);
    const wrong = ["app", "components", "lib", "hooks"]
      .flatMap(dir => sourceFiles(dir))
      .filter(file => asTutor.test(readFileSync(file, "utf8")));
    expect(wrong).toEqual([]);
    expect(MASCOT_NAME).toBe("Boa");
  });
});

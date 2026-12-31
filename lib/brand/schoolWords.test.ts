import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { PACK_REFUSAL_MESSAGE } from "@/lib/packs/catalog";
import { PACK_ACCESS_REFUSED } from "@/lib/packs/access";
import { COURSE_GROUPS } from "@/lib/packs/groups";
import { courseRules, OUTSIDE_SYLLABUS_LABEL } from "@/lib/packs/askPrompt";

// Learning here has no course, order or syllabus (PRD-meter.md). The code still
// uses those words for what a pack is; nothing a learner reads may.
const SCHOOL = /\b(courses?|syllabus(es)?)\b/i;
const NOT_FOR_LEARNERS = [join("app", "api"), join("app", "admin"), join("components", "admin")];

function screens(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (NOT_FOR_LEARNERS.some(p => path === p || path.startsWith(p + sep))) return [];
    if (statSync(path).isDirectory()) return screens(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Sentences on screen: JSX text, and quoted text with a space in it (so not a key or an import). */
function schoolTextIn(file: string): string[] {
  const text = readFileSync(file, "utf8");
  if (!SCHOOL.test(text)) return [];
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const hits: string[] = [];
  const visit = (node: ts.Node): void => {
    const said = ts.isJsxText(node) || ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)
      ? node.text : "";
    if (SCHOOL.test(said) && (ts.isJsxText(node) || /\s/.test(said.trim()) || /^\s|\s$/.test(said))) hits.push(`${file}: ${said.trim().slice(0, 80)}`);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return hits;
}

describe("learners never meet the school words", () => {
  it("keeps them off every screen", () => {
    const hits = ["app", "components", join("lib", "brand"), join("lib", "meter")].flatMap(screens).flatMap(schoolTextIn);
    expect(hits).toEqual([]);
  });

  it("keeps them out of the messages the server sends to a screen", () => {
    const sent = [...Object.values(PACK_REFUSAL_MESSAGE), PACK_ACCESS_REFUSED, OUTSIDE_SYLLABUS_LABEL, ...COURSE_GROUPS.flatMap(g => [g.label, g.blurb])];
    expect(sent.filter(s => SCHOOL.test(s))).toEqual([]);
  });

  it("tells Boa not to say them either", () => {
    expect(courseRules()).toContain('Never say "course", "syllabus"');
  });
});

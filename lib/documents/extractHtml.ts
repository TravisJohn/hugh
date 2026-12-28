import { parse, type DefaultTreeAdapterTypes } from "parse5";

type HtmlNode = DefaultTreeAdapterTypes.Node;

const NON_TEXT_TAGS = new Set(["script", "style", "noscript", "template"]);

function isStrippedElement(node: HtmlNode): boolean {
  if (!("tagName" in node)) return false;
  if (NON_TEXT_TAGS.has(node.tagName)) return true;

  return node.attrs.some(({ name, value }) => {
    if (name === "aria-hidden") return value === "true";
    if (name !== "style") return false;
    return /display\s*:\s*none/i.test(value) || /visibility\s*:\s*hidden/i.test(value);
  });
}

// Visible text in document order. A stripped element takes everything inside it
// along. The stack is explicit rather than recursive because the file is a
// stranger's: a few KB of nested tags is enough to overflow the call stack.
function visibleText(root: HtmlNode): string {
  const parts: string[] = [];
  const stack: HtmlNode[] = [root];

  for (let node = stack.pop(); node; node = stack.pop()) {
    if (node.nodeName === "#text" && "value" in node) {
      parts.push(node.value);
      continue;
    }
    if (isStrippedElement(node) || !("childNodes" in node)) continue;
    // Pushed last-first so they come back off the stack in reading order.
    for (let i = node.childNodes.length - 1; i >= 0; i--) stack.push(node.childNodes[i]);
  }

  return parts.join("");
}

// Strips script/style tags and visually-hidden elements before pulling text.
// This is the concrete, implementable half of the prompt-injection mitigation
// (PRD-course-from-document.md §6, layer 2) — the most common way to hide
// text in an HTML document. Hidden text inside PDF/DOCX isn't caught at
// extraction time at all; that risk is covered by prompt framing instead
// (§6 layer 1), not detection.
export function extractHtmlText(html: string): string {
  return visibleText(parse(html))
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// The tab icon as an SVG string: a still Hugh at icon framing. Used only by
// scripts/render-hugh-icon.tsx and its test, never by a page.

import { renderToStaticMarkup } from "react-dom/server";
import HughFigure from "./HughFigure";

export function hughIconSvg(): string {
  return `${renderToStaticMarkup(<HughFigure framing="icon" />)}\n`;
}

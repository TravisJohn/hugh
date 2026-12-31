// The tab icon as an SVG string: the still mascot at icon framing. Used only by
// scripts/render-mascot-icon.tsx and its test, never by a page.

import { renderToStaticMarkup } from "react-dom/server";
import MascotFigure from "./MascotFigure";

export function mascotIconSvg(): string {
  return `${renderToStaticMarkup(<MascotFigure framing="icon" />)}\n`;
}

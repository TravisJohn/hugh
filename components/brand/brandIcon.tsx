// The tab icon as an SVG string. Used only by scripts/render-brand-icon.tsx and
// its test, never by a page.

import { renderToStaticMarkup } from "react-dom/server";
import BrandMark from "./BrandMark";

export const BRAND_ICON_SIZE = 32;

export function brandIconSvg(): string {
  return `${renderToStaticMarkup(<BrandMark size={BRAND_ICON_SIZE} />)}\n`;
}

// ── Render the tab icons from the mascot's drawing ──────────────────────────
//
// Writes app/icon1.svg (most browsers) and app/icon2.png (a 512px copy for
// browsers that will not show an SVG icon). Next numbers the files so it
// links both. Run after changing lib/brand/mascot.ts or MascotFigure.tsx:
//
//     npm run brand:icon
//
// components/brand/MascotFigure.test.tsx fails while app/icon1.svg is out of date.

import fs from "fs";
import path from "path";
import sharp from "sharp";
import { MASCOT_FRAMES } from "../lib/brand/mascot";
import { mascotIconSvg } from "../components/brand/mascotIcon";

const PNG_SIZE = 512;
const APP_DIR = path.join(__dirname, "..", "app");

async function main(): Promise<void> {
  const svg = mascotIconSvg();
  const svgPath = path.join(APP_DIR, "icon1.svg");
  const pngPath = path.join(APP_DIR, "icon2.png");

  fs.writeFileSync(svgPath, svg);

  // sharp rasterises an SVG at 72 dpi by default, so raise the density to
  // render at full size rather than upscale (and blur) a 600px one.
  await sharp(Buffer.from(svg), { density: (72 * PNG_SIZE) / MASCOT_FRAMES.icon.size })
    .resize(PNG_SIZE, PNG_SIZE)
    .png()
    .toFile(pngPath);

  console.log(`Wrote ${path.relative(process.cwd(), svgPath)} and ${path.relative(process.cwd(), pngPath)}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

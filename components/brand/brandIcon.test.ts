import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { brandIconSvg } from "./brandIcon";

it("app/icon1.svg matches the logo (run `npm run brand:icon` after changing it)", () => {
  const path = fileURLToPath(new URL("../../app/icon1.svg", import.meta.url));
  expect(readFileSync(path, "utf8").replace(/\r\n/g, "\n")).toBe(brandIconSvg());
});

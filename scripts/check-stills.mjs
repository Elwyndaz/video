// Verdict on how the film looks: renders the frames in timing.ts `stills` and compares them pixel by pixel with test/stills/. A difference saves out/stills/<name>-diff.png (moved pixels in red) and fails.
// Usage: npm run check:stills. After a deliberate change, look at out/stills/, then: npm run check:stills -- --update
// shortcut: running text is the system sans, so the references hold on Windows (Segoe UI) only; make them again when the film is rendered elsewhere.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { stills } from "../src/myter/timing.ts";
import { remotion } from "./remotion.mjs";

const refs = fileURLToPath(new URL("../test/stills/", import.meta.url));
const out = fileURLToPath(new URL("../out/stills/", import.meta.url));
const update = process.argv.includes("--update");

rmSync(out, { recursive: true, force: true });
const frames = Object.values(stills).sort((a, b) => a - b);
// Half size: a moved pixel still shows (one logical pixel is four), and the references take a quarter of the space in git.
remotion("render", "src/index.ts", "Myter", out, "--sequence", "--image-format=png", "--scale=0.5", `--frames=${frames.join(",")}`);
const rendered = Object.fromEntries(readdirSync(out).map((file) => [Number(/(\d+)\.png$/.exec(file)[1]), file]));

mkdirSync(refs, { recursive: true });
let failed = 0;
for (const [name, frame] of Object.entries(stills)) {
  const file = join(out, `${name}.png`), ref = join(refs, `${name}.png`);
  renameSync(join(out, rendered[frame]), file);
  if (update) {
    copyFileSync(file, ref);
    continue;
  }
  if (!existsSync(ref)) {
    failed++;
    console.log(`FAIL ${name} (frame ${frame}): no reference, run with --update`);
    continue;
  }
  const a = PNG.sync.read(readFileSync(ref)), b = PNG.sync.read(readFileSync(file));
  const diff = new PNG({ width: a.width, height: a.height });
  // The same machine renders the same bytes, so any difference counts; the library default lets a faint colour change through.
  const moved = a.width === b.width && a.height === b.height ? pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0, includeAA: true }) : Infinity;
  if (!moved) continue;
  failed++;
  if (Number.isFinite(moved)) writeFileSync(join(out, `${name}-diff.png`), PNG.sync.write(diff));
  console.log(`FAIL ${name} (frame ${frame}): ${Number.isFinite(moved) ? `${moved} pixels differ, see out/stills/${name}-diff.png` : `size ${b.width}x${b.height}, reference ${a.width}x${a.height}`}`);
}
console.log(update ? `${frames.length} references written to test/stills/` : `${frames.length - failed} of ${frames.length} stills match`);
process.exit(failed ? 1 : 0);

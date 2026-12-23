// The committed mp4 is what visitors get: it must be the film the code describes, and start before all 11 MB are down. Run: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const mp4 = readFileSync(new URL("../docs/myter/myter.mp4", import.meta.url));
// Each box: 4 bytes size, 4 bytes type. A size of 0 or 1 (to the end, 64 bit) is not used in a file this small.
function boxes(from, to) {
  const found = {};
  for (let at = from; at < to; ) {
    const size = mp4.readUInt32BE(at);
    assert.ok(size >= 8 && at + size <= to, `broken box at byte ${at}`);
    found[mp4.toString("latin1", at + 4, at + 8)] = { start: at + 8, end: at + size };
    at += size;
  }
  return found;
}

test("the index (moov) lies before the picture data, so the film starts while it downloads", () => {
  const { moov, mdat } = boxes(0, mp4.length);
  assert.ok(moov.start < mdat.start);
});

test("the mp4 is as long as the film in Film.tsx", () => {
  const film = readFileSync(new URL("../src/myter/Film.tsx", import.meta.url), "utf8");
  const script = readFileSync(new URL("../src/myter/script.ts", import.meta.url), "utf8");
  // TOTAL: 3 bars of intro, 8 per myth, 8 of outro, 48 frames a bar.
  for (const line of ["const BAR = 48;", "const INTRO = 3 * BAR;", "const BEAT = 8 * BAR;", "export const TOTAL = OUTRO + 8 * BAR;"]) assert.ok(film.includes(line), `Film.tsx changed: ${line}`);
  const frames = (3 + 8 * script.match(/^ {4}attack:/gm).length + 8) * 48;
  const { moov } = boxes(0, mp4.length);
  const { mvhd } = boxes(moov.start, moov.end);
  assert.equal(mp4[mvhd.start], 0, "mvhd version");
  const seconds = mp4.readUInt32BE(mvhd.start + 16) / mp4.readUInt32BE(mvhd.start + 12);
  assert.ok(Math.abs(seconds - frames / 30) < 0.1, `mp4 ${seconds} s, film ${frames / 30} s`);
});

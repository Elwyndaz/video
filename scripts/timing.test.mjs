// The film's timing (src/myter/timing.ts): text a viewer can keep up with, #links that match the page, clips cut on the beat, and the claim check on a made-up page. Run: npm test
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { guessProblems, guessesOf, problems } from "./check-claims.mjs";
import { beats } from "../src/myter/script.ts";
import { ATTACK, BEAT, FPS, OUTRO, TOTAL, VERDICT, VERDICT_FOR, clipOf, cueOf, startOf, stills, texts, typing } from "../src/myter/timing.ts";

test("text: at most 17 characters per second on screen, and a second left when it is fully typed", () => {
  // 17 is Netflix's limit for adult programmes in Swedish. The first cut of the film was too fast to read.
  for (const { text, frames } of texts) {
    const speed = text.length / (frames / FPS);
    assert.ok(speed <= 17, `${speed.toFixed(1)} characters per second: ${text}`);
    assert.ok(6 + typing(text) + FPS <= frames, `typed too late: ${text}`);
  }
});

test("links: the page's data-starts is where each myth starts, half a frame in so no browser rounds to the frame before", () => {
  const page = readFileSync(new URL("../docs/myter/index.html", import.meta.url), "utf8");
  const want = beats.map((b, k) => `${b.id}=${((cueOf(k) + 0.5) / FPS).toFixed(2)}`).join(" ");
  assert.equal(/data-starts="([^"]*)"/.exec(page)?.[1], want);
  for (const { id } of beats) assert.match(id, /^[a-z]+(-[a-z]+)*$/, "survives being typed into an address");
  // The list beside the film: the same myths in the same order, and none marked once the last one is over.
  assert.deepEqual([...page.matchAll(/<a class="chip" href="#([^"]*)"/g)].map((m) => m[1]), beats.map((b) => b.id));
  assert.equal(/data-end="([^"]*)"/.exec(page)?.[1], ((cueOf(beats.length) + 0.5) / FPS).toFixed(2));
});

test("clips: whole bars dropped, the myth and its verdict inside, no other verdict, about half a minute", () => {
  const verdicts = beats.map((_, k) => [startOf(k) + VERDICT, startOf(k) + VERDICT + VERDICT_FOR - 1]);
  for (const k of beats.keys()) {
    const parts = clipOf(k);
    const inside = (f) => parts.some(([a, b]) => f >= a && f <= b);
    for (const [i, [a]] of parts.entries()) if (i) assert.equal((a - parts[i - 1][1] - 1) % 48, 0, `${beats[k].id}: cut ${i} keeps the beat`);
    assert.equal(parts[0][0], 0);
    assert.equal(parts.at(-1)[1], TOTAL - 1);
    assert.ok(inside(startOf(k) + ATTACK) && inside(OUTRO + BEAT / 2));
    for (const [i, v] of verdicts.entries()) assert.deepEqual(v.map(inside), [i === k, i === k], `${beats[k].id}: verdict ${i}`);
    const seconds = parts.reduce((n, [a, b]) => n + b - a + 1, 0) / FPS;
    assert.ok(seconds > 25 && seconds < 33, `${beats[k].id}: ${seconds} s`);
  }
});

test("stills: title, every myth, every verdict and the end card, all inside the film", () => {
  assert.equal(new Set(Object.values(stills)).size, 2 + 2 * beats.length);
  for (const [name, f] of Object.entries(stills)) assert.ok(Number.isInteger(f) && f >= 0 && f < TOTAL, name);
});

test("claims: a missing claim, a changed level and a too large count are reported, a grown page is not", () => {
  const page = (n, ids) => `<section class="niva niva-${n}" aria-labelledby="niva-${n}">${ids.map((id) => `<article class="post" id="${id}" data-granskad="ja">x</article>`).join("")}</section>`;
  const html = page(3, ["mbti", "maslow"]) + page(4, ["larstilar"]);
  const mbti = { id: "mbti", level: 3 }, styles = { id: "larstilar", level: 4 };
  assert.deepEqual(problems(html, [mbti, styles], "2 påståenden."), []);
  assert.deepEqual(problems(html, [{ ...mbti, level: 2 }, { id: "gone", level: 3 }], "4 påståenden."), [
    "mbti: level 3 on the page, 2 here",
    "gone: not on the page",
    "the end card says 4 påståenden, the page has 3",
  ]);
});

test("guesses: every idea on the page has a level with an answer button, none is in the film, and the link to more must hold", () => {
  const page = readFileSync(new URL("../docs/myter/index.html", import.meta.url), "utf8");
  const guesses = guessesOf(page);
  assert.equal(guesses.length, page.match(/data-claim=/g).length, "every data-claim has its data-level right after it");
  assert.ok(guesses.length > 0);
  for (const { id, level } of guesses) {
    assert.ok(page.includes(`data-answer="${level}"`), `${id}: no button for level ${level}`);
    assert.ok(!beats.some((b) => b.claim.id === id), `${id} is in the film`);
  }
  const there = (ids) => ids.map((id) => `<h3 data-prov="${id}">`).join("");
  const eight = ["a", "b", "c", "d", "e", "f", "g", "h"];
  assert.deepEqual(guessProblems(there(eight), page), []);
  assert.deepEqual(guessProblems(there([...eight, "generationer"]), page), ["generationer: also a guess on /forskning/", "the page says Åtta till att gissa på, /forskning/ has 9"]);
});

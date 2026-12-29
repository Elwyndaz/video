// Verdict on the promise that a film says no more than the research: every claim in script.ts, and every idea to guess on the film page, must exist on the live /forskning/ at the level it had when the text was written.
// Usage: npm run check:claims. A failure means: read the claim again, reword the film or the page if needed, then change `level`.
import { readFileSync } from "node:fs";
import { beats, outro } from "../src/myter/script.ts";

/** Level (1 to 4) per claim id, read from the page's level sections. */
export function levelsOf(html) {
  const levels = {};
  for (const section of html.split(/<section class="niva niva-/).slice(1))
    for (const [, id] of section.matchAll(/<article class="post" id="([^"]+)"/g)) levels[id] = Number(section[0]);
  return levels;
}

/** What no longer holds, one line each. */
export function problems(html, claims, card) {
  const levels = levelsOf(html);
  const found = claims.filter(({ id, level }) => levels[id] !== level).map(({ id, level }) => (levels[id] ? `${id}: level ${levels[id]} on the page, ${level} here` : `${id}: not on the page`));
  // The page grows after a film is rendered; a film that says fewer still holds, one that says more does not.
  const [film] = /^\d+/.exec(card) ?? [], total = Object.keys(levels).length;
  if (film && Number(film) > total) found.push(`the end card says ${film} påståenden, the page has ${total}`);
  return found;
}

/** The ideas a film page lets the viewer guess on. */
export const guessesOf = (page) => [...page.matchAll(/data-claim="([^"]+)" data-level="(\d)"/g)].map(([, id, level]) => ({ id, level: Number(level) }));

/** What no longer holds in the link to the guesses on /forskning/: the count it promises, and that none of them has been asked already. */
export function guessProblems(html, page) {
  const there = [...html.matchAll(/data-prov="([^"]+)"/g)].map(([, id]) => id);
  const found = guessesOf(page).filter(({ id }) => there.includes(id)).map(({ id }) => `${id}: also a guess on /forskning/`);
  const says = />(\S+) till att gissa på</.exec(page)?.[1], word = { 5: "Fem", 6: "Sex", 7: "Sju", 8: "Åtta", 9: "Nio", 10: "Tio", 11: "Elva", 12: "Tolv" }[there.length];
  if (!word || says !== word) found.push(`the page says ${says} till att gissa på, /forskning/ has ${there.length}`);
  return found;
}

if (import.meta.main) {
  const res = await fetch("https://orgutveckling.se/forskning/");
  if (!res.ok) throw new Error(`/forskning/ answered ${res.status}`);
  const html = await res.text(), page = readFileSync(new URL("../docs/myter/index.html", import.meta.url), "utf8");
  const claims = [...[...beats, outro].map((b) => b.claim), ...guessesOf(page)];
  const found = [...problems(html, claims, outro.card[0]), ...guessProblems(html, page)];
  console.log(found.length ? found.map((p) => `FAIL ${p}`).join("\n") : `ok   ${claims.length} claims at the same level as on /forskning/`);
  process.exitCode = found.length ? 1 : 0;
}

// Verdict on the promise that a film says no more than the research: every claim in script.ts must exist on the live /forskning/ at the level it had when the verdict was written.
// Usage: npm run check:claims. A failure means: read the claim again, reword the film if needed, then change `level`.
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
  const found = claims.filter(({ id, level }) => levels[id] !== level).map(({ id, level }) => (levels[id] ? `${id}: level ${levels[id]} on the page, ${level} in the film` : `${id}: not on the page`));
  // The page grows after a film is rendered; a film that says fewer still holds, one that says more does not.
  const [film] = /^\d+/.exec(card) ?? [], total = Object.keys(levels).length;
  if (film && Number(film) > total) found.push(`the end card says ${film} påståenden, the page has ${total}`);
  return found;
}

if (import.meta.main) {
  const res = await fetch("https://orgutveckling.se/forskning/");
  if (!res.ok) throw new Error(`/forskning/ answered ${res.status}`);
  const claims = [...beats, outro].map((b) => b.claim);
  const found = problems(await res.text(), claims, outro.card[0]);
  console.log(found.length ? found.map((p) => `FAIL ${p}`).join("\n") : `ok   ${claims.length} claims at the same level as on /forskning/`);
  process.exitCode = found.length ? 1 : 0;
}

// Verdict for a /video/ page: header, menus, footer links and the borrowed CSS/JS versions match the main site, claim counts match /forskning/, no console errors, no horizontal overflow at four widths, the video can play, no axe WCAG 2.2 AA violations, link preview tags and image in place, the film fits in a low window, the film page says so when its mp4 cannot load, and only then, opens the round of guesses with its two links when the film ends or the viewer asks, opens at a myth from a #link, and lets the viewer play and share one myth from the list beside it. Screenshots to out/.
// Usage: npm run preview (in another terminal), then npm run check:pages. Against live: node scripts/check-pages.mjs https://orgutveckling.se
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const axeSource = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

const base = process.argv[2] ?? "http://127.0.0.1:4391";
// CHROMIUM points at a browser binary when the installed playwright has none of its own.
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
let failed = 0;
// Header, menus and footer are copied from the main site; a nav change there must reach these pages. Compared as href + text of every link.
// The borrowed stylesheets (fonts included), preconnects and /site.js are compared too: the main site busts caches with ?v=, an unversioned copy is served stale from the edge for hours, and since 2026-11-25 it serves its fonts itself instead of from Google.
const chrome = (p) => p.evaluate(() => [
  ...[...document.querySelectorAll(".site-header a, .mobile-nav a, .site-footer a")].map((a) => `${a.getAttribute("href")} ${a.textContent.trim()}`),
  ...[...document.querySelectorAll('link[rel="stylesheet"]:not([href^="/video/"]), link[rel="preconnect"], script[src^="/site.js"]')].map((e) => `asset ${e.getAttribute("href") ?? e.getAttribute("src")}`),
]);
const home = await browser.newPage();
await home.goto(base + "/", { waitUntil: "domcontentloaded" });
const mainChrome = await chrome(home);
// "N påståenden" on a film page must be the count the research summary states in its ingress.
await home.goto(base + "/forskning/", { waitUntil: "domcontentloaded" });
const claims = await home.evaluate(() => document.querySelector(".ingress")?.textContent.match(/^([\d\s]+) påståenden/)?.[1].replace(/\s/g, "") ?? "none");
await home.close();
// Add each new film page here. A mistyped shared link lands on docs/404.html: Swedish, the site chrome, status 404, no link preview.
for (const [path, status] of [["/video/myter/", 200], ["/video/", 200], ["/video/finns-inte/", 404]]) {
  for (const width of [320, 390, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    // On the 404 page the browser logs the page's own 404 status; that one is expected.
    page.on("console", (m) => m.type() === "error" && !(status === 404 && m.location().url === base + path) && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    // The browser aborts and re-requests media while seeking; that is not a failure.
    page.on("requestfailed", (r) => r.failure()?.errorText !== "net::ERR_ABORTED" && errors.push(`failed ${r.url()}`));
    const res = await page.goto(base + path, { waitUntil: "networkidle" });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const video = await page.evaluate(async () => {
      const v = document.querySelector("video");
      if (!v) return "none";
      v.muted = true;
      await v.play().catch(() => {});
      await new Promise((r) => setTimeout(r, 1200));
      return v.currentTime > 0.3 ? "plays" : `stuck (readyState ${v.readyState})`;
    });
    // evaluate() is not subject to the page's CSP, so axe runs without loosening it. preload: false stops axe fetching the font stylesheet, which connect-src blocks.
    await page.evaluate(axeSource);
    const axe = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"], preload: false });
      return r.violations.map((v) => `${v.id} (${v.nodes.length})`);
    });
    // Link preview: og/twitter tags present, og:url is the canonical, the image is served at its stated size. Checked against base, not live.
    const meta = await page.evaluate(() => {
      const m = (k) => document.querySelector(`meta[property="${k}"], meta[name="${k}"]`)?.content ?? "";
      return { url: m("og:url"), canonical: document.querySelector('link[rel="canonical"]')?.href ?? "", image: m("og:image"), w: m("og:image:width"), h: m("og:image:height"), need: ["og:title", "og:description", "og:image:alt", "twitter:card", "twitter:image"].filter((k) => !m(k)) };
    });
    const og = [];
    // The 404 page is never shared, so it carries no link preview; it must still say in Swedish what happened.
    if (status === 404) {
      const title = await page.title();
      if (!title.startsWith("Sidan finns inte")) og.push(`title ${title}`);
      // Everyone on a 404 under /video/ came for a film (a link pasted with a trailing ")", a retyped "Myter").
      if (!(await page.locator("main a[href='/video/']").count())) og.push("no link to /video/");
    } else {
      og.push(...meta.need.map((k) => `no ${k}`));
      if (!meta.url || meta.url !== meta.canonical) og.push(`og:url ${meta.url} is not canonical ${meta.canonical}`);
      if (!meta.image.startsWith("https://")) og.push("og:image not absolute");
      else {
        const img = await page.evaluate(async (src) => new Promise((done) => { const i = new Image(); i.onload = () => done(`${i.naturalWidth}x${i.naturalHeight}`); i.onerror = () => done("missing"); i.src = src; }), new URL(meta.image).pathname);
        if (img !== `${meta.w}x${meta.h}`) og.push(`og:image ${img}, tags say ${meta.w}x${meta.h}`);
      }
    }
    if (og.length) errors.push(...og);
    const counts = await page.evaluate(() => [...(document.querySelector("main")?.textContent ?? "").matchAll(/(\d[\d\s]*?) påståenden/g)].map((m) => m[1].replace(/\s/g, "")));
    for (const n of new Set(counts)) if (n !== claims) errors.push(`says ${n} påståenden, /forskning/ says ${claims}`);
    if (width === 320) {
      const mine = await chrome(page);
      const missing = mainChrome.filter((l) => !mine.includes(l)), extra = mine.filter((l) => !mainChrome.includes(l));
      if (missing.length || extra.length) errors.push(`chrome differs from main site: ${[...missing.map((l) => "missing " + l), ...extra.map((l) => "extra " + l)].join(", ")}`);
    }
    const bad = res.status() !== status || over > 0 || errors.length || video.startsWith("stuck") || axe.length;
    if (bad) failed++;
    console.log(`${bad ? "FAIL" : "ok  "} ${path} @${width}: status ${res.status()}, overflow ${over}, video ${video}, axe ${axe.length ? axe.join(" ") : 0}${errors.length ? ", errors: " + errors.slice(0, 3).join(" | ") : ""}`);
    if (width === 390 || width === 1440) {
      await page.evaluate(() => document.querySelector("video")?.pause());
      await page.screenshot({ path: `out/page${path.replace(/\W+/g, "-")}${width}.png`, fullPage: true });
    }
    await page.close();
  }
}
// The film is square: on a laptop or a phone held sideways the column is wider than the window is high. It must fit whole, controls included, below the sticky header.
for (const [width, height] of [[1280, 633], [852, 393]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(base + "/video/myter/", { waitUntil: "load" });
  const [film, room] = await page.evaluate(() => [document.querySelector("video").offsetHeight, innerHeight - document.querySelector(".site-header").offsetHeight]);
  if (film > room) failed++;
  console.log(`${film > room ? "FAIL" : "ok  "} /video/myter/ @${width}x${height}: film ${film} px high, room for ${room}`);
  await page.close();
}
// A film that cannot load (offline, a dropped mobile connection) must say so and offer the download, not leave a dead player at 0:00 or stopped halfway.
for (const lost of [false, true]) {
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  if (!lost) await page.route(/\.mp4/, (r) => r.abort());
  await page.goto(base + "/video/myter/", { waitUntil: "load" });
  if (lost) {
    // Chromium takes about 30 s to give up on a lost connection, so the check sends the event it ends with.
    await page.waitForFunction(() => document.querySelector("video").readyState >= 1);
    await page.evaluate(() => document.querySelector("video").dispatchEvent(new Event("error")));
  }
  const note = await page.locator(".film-note").textContent({ timeout: 5000 }).catch(() => "");
  const link = await page.locator('.film-note a[href$=".mp4"]').count();
  // Buttons that play a film that is not there would mislead. On a page without the list there is nothing to hide, and the list's own check below says so.
  const list = await page.locator(".film-myths").isVisible();
  const bad = !note.includes("gick inte att ladda") || !link || list;
  if (bad) failed++;
  console.log(`${bad ? "FAIL" : "ok  "} /video/myter/ mp4 ${lost ? "lost midway" : "blocked"}: ${note.trim() || "no note"}${link ? "" : ", no download link"}${list ? ", the myths are still listed" : ""}`);
  await page.close();
}
// Coming back with the film in the cache: Chromium then runs video.js while it is still choosing the source, which looks like a failure. A film that works must not be called broken.
{
  const page = await browser.newPage({ viewport: { width: 390, height: 900 } });
  const said = [];
  const look = async (how) => {
    await page.waitForFunction(() => document.querySelector("video").readyState >= 1);
    if ((await page.locator(".film-note").textContent()).includes("gick inte att ladda")) said.push(how);
  };
  await page.goto(base + "/video/myter/", { waitUntil: "load" });
  await look("first visit");
  await page.reload({ waitUntil: "load" });
  await look("reload");
  await page.goto(base + "/video/", { waitUntil: "load" });
  await page.goBack({ waitUntil: "load" });
  await look("back");
  if (said.length) failed++;
  console.log(`${said.length ? "FAIL" : "ok  "} /video/myter/ cached film: ${said.length ? "called broken on " + said.join(", ") : "not called broken"}`);
  await page.close();
}
// When the film ends, the guesses open over the picture with the two links in reach, and go away on replay. A #link to a myth opens the film there, paused.
for (const [width, height] of [[320, 900], [852, 393], [1440, 900]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(base + "/video/myter/#power-pose", { waitUntil: "load" });
  const wrong = [];
  const at = () => page.evaluate(() => { const v = document.querySelector("video"); return `${v.currentTime.toFixed(2)} ${v.paused}`; });
  const start = await page.waitForFunction(() => document.querySelector("video").currentTime > 0 && document.querySelector("video").dataset.starts.match(/power-pose=(\S+)/)[1], null, { timeout: 10000 }).then((h) => h.jsonValue(), () => "none");
  if (await at() !== `${start} true`) wrong.push(`#power-pose opens at ${await at()}, expected ${start} paused`);
  await page.evaluate(() => { location.hash = "mbti"; });
  await page.waitForTimeout(300);
  if (!(await at()).startsWith("6.")) wrong.push(`#mbti after load gives ${await at()}`);
  // A link pasted into a sentence brings the character after it along.
  await page.evaluate(() => { location.hash = "sju-procent)."; });
  await page.waitForTimeout(300);
  if (!(await at()).startsWith("31.")) wrong.push(`#sju-procent). gives ${await at()}`);
  // A viewer who moves the film while the jump is still loading stays where they went.
  await page.evaluate(() => { addEventListener("hashchange", () => { document.querySelector("video").currentTime = 70; }, { once: true }); location.hash = "larstilar"; });
  await page.waitForTimeout(1000);
  if (!(await at()).startsWith("70")) wrong.push(`moved to 70 during a jump, landed at ${await at()}`);
  const links = page.locator(".film-guess-foot a");
  if (await links.first().isVisible()) wrong.push("links visible before the end");
  await page.evaluate(() => { const v = document.querySelector("video"); v.muted = true; v.currentTime = 81; return v.play(); });
  await links.first().waitFor({ timeout: 10000 }).catch(() => wrong.push("no links after the end"));
  const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")).join(" "));
  if (hrefs !== "/forskning/ /utbildningar.html") wrong.push(`links go to ${hrefs}`);
  const clear = await page.evaluate(() => {
    document.querySelector(".film-guess-foot")?.scrollIntoView({ block: "center", behavior: "instant" });
    return [...document.querySelectorAll(".film-guess-foot a")].every((a) => { const r = a.getBoundingClientRect(); return r.height >= 44 && a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); });
  });
  if (!clear) wrong.push("links covered or low");
  const first = await page.evaluate(() => [document.querySelector(".film-guess h2:not([hidden])")?.dataset.claim === document.querySelector("[data-claim]")?.dataset.claim, document.querySelector("video").inert, document.activeElement === document.body].join());
  if (first !== "true,true,true") wrong.push(`at the end: first idea, player inert, focus not moved: ${first}`);
  await page.locator(".film").screenshot({ path: `out/film-end-${width}.png` });
  await page.evaluate(() => document.querySelector("video").play());
  await page.waitForTimeout(200);
  if (await page.evaluate(() => document.querySelector("video").inert)) wrong.push("the player is still inert on replay");
  if (await links.first().isVisible()) wrong.push("links still there on replay");
  if (wrong.length) failed++;
  console.log(`${wrong.length ? "FAIL" : "ok  "} /video/myter/ @${width}x${height} #links and end links${wrong.length ? ": " + wrong.join(" | ") : ""}`);
  await page.close();
}
// The list of myths: right of the film in a wide window, under it in a narrow one. A click plays that myth, the one on screen is marked, and the button copies a link to it.
for (const [width, height] of [[320, 900], [393, 852], [1280, 800], [1280, 633]]) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const page = await context.newPage();
  // Without the list every step below would wait for its own timeout.
  page.setDefaultTimeout(5000);
  const wrong = [];
  const state = () => page.evaluate(() => { const v = document.querySelector("video"); return { t: v.currentTime, paused: v.paused, hash: location.hash, marked: [...document.querySelectorAll(".film-myths [aria-current]")].map((a) => a.textContent).join(), share: document.querySelector(".film-share").textContent }; });
  const expect = async (what, from, to, hash, marked, playing) => {
    await page.waitForTimeout(500);
    // Live, the picture may take a second to come.
    if (playing) await page.waitForFunction((t) => document.querySelector("video").currentTime >= t, from).catch(() => {});
    const s = await state();
    if (s.t < from || s.t > to || s.paused === playing || s.hash !== hash || s.marked !== marked || s.share !== `Dela ${marked || "filmen"}`) wrong.push(`${what}: ${JSON.stringify(s)}`);
  };
  const seek = (t) => page.evaluate((to) => { const v = document.querySelector("video"); v.pause(); v.currentTime = to; }, t);
  try {
    await page.goto(base + "/video/myter/", { waitUntil: "load" });
    await page.waitForFunction(() => document.querySelector("video").readyState >= 1);
    await page.evaluate(() => { document.querySelector("video").muted = true; });
    const styles = page.locator('.film-myths a[href="#larstilar"]');
    await styles.click();
    await expect("click", 19, 22, "#larstilar", "Lärstilar", true);
    const seen = await page.evaluate(() => { const r = document.querySelector("video").getBoundingClientRect(); return r.top >= document.querySelector(".site-header").offsetHeight - 1 && r.bottom <= innerHeight + 1; });
    if (!seen) wrong.push("the film is not whole in view after a click");
    // On a slow network the picture comes seconds after the click: the list must answer at once, not keep the old myth marked.
    const atOnce = await page.evaluate(() => new Promise((done) => {
      document.querySelector("video").addEventListener("seeking", () => done(document.querySelector(".film-share").textContent), { once: true });
      document.querySelector('.film-myths a[href="#power-pose"]').click();
    }));
    if (atOnce !== "Dela Power pose") wrong.push(`while the jump loads the button says ${atOnce}`);
    await seek(27);
    await styles.click();
    await expect("same click again", 19, 22, "#larstilar", "Lärstilar", true);
    await seek(50);
    await expect("moved to 50", 50, 50, "#larstilar", "Power pose", false);
    // The link follows the myth on screen, not the older address.
    const link = base + "/video/myter/#power-pose";
    const said = () => page.locator(".film-shared").textContent();
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.locator(".film-share").click();
    await page.waitForFunction(() => document.querySelector(".film-shared").textContent);
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    if (copied !== link || await said() !== "Länken är kopierad") wrong.push(`copied ${copied}, says ${await said()}`);
    await page.locator(".film").screenshot({ path: `out/film-myths-${width}x${height}.png` });
    await page.waitForFunction(() => !document.querySelector(".film-shared").textContent);
    await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error("no")); });
    await page.locator(".film-share").click();
    await page.waitForFunction(() => document.querySelector(".film-shared").textContent);
    if (await said() !== link) wrong.push(`copying refused, says ${await said()}`);
    const box = await page.evaluate(() => {
      const v = document.querySelector("video").getBoundingClientRect(), list = document.querySelector(".film-myths").getBoundingClientRect();
      return { low: [...document.querySelectorAll(".film-myths .chip")].filter((c) => c.getBoundingClientRect().height < 44).length, over: document.documentElement.scrollWidth - innerWidth, right: list.left >= v.right && Math.abs(list.top - v.top) < 2, under: list.top >= v.bottom };
    });
    if (box.low || box.over > 0 || !(width >= 1260 ? box.right : box.under)) wrong.push(`layout ${JSON.stringify(box)}`);
    for (const t of [2, 75]) { await seek(t); await expect(`moved to ${t}`, t, t, "#larstilar", "", false); }
    // A click before the film's length is known must still end up at the myth.
    const slow = await context.newPage();
    let release;
    const held = new Promise((done) => { release = done; });
    await slow.route(/\.mp4/, async (r) => { await held; await r.continue(); });
    await slow.goto(base + "/video/myter/", { waitUntil: "domcontentloaded" });
    await slow.evaluate(() => { document.querySelector("video").muted = true; });
    await slow.locator('.film-myths a[href="#mbti"]').click({ timeout: 5000 });
    await slow.locator('.film-myths a[href="#sju-procent"]').click({ timeout: 5000 });
    const early = await slow.evaluate(() => document.querySelector("video").readyState);
    const waiting = await slow.locator(".film-share").textContent();
    if (waiting !== "Dela Sju procent") wrong.push(`click before the film has loaded: the button says ${waiting}`);
    release();
    const landed = await slow.waitForFunction(() => { const v = document.querySelector("video"); return v.currentTime > 31.8 && v.currentTime < 40 && !v.paused; }, null, { timeout: 10000 }).then(() => true, () => false);
    if (early || !landed) wrong.push(`click before the film has loaded: readyState ${early}, ${landed ? "landed" : "never got there"}`);
  } catch (e) {
    wrong.push(String(e).split("\n")[0]);
  }
  if (wrong.length) failed++;
  console.log(`${wrong.length ? "FAIL" : "ok  "} /video/myter/ @${width}x${height} list of myths${wrong.length ? ": " + wrong.join(" | ") : ""}`);
  await context.close();
}
// "Stämmer det?": the button pauses the film and opens three ideas over it; a guess is answered in words, the round ends on the right number, and the film comes back on request, on play and on a myth.
for (const [width, height] of [[320, 900], [393, 852], [852, 393], [1280, 800]]) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const wrong = [];
  const is = (what, got, want) => { if (got !== want) wrong.push(`${what}: ${got}, expected ${want}`); };
  const panel = page.locator(".film-guess"), chip = page.locator(".film-guess-open"), next = page.locator(".film-guess-next"), said = page.locator(".film-guess-said"), idea = page.locator(".film-guess h2:visible");
  const focused = (selector) => page.evaluate((s) => document.activeElement.matches(s), selector);
  const paused = () => page.evaluate(() => document.querySelector("video").paused);
  // In view, readable and big enough, and no axe violation, in each state of the panel.
  const look = async (state) => {
    // With reduced motion the main site gives every change a transition of 0,01 ms: what moves does so a frame later.
    await page.waitForTimeout(100);
    const faults = await page.evaluate(() => {
      const p = document.querySelector(".film-guess"), found = [];
      if (document.documentElement.scrollWidth > innerWidth) found.push("page overflows");
      for (const e of p.querySelectorAll("*")) if (e.checkVisibility() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") found.push(`clipped: ${e.className || e.textContent}`);
      for (const e of p.querySelectorAll("a, button")) if (e.checkVisibility() && e.getBoundingClientRect().height < 44) found.push(`low: ${e.textContent}`);
      const on = document.activeElement.getBoundingClientRect();
      if (on.top < document.querySelector(".site-header").offsetHeight - 1 || on.bottom > innerHeight + 1) found.push(`focus out of view: ${document.activeElement.className}`);
      return found;
    });
    await page.evaluate(axeSource);
    const axe = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"], preload: false })).violations.map((v) => `axe ${v.id} (${v.nodes.length})`));
    for (const f of [...faults, ...axe]) wrong.push(`${state}: ${f}`);
    await page.screenshot({ path: `out/film-guess-${width}-${state}.png` });
  };
  try {
    await page.goto(base + "/video/myter/#sju-procent", { waitUntil: "load" });
    await page.waitForFunction(() => document.querySelector("video").currentTime > 31);
    if (await panel.isVisible()) wrong.push("open on load");
    await page.evaluate(() => { const v = document.querySelector("video"); v.muted = true; return v.play(); });
    const ideas = await page.locator("[data-claim]").evaluateAll((all) => all.map((h) => h.dataset));
    const label = (level) => page.locator(`[data-answer="${level}"] span`).first().textContent();
    is("ideas", ideas.length, 3);
    // On a narrow page the panel pushes a myth in under the pointer: the second click must not play it.
    await chip.dblclick();
    is("film paused by the button", await paused(), true);
    is("focus on the idea", await focused(`[data-claim="${ideas[0].claim}"]`), true);
    is("player inert", await page.evaluate(() => document.querySelector("video").inert), true);
    is("address", await page.evaluate(() => location.hash), "#sju-procent");
    is("share", await page.locator(".film-share").textContent(), "Dela Sju procent");
    await look("question");
    // Wrong on the first, right on the others.
    for (const [i, { claim, level, text }] of ideas.entries()) {
      is("idea shown", await idea.getAttribute("data-claim"), claim);
      const guess = i ? level : ["1", "3", "4"].find((l) => l !== level);
      const button = page.locator(`[data-answer="${guess}"]`);
      // A double click must not skip the answer.
      if (i === 1) await button.dblclick();
      else await button.click();
      is(`answer ${claim}`, await said.textContent(), `${i ? "Rätt gissat." : `Forskningen säger något annat: ${await label(level)}.`} ${text}`);
      is("marked", (await page.locator(".film-guess-answers .right").textContent()).trim(), `${await label(level)} ✓ ${i ? "Rätt gissat" : "Forskningens svar"}`);
      is("sources", await page.locator(".film-guess-source").evaluate((a) => a.pathname + a.hash), `/forskning/#${claim}`);
      is("focus on next", await focused(".film-guess-next"), true);
      is("next says", await next.textContent(), i === 2 ? "Se resultatet" : "Nästa");
      if (!i) {
        await look("answer");
        // Closed and opened again in the middle of a round: the same idea, still answered.
        await page.locator(".film-guess-back").click();
        is("closed", await panel.isVisible(), false);
        is("still paused", await paused(), true);
        is("focus back on the button", await focused(".film-guess-open"), true);
        await page.waitForTimeout(600);
        await chip.click();
        is("same idea again", `${await idea.getAttribute("data-claim")} ${await next.isVisible()}`, `${claim} true`);
      }
      await page.waitForTimeout(600);
      await next.click();
      await page.waitForTimeout(600);
    }
    is("result", await idea.textContent(), "Du gissade rätt på 2 av 3.");
    is("focus on the result", await focused(".film-guess-sum"), true);
    is("link to more", await page.locator(".film-guess-more").getAttribute("href"), "/forskning/#prov");
    await look("result");
    await next.click();
    is("starts over", `${await idea.getAttribute("data-claim")} ${await said.textContent()}`, `${ideas[0].claim} `);
    await page.locator('.film-myths a[href="#mbti"]').click();
    await panel.waitFor({ state: "hidden" }).catch(() => wrong.push("a myth leaves the guesses open"));
    await page.waitForFunction(() => { const v = document.querySelector("video"); return !v.paused && !v.inert && v.currentTime > 6 && v.currentTime < 10; }).catch(() => wrong.push("a myth does not play"));
  } catch (e) {
    wrong.push(String(e).split("\n")[0]);
  }
  if (wrong.length) failed++;
  console.log(`${wrong.length ? "FAIL" : "ok  "} /video/myter/ @${width}x${height} guesses${wrong.length ? ": " + wrong.join(" | ") : ""}`);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);

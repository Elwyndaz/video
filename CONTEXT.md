# Video

Short films for Centrum för Organisationsutveckling, made in code, and the pages they are shared from. Live at `https://orgutveckling.se/video/`.

## What it is

- One Remotion project (React, each frame is a pure function of the frame number) that renders every film.
- One static page per film under `docs/`, served by GitHub Pages from `main` `/docs`. The repo is a project site under the `elwyndaz.github.io` user site, which is why it lands on `orgutveckling.se/video/`.
- Purpose of each page: let someone watch the film from a link, then click on to the research summary (`/forskning/`) and to the courses (`/utbildningar.html`).

## Layout

| Path | Content |
|---|---|
| `src/Root.tsx` | One `Composition` per film, plus its poster and link preview |
| `src/<film>/` | The film: `script.ts` (all text, and the `/forskning/` claim behind each verdict), `timing.ts` (every frame number; Node reads it too), `Film.tsx` (layout), `art.ts` (drawing) |
| `scripts/<film>-audio.mjs` | Synthesises music and cues into `public/<film>/` (gitignored, rebuilt by `npm run prep`) |
| `docs/<film>/` | `index.html`, the rendered `mp4`, `poster.webp` (the page's poster, preloaded: it is the LCP; `poster.jpg` is the older copy), `og.png`. All rendered by `npm run render`. Committed: this is what is served |
| `docs/index.html` | Register of all films |
| `docs/404.html` | Copy of the main site's `404.html`: Pages serves it for any missing path under `/video/` (without it, GitHub's English page). Copy it again when the main site's one changes; `check:pages` fails on chrome drift |
| `docs/video.css` | Only what the film pages add to the main site's design system |
| `docs/video.js` | When a film's mp4 cannot load, or the connection is lost while it plays, replaces the note under the player with "Filmen gick inte att ladda" and the video element's own download link; opens "Stämmer det?" over the picture when the film ends or on "Gissa själv" (three ideas to guess on, a result, the links Forskningen and Utbildningar); opens the film at a myth from the address (below); runs the list of myths beside the film (click plays that myth, the one on screen is marked, the button shares a link to it). CSP: no inline scripts |
| `scripts/preview.mjs`, `scripts/check-pages.mjs` | Local preview with the production CSP, and the page check |
| `scripts/check-stills.mjs`, `test/stills/` | Reference frames of the approved film and the pixel comparison |
| `scripts/check-claims.mjs` | Compares each `claim` in `script.ts` and each `data-claim`/`data-level` in `docs/myter/index.html` with live `/forskning/`, and the "Åtta till" link with the number of guesses there |
| `scripts/render-clips.mjs` | One clip per myth, to `out/clips/` |
| `scripts/*.test.mjs` | `npm test`: invariants for `art.ts` and `timing.ts`, the preview server (paths, CSP, byte ranges), the committed mp4 (index first, same length as the film), and the synthesised wav files (format, length, the holes where the stamps land) |

## Architecture

Films are rendered locally and committed; GitHub Pages serves `docs/` as it is.

```mermaid
graph LR
  subgraph LOCAL["Local machine"]
    AUDIO[scripts/myter-audio.mjs]
    PUB[public/film audio]
    SRC[src/film script, Film, art]
    REMOTION[Remotion render]
    CHECK[check-pages.mjs and preview.mjs]
  end

  subgraph DOCS["docs/ committed"]
    PAGE[film index.html]
    MP4[mp4, poster.webp, og.png]
    REG[docs/index.html register]
  end

  PAGES[GitHub Pages orgutveckling.se/video]
  MAIN[Main site /style.css and /site.js]
  USER[Browser]
  NEXT[Research summary and courses]

  AUDIO --> PUB
  PUB --> REMOTION
  SRC --> REMOTION
  REMOTION --> MP4
  PAGE --> CHECK
  DOCS -->|git push to main| PAGES
  USER --> PAGES
  PAGES --> MAIN
  PAGES --> NEXT
```

## Stack

- Films: Remotion 4 with React 19, rendered to self-hosted mp4
- Pages: static HTML in `docs/`, borrowing the main site's CSS and JS by absolute path
- Code: TypeScript, Node scripts for audio, preview and page check
- Tests: `npm run check` (`tsc`), `npm test` (Node test runner, no dependencies) and `npm run check:pages` with Playwright
- Hosting: GitHub Pages from `main` `/docs`, orgutveckling.se/video

## Conventions

- **The pages borrow the main site.** `/style.css`, `/site.js`, fonts, header, footer and the closing "Begär förslag" band come from `elwyndaz.github.io` by absolute path on the same domain. Design rules live in that repo's `CONTEXT.md` and are not repeated here. Header, nav and footer markup is copied, so a nav change there must be copied here: `check:pages` fails when the links in header, menus or footer differ from the main site's `/`.
- **CSP is set on the Cloudflare zone**, not here: `default-src 'self'`, no external embeds. Video is self-hosted for that reason. No YouTube or Vimeo iframes, no inline scripts.
- **Film pages are `noindex, follow`.** They are landing pages for shared links, not search content, and are not in the main site's sitemap.
- **URLs are folders** (`/video/myter/`), never renamed after sharing: GitHub Pages cannot redirect.
- **A link can start at one myth:** `/video/myter/#mbti`, `#larstilar`, `#sju-procent`, `#power-pose`, `#brainstorm`. The film opens there, paused. The list beside the film (under it below 1260 px) links to the same five and plays at once. It holds names only: the page shows no verdicts, sources or transcript (Patrik 2026-10-09). `data-starts` and `data-end` on the video come from `timing.ts`, `npm test` compares them. Never rename one after sharing.
- **"Stämmer det?" uses ideas that are not in the film** and are not among the guesses on `/forskning/#prov`. The page shows no verdict on the film's own five (Patrik 2026-10-09), and the panel stays hidden until the film ends or the viewer asks. Ids, levels and texts live only in `docs/myter/index.html`; levels 1, 3 and 4 have an answer button, so never use a level 2 claim.
- **Films are readable without sound.** All dialogue is on-screen text; music and cues are decoration.
- **Every claim in a film is a claim in the research summary** (`C:\dev\forskning`), worded no stronger than it is there.
- Swedish text: no em-dash, decimal comma, space as thousands separator.

## Films

| Film | Composition | Length | Format |
|---|---|---|---|
| `myter` | `Myter` | 81,6 s (2448 frames at 30 fps) | 1080×1080, 150 BPM grid: 1 bar = 48 frames |

`myter`: pixel art drawn procedurally as rects on a logical grid (135 px square shown, 8 screen px per logical px), one SVG with `viewBox` as camera. Characters Liv, Nadja, Göran and Mira come from the game Kontoret, but the film does not link to the game.

## Audits
- Secrets: 2026-10-30, pass, gitleaks 0 findings in 10 commits
- Actions: 2026-10-30, n/a, no GitHub Actions workflows
- npm audit: 2026-12-23, pass, 0 vulnerabilities in production and dev (9 before remotion 4.0.551)
- Dependabot: 2026-11-24, pass, 0 open alerts
- Headers (automated): 2026-10-30, pass, 6 of 6 on orgutveckling.se/video, Observatory A+ on orgutveckling.se
- WCAG 2.2 AA (automated): 2026-12-23, needs-review, local build: axe 0 violations on the three pages at 320 to 1440 px and with the end links showing; scripted Tab walk at 393 and 1280 px: every stop has a name, is in view, uncovered and outlined, except the browser's own video controls (their ring is not measurable from the page); no screen reader pass
- Speed: 2026-11-25, pass, live at 390 px, Slow 4G, CPU 4x: LCP /video/ 1640 ms, /video/myter/ 1900 ms (4436 before the WebP poster), 404 page 1644 ms; at 1440 about 200 ms; CLS at most 0,0041; /video/myter/ transfers 276 kB (404 before) plus the mp4 on play
- UX: 2026-11-24, warn, 4 of 6 script checks pass on live orgutveckling.se/video/ and /video/myter/ (local preview gave the same; no forms so no --interact): warn Fitts targets and Von Restorff primary, both in header, footer and request band copied from the main site; screenshot review at 390 and 1440 found nothing page-specific (2026-10-30: warn, 4 of 6, review not done)
- OWASP Top 10: 2026-12-23, pass, full read of every source file and page: no login, form, storage or user input on the served pages, `video.js` builds DOM nodes only (no HTML strings), no secrets in tracked files; live read-only: CSP, HSTS, nosniff, X-Frame-Options and Referrer-Policy present on the mp4 response; `npm audit` 0; `preview.mjs` binds 127.0.0.1 and answered 404 to seven path escapes (backslash, drive letter, UNC, null byte). Not checked: Cloudflare and GitHub account settings
- Mutation: 2026-11-24, Stryker scripts/preview.mjs 100 % (87 of 87; no tests before), scripts/myter-audio.mjs 64,45 % (50,29 % with its first tests; no tests before), 123 survivors reviewed: which bar kind plays which instrument, volumes and the noise generator, only an ear can judge. src/myter/art.ts 56,06 % (2026-11-04, not re-measured), 312 survivors: pixel coordinates, colours and per-character details only a still can judge

- Lighthouse: 2026-12-23, warn, local build, median of 3 mobile runs on /video/ and /video/myter/: performance 100, accessibility 100, best practices 100, SEO 66; the only SEO failure is is-crawlable, the deliberate `noindex`
- Markup: 2026-12-23, pass, html-validate 0 findings and 0 broken links on /video/ and /video/myter/, live and local build
- TLS: 2026-12-23, blocked, certificate, TLS 1.3 and HSTS verified on orgutveckling.se; the full grade needs a registered SSLLABS_EMAIL (the domain's own row is in `elwyndaz.github.io`)
- OG image: 2026-12-23, pass, og.png 1200x630 equals the page's tags, rendered from the film
- Git history: 2026-12-23, warn, public repo, 60 commits on all branches: gitleaks 0, no phone number, personal identity number or local user path outside the company's published contact details (pattern search, no full read); a personal gmail address is the author on 7 commits on main, removing it needs a history rewrite, not done

## Compute
Vart ledig kvot kan gå. Läses av fliken Compute i elwyn-dash och `tools/compute-queue.mjs` i aifabriken.

- Skapa: oändlig, fler kortfilmer för orgutveckling.se/video/

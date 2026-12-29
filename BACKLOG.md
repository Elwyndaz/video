# Backlog

## Now

- [ ] `[P1]` LinkedIn Post Inspector on `https://orgutveckling.se/video/myter/`, confirm `og.png` renders (needs Patrik's login).

## Later

- [ ] `[P2]` The film's end card says "230 påståenden", `/forskning/` and the page say 245. Fix `outro.card` and render again (about 11 MB in git): Patrik's call when.
- [ ] `[P2]` Watch and listen to the five clips in `C:\dev\_wt\video-1223d\out\clips\` (or `npm run render:clips`) before posting: the title says FEM MYTER, the boxes at the top show 1 to 5, and Nadja jumps to the next desk at the cut (Patrik).
- [ ] `[P3]` Pages say "ca en minut" (`docs/index.html` register, `docs/myter/index.html` eyebrow, meta description, video aria-label) but the film is 81,6 s, and the player shows 1:21: Patrik's call on wording.
- [ ] `[P3]` MBTI flip (ENFP to INTJ changes three letters, a one-letter flip is the typical case): Patrik's call on wording.
- [ ] `[P3]` Link to `/video/` from the main site, if the films should be findable without a shared link. Pages are `noindex` today.
- [ ] `[P3]` UX audit 2026-11-24, both warns sit in the chrome copied from the main site, so they are fixed there first and copied here (Patrik's call, design lives in `elwyndaz.github.io`): Fitts, logo link 24 px (both menu buttons are 44 px since `style.css?v=2026-12-23c`, measured live 2026-12-23), footer links 19 to 22 px (spaced, pass WCAG 2.5.8); Von Restorff, three primary-styled actions per page (`.mobile-nav-cta`, `.btn-primary` "Begär förslag" in the closing band, `.cta-email`), on `/video/` and `/video/myter/`.

- [ ] `[P3]` `needs-triage` A Swedish WebVTT text track (or a transcript) for viewers who use a screen reader: the film's text exists only in the picture. Few would notice it, and a visible transcript got a no 2026-10-09.
- [ ] `[P3]` `needs-triage` A link from each myth to its own entry on `/forskning/`. The ids exist, but it goes against the 2026-10-09 decision that the page shows only the film. Compared again 2026-12-29: Veritasium links references per video.
- [ ] `[P3]` `needs-triage` A large play button over the poster. Easy to notice, but it repeats the player's own.
- [ ] `[P3]` `needs-triage` A quiz before or during the film about its own five myths. Weak: the page title already gives the answer. Guesses on ideas outside the film are built (2026-12-29).
- [ ] `[P3]` `needs-triage` A third link at the end of the film straight to `/forskning/#prov`. Small, but it sends the viewer to a page of 3,9 MB before they have tried anything; the result of "Stämmer det?" links there now.
- [ ] `[P3]` `needs-triage` A row of more films under the film, as BBC Ideas has. Needs a second film first.

## Built

- 2026-12-29 "Stämmer det?" with reduced motion on in a low window (852x393): after a guess the button "Nästa" ended 18 px below the edge of the window, now it is in view. `check:pages` failed on it before (see HANDOFF).
- 2026-12-29 "Stämmer det?": when the film ends, or on the new button "Gissa själv", the viewer guesses on three ideas that are not in the film, sees at once what the research says with a link to the sources, and can go on to the eight guesses on `/forskning/#prov`. Replaces the band with two links over the end card; the links are in the panel. `check:pages` 28 of 28, its new checks failed on live before; `check:claims` covers the three ideas (see HANDOFF).
- 2026-12-29 the pages load `/style.css?v=2026-12-29d` and `/site.js?v=2026-12-29b` like the main site; live `check:pages` failed on the drift before.
- 2026-12-29 the list of myths on a slow network: the myth you click is marked at once (the old one stayed marked for 2,5 s when the film answered that late), and a link with a stray `)` or `.` after it still opens at its myth. `check:pages` failed 7 of 24 on both before, 24 of 24 after (see HANDOFF).
- 2026-12-29 the five myths by name beside the film (under it on a phone): a click plays that myth, the one on screen is marked, "Dela MBTI" shares or copies a link to it. The `#links` existed since 2026-12-23 but nothing on the page showed them. `check:pages` 24 of 24, the four new checks failed on live before; tried in Chromium, Firefox and WebKit (see HANDOFF).
- 2026-12-23 round 5 review: today's ten commits on main are sound, nothing changed; two faults in the unlanded round 2 work fixed on `kvot5-land/2026-12-23` (see HANDOFF).
- 2026-12-23 round 4: a returning visitor in Chromium was told "Filmen gick inte att ladda" under a film that plays (live 8 of 8 on reload and Back, 0 after); `check:pages` revisits the page and failed before (see HANDOFF).
- 2026-12-23 round 4: the whole film fits on a laptop and a phone held sideways (720 px high in room for 549 and 309 before); `check:pages` measures both and failed before.
- 2026-12-23 round 4: `/style.css?v=2026-12-23e` and `/site.js?v=2026-12-23b` like the main site; `npm test` checks that the mp4 starts while downloading and is as long as the film.
- 2026-12-23 round 3, full read: when the connection was lost for good while the film loaded or played, the player stopped and the note still said "Går att se utan ljud"; `docs/video.js` listened only for a film that never starts. Now the same "Filmen gick inte att ladda" with reload and link. `check:pages` has a 14th check, FAIL on live before (see HANDOFF).
- 2026-12-23 round 3: the pages load `/style.css?v=2026-12-23c` like the main site; live `check:pages` failed 3 of 13 on the drift before.
- 2026-12-23 round 2, eight proposals Patrik approved 2026-12-02, commit `ad23865` unless stated (see HANDOFF):
  - `4064bcd9aa87e751`: links Forskningen and Utbildningar over the end card when the film ends.
  - `8e8d4d6153805586`: `npm run check:stills`, 12 reference frames in `test/stills/`.
  - `209926706ec90ae2`: `npm run render:clips`, five clips of 28,8 to 30,4 s.
  - `9df5306be687d265`: `npm run render` also makes `poster.webp`, `poster.jpg` and `og.png`.
  - `07bfddfbef51903a`: a `claim` per myth and `npm run check:claims`. Its optional direct links to the five claims were left out: the page shows only the film (Patrik 2026-10-09).
  - `5aab9247e2411635`: `/video/myter/#mbti` and four more open the film at that myth.
  - `25774bfc513a815b`: reading speed test, at most 17 characters per second, on the times in `timing.ts`.
  - `488e794087ad8576`: already built 2026-11-24, `check:pages` compares header, menus and footer with the main site.
- 2026-12-23 quota batch: remotion 4.0.551 and `npm audit fix`, 9 findings to 0 in the render tools; frame 600 byte-identical, film not re-rendered (see HANDOFF).
- 2026-12-23 quota batch: at 200 % text the footer no longer breaks words mid-letter ("UTBILDNINGAR" two letters per line at 390 px). Fixed in `elwyndaz.github.io` (`69a750a`, `@container` rules in em on the footer); the pages load `/style.css?v=2026-12-23b` and `/site.js?v=2026-12-09c` like the main site. Live `check:pages` failed 3 of 13 on the `site.js` drift before (see HANDOFF).
- 2026-12-09 night lane 14: when the mp4 cannot load (offline, a dropped connection, a 404) the film page said nothing: the player sat at 0:00 with a dead play button. `docs/video.js` now replaces the note under the player with "Filmen gick inte att ladda. Ladda om sidan, eller: Ladda ner filmen (mp4, 11 MB)"; `check:pages` blocks the mp4 and failed on it before (see HANDOFF).
- 2026-12-09 night lane 11: the pages load `/style.css?v=2026-12-09d` and `/site.js?v=2026-12-09b` like the main site; with the old `site.js` Tab left the open mobile menu after 4 to 8 presses in Chromium, WebKit and Firefox, now it stays 12 of 12; live `check:pages` failed 3 of 12 on the drift before (see HANDOFF).
- 2026-12-09 night lane 8: nothing built. Live `check:pages` 12 of 12; Chromium and WebKit at 360, 390 and 1440 on the three pages found no overflow, console error or playback fault (see HANDOFF).
- 2026-12-08 night lane 6: the pages load `/style.css?v=2026-12-09` like the main site; live `check:pages` failed 3 of 12 on the drift, locally 12 of 12 after (see HANDOFF).
- 2026-12-08 night lane: the pages load `/style.css?v=2026-11-25` and `/site.js?v=2026-12-02b` like the main site (the P2 drift; live `check:pages` failed 3 of 12 on it). The fonts come from the main site's self-hosted `/fonts/fonts.css`: the pages still fetched Google Fonts (5 requests to `fonts.googleapis.com`/`fonts.gstatic.com` per page live, sending each visitor's IP to Google) after the main site moved off them 2026-11-25. `check:pages` now compares every borrowed stylesheet and preconnect with the main site's `/` and failed 3 of 12 on the fonts before (see HANDOFF).
- 2026-12-02 feature lane: nothing built. All 11 proposals for this repo in `elwyn-dash/docs/proposals.json` are unanswered (no `ja`), and every open item here needs Patrik; live `check:pages` 9 of 12, the three fails are the `style.css` version above (see HANDOFF).
- 2026-11-25 preferences and language pass: Swedish text on all three pages and in the film script has no clear error (no em-dash, mp4 10,8 MB stated as 11 MB); dark scheme (no dark mode, page stays light), reduced motion (no animation, transition or autoplay), 200 % text at 1280 and 390, forced colors pass on the page's own parts; no change (see HANDOFF).
- 2026-11-25 cross-browser pass: the three pages in WebKit (Playwright, iPhone 13 profile), Firefox 1440 and Chromium 390 and 1440 against live: no difference that hurts a user, no change (see HANDOFF).
- 2026-11-25 scenario hunt: the 404 page under `/video/` links to the films (a link with a trailing ")" or a retyped "Myter" had no way on), `check:pages` requires it and failed on live before; `site.js?v=2026-11-25` copied from the main site (see HANDOFF).
- 2026-11-25 speed pass: `/video/myter/` poster as preloaded WebP (173 to 45 kB); live LCP at 390 px, Slow 4G, CPU 4x 4436 to 1900 ms, transfer 404 to 276 kB; axe 0 on three pages at 390 and 1440 (see HANDOFF).
- 2026-11-24 bug hunt 2: Swedish `docs/404.html` for missing paths under `/video/` (was GitHub's English page, overflowing at 320), `check:pages` walks it and failed on live before; `preview.mjs` keeps `?v=` on live fetches and reads `/forskning/` live (see HANDOFF).
- 2026-11-24 bug hunt: onward row count 230 to 245 påståenden, borrowed `/style.css` and `/site.js` now carry the main site's `?v=`; `check:pages` catches both drifts (failed on live before, see HANDOFF).

- Remotion project with the `Myter` film (81,6 s, 1080×1080), synthesised score and cues.
- `/video/myter/` page: self-hosted video, film and heading in one centred column, onward rows to research and courses, closing request band.
- `/video/` register page.
- `npm run check:pages`: four widths per page, fails on console errors, overflow, a video that will not play, an axe WCAG 2.2 AA violation or header, menu and footer links that differ from the main site.

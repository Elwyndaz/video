# Repository instructions

Read `C:\dev\CLAUDE.md` first. What this repo is: `CONTEXT.md`.

## Verify

- `npm run check`: type-check.
- `npm test`: Node tests for `art.ts`, `timing.ts` (reading speed at most 17 characters per second, `#link` times on the page, clip cuts), the committed mp4, the preview server and the wav files (rebuilds `public/myter`, about 3 s).
- `npm run check:stills`: 12 frames against `test/stills/`, pixel by pixel, about 8 s; a difference saves `out/stills/<name>-diff.png`. Run it after a dependency update or any change under `src/`. After a deliberate change, look at `out/stills/`, then `-- --update`. The references hold on Windows only (system sans).
- `npm run check:claims`: every claim in `script.ts`, and every idea to guess on in `docs/myter/index.html`, still stands on live `/forskning/` at the same level.
- `npm run render`: rebuilds audio, renders `docs/myter/myter.mp4`, then `poster.webp`, `poster.jpg` and `og.png` (`npm run render:images` for those three alone).
- `npm run render:clips`: one clip of about 30 s per myth in `out/clips/` (gitignored). A human must watch and listen to the cuts before one is posted.
- `npm run preview` (`PORT=` to move it off 4391) in one terminal, `npm run check:pages` in another (`CHROMIUM=/path/to/chromium` if playwright has no browser of its own): every page at four widths, fails on console errors (CSP included), horizontal overflow, a video that will not play, an axe WCAG 2.2 AA violation, or missing link preview tags (og:url must equal the canonical, og.png must match its stated size); then the film must fit whole in a low window, the film page must say the film failed and link the download (mp4 blocked, connection lost midway), and must not say so on a return visit; last, `#power-pose` must open the film there and "Stämmer det?" with its two links must open when it ends, the list of myths must play, mark and share the right one, and a round of guesses must give the right words, result and focus, each at four window sizes. It runs in Chromium only; try a change to `video.js` in WebKit too, which drops seeks the others keep. After a push: `node scripts/check-pages.mjs https://orgutveckling.se`.
- A green check is not visual acceptance. Render stills (`npx remotion still src/index.ts Myter out/x.png --frame=N`) and look at them, and look at the page screenshots in `out/`.

## Learned the hard way

- **Pixelify Sans draws 5 as S and 2 as 8.** Running text and anything with digits uses the system sans. The pixel face is for headings and labels only.
- **Nobody has verified sound or motion by machine.** Stills and audio levels can be checked; how the music sounds and how the animation moves needs a human watching the mp4.
- **Remotion's bundled ffmpeg is stripped**: no `volumedetect`, no `s16le` muxer. Decode to wav and measure in Python.
- **Text speed**: the typewriter runs 2 characters per frame and a line needs to stay up after it finishes. The first cut was too fast to read; lengthen the beat before adding words.
- **`preview.mjs` reads the main site** from `MAIN_SITE`, else a sibling `elwyndaz.github.io` checkout, else live `orgutveckling.se`. Its CSP is a copy of the zone's: change both together.
- **Committing the mp4 is deliberate** (Pages serves `/docs`). Each re-render adds about 11 MB to git history, so render when the film is right, not per tweak.

// A film whose mp4 cannot load (offline, a dropped mobile connection, a blocked request) leaves the player at 0:00 with no word why. Say so and offer the video element's own download link.
for (const v of document.querySelectorAll("video")) {
  const src = v.querySelector("source");
  const download = v.querySelector("a");
  const note = v.closest(".film")?.querySelector(".film-note");
  if (!src || !download || !note) continue;
  const fail = () => {
    const myths = v.closest(".film").querySelector(".film-myths");
    if (myths) myths.hidden = true;
    note.setAttribute("role", "status");
    note.replaceChildren("Filmen gick inte att ladda. Ladda om sidan, eller: ", download.cloneNode(true));
  };
  src.addEventListener("error", fail);
  // The error may already have fired before this script ran. NO_SOURCE is also the state while the browser is still choosing the source (every return visit in Chromium), so ask when the page has loaded: the load event waits for that choice.
  addEventListener("load", () => { if (v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) fail(); });
  // A connection lost for good while the film loads or plays: the browser gives up after about 30 s and says so on the video, not on the source.
  v.addEventListener("error", fail);
}

// "Stämmer det?": ideas that are not in the film, one guess each, over the picture. Opens when the film ends or when the viewer asks. The ideas, levels and texts live in the page; npm run check:claims compares them with /forskning/.
for (const panel of document.querySelectorAll(".film-guess")) {
  const film = panel.closest(".film");
  const v = film.querySelector("video");
  const chip = film.querySelector(".film-guess-open");
  const part = (name) => panel.querySelector(`.film-guess-${name}`);
  const said = part("said"), next = part("next"), source = part("source"), sum = part("sum"), more = part("more");
  const ideas = [...panel.querySelectorAll("[data-claim]")];
  const answers = [...panel.querySelectorAll("[data-answer]")];
  let guesses = [];
  let at = 0;
  const draw = () => {
    const idea = ideas[at], guess = guesses[at], level = idea?.dataset.level;
    for (const h of ideas) h.hidden = h !== idea;
    part("answers").hidden = !idea;
    for (const b of answers) {
      const guessed = b.dataset.answer === guess, right = Boolean(guess) && b.dataset.answer === level;
      b.disabled = Boolean(guess);
      b.classList.toggle("guessed", guessed);
      b.classList.toggle("right", right);
      b.lastElementChild.textContent = guessed && right ? "✓ Rätt gissat" : right ? "✓ Forskningens svar" : guessed ? "Din gissning" : "";
    }
    const label = answers.find((b) => b.dataset.answer === level)?.firstElementChild.textContent;
    said.textContent = guess ? `${guess === level ? "Rätt gissat." : `Forskningen säger något annat: ${label}.`} ${idea.dataset.text}` : "";
    source.hidden = !guess;
    if (idea) source.hash = idea.dataset.claim;
    sum.hidden = more.hidden = Boolean(idea);
    sum.textContent = idea ? "" : `Du gissade rätt på ${guesses.filter((g, i) => g === ideas[i].dataset.level).length} av ${ideas.length}.`;
    next.hidden = Boolean(idea) && !guess;
    next.textContent = !idea ? "Börja om" : at === ideas.length - 1 ? "Se resultatet" : "Nästa";
  };
  // Focus where the viewer is going, with everything from `top` to `bottom` in view if there is room, else from `top` and on.
  const look = (el, top, bottom) => {
    el.focus({ preventScroll: true });
    const head = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const from = top.getBoundingClientRect().top, to = bottom.getBoundingClientRect().bottom;
    if (from < head || to - from > innerHeight - head) top.scrollIntoView({ block: "start" });
    else bottom.scrollIntoView({ block: "nearest" });
  };
  // The covered player must not take keyboard focus. In full screen it covers the panel instead.
  const cover = () => { v.inert = !panel.hidden && document.fullscreenElement !== v; };
  const open = () => {
    if (panel.hidden && at === ideas.length) restart();
    panel.hidden = false;
    cover();
  };
  const close = () => {
    panel.hidden = true;
    cover();
  };
  const restart = () => {
    guesses = [];
    at = 0;
    draw();
  };
  draw();
  document.addEventListener("fullscreenchange", cover);
  v.addEventListener("ended", open);
  v.addEventListener("play", close);
  addEventListener("hashchange", close);
  // A #link seeks by itself once the film has loaded, which may be after the viewer began to guess.
  v.addEventListener("seeking", () => { if (v.played.length) close(); });
  // The second click of a double click, or Enter held down, would act on whatever was just drawn or moved there, on the whole page: skip the answer, play a myth, take the focus. WebKit does not count quick taps in detail, so time and place decide there.
  let last = { t: -Infinity, x: 0, y: 0, ours: false };
  const again = (e) => last.ours && (e.detail > 1 || (e.detail === 1 && e.timeStamp - last.t < 400 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30));
  document.addEventListener("mousedown", (e) => { if (again(e)) e.preventDefault(); }, true);
  document.addEventListener("click", (e) => {
    const extra = again(e), button = e.target.closest("button");
    last = { t: e.timeStamp, x: e.clientX, y: e.clientY, ours: extra || button === chip || panel.contains(button) };
    if (!extra) return;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  for (const el of [panel, chip]) el.addEventListener("keydown", (e) => { if (e.repeat && e.key === "Enter") e.preventDefault(); });
  chip.addEventListener("click", () => {
    v.pause();
    open();
    look(ideas[at] ?? sum, panel, panel);
  });
  for (const b of answers) b.addEventListener("click", () => {
    guesses[at] = b.dataset.answer;
    draw();
    look(next, said, next);
  });
  next.addEventListener("click", () => {
    if (at === ideas.length) restart();
    else at++;
    draw();
    look(ideas[at] ?? sum, panel, panel);
  });
  part("back").addEventListener("click", () => {
    close();
    // Out of reach a moment longer: the second click of a double click would land on the player's own controls and move the film.
    v.inert = true;
    setTimeout(cover, 500);
    // With a failed film the list is gone, and the note under the player has a link.
    const to = film.querySelector(".film-note a") ?? chip;
    look(to, v, to);
  });
}

// /video/myter/#mbti opens the film at that myth, paused. The times come from src/myter/timing.ts; npm test compares them.
for (const v of document.querySelectorAll("video[data-starts]")) {
  const starts = new Map(v.dataset.starts.split(" ").map((s) => s.split("=")));
  // Only the letters: a link pasted into a sentence may bring a ")" or "." along.
  const linked = () => starts.get(/^[a-z-]*/.exec(location.hash.slice(1).toLowerCase())[0]);
  let asked;
  const jump = () => {
    const at = linked();
    if (!at) return;
    v.currentTime = asked = Number(at);
    // WebKit drops a seek made while the film is still loading and lands on 0, or while an earlier jump is under way and lands on that myth: ask once more, but only then, or a viewer who has moved on is pulled back.
    v.addEventListener("seeked", () => {
      const other = [...starts.values()].some((s) => Number(s) !== asked && Math.abs(v.currentTime - s) < 0.1);
      if (v.currentTime < 1 || other) v.currentTime = asked;
    }, { once: true });
  };
  // Before the metadata is in there is nothing to seek in.
  if (v.readyState >= HTMLMediaElement.HAVE_METADATA) jump();
  else v.addEventListener("loadedmetadata", jump, { once: true });
  addEventListener("hashchange", jump);

  // The myths by name: a click plays that part, the one on screen is marked, and the button shares a link to it.
  const myths = v.closest(".film")?.querySelector(".film-myths");
  if (!myths) continue;
  const chips = [...myths.querySelectorAll("a")];
  const share = myths.querySelector(".film-share");
  const status = myths.querySelector(".film-shared");
  let current;
  const mark = () => {
    // Until the film can be moved, the address says where it will start.
    const at = v.readyState >= HTMLMediaElement.HAVE_METADATA ? v.currentTime : Number(linked() ?? 0);
    // A browser may land a hair before the time it was asked for.
    const now = at < Number(v.dataset.end) ? chips.findLast((a) => Number(starts.get(a.hash.slice(1))) <= at + 0.05) : undefined;
    if (now === current) return;
    current?.removeAttribute("aria-current");
    now?.setAttribute("aria-current", "true");
    current = now;
    share.textContent = `Dela ${now ? now.textContent : "filmen"}`;
  };
  // "seeking" comes at once, "seeked" only when the picture is there: seconds later on a slow network.
  for (const type of ["timeupdate", "seeking", "seeked", "loadedmetadata"]) v.addEventListener(type, mark);
  mark();
  for (const a of chips) a.addEventListener("click", (e) => {
    // Ctrl, Cmd and Shift open the link in a new tab or window, as on any link.
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    history.replaceState(null, "", a.hash);
    // Without metadata the listener above is still waiting, and reads the address when it comes.
    if (v.readyState >= HTMLMediaElement.HAVE_METADATA) jump();
    else mark();
    v.play().catch(() => {});
    v.parentElement.scrollIntoView({ block: "nearest" });
  });
  let clear;
  share.addEventListener("click", async () => {
    const url = location.origin + location.pathname + (current?.hash ?? "");
    clearTimeout(clear);
    status.textContent = "";
    // The system's share sheet on phones and tablets; on a computer a copied link is quicker.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        return await navigator.share({ title: document.title, url });
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "Länken är kopierad";
      clear = setTimeout(() => { status.textContent = ""; }, 3000);
    } catch {
      status.textContent = url;
    }
  });
}

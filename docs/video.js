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

// The film ends on a card where the address is only a picture: put real links there until the viewer plays or seeks again.
for (const end of document.querySelectorAll(".film-end")) {
  const v = end.parentElement.querySelector("video");
  v.addEventListener("ended", () => { end.hidden = false; });
  for (const type of ["play", "seeking"]) v.addEventListener(type, () => { end.hidden = true; });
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

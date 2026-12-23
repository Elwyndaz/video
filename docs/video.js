// A film whose mp4 cannot load (offline, a dropped mobile connection, a blocked request) leaves the player at 0:00 with no word why. Say so and offer the video element's own download link.
for (const v of document.querySelectorAll("video")) {
  const src = v.querySelector("source");
  const download = v.querySelector("a");
  const note = v.closest(".film")?.querySelector(".film-note");
  if (!src || !download || !note) continue;
  const fail = () => {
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
  const jump = () => {
    const at = starts.get(location.hash.slice(1).toLowerCase());
    if (!at) return;
    v.currentTime = Number(at);
    // WebKit drops a seek made while the film is still loading and lands on 0: ask once more, but only then, or a viewer who has moved on is pulled back.
    v.addEventListener("seeked", () => { if (v.currentTime < 1) v.currentTime = Number(at); }, { once: true });
  };
  // Before the metadata is in there is nothing to seek in.
  if (v.readyState >= HTMLMediaElement.HAVE_METADATA) jump();
  else v.addEventListener("loadedmetadata", jump, { once: true });
  addEventListener("hashchange", jump);
}

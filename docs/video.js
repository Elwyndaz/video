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

import { Composition } from "remotion";
import { Film, Og, Poster } from "./myter/Film";
import { FPS, TOTAL } from "./myter/timing";

export const Root = () => (
  <>
    <Composition id="Myter" component={Film} width={1080} height={1080} fps={FPS} durationInFrames={TOTAL} />
    {/* Full length although only one frame is rendered: Freeze cannot reach a frame past the end of the composition. */}
    <Composition id="MyterPoster" component={Poster} width={1080} height={1080} fps={FPS} durationInFrames={TOTAL} />
    <Composition id="MyterOg" component={Og} width={1200} height={630} fps={FPS} durationInFrames={TOTAL} />
  </>
);

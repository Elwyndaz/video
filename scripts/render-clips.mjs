// One clip per myth for posting straight into a feed: intro, the myth, outro (frames: clipOf in timing.ts). Writes out/clips/<id>.mp4, gitignored.
// Usage: npm run render:clips, or npm run render:clips -- mbti power-pose
import { beats } from "../src/myter/script.ts";
import { clipOf } from "../src/myter/timing.ts";
import { remotion } from "./remotion.mjs";

const ids = beats.map((b) => b.id);
const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !ids.includes(id));
if (unknown.length) throw new Error(`no myth called ${unknown.join(", ")}; there are: ${ids.join(", ")}`);
for (const [k, id] of ids.entries()) {
  if (wanted.length && !wanted.includes(id)) continue;
  remotion("render", "src/index.ts", "Myter", `out/clips/${id}.mp4`, "--crf=24", `--frames=${clipOf(k).map((r) => r.join("-")).join(",")}`);
  console.log(`out/clips/${id}.mp4`);
}

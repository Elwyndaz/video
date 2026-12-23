// When everything happens in the film, in frames. Film.tsx draws from it; the tests, stills, clips and the page's #links read it in Node (hence the .ts import).
import { beats, intro, outro } from "./script.ts";

export const FPS = 30;
// One bar of the score (scripts/myter-audio.mjs) is 48 frames. Everything cuts on it.
export const BAR = 48;
export const INTRO = 3 * BAR;
export const BEAT = 8 * BAR;
export const OUTRO = INTRO + beats.length * BEAT;
export const TOTAL = OUTRO + 8 * BAR;
export const startOf = (k: number) => INTRO + k * BEAT;
// Inside one myth: Nadja walks over, says her line, attacks, gets a reply, and the stamp lands in the hole in the music.
// The verdict then stays up alone, into the next walk. Nothing else types while it is readable.
export const ARRIVE = 40;
export const LINE = 44;
export const ATTACK = 168;
export const REPLY = 212;
export const STAMP = 6 * BAR;
export const VERDICT = STAMP + 12;
export const LINGER = ARRIVE;
export const OUTRO_STAMP = 3 * BAR;

// How long each text is on screen.
export const CAPTION_FOR = INTRO - 72;
export const LINE_FOR = REPLY - LINE - 4;
export const REPLY_FOR = BEAT - REPLY - 30;
export const VERDICT_FOR = BEAT + LINGER - VERDICT;
export const OUTRO_LINE_FOR = 80;
export const OUTRO_REPLY_FOR = 58;
const CHARS_PER_FRAME = 2;
/** Characters the typewriter has shown after f frames. */
export const typed = (f: number) => Math.floor(f * CHARS_PER_FRAME);
export const typing = (s: string) => Math.ceil(s.length / CHARS_PER_FRAME);

/** Every text a viewer has to read before it goes away. The end card is not here: it is the last frame and stays. */
export const texts = [
  { text: intro, frames: CAPTION_FOR },
  ...beats.flatMap((b) => [
    { text: b.line, frames: LINE_FOR },
    { text: b.reply[1], frames: REPLY_FOR },
    { text: b.verdict, frames: VERDICT_FOR },
  ]),
  { text: outro.line, frames: OUTRO_LINE_FOR },
  { text: outro.reply, frames: OUTRO_REPLY_FOR },
];

/** Where a link to one myth starts: the previous verdict is gone and Nadja has arrived. */
export const cueOf = (k: number) => startOf(k) + ARRIVE;

/** Nadja's first attack: the poster and the link preview. */
export const POSTER = INTRO + ATTACK + 18;

/** Frames that together show every scene, by file name in test/stills/. */
export const stills: Record<string, number> = {
  titel: BAR - 8,
  ...Object.fromEntries(beats.flatMap((b, k) => [
    [b.id, startOf(k) + ATTACK + 18],
    [`${b.id}-dom`, startOf(k) + VERDICT + 60],
  ])),
  slutkort: TOTAL - 1,
};

/** One myth as a clip of its own: intro, the myth, outro. Every cut drops whole bars, so the music stays on the beat, and lands where no verdict is up. */
export function clipOf(k: number): [first: number, last: number][] {
  const parts: [number, number][] = [[0, cueOf(0) - BAR - 1], [cueOf(k), cueOf(k + 1) - 1], [cueOf(beats.length), TOTAL - 1]];
  // The first myth needs no cut after the intro.
  return k === 0 ? [[0, parts[1][1]], parts[2]] : parts;
}

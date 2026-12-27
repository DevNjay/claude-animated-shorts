// Every shot and visual cue is timed from public/words.json, so a new voice retimes the whole short.
import words from "../public/words.json";

export const FPS = 30;
export const TOTAL = 900;
export type Word = { w: string; s: number; e: number; line: number };
export const WORDS = words as Word[];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
/** frame of a word; visual reactions lead their word by 2 frames */
export const at = (word: string, line?: number) => {
  const w = WORDS.find((x) => norm(x.w) === word && (line === undefined || x.line === line));
  if (!w) throw new Error(`word not found: ${word}`);
  return Math.max(0, Math.round(w.s * FPS) - 2);
};
const lineStart = (i: number) => Math.max(0, Math.round(WORDS.find((w) => w.line === i)!.s * FPS) - 4);

export type ShotId = "hook" | "jail" | "build" | "sparkle" | "toast" | "melt" | "hat" | "explain" | "hero" | "mud" | "law";
const STARTS: [ShotId, number][] = [
  ["hook", 0], ["jail", lineStart(1)], ["build", lineStart(2)], ["sparkle", lineStart(3)], ["toast", lineStart(4)],
  ["melt", lineStart(5)], ["hat", lineStart(6)], ["explain", lineStart(8)], ["hero", lineStart(9)], ["mud", lineStart(10)], ["law", lineStart(11)],
];
export const SHOTS = STARTS.map(([id, a], i) => ({ id, a, b: i + 1 < STARTS.length ? STARTS[i + 1][1] : TOTAL }));
export const shotAt = (f: number) => [...SHOTS].reverse().find((s) => f >= s.a)!;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
/** 0 -> 1 between frames a and b, smootherstep */
export const ramp = (f: number, a: number, b: number) => smooth((f - a) / (b - a));
/** decaying shake that flips sign every frame for 7 frames */
export const kick = (f: number, t: number, amp: number) => (f >= t && f < t + 7 ? amp * (1 - (f - t) / 7) * ((f - t) % 2 ? -1 : 1) : 0);

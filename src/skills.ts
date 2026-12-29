import type { Progress, Word } from "./model.ts";
export const bands = ["A1", "A2", "B1"] as const;
export type Band = (typeof bands)[number];
export type Skill = "listening" | "context" | "typing";
export const descriptors = [
  "Everyday expressions",
  "Routine situations",
  "Reasons and opinions",
];
export const sampleSize = 10;
export const threshold = 0.8;

// Each word contributes once per skill. A repeat replaces the previous result.
export function score(words: Word[], skill: Skill) {
  let total = 0,
    right = 0;
  for (const word of words) {
    const result = word?.[skill];
    if (result === undefined) continue;
    total++;
    if (result) right++;
  }
  return {
    total,
    right,
    percent: total ? Math.round((100 * right) / total) : null,
    strong: total >= sampleSize && right >= threshold * total,
  };
}
export function profile(state: Progress, sets: Record<Band, number[]>) {
  const rows = bands.map((band, index) => {
    const words = sets[band].map((i) => state.words[i]);
    const listening = score(words, "listening"),
      context = score(words, "context");
    return {
      band,
      label: descriptors[index],
      listening,
      context,
      ready: listening.strong && context.strong,
    };
  });
  const all = Object.values(state.words);
  return {
    rows,
    level: rows
      .slice()
      .reverse()
      .find((row) => row.ready)?.band,
    typing: score(all, "typing"),
    listening: score(all, "listening"),
    context: score(all, "context"),
  };
}

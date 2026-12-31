import wasm from "./recall-wasm.ts";
import type { Word } from "./model.ts";

interface Engine {
  score(
    stability: number,
    difficulty: number,
    days: number,
    rating: number,
  ): bigint;
  recall(stability: number, days: number): number;
}
function load(): Engine | undefined {
  try {
    const bytes = Uint8Array.from(atob(wasm), (c) => c.charCodeAt(0));
    const module = new WebAssembly.Module(bytes);
    return new WebAssembly.Instance(module).exports as unknown as Engine;
  } catch {
    // A device policy can disable WebAssembly. Lessons must still work.
    return undefined;
  }
}
const engine = load();
export const recallEnabled = !!engine;
const day = 86400000;
function age(word: Word, now: number) {
  return Math.max(0, now - (word.fsrs?.at ?? word.last ?? now)) / day;
}
export function scoreRecall(
  word: Word,
  success: boolean,
  now: number,
  hard = false,
): Word["fsrs"] {
  const prior = word.fsrs;
  const bits = engine?.score(
    prior?.stability ?? 0,
    prior?.difficulty ?? 0,
    Math.min(0xffffffff, Math.floor(age(word, now))),
    !success ? 1 : hard ? 2 : 3,
  );
  // Preserve the timestamp of the last scored answer if scoring is unavailable.
  if (!bits) return prior && { ...prior, at: prior.at ?? word.last };
  const pair = new DataView(new ArrayBuffer(8));
  pair.setBigUint64(0, bits, true);
  return {
    stability: pair.getFloat32(0, true),
    difficulty: pair.getFloat32(4, true),
  };
}

// A fixed future horizon avoids showing 100% immediately after every answer.
export function weekRecall(word: Word, now: number) {
  return recallAt(word, now, 7);
}
// All horizons use the same Rust forgetting curve, measured from the last score.
export function recallAt(word: Word, now: number, horizon: number) {
  return word.fsrs
    ? engine?.recall(word.fsrs.stability, age(word, now) + horizon)
    : undefined;
}

export function validRecall(word: Word) {
  const m = word.fsrs;
  // Same bounds as fsrs-rs 6.6.2 and the previous backup format.
  return (
    m === undefined ||
    (!!m &&
      Number.isFinite(word.last) &&
      (m.at === undefined || Number.isFinite(m.at)) &&
      Number.isFinite(m.stability) &&
      m.stability >= 0.001 &&
      m.stability <= 36500 &&
      Number.isFinite(m.difficulty) &&
      m.difficulty >= 1 &&
      m.difficulty <= 10)
  );
}

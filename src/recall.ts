import { Rating } from "ts-fsrs";
import {
  FSRS6Algorithm,
  FSRS6_DEFAULT_WEIGHTS,
  FSRS6_MODEL_BOUNDS,
} from "ts-fsrs/models/fsrs-6";
import type { Word } from "./model.ts";

// Use the memory model alone. The lesson planner never reads these estimates.
const model = new FSRS6Algorithm(
  [...FSRS6_DEFAULT_WEIGHTS],
  true,
  FSRS6_MODEL_BOUNDS,
);
const day = 86400000;
function age(word: Word, now: number) {
  return Math.max(0, now - (word.last ?? now)) / day;
}
export function scoreRecall(word: Word, success: boolean, now: number) {
  return model.next_state(
    word.fsrs ?? null,
    Math.floor(age(word, now)),
    success ? Rating.Good : Rating.Again,
  );
}

// A fixed future horizon avoids showing 100% immediately after every answer.
export function weekRecall(word: Word, now: number) {
  return word.fsrs
    ? model.forgetting_curve(age(word, now) + 7, word.fsrs.stability)
    : undefined;
}

export function validRecall(word: Word) {
  const m = word.fsrs;
  const { sMin, sMax, dMin, dMax } = FSRS6_MODEL_BOUNDS;
  return (
    m === undefined ||
    (!!m &&
      Number.isFinite(word.last) &&
      Number.isFinite(m.stability) &&
      m.stability >= sMin &&
      m.stability <= sMax &&
      Number.isFinite(m.difficulty) &&
      m.difficulty >= dMin &&
      m.difficulty <= dMax)
  );
}

import type { Progress, Word } from "./model.ts";
import { intervals } from "./forecast.ts";
import { scoreRecall } from "./recall.ts";
import { observe } from "./memory.ts";
const day = 86400000;

// Woord practice weights, independent of the Rust rating scale. A produced
// answer provides more evidence than recognition among a few options.
export const unsureCredit = (typed: boolean) => (typed ? 0.75 : 0.5);

// Only first attempts reach this function. Capture elapsed time before observe
// changes last. Count a delayed check once per word using its latest outcome.
export function recordAttempt(
  state: Progress,
  w: Word,
  word: string,
  { ok, guessed, typed }: { ok: boolean; guessed: boolean; typed: boolean },
  now: number,
  uncertain = false,
  dailyReview = false,
) {
  // A daily-goal review is eligible by calendar day. FSRS and the 30-day
  // check still use the real elapsed time, and extra practice stays separate.
  const scheduled = dailyReview || !w.due || w.due <= now;
  const success = ok && !guessed;
  const hard = success && uncertain;
  const delayed =
    scheduled &&
    typed &&
    w.level >= 5 &&
    Number.isFinite(w.last) &&
    now - w.last! >= 30 * day;
  if (delayed) w.check30 = { at: now, passed: success };
  if (w.level >= 5) w.reached = true;
  w.fsrs = scoreRecall(w, success, now, hard);
  observe(state, w, word, success, now, hard ? unsureCredit(typed) : 1);
  w.count++;
  if (ok) w.right++;
  if (ok && guessed) w.guessedRight = (w.guessedRight || 0) + 1;
  if (!ok && guessed) w.guessedWrong = (w.guessedWrong || 0) + 1;
  w.unsure = hard || (ok && guessed);
  if (!ok) w.level = 0;
  else if (success && scheduled) w.level = Math.min(7, w.level + 1);
  if (w.level >= 5) w.reached = true;
  // Hard still earns its scheduled step. Halve the next interval without
  // postponing a review that was already due sooner during extra practice.
  if (hard)
    w.due = Math.min(
      scheduled ? Infinity : w.due,
      now + (intervals[w.level] * day) / 2,
    );
  else if (w.unsure)
    w.due = Math.min(w.due > now ? w.due : Infinity, now + day);
  else if (!ok || scheduled) w.due = now + intervals[w.level] * day;
  return delayed;
}

// A learner can correct confidence while feedback is open. Recompute from the
// same pre-answer card and model so toggling never adds a second observation.
export function gradeableAttempt(
  state: Progress,
  id: number,
  word: string,
  first: string,
  now: number,
  ok: boolean,
  skill: "typing" | "listening" | "context" | undefined,
  ms?: number,
  dailyReview = false,
) {
  const before = state.words[id] ?? {
    first,
    level: 0,
    count: 0,
    right: 0,
    due: 0,
  };
  const model = state.model;
  return (guessed: boolean, uncertain = false) => {
    const w: Word = { ...before };
    // observe() replaces the weights array rather than editing it in place.
    state.model = model && { ...model };
    if (skill) w[skill] = ok && !guessed;
    const delayed = recordAttempt(
      state,
      w,
      word,
      { ok, guessed, typed: skill === "typing" || skill === "context" },
      now,
      uncertain,
      dailyReview,
    );
    if (!ok || guessed || uncertain) delete w.selection;
    else if (ms !== undefined)
      w.selection = {
        mode: skill === "listening" ? "listening" : "reading",
        ms,
      };
    state.words[id] = w;
    return delayed;
  };
}

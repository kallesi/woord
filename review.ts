import type { Progress, Word } from "./model.ts";
import { intervals } from "./forecast.ts";
import { observe } from "./memory.ts";
const day = 86400000;

// Only first attempts reach this function. Capture elapsed time before observe
// changes last. Count a delayed check once per word using its latest outcome.
export function recordAttempt(
  state: Progress,
  w: Word,
  word: string,
  { ok, guessed, typed }: { ok: boolean; guessed: boolean; typed: boolean },
  now: number,
) {
  const scheduled = !w.due || w.due <= now;
  const success = ok && !guessed;
  const delayed =
    scheduled &&
    typed &&
    w.level >= 5 &&
    Number.isFinite(w.last) &&
    now - w.last! >= 30 * day;
  if (delayed) w.check30 = { at: now, passed: success };
  if (w.level >= 5) w.reached = true;
  observe(state, w, word, success, now);
  w.count++;
  if (ok) w.right++;
  if (ok && guessed) w.guessedRight = (w.guessedRight || 0) + 1;
  w.unsure = ok && guessed;
  if (!ok) w.level = 0;
  else if (success && scheduled) w.level = Math.min(7, w.level + 1);
  if (w.level >= 5) w.reached = true;
  if (w.unsure) w.due = Math.min(w.due > now ? w.due : Infinity, now + day);
  else if (!ok || scheduled) w.due = now + intervals[w.level] * day;
  return delayed;
}

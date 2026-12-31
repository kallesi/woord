import { totals } from "./activity.ts";
import type { Progress, Word } from "./model.ts";
import { recallAt } from "./recall.ts";

// Compact, bounded, chronological first answers. A negative probability means
// there was no independent prediction (first exposure or <24 h since grading).
// Never store text entered by the learner or a recording of their voice.
export type Observation = [
  at: number,
  id: number,
  mode: Mode,
  correct: number,
  choiceMs: number,
  predicted: number,
  firstMasteryEncounters: number,
  elapsedMs: number,
];
export type Mode = "read" | "listen" | "type" | "context" | "flash";
export const historyLimit = 2048;
export function validHistory(rows: Observation[], size: number) {
  return (
    Array.isArray(rows) &&
    rows.length <= historyLimit &&
    rows.every((row) => {
      if (!Array.isArray(row) || row.length !== 8) return false;
      const [at, id, mode, ok, ms, p, count, elapsed] = row;
      return (
        Number.isSafeInteger(at) &&
        at > 0 &&
        at < 8640000000000000 &&
        Number.isInteger(id) &&
        id >= 0 &&
        id < size &&
        ["read", "listen", "type", "context", "flash"].includes(mode) &&
        (ok === 0 || ok === 1) &&
        Number.isInteger(ms) &&
        ms >= 0 &&
        ms <= 30000 &&
        Number.isFinite(p) &&
        (p === -1 || (p >= 0 && p <= 1)) &&
        Number.isSafeInteger(count) &&
        count >= 0 &&
        Number.isInteger(elapsed) &&
        elapsed >= 0 &&
        elapsed <= 90000
      );
    })
  );
}

// Capture the probability BEFORE grading. A confidence correction replaces
// the last observation instead of feeding the same answer to the model twice.
export function observation(
  state: Progress,
  id: number,
  mode: Mode,
  now: number,
  ms: number,
  elapsed: number,
) {
  const before: Word | undefined = state.words[id];
  const prior =
    before?.last && now - before.last >= 86400000
      ? recallAt(before, now, 0)
      : undefined;
  const predicted =
    prior === undefined ? -1 : Math.round(prior * 10000) / 10000;
  const rows = (state.history ??= []);
  if (rows.length >= historyLimit) rows.shift();
  const index = rows.length;
  return (success: boolean) => {
    const after = state.words[id];
    const crossed =
      !before?.reached && (before?.level ?? 0) < 5 && after.level >= 5;
    // Include introductions, lookups, flips and extra practice, but never
    // treat an audio replay as another independent word encounter.
    const counts = crossed ? totals(state, id) : undefined;
    rows[index] = [
      now,
      id,
      mode,
      +success,
      ms,
      predicted,
      counts ? counts.attempts + counts.exposures : 0,
      elapsed,
    ];
  };
}

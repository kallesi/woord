import type { Progress, Activity } from "./model.ts";

export function activity(state: Progress, i: number): Activity {
  return ((state.activity ??= {})[i] ??= {});
}

// Practice earns points independently of the scheduled recall model.
// Regrading writes one bucket only, preserving any other interactions.
export function practiceAttempt(
  state: Progress,
  i: number,
  kind: "repeat" | "retry" | "placement" | "match" | "canal" | "tiles",
  ok: boolean,
) {
  const record = activity(state, i);
  const old = record[kind] ?? { attempts: 0, correct: 0, guesses: 0 };
  return (guessed: boolean) => {
    record[kind] = {
      attempts: old.attempts + 1,
      correct: old.correct + Number(ok && !guessed),
      guesses: old.guesses + Number(guessed),
    };
  };
}

export function totals(state: Progress, i?: number) {
  const words = i === undefined ? Object.values(state.words) : [state.words[i]];
  const records =
    i === undefined
      ? Object.values(state.activity ?? {})
      : [state.activity?.[i]];
  let attempts = 0,
    correct = 0,
    guesses = 0,
    exposures = 0,
    replays = 0;
  for (const w of words) {
    if (!w) continue;
    attempts += w.count;
    correct += w.right - (w.guessedRight ?? 0);
    guesses += (w.guessedRight ?? 0) + (w.guessedWrong ?? 0);
  }
  for (const a of records) {
    if (!a) continue;
    correct -= (a.quartersOff ?? 0) / 4;
    for (const result of [
      a.retry,
      a.repeat,
      a.match,
      a.placement,
      a.canal,
      a.tiles,
    ]) {
      if (!result) continue;
      attempts += result.attempts;
      correct += result.correct;
      guesses += result.guesses;
    }
    exposures += (a.intro ?? 0) + (a.flip ?? 0) + (a.lookup ?? 0);
    replays += a.replay ?? 0;
  }
  return { attempts, correct, guesses, exposures, replays };
}

import { validHistory } from "./history.ts";
import type { Deck, Progress } from "./model.ts";
import { validRecall } from "./recall.ts";
import { validModel } from "./memory.ts";
import { plans } from "./forecast.ts";
export const emptyProgress = (): Progress => ({
  words: {},
  stars: [],
  days: {},
});
export function validate(s: Progress, size: number): Progress {
  const valid = (i: number) => Number.isInteger(i) && i >= 0 && i < size;
  const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
  if (
    (s.history !== undefined && !validHistory(s.history, size)) ||
    (s.drawings !== undefined &&
      (!s.drawings ||
        typeof s.drawings !== "object" ||
        Array.isArray(s.drawings) ||
        !Object.entries(s.drawings).every(
          ([id, path]) =>
            valid(+id) &&
            String(+id) === id &&
            typeof path === "string" &&
            path.length <= 2048 &&
            /^(?:M[0-9]{1,3},[0-9]{1,3}l0,0(?:L[0-9]{1,3},[0-9]{1,3})*)+$/.test(
              path,
            ),
        ))) ||
    (s.activity !== undefined &&
      (!s.activity ||
        typeof s.activity !== "object" ||
        Array.isArray(s.activity) ||
        !Object.keys(s.activity).every((id) => {
          const a = s.activity![+id];
          return (
            valid(+id) &&
            String(+id) === id &&
            a &&
            typeof a === "object" &&
            !Array.isArray(a) &&
            (a.quartersOff === undefined || count(a.quartersOff)) &&
            (a.entry === undefined ||
              (a.entry &&
                typeof a.entry === "object" &&
                !Array.isArray(a.entry) &&
                Object.entries(a.entry).every(
                  ([mode, time]) =>
                    ["spelling", "gap", "dock"].includes(mode) &&
                    time &&
                    count(time.firstMs) &&
                    count(time.spanMs) &&
                    time.spanMs > 0 &&
                    time.firstMs + time.spanMs <= 90001,
                ))) &&
            [a.intro, a.flip, a.lookup, a.replay].every(
              (n) => n === undefined || count(n),
            ) &&
            [a.retry, a.repeat, a.match, a.placement, a.canal, a.tiles].every(
              (r) =>
                r === undefined ||
                (r &&
                  count(r.attempts) &&
                  count(r.correct) &&
                  count(r.guesses) &&
                  r.correct + r.guesses <= r.attempts),
            )
          );
        }))) ||
    [s.days, s.words].some(
      (x) => !x || typeof x !== "object" || Array.isArray(x),
    ) ||
    (s.model !== undefined && !validModel(s.model)) ||
    (s.known !== undefined &&
      (!Array.isArray(s.known) || !s.known.every(valid))) ||
    (s.paceLocked !== undefined && typeof s.paceLocked !== "boolean") ||
    (s.plan !== undefined &&
      (!plans.includes(s.plan.months) ||
        !Number.isFinite(s.plan.start) ||
        !Number.isFinite(new Date(s.plan.start).getTime()))) ||
    (s.deviceVoice !== undefined && typeof s.deviceVoice !== "boolean") ||
    !s.stars.every(valid) ||
    !Object.keys(s.words).every((i) => {
      const w = s.words[+i];
      return (
        valid(+i) &&
        String(+i) === i &&
        Number.isFinite(w.due) &&
        validRecall(w) &&
        [w.context, w.listening, w.typing].every(
          (v) => v === undefined || typeof v === "boolean",
        ) &&
        (w.unsure === undefined || typeof w.unsure === "boolean") &&
        (w.guessedRight === undefined ||
          (Number.isInteger(w.guessedRight) &&
            w.guessedRight >= 0 &&
            w.guessedRight <= w.right)) &&
        (w.guessedWrong === undefined ||
          (Number.isInteger(w.guessedWrong) &&
            w.guessedWrong >= 0 &&
            w.guessedWrong <= w.count - w.right)) &&
        (w.selection === undefined ||
          ((w.selection?.mode === "reading" ||
            w.selection?.mode === "listening") &&
            Number.isInteger(w.selection.ms) &&
            w.selection.ms >= 200 &&
            w.selection.ms <= 30000)) &&
        (w.check30 === undefined ||
          (Number.isFinite(w.check30?.at) &&
            typeof w.check30.passed === "boolean")) &&
        (w.reached === undefined || typeof w.reached === "boolean") &&
        (w.last === undefined || Number.isFinite(w.last)) &&
        w.count >= 0 &&
        w.right >= 0 &&
        w.right <= w.count &&
        Number.isInteger(w.level) &&
        w.level >= 0 &&
        w.level <= 7 &&
        Number.isInteger(w.count) &&
        Number.isInteger(w.right)
      );
    }) ||
    !Object.entries(s.days).every(
      ([d, v]) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(d) && v.every(valid),
    )
  )
    throw Error();

  const { plan, words, stars, days, known, model, deviceVoice } = s;
  return {
    plan,
    paceLocked: s.paceLocked,
    words,
    stars,
    days,
    known,
    model,
    deviceVoice,
    history: s.history,
    activity: s.activity,
    drawings: s.drawings,
  };
}
export function makeBackup(state: Progress, size: number, deck?: Deck) {
  return JSON.stringify(
    {
      app: "Woord",
      version: 2,
      savedAt: new Date().toISOString(),
      courses: { nl: validate(state, size) },
      // Make numeric IDs useful outside Woord without duplicating the full deck.
      wordIndex: deck
        ? Object.fromEntries(
            [
              ...new Set([
                ...Object.keys(state.words).map(Number),
                ...Object.keys(state.activity ?? {}).map(Number),
                ...Object.keys(state.drawings ?? {}).map(Number),
                ...state.stars,
                ...(state.known || []),
              ]),
            ].map((i) => [i, deck[i][0]]),
          )
        : undefined,
      source: deck
        ? "Dutch word forms adapted from Hermit Dave, FrequencyWords, OpenSubtitles 2018, https://github.com/hermitdave/FrequencyWords (CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/)"
        : undefined,
    },
    null,
    2,
  );
}
export function parseBackup(text: string, size: number) {
  const b = JSON.parse(text);
  if (
    b.app !== "Woord" ||
    b.version !== 2 ||
    !b.courses?.nl ||
    !Number.isFinite(Date.parse(b.savedAt))
  )
    throw Error();
  return validate(b.courses.nl, size);
}

import type { Deck, Model, Progress, Word } from "./model.ts";
// Online logistic regression. The intercept starts at 75% recall and the
// feature coefficients start at zero. Never train on immediate corrections.
const DAY = 86400000;
export const threshold = 20;
export function validModel(m: Model) {
  return (
    Number.isSafeInteger(m?.n) &&
    m.n >= 0 &&
    Array.isArray(m.weights) &&
    m.weights.length === 6 &&
    m.weights.every((w) => Number.isFinite(w) && Math.abs(w) <= 5)
  );
}
function features(w: Word, word: string, now: number) {
  return [
    1,
    Math.min(3, Math.log1p(Math.max(0, now - w.last!) / DAY) / 2),
    w.level / 7,
    (w.count - w.right + (w.guessedRight ?? 0)) / (w.count + 1),
    Math.min(1, word.length / 12),
    w.level === 0 ? 1 : 0,
  ];
}
function predict(m: Model, x: number[]) {
  const z = x.reduce((sum, v, j) => sum + m.weights[j] * v, 0);
  return 1 / (1 + Math.exp(-z));
}
export function observe(
  state: Progress,
  w: Word,
  word: string,
  ok: boolean,
  now: number,
  weight = 1,
) {
  if (w.last && now - w.last! >= 600000) {
    const m = (state.model ??= { n: 0, weights: [Math.log(3), 0, 0, 0, 0, 0] });
    const x = features(w, word, now);
    const error = Number(ok) - predict(m, x);
    const rate = (0.15 * weight) / Math.sqrt(1 + m.n / 200);
    m.weights = m.weights.map((v, j) =>
      Math.max(-5, Math.min(5, v * 0.9995 + rate * error * x[j])),
    );
    // More time or more previous failures should never increase estimated recall.
    for (const j of [1, 3, 5]) m.weights[j] = Math.min(0, m.weights[j]);
    m.n++;
  }
  w.last = now;
}
export function priority(
  m: Model | undefined,
  w: Word,
  word: string,
  now: number,
) {
  if (!w.last || !m || m.n < threshold) return 0;
  return 1 - predict(m, features(w, word, now));
}
// Only one recent unassisted selection per word contributes to a baseline.
// Listening includes the clip, so compare it only against other listening tasks.
export function selectionMedians(state: Progress) {
  const values: Record<"reading" | "listening", number[]> = {
    reading: [],
    listening: [],
  };
  for (const { selection } of Object.values(state.words)) {
    if (selection) values[selection.mode].push(selection.ms);
  }
  function median(times: number[]) {
    if (times.length < 5) return undefined;
    times.sort((a, b) => a - b);
    const mid = Math.floor(times.length / 2);
    return times.length % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2;
  }
  return {
    reading: median(values.reading),
    listening: median(values.listening),
  };
}

export function reviewOrder(
  state: Progress,
  deck: Deck,
  list: number[],
  now = Date.now(),
) {
  const m = state.model;
  if (list.length < 2) return [...list];
  const typical = selectionMedians(state);
  const scores = new Map(
    list.map((i) => {
      const w = state.words[i];
      // Twice the learner's normal time adds at most one day of priority.
      // Timing cannot change a due date, grade or mastery level.
      const median = w.selection && typical[w.selection.mode];
      const hesitation =
        w.selection && median
          ? Math.min(1, Math.max(0, w.selection.ms / median - 1))
          : 0;
      return [
        i,
        priority(m, w, deck[i][0], now) +
          ((now - w.due) / DAY + hesitation) / 7,
      ];
    }),
  );
  return [...list].sort((a, b) => scores.get(b)! - scores.get(a)!);
}

// Optional practice only. Distances are first answers, not wall-clock minutes:
// starting another session immediately must not reset the spacing. The existing
// history also survives a reload, a confidence correction and a backup restore.
export function extraPractice(
  state: Progress,
  deck: Deck,
  pool: number[],
  upcoming: number[] = [],
  now = Date.now(),
) {
  const size = 10;
  const recent = new Map<
    number,
    { distance: number; hits: number; correct: boolean }
  >();
  const history = state.history ?? [];
  for (let j = history.length - 1; j >= 0; j--) {
    const [at, id, , ok] = history[j];
    if (now - at > DAY) continue;
    const entry = recent.get(id);
    if (entry) entry.hits++;
    else
      recent.set(id, {
        distance: history.length - 1 - j,
        hits: 1,
        correct: !!ok,
      });
  }

  // A missed word can return sooner. Each additional encounter today adds
  // two batches of space. Established, accurate words get up to three more.
  // Never suppress a word indefinitely when the learner has a small pool.
  const gap = (id: number) => {
    const entry = recent.get(id);
    if (!entry) return 0;
    const w = state.words[id];
    const confident = entry.correct && !w.unsure;
    const reliable = Math.max(
      0,
      2 * (w.right - (w.guessedRight ?? 0)) - w.count,
    );
    const target = Math.min(
      120,
      (confident ? 30 + 10 * Math.min(3, Math.floor(reliable / 3)) : 10) +
        20 * (entry.hits - 1),
    );
    return Math.max(0, target - entry.distance);
  };
  const ready: number[] = [],
    waiting: number[] = [];
  for (const id of pool) (gap(id) ? waiting : ready).push(id);
  // Use the normal risk model only within the eligible set. When no new
  // material is allowed, fill from outside the last batch before reusing it.
  const batch = reviewOrder(state, deck, ready, now)
    .concat(upcoming.slice(0, size))
    .slice(0, size);
  if (upcoming.length || batch.length === size || !waiting.length) return batch;
  const rank = (id: number) => {
    const distance = recent.get(id)!.distance;
    return distance < size ? 1000 - distance : gap(id);
  };
  waiting.sort((a, b) => rank(a) - rank(b));
  return batch.concat(waiting.slice(0, size - batch.length));
}

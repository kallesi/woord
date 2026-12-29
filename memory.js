// Online logistic regression. The intercept starts at 75% recall and the
// feature coefficients start at zero. Never train on immediate corrections.
const DAY = 86400000;
export const threshold = 20;
export function validModel(m) {
  return (
    Number.isSafeInteger(m?.n) &&
    m.n >= 0 &&
    Array.isArray(m.weights) &&
    m.weights.length === 6 &&
    m.weights.every((w) => Number.isFinite(w) && Math.abs(w) <= 5)
  );
}
function features(w, word, now) {
  return [
    1,
    Math.min(3, Math.log1p(Math.max(0, now - w.last) / DAY) / 2),
    w.level / 7,
    (w.count - w.right) / (w.count + 1),
    Math.min(1, word.length / 12),
    w.level === 0 ? 1 : 0,
  ];
}
function predict(m, x) {
  const z = x.reduce((sum, v, j) => sum + m.weights[j] * v, 0);
  return 1 / (1 + Math.exp(-z));
}
export function observe(state, w, word, ok, now) {
  if (w.last && now - w.last >= 600000) {
    const m = (state.model ??= { n: 0, weights: [Math.log(3), 0, 0, 0, 0, 0] });
    const x = features(w, word, now);
    const error = Number(ok) - predict(m, x);
    const rate = 0.15 / Math.sqrt(1 + m.n / 200);
    m.weights = m.weights.map((v, j) =>
      Math.max(-5, Math.min(5, v * 0.9995 + rate * error * x[j])),
    );
    // More time or more previous failures should never increase estimated recall.
    for (const j of [1, 3, 5]) m.weights[j] = Math.min(0, m.weights[j]);
    m.n++;
  }
  w.last = now;
}
export function priority(m, w, word, now) {
  if (!w.last || !(m?.n >= threshold)) return 0;
  return 1 - predict(m, features(w, word, now));
}
export function reviewOrder(state, deck, list, now = Date.now()) {
  const m = state.model;
  const scores = new Map(
    list.map((i) => {
      const w = state.words[i];
      // Give extra weight to overdue words to prevent starvation.
      return [i, priority(m, w, deck[i][0], now) + (now - w.due) / (7 * DAY)];
    }),
  );
  return [...list].sort((a, b) => scores.get(b) - scores.get(a));
}

// Plan in twentieths of a standard introduction to keep daily boundaries exact.
export const unit = 20;
export function effort(word: string) {
  const letters = word.normalize("NFC").match(/\p{L}/gu)?.length ?? 0;
  return unit + Math.min(10, Math.max(0, letters - 5));
}
export function effortLabel(points: number) {
  return (
    (points / unit).toLocaleString("en-US", { maximumFractionDigits: 2 }) + "×"
  );
}
export interface Workload {
  order: number[];
  weights: number[];
}

// Suffix totals let tomorrow's forecast reuse the same budget rule in O(n).
export function budgets(weights: number[]) {
  const remaining = [...weights, 0];
  for (let i = weights.length - 1; i >= 0; i--)
    remaining[i] += remaining[i + 1];
  return remaining;
}
export function introductions(
  remaining: number[],
  start: number,
  days: number,
) {
  const left = remaining.length - 1 - start;
  const slots = Math.max(1, days);
  const budget = remaining[start] / slots;
  let count = 0;
  while (
    count < Math.min(60, left) &&
    remaining[start] - remaining[start + count] < budget
  )
    count++;
  // A run of long words cannot leave more than 60 per day for the final stretch.
  return Math.min(60, Math.max(count, left - 60 * (slots - 1)));
}

// A daily lesson gives each new word a second pass. This is a soft budget
// for planned answers, never a ceiling on reviews, corrections or retries.
export const answerBudget = 180;
export function newCapacity(reviews: number, locked = false) {
  return locked
    ? Infinity
    : Math.max(0, Math.floor((answerBudget - reviews) / 2));
}

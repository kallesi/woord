import type { Progress } from "./model.ts";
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

// Work from complete local dates only. Daily IDs survive the rolling history
// limit, so studying more today never displaces part of the baseline.
// A new word is planned twice. Retries and repeated extras cannot inflate it.
export function dailyBudget(
  state: Pick<Progress, "days" | "words" | "paceLocked">,
  now: Date,
) {
  if (state.paceLocked) return Infinity;
  const loads: number[] = [];
  for (let age = 1; age <= 14; age++) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - age,
      12,
    );
    const key = [date.getFullYear(), date.getMonth() + 1, date.getDate()].join(
      "-",
    );
    const ids = state.days[key];
    if (!ids?.length) continue;
    let load = 0;
    for (const id of new Set(ids))
      load += state.words[id]?.first === key ? 2 : 1;
    loads.push(load);
  }
  if (loads.length < 3) return Infinity;
  loads.sort((a, b) => a - b);
  const mid = Math.floor(loads.length / 2);
  // Even the smallest baseline can admit one new word on a review-free day.
  return Math.max(2, (loads[mid] + loads[loads.length - 1 - mid]) / 2);
}
export function newCapacity(reviews: number, budget: number) {
  return Math.max(0, Math.floor((budget - reviews) / 2));
}

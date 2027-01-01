import type { Progress } from "./model.ts";
import { historyLimit } from "./history.ts";

import type { milestone } from "./forecast.ts";
export interface Question {
  i: number;
  intro?: boolean;
  spell?: boolean;
  retry?: boolean;
  repeat?: boolean;
  canal?: boolean;
  tiles?: boolean;
}
export interface Lesson {
  mode: string;
  initialLoad?: number;
  total: number;
  queue: Question[];
  item?: Question;
  goals?: { date: string; fresh: number; reviews: Set<number> };
  badge: ReturnType<typeof milestone>;
  done: number;
  score: number;
  attempts: number;
  points: number;
  firstTotal: number;
  lock?: boolean;
  guess?: boolean;
  hard?: boolean;
  misclick?: () => void;
  shownAt?: number;
  promptAt?: number;
  clock?: ReturnType<typeof import("./typing.ts").entryClock>;
  entryMs?: number;
  regrade?: () => void;
  test?: {
    pool: number[];
    sample: number[];
    correct: number[];
    passed: number[];
  };
}
export interface Match {
  total: number;
  pairs: number;
  misses: number;
  pick?: HTMLButtonElement | null;
}

// Retain just the fields this answer can change. Word/model updates replace
// objects; history appends one row and may evict one at the rolling limit.
// Avoid cloning the course or observation log on the answer path.
export function beforeAnswer(
  state: Progress,
  r: Lesson,
  item: Question,
  date: string,
) {
  const { i } = item;
  const word = state.words[i],
    model = state.model,
    plan = state.plan;
  const days = state.days[date],
    dayLength = days?.length;
  const history = state.history,
    length = history?.length;
  const oldest = length === historyLimit ? history?.[0] : undefined;
  const activity = state.activity,
    entry = activity?.[i];
  const counters = entry && { ...entry };
  const known = state.known,
    test = r.test;
  const correct = test?.correct,
    passed = test?.passed;
  const { done, score, attempts, points } = r;
  const queue = r.queue.slice();
  return () => {
    if (word) state.words[i] = word;
    else delete state.words[i];
    state.model = model;
    state.plan = plan;
    if (days) days.length = dayLength;
    else delete state.days[date];
    if (!test && !item.retry && !item.repeat) {
      if (!history) delete state.history;
      else {
        history.pop();
        if (oldest) history.unshift(oldest);
      }
    }
    if (!activity) delete state.activity;
    else if (counters) activity[i] = counters;
    else delete activity[i];
    if (test) {
      test.correct = correct!;
      test.passed = passed!;
      state.known = known;
    }
    Object.assign(r, { done, score, attempts, points, queue });
    // A replacement must precede its own repeat or reverse placement check.
    const same = queue.findIndex((q) => q.i === i);
    queue.splice(Math.min(3, same < 0 ? queue.length : same), 0, { ...item });
  };
}

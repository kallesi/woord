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
  shownAt?: number;
  promptAt?: number;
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

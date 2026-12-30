export interface Model {
  n: number;
  weights: number[];
}
export interface Word {
  context?: boolean;
  listening?: boolean;
  typing?: boolean;
  first?: string;
  level: number;
  due: number;
  count: number;
  right: number;
  unsure?: boolean;
  guessedRight?: number;
  guessedWrong?: number;
  selection?: { mode: "reading" | "listening"; ms: number };
  check30?: { at: number; passed: boolean };
  reached?: boolean;
  last?: number;
}
export interface Progress {
  words: Record<number, Word>;
  stars: number[];
  days: Record<string, number[]>;
  known?: number[];
  plan?: { months: number; start: number };
  model?: Model;
  deviceVoice?: boolean;
}
export type Deck = [string, string, number, number][];

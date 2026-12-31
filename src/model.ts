export interface Model {
  n: number;
  weights: number[];
}
export interface Word {
  fsrs?: { stability: number; difficulty: number; at?: number };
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
interface Score {
  attempts: number;
  correct: number;
  guesses: number;
}
export type EntryMode = "spelling" | "gap" | "dock";
export interface Activity {
  entry?: Partial<Record<EntryMode, import("./typing.ts").EntryTime>>;
  // Quarter points withheld for hard answers. Accuracy remains binary.
  quartersOff?: number;
  retry?: Score;
  repeat?: Score;
  match?: Score;
  canal?: Score;
  tiles?: Score;
  placement?: Score;
  intro?: number;
  flip?: number;
  lookup?: number;
  replay?: number;
}
export interface Progress {
  history?: import("./history.ts").Observation[];
  drawings?: Record<number, string>;
  activity?: Record<number, Activity>;
  words: Record<number, Word>;
  stars: number[];
  days: Record<string, number[]>;
  known?: number[];
  paceLocked?: boolean;
  plan?: { months: number; start: number };
  model?: Model;
  deviceVoice?: boolean;
}
export type Deck = [string, string, number, number][];

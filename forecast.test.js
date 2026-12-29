import { forecast, completion } from "./forecast.js";
import assert from "node:assert/strict";
const start = { words: {}, goal: 10 };
const f = forecast(start, 2000, 0);
assert.equal(f.days, Infinity);
assert.ok(f.milestone > 49 && f.milestone < 200);
assert.ok(
  forecast(start, 2000, 0, 40).days > forecast(start, 2000, 0, 60).days,
);
assert.equal(forecast({ ...start, known: [0, 1] }, 2, 0).remaining, 0);
const last = {
  goal: 5,
  words: {
    0: { level: 4, due: 0 },
    1: { level: 5, due: 0 },
    2: { level: 0, reached: true, due: 0 },
  },
};
assert.equal(forecast(last, 3, 0).days, 0);
assert.equal(forecast(last, 3, 5).days, 1);
assert.equal(forecast(last, 3, 5).remaining, 1);
assert.equal(completion(1, new Date(2028, 1, 28)), "29 Feb 2028");

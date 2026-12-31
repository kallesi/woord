import { emptyProgress } from "../src/backup.ts";
import type { Deck } from "../src/model.ts";
import {
  selectionMedians,
  extraPractice,
  observe,
  priority,
  reviewOrder,
  validModel,
} from "../src/memory.ts";
import assert from "node:assert/strict";
const now = Date.now(),
  state = emptyProgress();
const difficult = {
  count: 10,
  right: 2,
  level: 0,
  due: now,
  last: now - 86400000,
};
const easy = { count: 10, right: 10, level: 4, due: now, last: now - 86400000 };
state.words = [easy, difficult];
const deck: Deck = [
  ["goed", "good", 1, 2],
  ["telefoon", "phone", 2, 1],
];
observe(state, { ...easy, last: now - 2000 }, "goed", true, now);
assert.equal(!!state.model, false);
for (let i = 0; i < 30; i++) {
  observe(state, { ...easy }, "goed", true, now);
  observe(state, { ...difficult }, "telefoon", false, now);
}
assert(state.model && validModel(state.model));
assert.equal(state.model.n, 60);
assert(
  priority(state.model, difficult, "telefoon", now) >
    priority(state.model, easy, "goed", now),
);
assert.deepEqual(reviewOrder(state, deck, [0, 1], now), [1, 0]);
easy.due = now - 9 * 86400000;
assert.deepEqual(reviewOrder(state, deck, [0, 1], now), [0, 1]);

const timed = emptyProgress();
const timedDeck: Deck = [];
for (const [i, ms] of [950, 2500, 1000, 800, 1100, 5000].entries()) {
  timed.words[i] = {
    ...easy,
    selection: { mode: i === 5 ? "listening" : "reading", ms },
  };
  timedDeck.push(deck[0]);
  if (i === 3) assert.equal(selectionMedians(timed).reading, undefined);
}
assert.deepEqual(selectionMedians(timed), {
  reading: 1000,
  listening: undefined,
});
assert.deepEqual(reviewOrder(timed, timedDeck, [0, 5, 1], now), [1, 0, 5]);
timed.words[0].due -= 2 * 86400000;
assert.deepEqual(reviewOrder(timed, timedDeck, [1, 0], now), [0, 1]);

// Even a card with overwhelming review priority must sit out extra sessions.
// Equal timestamps simulate consecutive sessions with the browser clock frozen.
const pool = Array.from({ length: 80 }, (_, i) => i);
const rotation = emptyProgress();
const cards: Deck = pool.map(() => deck[0]);
for (const id of pool)
  rotation.words[id] = { ...easy, due: now + id * 86400000 };
rotation.history = [];
const log = (id: number, ok = 1) =>
  rotation.history!.push([now, id, "read", ok, 0, -1, 0, 500]);
for (let batch = 0; batch < 7; batch++) {
  const list = extraPractice(rotation, cards, pool, [], now);
  assert.equal(list.length, 10);
  for (const id of list) log(id);
}
assert.equal(new Set(rotation.history.map((row) => row[1])).size, 70);
rotation.history = [];
log(0);
log(0);
log(1);
log(2, 0);
for (let i = 0; i < 60; i++) log(79);
const selection = extraPractice(rotation, cards, pool, [], now);
assert(!selection.includes(0));
assert(selection.includes(1));
assert(selection.includes(2));
assert(!selection.includes(79));
assert.deepEqual(extraPractice(rotation, cards, [79], [90, 91], now), [90, 91]);
assert.deepEqual(extraPractice(rotation, cards, [79, 0], [], now), [0, 79]);
assert.deepEqual(extraPractice(rotation, cards, [79], [], now), [79]);
assert.deepEqual(
  extraPractice(rotation, cards, [79, 0], [], now + 86400001),
  [0, 79],
);

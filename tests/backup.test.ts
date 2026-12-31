import assert from "node:assert/strict";
import { makeBackup, parseBackup, emptyProgress } from "../src/backup.ts";
const data = { ...emptyProgress(), known: [44], stars: [1999] };
const json = makeBackup(data, 2000);
assert.deepEqual(JSON.parse(JSON.stringify(parseBackup(json, 2000))), data);
const file = JSON.parse(json);
assert.deepEqual(Object.keys(file.courses), ["nl"]);
file.courses.other = {};
assert.deepEqual(
  JSON.parse(JSON.stringify(parseBackup(JSON.stringify(file), 2000))),
  data,
);
for (const nl of [
  null,
  {},
  { ...data, stars: [2000] },
  { ...data, known: [-1] },
  { ...data, plan: { months: 13 } },
  { ...data, paceLocked: "yes" },
  { ...data, model: {} },
  { ...data, words: { 1: {} } },
  { ...data, drawings: { 2000: "M1,1l0,0" } },
  { ...data, drawings: { 1: "not a path" } },
]) {
  file.courses.nl = nl;
  assert.throws(() => parseBackup(JSON.stringify(file), 2000));
}
assert.throws(() => parseBackup(json, 1000));

assert.equal(
  parseBackup(makeBackup({ ...data, paceLocked: true }, 2000), 2000).paceLocked,
  true,
);

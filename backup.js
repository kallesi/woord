import { validModel } from "./memory.js";
import { plans } from "./forecast.js";
export const emptyProgress = () => ({
  words: {},
  stars: [],
  days: {},
});
function validate(s, size) {
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < size;
  if (
    [s.days, s.words].some(
      (x) => !x || typeof x !== "object" || Array.isArray(x),
    ) ||
    (s.model !== undefined && !validModel(s.model)) ||
    (s.known !== undefined &&
      (!Array.isArray(s.known) || !s.known.every(valid))) ||
    (s.plan !== undefined &&
      (!plans.includes(s.plan.months) ||
        !Number.isFinite(s.plan.start) ||
        !Number.isFinite(new Date(s.plan.start).getTime()))) ||
    (s.deviceVoice !== undefined && typeof s.deviceVoice !== "boolean") ||
    !s.stars.every(valid) ||
    !Object.entries(s.words).every(
      ([i, w]) =>
        valid(+i) &&
        String(+i) === i &&
        Number.isFinite(w.due) &&
        (w.unsure === undefined || typeof w.unsure === "boolean") &&
        (w.guessedRight === undefined ||
          (Number.isInteger(w.guessedRight) &&
            w.guessedRight >= 0 &&
            w.guessedRight <= w.right)) &&
        (w.check30 === undefined ||
          (Number.isFinite(w.check30?.at) &&
            typeof w.check30.passed === "boolean")) &&
        (w.reached === undefined || typeof w.reached === "boolean") &&
        (w.last === undefined || Number.isFinite(w.last)) &&
        w.count >= 0 &&
        w.right >= 0 &&
        w.right <= w.count &&
        Number.isInteger(w.level) &&
        w.level >= 0 &&
        w.level <= 7 &&
        Number.isInteger(w.count) &&
        Number.isInteger(w.right),
    ) ||
    !Object.entries(s.days).every(
      ([d, v]) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(d) && v.every(valid),
    )
  )
    throw Error();

  const { plan, words, stars, days, known, model, deviceVoice } = s;
  return { plan, words, stars, days, known, model, deviceVoice };
}
export function makeBackup(state, size) {
  return JSON.stringify({
    app: "Woord",
    version: 2,
    savedAt: new Date().toISOString(),
    courses: { nl: validate(state, size) },
  });
}
export function parseBackup(text, size) {
  const b = JSON.parse(text);
  if (
    b.app !== "Woord" ||
    b.version !== 2 ||
    !b.courses?.nl ||
    !Number.isFinite(Date.parse(b.savedAt))
  )
    throw Error();
  return validate(b.courses.nl, size);
}

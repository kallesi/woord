import nlDeck from "./deck.json";
import nlExamples from "./examples.json";
import nlOffsets from "./offsets.json";
import esDeck from "./spanish.json";
import esExamples from "./spanish-examples.json";
import esOffsets from "./es-offsets.json";

// Each interface locale supplies its course names, meanings and examples.
// All locales of a target share word IDs, progress and pronunciation packs.
const displayLanguage = document.documentElement.lang.split("-")[0];
export const courses = [
  {
    code: "nl",
    key: "woord-v1",
    flag: "🇳🇱",
    voice: "nl-NL",
    offsets: nlOffsets,
    locales: { en: { name: "Dutch", deck: nlDeck, examples: nlExamples } },
  },
  {
    code: "es",
    key: "woord-es-v1",
    flag: "🇪🇸",
    voice: "es-ES",
    offsets: esOffsets,
    locales: { en: { name: "Spanish", deck: esDeck, examples: esExamples } },
  },
];
export const choices = courses
  .filter((c) => c.locales[displayLanguage])
  .map((c) => ({ ...c, ...c.locales[displayLanguage] }));
let selected;
try {
  selected = localStorage.getItem("woord-course");
} catch {}
export const active = choices.find((c) => c.code === selected) ?? choices[0];
export const { code: course, name: language, deck, examples, key } = active;
document.documentElement.dataset.course = course;
document.title = "Woord · Learn " + language;

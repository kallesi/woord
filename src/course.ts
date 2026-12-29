import contextText from "../data/context.txt?raw";
import type { Band } from "./skills.ts";
import type { Deck } from "./model.ts";
import rawDeck from "../data/deck.json";
import original from "../data/examples.json";
import offsets from "../data/offsets.json";
import lessons from "../data/dutch-lessons.txt?raw";
export const deck = rawDeck as Deck;
export const language = "Dutch",
  course = "nl",
  key = "woord-v1",
  active = { offsets, voice: "nl-NL", flag: "🇳🇱" };
const byWord = new Map(deck.map(([word], i) => [word, i]));
export const examples = { ...original },
  topic: Record<number, string> = {},
  groups: { title: string; ids: number[] }[] = [],
  gaps: Record<number, string> = {};
for (const line of lessons.trim().split(/\r?\n/)) {
  if (line.startsWith("#")) {
    groups.push({ title: line.slice(1), ids: [] });
    continue;
  }
  const [word, nl, en] = line.split("|"),
    i = byWord.get(word),
    group = groups.at(-1);
  const gap = nl.replace(new RegExp("\\b" + word + "\\b", "gi"), "___");
  if (!group || i === undefined || topic[i] || gap === nl || !en)
    throw Error("Invalid Dutch lesson: " + line);
  group.ids.push(i);
  topic[i] = group.title;
  examples[i] = [nl, en];
  gaps[i] = gap;
}
// Keep deck positions stable for progress, frequency bands and audio.
export const order = [
  ...new Set([...groups.flatMap((g) => g.ids), ...deck.keys()]),
];
const glosses = {
  gaan: "go / to go",
  graag: "gladly / please",
  zijn: "be / are / his",
  heet: "am called / is called / hot",
  uur: "hour / o’clock",
  goed: "good / well",
  meer: "more / lake",
  nodig: "necessary / needed",
  laat: "late / let",
};
for (const [word, gloss] of Object.entries(glosses))
  deck[byWord.get(word)!][1] = gloss;

export const links: Record<string, string> = {},
  traps: Record<string, string> = {},
  family: Record<number, number[]> = {};
for (const [words, hint] of [
  [
    "nacht licht recht",
    "Dutch cht often matches English ght. Compare nacht / night, licht / light and recht / right.",
  ],
  [
    "boek voet",
    "Compare boek / book and voet / foot. Dutch oe sounds like the vowel in English food.",
  ],
  ["huis", "Think of house. Naar huis means homeward and thuis means at home."],
  [
    "water hand land open station restaurant",
    "The spelling matches English. Listen for the Dutch pronunciation.",
  ],
  ["melk", "Compare milk. The vowel changes."],
  ["deur", "Think of door. De deur is open means the door is open."],
  ["woord", "Compare word. The double o signals a long vowel here."],
  [
    "vriend vader",
    "Dutch v often matches English f. Compare vriend / friend and vader / father.",
  ],
  ["moeder", "Compare mother. Notice the d where English has th."],
  ["trein", "Compare train. Listen to the Dutch ei."],
  ["koffie", "Compare coffee. Een koffie, graag means a coffee, please."],
  ["helpen", "Compare help. The infinitive ends in -en."],
  ["twee", "Compare two. The w is pronounced in Dutch."],
])
  for (const w of words.split(" ")) links[w] = hint;
Object.assign(traps, {
  slim: "Slim means clever. For slender, use slank.",
  kind: "Een kind is a child. For kind or friendly, use aardig.",
  brief: "Een brief is a letter you send. For short, use kort.",
  bad: "Een bad is a bath. For bad, use slecht.",
  bang: "Ik ben bang means I’m afraid.",
  of: "Of means or. Koffie of thee means coffee or tea.",
  die: "Die can mean that or those. Die trein means that train.",
  hoe: "Hoe asks how. Hoe gaat het means how are you?",
  last: "Last can mean trouble. Ik heb er last van means it bothers me.",
});
for (const words of [
  "zijn ben bent is was waren geweest",
  "hebben heb hebt heeft had hadden gehad",
  "gaan ga gaat ging gingen gegaan",
  "komen kom komt kwam kwamen gekomen",
  "kunnen kan kun kunt kon konden",
  "willen wil wilt wilde wilden",
  "mogen mag mocht mochten",
  "doen doe doet deed gedaan",
  "zien zie ziet zag gezien",
  "geven geef geeft gaf gegeven",
  "nemen neem neemt nam genomen",
  "eten eet at gegeten",
  "weten weet wist wisten",
  "maken maak maakt maakte gemaakt",
  "werken werk werkt werkte gewerkt",
  "helpen help helpt hielp geholpen",
  "spreken spreek spreekt sprak gesproken",
  "begrijpen begrijp begrijpt begreep begrepen",
  "lezen lees leest las gelezen",
  "staan sta staat stond gestaan",
  "lopen loop loopt liep gelopen",
  "vinden vind vindt vond gevonden",
  "zeggen zeg zegt zei gezegd",
  "denken denk denkt dacht gedacht",
  "krijgen krijg krijgt kreeg gekregen",
  "vragen vraag vraagt vroeg gevraagd",
  "blijven blijf blijft bleef gebleven",
  "schrijven schrijf schrijft schreef geschreven",
]) {
  const ids = words
    .split(" ")
    .map((w) => byWord.get(w))
    .filter((i) => i !== undefined);
  for (const i of ids) family[i] = ids.filter((j) => j !== i);
}

// Bands describe the practice situations, not a standardized Dutch word list.
export const sets: Record<Band, number[]> = {
  A1: groups.flatMap((g) => g.ids),
  A2: [],
  B1: [],
};
let band: Band = "A1";
for (const line of contextText.trim().split(/\r?\n/)) {
  if (line === "#A2" || line === "#B1") {
    band = line === "#A2" ? "A2" : "B1";
    continue;
  }
  const [word, nl, en] = line.split("|");
  const i = byWord.get(word);
  const gap = nl.replace(new RegExp("\\b" + word + "\\b", "i"), "___");
  if (i === undefined || gaps[i] || gap === nl || !en)
    throw Error("Invalid sentence: " + line);
  sets[band].push(i);
  topic[i] = band + " · In context";
  examples[i] = [nl, en];
  gaps[i] = gap;
}

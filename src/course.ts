import chineseWords from "../data/zh-words.json";
import chineseExamples from "../data/zh-sentences.json";
import { zh } from "./locale.ts";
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
export const examples: Record<number, string[]> = { ...original },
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
const linkNotes = [
  [
    "nacht licht recht",
    "Dutch cht often matches English ght. Compare nacht / night, licht / light and recht / right.",
    "注意词尾的 cht，先听 nacht、licht 和 recht，再试着读出来。",
  ],
  [
    "boek voet",
    "Compare boek / book and voet / foot. Dutch oe sounds like the vowel in English food.",
    "boek 和 voet 中的 oe 发长音，接近汉语拼音的 u。",
  ],
  [
    "huis",
    "Think of house. Naar huis means homeward and thuis means at home.",
    "naar huis 是回家，thuis 是在家。",
  ],
  [
    "water hand land open station restaurant",
    "The spelling matches English. Listen for the Dutch pronunciation.",
    "先听完整发音，再跟读，注意元音和词尾。",
  ],
  ["melk", "Compare milk. The vowel changes.", "注意 melk 末尾的两个辅音 lk。"],
  [
    "deur",
    "Think of door. De deur is open means the door is open.",
    "De deur is open. 门开着。",
  ],
  [
    "woord",
    "Compare word. The double o signals a long vowel here.",
    "woord 中的双写 oo 表示长元音。",
  ],
  [
    "vriend vader",
    "Dutch v often matches English f. Compare vriend / friend and vader / father.",
    "vriend 和 vader 都以辅音 v 开头。",
  ],
  [
    "moeder",
    "Compare mother. Notice the d where English has th.",
    "moeder 是母亲，口语中也常说 mama。",
  ],
  [
    "trein",
    "Compare train. Listen to the Dutch ei.",
    "听一听 trein 中的双元音 ei。",
  ],
  [
    "koffie",
    "Compare coffee. Een koffie, graag means a coffee, please.",
    "Een koffie, graag. 请给我一杯咖啡。",
  ],
  [
    "helpen",
    "Compare help. The infinitive ends in -en.",
    "helpen 是动词原形，词尾为 -en。",
  ],
  [
    "twee",
    "Compare two. The w is pronounced in Dutch.",
    "twee 中的 w 要发音。",
  ],
];
const trapNotes = [
  [
    "slim",
    "Slim means clever. For slender, use slank.",
    "slim 是聪明的，苗条的用 slank。",
  ],
  [
    "kind",
    "Een kind is a child. For kind or friendly, use aardig.",
    "een kind 是一个孩子。友善的用 aardig。",
  ],
  [
    "brief",
    "Een brief is a letter you send. For short, use kort.",
    "een brief 是一封信。短的用 kort。",
  ],
  [
    "bad",
    "Een bad is a bath. For bad, use slecht.",
    "een bad 是一次泡澡。糟糕的用 slecht。",
  ],
  ["bang", "Ik ben bang means I’m afraid.", "Ik ben bang. 我害怕。"],
  [
    "of",
    "Of means or. Koffie of thee means coffee or tea.",
    "of 表示“或者”。Koffie of thee? 咖啡还是茶？",
  ],
  [
    "die",
    "Die can mean that or those. Die trein means that train.",
    "die 可表示“那个”或“那些”。die trein 指那列火车。",
  ],
  [
    "hoe",
    "Hoe asks how. Hoe gaat het means how are you?",
    "hoe 用来询问方式或情况。Hoe gaat het? 你好吗？",
  ],
  [
    "last",
    "Last can mean trouble. Ik heb er last van means it bothers me.",
    "last 可以表示困扰。Ik heb er last van. 这让我很烦。",
  ],
];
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

const english = deck.map(([, meaning]) => meaning);
const englishExamples = new Map(
  Object.values(examples).map(([nl, en]) => [nl, en]),
);
const englishTopics = groups.map((group) => group.title);
const chineseTopics = [
  "初次见面",
  "在咖啡馆",
  "问路出行",
  "相约见面",
  "寻求帮助",
  "在家里",
  "购物",
  "身边的人",
  "谈论时间",
  "外出用餐",
];
export function localizeCourse() {
  deck.forEach(
    (card, i) =>
      (card[1] = zh
        ? chineseWords[card[0] as keyof typeof chineseWords]
        : english[i]),
  );
  for (const pair of Object.values(examples))
    pair[1] = zh
      ? chineseExamples[pair[0] as keyof typeof chineseExamples]
      : englishExamples.get(pair[0])!;
  groups.forEach((group, i) => {
    group.title = zh ? chineseTopics[i] : englishTopics[i];
    for (const id of group.ids) topic[id] = group.title;
  });
  for (const b of ["A2", "B1"] as const)
    for (const id of sets[b])
      topic[id] = b + (zh ? " · 语境填空" : " · In context");
  for (const [words, en, cn] of linkNotes)
    for (const word of words.split(" ")) links[word] = zh ? cn : en;
  for (const [word, en, cn] of trapNotes) traps[word] = zh ? cn : en;
}
localizeCourse();

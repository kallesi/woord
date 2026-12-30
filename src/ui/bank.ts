import { zh, t, text } from "../locale.ts";
import { html, nothing } from "lit";

import { glyph } from "./icons.ts";
import { deck, examples, links, traps, family } from "../course.ts";
import type { Progress } from "../model.ts";
export const filters = [
  "All",
  "Saved",
  "Due",
  "Learning",
  "Mastered",
  "New",
  "Set aside",
  "In context",
  "English links",
  "False friends",
  "Verb forms",
  "Guessed correctly",
  "30-day checks",
  "Game stamps",
];

let indexedChinese: boolean | undefined;
let searchIndex: string[] | undefined;
export function filterWords(state: Progress, filter: number, query: string) {
  const known = new Set(filter >= 2 && filter <= 6 ? state.known : []),
    stars = new Set(filter === 1 ? state.stars : []),
    now = Date.now();
  const term = query.trim().toLowerCase();
  const match: ((i: number) => unknown)[] = [
    () => true,
    (i) => stars.has(i),
    (i) => !known.has(i) && state.words[i]?.due <= now,
    (i) => !known.has(i) && state.words[i]?.level < 5,
    (i) => !known.has(i) && state.words[i]?.level >= 5,
    (i) => !known.has(i) && !state.words[i],
    (i) => known.has(i),
    (i) => examples[i],
    (i) => links[deck[i][0]],
    (i) => traps[deck[i][0]],
    (i) => family[i],
    (i) => state.words[i]?.unsure,
    (i) => state.words[i]?.check30,
    (i) => state.activity?.[i]?.canal?.correct && state.activity[i].tiles?.correct,
  ];
  const list: number[] = [];
  if (term && indexedChinese !== zh) {
    searchIndex = deck.map(([word, meaning]) =>
      (word + " " + meaning).toLowerCase(),
    );
    indexedChinese = zh;
  }
  const accept = match[filter];
  for (let i = 0; i < deck.length; i++) {
    if ((!term || searchIndex![i].includes(term)) && accept(i)) list.push(i);
  }
  return list;
}
export function bank(filter: number, q: string, onSearch: (q: string) => void) {
  return html`<h2>${t("Word bank")}</h2>
    <label class="bank-search"
      >${glyph("search")}<input
        type="search"
        placeholder=${t("Search words or meanings")}
        maxlength="60"
        .value=${q}
        @input=${(e: InputEvent) => onSearch((e.target as HTMLInputElement).value)}
    /></label>
    <div class="filters">
      ${filters.map((label, i) => html`<button data-a="f${i}" class=${i === filter ? "active" : ""}>${t(label)}</button>`)}
    </div>
    <article></article>`;
}
export function rows(
  state: Progress,
  list: number[],
  limit: number,
  filter: number,
) {
  const known = new Set(state.known),
    stars = new Set(state.stars);
  return html`<div class="row">
      <b>${list.length} ${text("words", "个词")}</b
      >${list.some((i) => !known.has(i)) ? html`<button data-a="custom" class="small">${t("Practice set")} ${glyph("arrow-right")}</button>` : nothing}
    </div>
    ${list.slice(0, limit).map((i) => {
      const [word, meaning] = deck[i],
        check = state.words[i]?.check30,
        saved = stars.has(i);
      return html`<div class="entry">
        <small>${i + 1}</small
        ><button data-a="hear${i}" class="sound" aria-label=${t("Hear Dutch")}>
          ${glyph("volume-2")}
        </button>
        <button class="grow detail" data-a="detail${i}">
          <strong>${word}</strong
          ><br />${meaning}${check && filters[filter] === "30-day checks" ? html`<br /><span>${t(check.passed ? "Passed" : "Missed")} · ${new Date(check.at).toLocaleDateString()}</span>` : nothing}
        </button>
        ${known.has(i) ? html`<button data-a="undo${i}" class="small">${t("Restore")}</button>` : html`<button data-a="star${i}" class=${saved ? "marked" : ""} aria-label=${t(saved ? "Unsave" : "Save word")}>${glyph("bookmark")}</button>`}
      </div>`;
    })}
    ${list.length > limit ? html`<button data-a="more" class="secondary">${t("Show more")}</button>` : list.length ? nothing : html`<p>${t("No words here yet.")}</p>`}`;
}

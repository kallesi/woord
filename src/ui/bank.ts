import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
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
];

const searchIndex = deck.map(([word, meaning]) =>
  (word + " " + meaning).toLowerCase(),
);
export function filterWords(state: Progress, filter: number, query: string) {
  const known = new Set(state.known),
    stars = new Set(state.stars),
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
  ];
  const list: number[] = [];
  searchIndex.forEach((text, i) => {
    if (text.includes(term) && match[filter](i)) list.push(i);
  });
  return list;
}
export function bank(filter: number, q: string, onSearch: (q: string) => void) {
  return html`<h2>Word bank</h2>
    <label class="bank-search"
      >${glyph("search")}<input
        type="search"
        placeholder="Search words or meanings"
        maxlength="60"
        .value=${q}
        @input=${(e: InputEvent) => onSearch((e.target as HTMLInputElement).value)}
    /></label>
    <div class="filters">
      ${filters.map((t, i) => html`<button data-a="f${i}" class=${i === filter ? "active" : ""}>${t}</button>`)}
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
      <b>${list.length} words</b
      >${list.some((i) => !known.has(i)) ? html`<button data-a="custom" class="small">Practice set ${glyph("arrow-right")}</button>` : nothing}
    </div>
    ${repeat(
      list.slice(0, limit),
      (i) => i,
      (i) => {
        const [word, meaning] = deck[i],
          check = state.words[i]?.check30,
          saved = stars.has(i);
        return html`<div class="entry">
          <small>${i + 1}</small
          ><button data-a="hear${i}" class="sound" aria-label="Hear Dutch">
            ${glyph("volume-2")}
          </button>
          <button class="grow detail" data-a="detail${i}">
            <strong>${word}</strong
            ><br />${meaning}${check && filters[filter] === "30-day checks" ? html`<br /><span>${check.passed ? "Passed" : "Missed"} · ${new Date(check.at).toLocaleDateString()}</span>` : nothing}
          </button>
          ${known.has(i) ? html`<button data-a="undo${i}" class="small">Restore</button>` : html`<button data-a="star${i}" class=${saved ? "marked" : ""} aria-label=${saved ? "Unsave" : "Save word"}>${glyph("bookmark")}</button>`}
        </div>`;
      },
    )}
    ${list.length > limit ? html`<button data-a="more" class="secondary">Show more</button>` : list.length ? nothing : html`<p>No words here yet.</p>`}`;
}

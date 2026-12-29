import { html, nothing } from "lit";
import { glyph } from "./icons.ts";
import { topic } from "../course.ts";
import type { pace } from "../forecast.ts";

const tabs = [
  ["Learn", "house"],
  ["Word bank", "book-open"],
  ["Progress", "chart-no-axes-column"],
] as const;
export function navigation(page: number, days: number) {
  return html`<div class="wrap">
    <button data-a="p0" class="logo">
      <img src="./logo.svg" alt="" />Woord
    </button>
    <nav>
      ${tabs.map(([label, icon], i) => html`<button data-a="p${i}" class=${page === i ? "active" : ""} aria-current=${page === i ? "page" : nothing}>${glyph(icon)}${label}</button>`)}
    </nav>
    <aside>
      <button data-a="p2" class="fire" aria-label="Day streak: ${days}">
        ${days ? days + (days === 1 ? " day" : " days") : "Study record"}</button
      ><button data-a="settings" aria-label="Settings">
        ${glyph("settings")}
      </button>
    </aside>
  </div>`;
}
export function hero(
  date: string,
  p: ReturnType<typeof pace>,
  list: number[],
  due: number,
) {
  const started = p.learned || p.reviewed;
  return html`<div class="dateline">
      <span>${date}</span
      ><button data-a="info" class="small">
        Research ${glyph("arrow-up-right")}
      </button>
    </div>
    <section class="hero">
      <button
        class="badge"
        data-a="guide"
        aria-label="Explore Dutch starter lessons"
      >
        Dutch · 2,000 words ${glyph("chevron-right")}
      </button>
      <h1>${!p.pending ? "Goed zo!" : started ? "Welkom!" : "Hallo!"}</h1>
      <div class="meta">
        ${!p.pending ? "Daily goal reached" : due ? "Time to review" : list.length ? topic[list[0]] || "Today’s Dutch" : "All caught up"}
      </div>
      <div class="lesson-count">
        ${list.length ? list.length + (list.length === 1 ? " word" : " words") + " this lesson" : ""}
      </div>
      <button data-a="daily" class="primary">
        ${!list.length ? "Practice words" : !p.pending ? "Extra lesson" : started ? "Continue lesson" : "Start lesson"}${glyph("arrow-right")}
      </button>
    </section>`;
}
const modes = [
  ["Match", "layers", "Pair four words"],
  ["Flashcards", "book-open", "Recall meanings"],
  ["Listening", "headphones", "Train your ear"],
  ["Typing", "keyboard", "Spell in Dutch"],
] as const;
export function practice() {
  return html`<div class="play-title">
      <h2>Quick practice</h2>
      <button class="small" data-a="placement">
        Placement test ${glyph("chevron-right")}
      </button>
    </div>
    <section class="modes">
      ${modes.map(
        ([title, icon, hint], i) =>
          html`<button data-a=${i === 0 ? "match" : "mode" + (i - 1)}>
            ${glyph(icon)}
            <div>
              <h3>${title}</h3>
              <span>${hint}</span>
            </div>
          </button>`,
      )}
    </section>
    <button class="row context-start" data-a="context">
      ${glyph("book-open")}<span
        ><b>In context</b>Fill in the missing Dutch word</span
      >${glyph("arrow-right")}
    </button>`;
}

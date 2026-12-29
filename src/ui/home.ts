import { practiceArt } from "./practice-art.ts";
import { zh, t, text } from "../locale.ts";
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
      ${tabs.map(([label, icon], i) => html`<button data-a="p${i}" class=${page === i ? "active" : ""} aria-current=${page === i ? "page" : nothing}>${glyph(icon)}${t(label)}</button>`)}
    </nav>
    <aside>
      <button
        data-a="p2"
        class="fire"
        aria-label=${text("Day streak: " + days, "连续学习 " + days + " 天")}
      >
        ${days ? (zh ? days + " 天" : days + (days === 1 ? " day" : " days")) : t("Study record")}</button
      ><button data-a="settings" aria-label=${t("Settings")}>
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
        ${t("Research")} ${glyph("arrow-up-right")}
      </button>
    </div>
    <section class="hero">
      <button
        class="badge"
        data-a="guide"
        aria-label=${t("Explore Dutch starter lessons")}
      >
        ${t("Dutch · 2,000 words")} ${glyph("chevron-right")}
      </button>
      <h1>${!p.pending ? "Goed zo!" : started ? "Welkom!" : "Hallo!"}</h1>
      <div class="meta">
        ${!p.pending ? t("Daily goal reached") : due ? t("Time to review") : list.length ? topic[list[0]] || t("Today’s Dutch") : t("All caught up")}
      </div>
      <div class="lesson-count">
        ${list.length ? (zh ? "本课 " + list.length + " 个词" : list.length + (list.length === 1 ? " word" : " words") + " this lesson") : ""}
      </div>
      <button data-a="daily" class="primary">
        ${!list.length ? t("Practice words") : !p.pending ? t("Extra lesson") : started ? t("Continue lesson") : t("Start lesson")}${glyph("arrow-right")}
      </button>
    </section>`;
}
const modes = [
  ["Match", "Pair four words"],
  ["Flashcards", "Recall meanings"],
  ["Listening", "Train your ear"],
  ["Typing", "Spell in Dutch"],
] as const;
export function practice() {
  return html`<div class="play-title">
      <h2>${t("Quick practice")}</h2>
      <button class="small" data-a="placement">
        ${t("Placement test")} ${glyph("chevron-right")}
      </button>
    </div>
    <section class="modes">
      ${modes.map(
        ([title, hint], i) =>
          html`<button data-a=${i === 0 ? "match" : "mode" + (i - 1)}>
            ${practiceArt(i)}
            <div>
              <h3>${t(title)}</h3>
              <span>${t(hint)}</span>
            </div>
          </button>`,
      )}
    </section>
    <button class="row context-start" data-a="context">
      ${glyph("book-open")}<span
        ><b>${t("In context")}</b>${t("Fill in the missing Dutch word")}</span
      >${glyph("arrow-right")}
    </button>`;
}

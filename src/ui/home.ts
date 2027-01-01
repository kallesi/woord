import { practiceArt } from "./practice-art.ts";
import { zh, t, text } from "../locale.ts";
import { html, nothing } from "lit";
import { glyph } from "./icons.ts";
import { topic } from "../course.ts";
import { formatDate, type pace } from "../forecast.ts";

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
export function hero(date: string, p: ReturnType<typeof pace>, list: number[]) {
  const started = p.learned || p.reviewed;
  const complete = !p.pending && p.total > 0;
  return html`<div class="dateline">
      <span>${date}</span
      ><button data-a="info" class="small">
        ${glyph("graduation-cap")} ${t("Research")}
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
      <h1>${complete ? "Goed zo!" : started ? "Welkom!" : "Hallo!"}</h1>
      <div class="meta">
        ${complete ? t("Daily goal reached") : !p.pending ? t("All caught up") : p.reviewsLeft ? t("Time to review") : list.length ? topic[list[0]] || t("Today’s Dutch") : t("All caught up")}
      </div>
      <div class="lesson-count">
        ${list.length ? (zh ? "本课 " + list.length + " 个词" : list.length + (list.length === 1 ? " word" : " words") + " this lesson") : ""}
      </div>
      <button data-a="daily" class="primary">
        ${p.reviewsLeft ? text("Review now", "开始复习") : !list.length || (p.limited && !p.pending) ? t("Practice words") : !p.pending ? t("Extra lesson") : started ? t("Continue lesson") : t("Start lesson")}${glyph("arrow-right")}
      </button>
    </section>`;
}
export function dailyTracks(p: ReturnType<typeof pace>) {
  const track = (name: string, done: number, target: number) =>
    html` <span class="daily-track">
      <span
        >${name}
        <b
          >${target ? done + "/" + target : text("None", "无")}${target && done >= target ? glyph("check") : nothing}</b
        ></span
      >
      <span class="daily-rail"
        ><i
          style="width:${target ? Math.min(100, (100 * done) / target) : 0}%"
        ></i
      ></span>
    </span>`;
  return html`<button class="daily-tracks" data-a="today">
    <span class="daily-heading">
      <span>${text("Daily goals", "每日目标")}</span>
      <span
        >${text("Target ", "目标 ")}${formatDate(p.end)}
        ${glyph("chevron-right")}</span
      >
    </span>
    ${track(text("New words", "新词"), p.completed, p.quota)}
    ${track(text("Reviews", "复习"), p.reviewed, p.reviewGoal)}
    ${p.limited && p.quota < p.planned ? html`<small>${zh ? "复习优先 · 新词目标从 " + p.planned + " 调整为 " + p.quota : "Review load · New goal reduced from " + p.planned + " to " + p.quota}</small>` : nothing}
    ${p.later.length ? html`<small>${zh ? "今日稍后到期的 " + p.later.length + " 个词可提前复习" : p.later.length + " due later today · available now"}</small>` : nothing}
  </button>`;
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

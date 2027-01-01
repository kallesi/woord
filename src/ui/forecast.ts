import { zh, t, text, locale } from "../locale.ts";
import { html, nothing } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { glyph } from "./icons.ts";
import { duration, forecast, type pace } from "../forecast.ts";
import type { Progress } from "../model.ts";
export const longDate = (date: Date) =>
  date.toLocaleDateString(locale(), {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
// Shared by the Learn and Progress cards and the timeline sheet.
// Only formatted numbers and fixed bilingual labels enter this markup.
export function masteryProgress(p: ReturnType<typeof pace>) {
  if (!p.stepGoal) return { markup: "", label: t("All words set aside") };
  const width = (100 * p.steps) / p.stepGoal;
  // The meter measures earned steps, while the map counts individual words.
  const segments = [5, 4, 3, 2, 1]
    .map((level) => {
      const earned = p.levelCounts[level] * level;
      return earned
        ? `<i class="c${level + 1}" style="flex:${earned}"></i>`
        : "";
    })
    .join("");
  const percent = Number(width.toFixed(2)) + "%";
  const mastered =
    p.mastered.toLocaleString("en-US") +
    " / " +
    (p.stepGoal / 5).toLocaleString("en-US") +
    text(" mastered", " 已掌握");
  const learning =
    p.learning.toLocaleString("en-US") + text(" in progress", " 学习中");
  const label =
    text("Mastery progress", "掌握进度") +
    " " +
    percent +
    " · " +
    mastered +
    " · " +
    learning;
  const markup = `<span class="step-meter">
    <span class="mastery-line" aria-hidden="true"><span class="${p.steps ? "earned" : ""}" style="width:${width}%">${segments}</span></span>
    <b>${percent}</b></span>
    <span class="mastery-numbers"><span>${mastered}</span><span>${learning}</span></span>`;
  return { markup, label };
}
export function forecastCard(
  state: Progress,
  p: ReturnType<typeof pace>,
  simulatedDays?: number,
  compact = false,
) {
  const progress = masteryProgress(p);
  if (compact)
    return html`<button
      data-a="forecast"
      class="forecast-card"
      aria-label="${progress.label} · ${text("Open timeline", "打开时间表")}"
    >
      <span class="forecast-copy"
        ><span class="overall-title"
          >${text("Overall progress", "总进度")}</span
        >
        ${unsafeHTML(progress.markup || progress.label)}</span
      >${glyph("chevron-right")}
    </button>`;
  const f = forecast(state, p, new Date(), simulatedDays);
  const title = f.estimated
    ? longDate(f.estimated)
    : f.active
      ? t("Plan complete")
      : t("All words set aside");
  const timing =
    f.days === 0
      ? t("Today")
      : f.days === 1
        ? t("Tomorrow")
        : zh
          ? "还剩 " + f.days + " 天"
          : f.days + " days left";
  const label = f.estimated
    ? f.history
      ? t("At your pace")
      : t("Plan estimate")
    : t("Study plan");
  return html`<button
    data-a="forecast"
    class="forecast-card"
    aria-label="${label} · ${title} · ${duration(p.months)} · ${progress.label} · ${text("Open timeline", "打开时间表")}"
  >
    <span class="forecast-copy">
      <span class="forecast-head"
        ><span>${label}</span
        >${f.estimated ? html`<span class="countdown">${glyph("clock")}${timing}</span>` : nothing}</span
      >
      <strong>${title}</strong>
      ${unsafeHTML(progress.markup)} </span
    >${glyph("chevron-right")}
  </button>`;
}

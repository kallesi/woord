import { zh, t, text, locale } from "../locale.ts";
import { html, nothing } from "lit";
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
export function forecastCard(state: Progress, p: ReturnType<typeof pace>) {
  const f = forecast(state, p);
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
  const progress = f.active ? (100 * p.mastered) / f.active : 0;
  const percent = progress > 0 && progress < 1 ? "<1" : Math.floor(progress);
  const count =
    p.mastered.toLocaleString("en-US") +
    " / " +
    f.active.toLocaleString("en-US");
  const label = f.estimated
    ? f.history
      ? t("At your pace")
      : t("Plan estimate")
    : t("Study plan");
  return html`<button
    data-a="forecast"
    class="forecast-card"
    aria-label="${label} · ${title} · ${duration(p.months)} · ${count} ${text("mastered. Open timeline", "已掌握，打开时间表")}"
  >
    <span class="forecast-copy">
      <span class="forecast-head"
        ><span>${label}</span
        >${f.estimated ? html`<span class="countdown">${glyph("clock")}${timing}</span>` : nothing}</span
      >
      <strong>${title}</strong>
      ${
        f.active
          ? html`<span class="mastery-line" aria-hidden="true"
                ><span style="width:${progress}%"></span
              ></span>
              <span class="mastery-numbers"
                ><span>${count} ${text("mastered", "已掌握")}</span
                ><b>${percent}%</b></span
              >`
          : nothing
      } </span
    >${glyph("chevron-right")}
  </button>`;
}

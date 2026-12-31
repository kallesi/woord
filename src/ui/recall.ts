import { text } from "../locale.ts";
import type { Word } from "../model.ts";
import { weekRecall } from "../recall.ts";
const percent = (n: number) =>
  n > 0.99 ? "&gt;99%" : Math.round(100 * n) + "%";
const heading = () => text("Estimated recall in 7 days", "7 天后预计回忆率");
export function wordRecall(word?: Word) {
  const estimate = word && weekRecall(word, Date.now());
  if (!word?.fsrs || estimate === undefined) return "";
  const { stability, difficulty } = word.fsrs;
  const duration =
    stability >= 1
      ? stability.toFixed(1) + text(" days", " 天")
      : stability >= 1 / 24
        ? (24 * stability).toFixed(1) + text(" hours", " 小时")
        : Math.round(1440 * stability) + text(" min", " 分钟");
  return `<details class="estimate-help word-recall">
    <summary>${heading()} · ${percent(estimate)}</summary>
    <p class="row">${text("Stability", "记忆稳定性")}<b>${duration}</b></p>
    <p class="row">${text("Difficulty", "难度")}<b>${difficulty.toFixed(1)} / 10</b></p>
    <small>${text("FSRS estimates your chance of remembering this word after a week without more practice. Stability is the time from the last attempt until estimated recall falls to 90%. Higher difficulty means a harder word.", "FSRS 估算接下来一周不再练习时记住这个词的概率。稳定性是从最近一次答题起，预计回忆率降至 90% 所需的时间。难度值越高，单词越难。")}</small>
  </details>`;
}

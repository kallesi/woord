import { html, nothing, svg } from "lit";
import { text as tr } from "../locale.ts";
import { deck } from "../course.ts";
import type { Report } from "../insights.ts";
import { longDate } from "./forecast.ts";

// Convert day offsets in local calendar time so daylight saving never
// moves the displayed finish window to an adjacent date.
export function onDay(offset: number) {
  const now = new Date();
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + offset,
    12,
  );
}
export function windowLabel(f: NonNullable<Report["finish"]>) {
  return longDate(onDay(f.low)) + " – " + longDate(onDay(f.high));
}
const pct = (v: number) => Math.round(v) + "%";
const decimal = (v: number) => v.toFixed(1);
const words = (n: number) =>
  tr(n + (n === 1 ? " word" : " words"), n + " 个词");
const row = (label: string, value: string) =>
  html`<div class="ins-row"><span>${label}</span><b>${value}</b></div>`;
const labels = () => [
  tr("Written choices", "看词选义"),
  tr("Listening", "听力"),
  tr("Spelling", "拼写"),
  tr("Sentence gaps", "语境填空"),
  tr("1–5 letters", "1–5 个字母"),
  tr("6+ letters", "6 个以上字母"),
  tr("English links", "英语关联词"),
  tr("Other words", "其他单词"),
];

// Render only 20 interactive blocks, each with a path per color. The
// selected block expands on demand instead of creating 2,000 buttons.
function memoryMap(
  map: Int16Array,
  block: number,
  select: (n: number) => void,
) {
  const blocks = Array.from({ length: 20 }, (_, b) => {
    const paths = ["", "", "", "", ""];
    for (let n = 0; n < 100; n++) {
      const v = map[b * 100 + n];
      const k = v < 0 ? 0 : v < 50 ? 1 : v < 75 ? 2 : v < 90 ? 3 : 4;
      paths[k] +=
        "M" + (n % 10) * 5 + " " + Math.floor(n / 10) * 5 + "h4v4h-4Z";
    }
    return html`<button
      aria-label=${words(b * 100 + 1) + " – " + (b + 1) * 100}
      aria-pressed=${block === b}
      @click=${() => select(block === b ? -1 : b)}
    >
      <svg viewBox="0 0 49 49" aria-hidden="true">
        ${paths.map((d, k) => (d ? svg`<path class=${"risk" + k} d=${d}/>` : nothing))}
      </svg>
    </button>`;
  });
  const ids = Array.from(map.keys())
    .filter((i) => map[i] >= 0 && (block < 0 || Math.floor(i / 100) === block))
    .sort((a, b) => map[a] - map[b]);
  return html`<div class="risk-map">${blocks}</div>
    <div class="risk-key">
      ${[tr("Unscored", "未评分"), "<50%", "50–74%", "75–89%", "90%+"].map((s, k) => html`<span><i class=${"risk" + k}></i>${s}</span>`)}
    </div>
    <small
      >${tr("Tap a block of 100 to explore. Lowest recall first.", "点选每组 100 词，按回忆率从低到高排列。")}</small
    >
    <h4>
      ${block < 0 ? tr("Most at risk", "最易遗忘") : block * 100 + 1 + " – " + (block + 1) * 100}
    </h4>
    <div class="risk-list">
      ${ids.slice(0, block < 0 ? 5 : 100).map((i) => html`<button data-a=${"detail" + i}><b lang="nl">${deck[i][0]}</b><span>${deck[i][1]}</span><strong>${map[i]}%</strong></button>`)}
      ${!ids.length ? tr("No predictions in this block yet.", "本组还没有预测。") : nothing}
    </div>`;
}
function patterns(r: Report) {
  const names = labels();
  const pair = (a: number | null, b: number | null, name: string) =>
    a === null || b === null ? nothing : row(name, pct(a) + " / " + pct(b));
  return html`<div class="ins-patterns">
    ${Object.values(r.measures).map((value, i) =>
      value === null
        ? nothing
        : html`<div class="skill-rate">
            <span>${names[i]}</span
            ><i><em style=${"width:" + value + "%"}></em></i
            ><b>${pct(value)}</b>
          </div>`,
    )}
    <small
      >${tr("Accuracy appears after 10 answers per group. Guesses count as misses. English links are the course’s marked similarities.", "每组至少答题 10 次后显示正确率，猜测算错。英语关联词指课程中标记的相似词。")}</small
    >
    ${pair(r.fast, r.slow, tr("Fast / slow choices · split at ", "快速 / 慢速 · 分界 ") + decimal((r.median || 0) / 1000) + "s")}
    ${pair(r.early, r.late, tr("First 5 min / after 15 min", "前 5 分钟 / 15 分钟后"))}
    ${
      r.times.filter((x) => x !== null).length >= 2
        ? html`<h4>${tr("Accuracy by study time", "分时段正确率")}</h4>
            ${r.times.map((v, i) => (v === null ? nothing : row(i * 4 + ":00 – " + (i + 1) * 4 + ":00", pct(v))))}`
        : nothing
    }
    ${r.duration === null ? nothing : row(tr("Days to first mastery", "首次掌握天数"), decimal(r.duration))}
    ${r.encounters === null ? nothing : row(tr("Encounters to first mastery", "首次掌握前接触次数"), decimal(r.encounters))}
    ${r.perHour === null ? nothing : row(tr("New words recalled later / h", "每小时延迟回忆的新词"), decimal(r.perHour))}
    <small
      >${tr("Mastery averages need 5 newly mastered words. Efficiency counts distinct new words recalled after a day per estimated study hour. Breaks over 90 seconds start a new session.", "掌握均值需要 5 个新掌握词。效率按每小时学习后至少隔一天答对的新词数估算。超过 90 秒的休息视为新时段。")}</small
    >
  </div>`;
}
export function insights(
  r: Report | undefined,
  failed: boolean,
  horizon: number,
  block: number,
  select: (h: number, b: number) => void,
) {
  if (!r)
    return html`<section class="box panel insights">
      <h3>${tr("Learning insights", "学习分析")}</h3>
      <small
        >${failed ? tr("Analysis unavailable on this device.", "此设备无法进行分析。") : tr("Calculating on this device…", "正在本机计算…")}</small
      >
    </section>`;
  const w = r.weekly,
    h = r.horizons[horizon],
    model = r.model;
  const delta =
    w.accuracy !== null && w.previous !== null ? w.accuracy - w.previous : null;
  const rates = r.horizons.map((x) => (100 * x.expected) / (r.scored || 1));
  const points = rates
    .map((y, i) => [0, 7, 30, 90][i] * 3 + 4 + "," + (88 - y * 0.8))
    .join(" ");
  return html`<section class="box panel insights">
      <h3>${tr("Your last 7 days", "最近 7 天")}</h3>
      <div class="weekly">
        <span><b>${w.learned}</b>${tr("New words", "新词")}</span>
        <span
          ><b>${w.delayed ? w.recalled : "—"}</b
          >${tr("Recalled after 24h", "隔天回忆")}</span
        >
        <span
          ><b>${w.accuracy === null ? "—" : pct(w.accuracy)}</b
          >${tr("Accuracy", "正确率")}</span
        >
      </div>
      <p>
        ${delta === null ? tr("Weekly comparisons start with 10 graded answers in each week.", "两周各有 10 次客观答题后可比较。") : tr("First-try accuracy " + (delta === 0 ? "held steady" : (delta > 0 ? "rose " : "fell ") + Math.abs(delta) + " percentage points") + " from the previous week.", "与前一周相比，首次答题正确率" + (delta === 0 ? "持平" : (delta > 0 ? "上升" : "下降") + Math.abs(delta) + " 个百分点") + "。")}
      </p>
      ${r.finish ? html`<div class="window"><b>${tr("Projected mastery · middle 80%", "预计掌握 · 中间 80%")}</b><br />${windowLabel(r.finish)}</div>` : nothing}
      <details>
        <summary>
          ${tr("Learning profile & efficiency", "学习特点与效率")}
        </summary>
        ${patterns(r)}
      </details>
      <details>
        <summary>${tr("Prediction accuracy", "预测准确度")}</summary>
        ${
          model.tested < 30
            ? html`<p>
                ${tr("20 delayed answers train the model. The next 30 test it.", "20 次延迟答题用于训练，接下来 30 次用于验证。")}
                ${model.tested} / 30
              </p>`
            : html` ${row("FSRS", model.base.toFixed(3))}${row(tr("Personal model", "个人模型"), model.error.toFixed(3))}
                <p>
                  ${model.tested}
                  ${tr("predictions checked before updating the model. Lower Brier scores mean smaller prediction errors.", "次预测在模型更新前验证。布里尔分数越低，预测误差越小。")}
                  ${model.use ? tr("Personal adjustment enabled for projections.", "预计日期已启用个人校准。") : tr("FSRS performed as well or better. No adjustment applied.", "FSRS 的表现相同或更好，因此未使用校准。")}
                </p>`
        }
        <small
          >${tr("The completion estimate uses 80 simulations of study days, word difficulty and missed reviews after 7 days of history, 4 active days and 20 delayed answers. The memory chart uses FSRS.", "累计 7 天历史、4 个活跃日和 20 次延迟答题后，系统根据学习天数、词汇难度和遗忘情况模拟 80 次。记忆图使用 FSRS。")}</small
        >
      </details>
    </section>
    <section class="box panel insights recall-summary">
      <h3>${tr("Memory forecast", "记忆预测")}</h3>
      ${
        r.scored
          ? html`<p>
                <strong>${pct(rates[horizon])}</strong> · ${words(r.scored)}
                ${tr("scored", "已评分")}
              </p>
              <small
                >${tr("Expected recall without more practice", "不再练习时的预计回忆量")}</small
              >
              <svg class="decay" viewBox="0 0 278 96" aria-hidden="true">
                <path
                  d="M4 8H274M4 48H274M4 88H274"
                  stroke="var(--line)"
                  stroke-dasharray="3 4"
                />
                <polygon
                  points=${"4,88 " + points + " 274,88"}
                  fill="var(--jade)"
                  opacity=".10"
                />
                <polyline
                  points=${points}
                  fill="none"
                  stroke="var(--jade)"
                  stroke-width="2.5"
                />
                ${rates.map((y, i) => svg`<circle cx=${r.horizons[i].days * 3 + 4} cy=${88 - y * 0.8} r="3.5" fill=${i === horizon ? "var(--seal)" : "var(--jade)"}/>`)}
              </svg>
              <div class="horizons">
                ${r.horizons.map((v, i) => html`<button aria-pressed=${horizon === i} @click=${() => select(i, -1)}>${v.days ? v.days + tr(" days", " 天") : tr("Now", "现在")}<b>${Math.round(v.expected)}</b>${pct(rates[i])}</button>`)}
              </div>
              <details>
                <summary>
                  ${tr("Explore the memory map", "查看记忆地图")}
                </summary>
                ${memoryMap(h.map, block, (b) => select(horizon, b))}
              </details>`
          : html`<p>
              ${tr("Complete a graded lesson question for your first prediction.", "完成一道课程题目后即可查看预测。")}
            </p>`
      }
    </section>`;
}

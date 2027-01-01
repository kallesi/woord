import {
  zh,
  t,
  text,
  locale,
  chooseLanguage,
  applyLanguage,
} from "./locale.ts";

import { fatigue, breakMs, needsChoice } from "./fatigue.ts";
import { rhythm, energy, loadDetails } from "./ui/fatigue.ts";
import { observation } from "./history.ts";
import { picture, sketchForm, sketchEditor } from "./ui/picture.ts";
import { welcome } from "./ui/start.ts";
import "./start.css";
import { bindAnswer, entryClock, perLetter } from "./typing.ts";
import { wordRecall } from "./ui/recall.ts";
import { insights, windowLabel } from "./ui/insights.ts";
import type { Report, Snapshot } from "./insights.ts";
import { statsCard, criteria } from "./ui/stats.ts";
import { bands, type Band } from "./skills.ts";
import { sets } from "./course.ts";
import { lockLesson, portraitOnPhones } from "./surface.ts";
import { effort, effortLabel } from "./effort.ts";
import { bindTiles } from "./ui/games.ts";
import "./games.css";
import {
  question,
  prepareFeedback,
  showFeedback,
  prepareControls,
} from "./ui/lesson.ts";
import { html, render as mount } from "lit";
import { unsafeHTML as fragment } from "lit/directives/unsafe-html.js";
import { icon, glyph } from "./ui/icons.ts";
import { forecastCard, longDate, masteryProgress } from "./ui/forecast.ts";
import { navigation, hero, practice, dailyTracks } from "./ui/home.ts";
import { bank, rows, filterWords, filters } from "./ui/bank.ts";
import { beforeAnswer, type Lesson, type Match } from "./session.ts";
import type { Progress } from "./model.ts";
import {
  plans,
  defaultMonths,
  forecast,
  names,
  formatDate,
  duration,
  pace,
  milestone,
  milestones,
} from "./forecast.ts";
import {
  localizeCourse,
  groups,
  order,
  gaps,
  links,
  traps,
  family,
  language,
  deck,
  examples,
  key,
} from "./course.ts";
import { makeBackup, parseBackup, emptyProgress } from "./backup.ts";
import { activity, practiceAttempt, totals } from "./activity.ts";
import { gradeableAttempt, unsureCredit } from "./review.ts";
import { garden } from "./garden.ts";
import { research } from "./research.ts";
import {
  extraPractice,
  reviewOrder,
  threshold,
  selectionMedians,
} from "./memory.ts";
import {
  afterPrompt,
  answerCue,
  warmCues,
  deviceVoice,
  preload,
  play,
  stop,
  effect,
  effects,
  autoplay,
} from "./playback.ts";
import { openProgress } from "./progress.ts";
import { update } from "./update.ts";

import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/dm-sans";
import "./style.css";
import "./edition.css";
import "./insights.css";
import { tabNavigation } from "./tabs.ts";
import { changeSheet, draggableSheet, reveal } from "./motion.ts";

applyLanguage(zh);
const $ = <K extends string>(s: K) =>
    document.querySelector<
      K extends keyof HTMLElementTagNameMap
        ? HTMLElementTagNameMap[K]
        : HTMLElement
    >(s)!,
  head = $("header"),
  modal = $("dialog");
let main = $("main");
const btn = (a: string, content: string, c = "", label = "") =>
  `<button data-a="${a}" class="${c}" ${label ? 'aria-label="' + label + '"' : ""}>${content}</button>`;
const target = icon("book-open");
const ids = deck.map((_, i) => i),
  modes = ["Flashcards", "Listening", "Typing"];
const day = (offset = 0) => {
  let d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
};
let state = emptyProgress(),
  page = 0,
  filter = 0,
  q = "",
  round: Lesson | null = null,
  game: Match | null = null,
  timer: number;
function toast(s: string) {
  clearTimeout(timer);
  $("[role=status]").textContent = t(s);
  timer = window.setTimeout(() => ($("[role=status]").textContent = ""), 4200);
}
const progressStore = openProgress(key, deck.length);
state = progressStore.data;
let blocked = progressStore.issue;
const startedKey = "woord-started";
// Retire the old connection locally. No network request is needed to upgrade.
try {
  localStorage.removeItem("woord-drive-v1");
} catch {}
try {
  sessionStorage.removeItem("woord-update-ticket");
} catch {}
let starting = false,
  storyPage = 0;
let storyChoice: string | undefined;
function enterApp() {
  try {
    localStorage.setItem(startedKey, "1");
  } catch {}
  if (starting) {
    starting = false;
    main.className = "";
    head.hidden = false;
    render();
    reveal(main);
    window.scrollTo(0, 0);
  }
}
function warn(message: string) {
  blocked = message;
  if (!$("#storage-warning")) {
    const banner = document.createElement("button");
    banner.id = "storage-warning";
    banner.dataset.a = "recovery";
    document.body.append(banner);
  }
  $("#storage-warning").textContent =
    t(message) + text(" Tap for recovery.", " 点按恢复。");
}
function save(id?: number, today?: string) {
  tabViews.clear();
  try {
    if (id === undefined) progressStore.save(state);
    else progressStore.saveInteraction(state, id, today);
  } catch {
    warn(t("Progress could not be saved. Save a backup before closing."));
  }
}
function prepareUpdate(transfer: boolean) {
  try {
    if (blocked) throw Error();
    progressStore.prepare(state, transfer);
    return true;
  } catch {
    warn(t("Update paused. Keep this window open and export your progress."));
    return false;
  }
}
addEventListener("storage", (e) => {
  if (e.key !== key && e.key !== null) return;
  try {
    progressStore.current();
  } catch {
    warn(
      t(
        "The saved record changed in another window. This window won’t overwrite it.",
      ),
    );
  }
});
let recoveries: ReturnType<typeof progressStore.candidates> = [];
function recovery() {
  recoveries = progressStore.candidates();
  const describe = (data: Progress) =>
    Object.keys(data.words).length +
    text(" words studied · ", " 个已学词 · ") +
    Object.keys(data.days).length +
    text(" days active", " 天学习记录");
  popup(
    t("Find progress"),
    `<p>${t(blocked) || t("Open in this window")}<br><b>${describe(state)}</b></p>
 ${recoveries.map(({ name, value }, i) => btn("recover" + i, t(name) + " · " + describe(value))).join("")}
 <p>${text("If you used Woord in Safari or a different Home Screen installation, open it there. Choose Settings → Save a backup, then restore that file here. Check Downloads and your cloud drive for a Woord JSON file.", "如果之前在 Safari 或其他主屏幕应用中使用 Woord，请在那里打开设置，保存备份，再在此恢复。也可在下载文件夹或云盘中查找 Woord 的 JSON 文件。")}</p>
 <p>${text("Woord stores progress on your device. If the original app and its data were deleted, recovery needs another saved copy.", "Woord 在本机保存进度。如果已删除应用及其数据，需用外部备份恢复。")}</p>
 ${btn("shareFile", t("Save a backup") + icon("download"))}
 ${btn("import", t("Restore a backup") + icon("upload"))}
 <input hidden type=file accept=".json,application/json">
 ${btn("settings", t("Back to Settings"), "small")}`,
  );
  modal.querySelector("input")!.onchange = restore;
}
const rec = (i: number) => state.words[i],
  due = (i: number) => !retired(i) && rec(i)?.due <= Date.now(),
  star = (i: number) => state.stars.includes(i);
const streak = () => {
  let n = 0,
    start = state.days[day()] ? 0 : 1;
  while (state.days[day(-start - n)]) n++;
  return n;
};
// Keep only the current lesson boundary in memory. Scored history already
// handles corrections, interrupted typing and restored study records.
let lessonAnswers = 0;
const studyLoad = () => fatigue(state.history ?? [], deck, lessonAnswers);
function daily(p = plan(), limit = studyLoad().limit) {
  return dailyPool(p).slice(0, limit);
}
function dailyPool(p = plan()) {
  // Keep the entire batch focused on reviews, even when fewer than ten
  // remain. Offer later-today cards before any extra introductions.
  if (p.reviews.length) return reviewOrder(state, deck, p.reviews).slice(0, 10);
  if (p.later.length)
    return [...p.later]
      .sort((a, b) => state.words[a].due - state.words[b].due)
      .slice(0, 10);
  if (p.fresh) return p.upcoming.slice(0, Math.min(10, p.fresh));
  // Keep the existing extra-new option unless the adaptive budget is full.
  // A finished deck uses the same rotation instead of random sampling.
  const practiceOnly = p.limited || !p.upcoming.length;
  const pool = practiceOnly
    ? available().filter((i) => rec(i))
    : ids.filter(due);
  return extraPractice(
    state,
    deck,
    shuffle(pool),
    practiceOnly ? [] : p.upcoming,
  );
}
const meter = (n: number) =>
  `<div class="meter"><div style="width:${Math.min(n * 100, 100)}%"></div></div>`;
function week() {
  const mon = (new Date().getDay() + 6) % 7;
  return (
    '<div class="week">' +
    [...text("MTWTFSS", "一二三四五六日")]
      .map(
        (l, i) =>
          `<span class="${i === mon ? "today" : ""}">${l}<b class="${state.days[day(i - mon)] ? "done" : ""}">${state.days[day(i - mon)] ? icon("check") : ""}</b></span>`,
      )
      .join("") +
    "</div>"
  );
}
const workload = { order, weights: deck.map(([word]) => effort(word)) };
const plan = (months?: number) =>
  pace(state, deck.length, day(), months, new Date(), workload);
function goal(p = plan()) {
  const reviewText = p.reviewGoal
    ? zh
      ? `已复习 ${p.reviewed} / ${p.reviewGoal} 个`
      : `${p.reviewed} reviewed of ${p.reviewGoal}`
    : t("No reviews due");
  return `<section class="goal box"><div class="grow">
 <div class="row"><h3>${t("Daily goal")}</h3>${btn("goal", (p.quota ? p.completed + " / " + p.quota + text(" new", " 个新词") : p.limited ? t("Reviews only") : t("No new words left")) + icon("chevron-right"), "small")}</div>
 ${p.quota ? meter(p.completed / p.quota) : ""}
 <div class="today-detail">${p.extra ? "+" + p.extra + text(" extra new · ", " 个额外新词 · ") : ""}${reviewText}</div>
 ${p.reviewGoal ? '<div class="review-track">' + meter(p.reviewed / p.reviewGoal) + "</div>" : ""}</div>${week()}
 ${btn("goal", icon("clock") + "<div><strong>" + duration(p.months) + " · " + t(names[plans.indexOf(p.months)]) + "</strong><span>" + text("Target · ", "目标 · ") + formatDate(p.end) + "</span></div>" + icon("chevron-right"), "timeline")}
 </section>`;
}
function compareGoals() {
  const current = plan();
  popup(
    t("Study intensity"),
    `<div class="pace-mode">
      <button data-a="adaptivePace" aria-pressed="${!state.paceLocked}">${text("Adaptive", "自适应")}</button>
      <button data-a="lockedPace" aria-pressed="${!!state.paceLocked}">${text("Locked pace", "锁定进度")}</button>
    </div><p class="pace-help">${
      state.paceLocked
        ? text(
            "Keep the target-date quota even on heavy review days. Reviews are extra.",
            "按目标日期安排新词，复习多时也不减少。复习量另计。",
          )
        : Number.isFinite(current.budget)
          ? text(
              `Your typical workload is ${current.budget} planned answers per study day, based on the median over the past 14 days. Reviews come first. New words get two passes. You can always keep practising.`,
              `根据过去 14 天学习日的中位数，通常每天安排 ${current.budget} 次作答。优先复习，每个新词练习两次。完成后仍可继续练习。`,
            )
          : text(
              "Follow the target date while Woord learns your pace. After 3 completed study days in the past 14 days, heavier review days leave fewer new words.",
              "先按目标日期安排学习。过去 14 天内有 3 个完整学习日后，复习多时会自动减少新词。",
            )
    }
    </p>` +
      plans
        .map((m, i) => {
          const p = plan(m),
            selected = current.months === m;
          return btn(
            "set" + m,
            `<div><b>${duration(m)}</b> · ${t(names[i])} ${selected ? icon("check") : ""}</div><div>${p.quota ? (zh ? "今日 " + p.quota + " 个新词" : p.quota + " new today") : t("Reviews only")}<small>${p.behind ? t("Replan from today") : formatDate(p.end)}</small></div>`,
            "plan" + (selected ? " chosen" : ""),
          );
        })
        .join("") +
      btn("timeline", t("View mastery timeline") + " " + icon("arrow-right")),
  );
}
// A single background job is shared by Learn, Progress and the timeline.
// Invalidate on a graded answer, placement change, restore or local midnight.
// Never apply a stale result to a new lesson or another restored record.
let report: Report | undefined,
  analyticsWorker: Worker | undefined,
  analyticsDay = "",
  failed = false,
  horizon = 1,
  block = -1,
  job = 0;
function invalidateInsights() {
  tabViews.clear();
  job++;
  analyticsWorker?.terminate();
  analyticsWorker = undefined;
  report = undefined;
  analyticsDay = "";
  failed = false;
}
function requestInsights(index: number) {
  const today = day();
  if (analyticsDay && analyticsDay !== today) invalidateInsights();
  if (analyticsDay || index === 1) return;
  // A new learner has no basis for a simulation. Wait for Progress in that case.
  if (index === 0) {
    let spaced = 0;
    for (const row of state.history ?? [])
      if (row[5] >= 0 && row[2] !== "flash" && ++spaced === 20) break;
    if (spaced < 20) return;
  }
  analyticsDay = today;
  const token = ++job;
  const finish = (data?: Report) => {
    if (token !== job) return;
    analyticsWorker?.terminate();
    analyticsWorker = undefined;
    report = data;
    failed = !data;
    tabViews.clear();
    if (
      !starting &&
      !round &&
      !game &&
      (page === 2 || (page === 0 && data?.finish))
    )
      renderPage(main, page);
  };
  // Let the initial navigation frame paint before cloning history.
  requestAnimationFrame(() =>
    setTimeout(() => {
      if (token !== job) return;
      try {
        const worker = (analyticsWorker = new Worker(
          new URL("./analytics.worker.ts", import.meta.url),
          { type: "module" },
        ));
        worker.onmessage = (e: MessageEvent<Report>) => finish(e.data);
        worker.onerror = () => finish();
        worker.postMessage({
          paceLocked: state.paceLocked,
          words: state.words,
          known: state.known ?? [],
          history: state.history ?? [],
          days: state.days,
          lengths: deck.map(([w]) => w.length),
          cognates: ids.filter((i) => !!links[deck[i][0]]),
          now: Date.now(),
        } satisfies Snapshot);
      } catch {
        finish();
      }
    }, 0),
  );
}
function selectMemory(h: number, b: number) {
  horizon = h;
  block = b;
  tabViews.delete(2);
  renderPage(main, 2);
}
function timeline() {
  const p = plan(),
    f = forecast(state, p, new Date(), report?.finish?.mid);
  const row = (label: string, value: string | number) =>
    `<div><span>${label}</span><b>${value}</b></div>`;
  const delta = Math.abs(f.difference);
  const comparison = zh
    ? delta
      ? (f.difference < 0 ? "提前 " : "晚于目标 ") + delta + " 天"
      : "符合目标"
    : delta
      ? delta +
        (delta === 1 ? " day " : " days ") +
        (f.difference < 0 ? "ahead of target" : "behind target")
      : "On target";
  const progress = masteryProgress(p);
  popup(
    t("Mastery timeline"),
    `<section class="forecast-summary">
 <span>${duration(p.months)} · ${f.started ? (zh ? "第 " + f.dayNumber + " 天" : "Day " + f.dayNumber) : text("Starts with your first answer", "首次答题后开始")}</span>
 <h3>${f.estimated ? longDate(f.estimated) : f.active ? t("Plan complete") : t("No active words")}</h3>
 <p>${f.estimated ? (f.history ? t("At your pace") + " · " + comparison : t("Plan estimate") + " · " + (f.days ? (zh ? "还剩 " + f.days + " 天" : f.days + " day" + (f.days === 1 ? "" : "s") + " left") : t("Today"))) : ""}</p>
 ${report?.finish ? "<p>" + text("Middle 80% of simulations", "模拟结果中间 80%") + " · " + windowLabel(report.finish) + "</p>" : ""}
 ${progress.markup || progress.label}</section>
 <div class="forecast-list">
 ${row(text("Daily pace", "每日进度"), state.paceLocked ? text("Locked", "已锁定") : text("Adaptive", "自适应"))}
 ${p.limited && p.quota < p.planned ? row(text("New words before adjustment", "调整前的新词目标"), p.planned) : ""}
 ${row(t("Today’s new words"), p.learned + text(" of ", " / ") + p.quota)}
 ${row(text("Today’s reviews", "今日复习"), p.reviewed + text(" of ", " / ") + p.reviewGoal)}
 ${p.later.length ? row(text("Due later today", "今日稍后复习"), p.later.length) : ""}
 ${f.history && !report?.finish ? row(zh ? "过去 " + f.span + " 天" : "Past " + f.span + " days", p.unseen ? f.daily.toFixed(1) + text(" new words/day", " 新词/天") : f.sessions + text(" study days", " 天有学习")) : ""}
 ${!report?.finish && f.nextDate ? row(f.nextMark === 1 ? t("First word mastered") : f.nextMark!.toLocaleString("en-US") + text(" mastered", " 个已掌握"), formatDate(f.nextDate)) : ""}
 ${report?.finish ? "" : row(t("Last new word"), f.lastNew ? formatDate(f.lastNew) : t("None left"))}
 ${row(t("Plan target"), formatDate(p.end))}
 </div>
 ${f.estimated && !f.history && f.span >= 3 ? (zh ? "<p>近期学习数据不足，暂时按计划估算。</p>" : "<p>Showing the plan until there’s recent study activity" + (p.unseen ? " with new words" : "") + ".</p>") : ""}
 <p>${f.active ? `<b>${p.steps.toLocaleString("en-US")} / ${p.stepGoal.toLocaleString("en-US")}</b> ${text("mastery steps", "个掌握步骤")} · ${p.unseen.toLocaleString("en-US")}${text(" unseen", " 个未学")}` : ""}${deck.length - f.active ? (f.active ? " · " : "") + (deck.length - f.active) + text(" set aside", " 个已跳过") : ""}</p>
 <details class="estimate-help"><summary>${t("How the dates are calculated")} ${icon("chevron-right")}</summary>
 <p>${text("Each word has five steps. Gold shows mastered words. Violet, blue, turquoise and green show steps one through four. Each correct scheduled answer adds one step up to five. A miss resets that word’s steps. Guesses and extra practice earn no steps. Words set aside are excluded.", "每个词分五步掌握。金色代表已掌握的词，紫色、蓝色、青色和绿色分别表示第一至第四步。按计划每答对一次前进一步，最多五步。答错会重置该词的进度。猜测与额外练习不增加步数，已跳过的词不计入总数。")}</p>
 ${
   report?.finish
     ? "<p>" +
       text(
         "The median of 80 simulations uses your past 28 days of activity, including days off, current due dates, difficulty and the chance of missed answers. The range covers the middle 80% of simulated finishes.",
         "80 次模拟的中位数根据最近最多 28 天的学习与休息、复习日期、难度和出错概率计算。区间表示中间的 80% 结果。",
       ) +
       "</p>"
     : `<p>${text("After three full days, Woord uses up to 14 completed days of study history, including days off. It projects your average new-word workload and how long reviews typically wait for a study day. Today’s work counts immediately and joins the average tomorrow.", "完成三天后，Woord 会根据最近最多 14 个完整日历日（含休息日）的新词学习量和学习间隔，估算新词进度与复习等待时间。今天的进度立即计入，明天再纳入平均值。")}</p>
 <p>${text("Without enough recent activity, the plan estimate assumes you meet each daily goal. Both estimates use current levels and due dates and assume successful future reviews.", "近期数据不足时，按每天完成目标估算。两种估算都考虑当前等级和复习日期，并假定今后复习都能答对。")}</p>`
 }
 <p>${text("Daily goals follow the word order in your lessons. A longer word is budgeted up to 1.5× the study time of a short word, so some days have fewer new words.", "每日目标按课程词序分配。长词预计最多需要短词的 1.5 倍学习时间，因此每天的词数可能不同。")}</p>
 <p>${text("A new word needs five successful scheduled answers. The four review gaps add up to 25 days. The daily goal adjusts to your remaining time, up to 60 new words per day. Missed days, guesses and incorrect answers can move the estimate.", "每个新词需按计划答对五次，四次复习间隔共 25 天。每日新词目标随剩余时间调整，上限为 60 个。缺勤、猜测和答错都会影响预计日期。")}</p></details>
 ${btn("goal", t("Change study intensity"), "primary")}`,
  );
}
const medal =
  '<svg class="medal" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="none" stroke="currentColor"/><circle cx="28" cy="28" r="22" fill="none" stroke="currentColor" stroke-width=".6"/><path d="M12 19Q20 18 28 24Q36 18 44 19V36Q35 35 28 41Q21 35 12 36ZM28 24V41M16 24L24 26M16 28L24 30M32 26L40 24M32 30L40 28" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
function tracker() {
  const recalled = milestone(state);
  const line = (label: string, track: typeof recalled.studied) =>
    `<div class="row"><h3>${label}</h3><b>${track.count} / ${track.next ?? track.last}</b></div><div class="track"><div style="width:${track.percent}%"></div></div>`;
  const remaining = recalled.next - recalled.count;
  return btn(
    "milestones",
    medal +
      `<div class="grow">${line(t("New words studied"), recalled.studied)}${line(t("Words recalled"), recalled)}
 <span>${recalled.next ? (zh ? "再回忆 " + remaining + " 个词即可达成下一里程碑" : remaining + " more word" + (remaining === 1 ? "" : "s") + " to your next recall milestone") : t("All 2,000 words recalled")}</span></div>`,
    "tracker",
  );
}
function badges() {
  const recalled = milestone(state);
  const grid = (label: string, track: typeof recalled.studied) =>
    `<h4>${label} · ${track.count} / 2,000</h4><div class="badges">${milestones.map((n) => '<div class="' + (n <= track.count ? "earned" : n === track.next ? "upnext" : "locked") + '">' + medal + "<b>" + n + "</b></div>").join("")}</div>`;
  popup(
    t("Word milestones"),
    `<p>${text("Your tulips grow as you study new words. Each word counts once when you first answer it, even if you miss. It also earns recall credit when you get it right on a first try without marking a guess.", "每学习一批新词，郁金香就会成长。第一次作答即计入已学，无论对错。首次尝试就答对且未标记猜测时，也会计入成功回忆。")}</p>
 <p><b>${recalled.recalls.toLocaleString()} ${text("successful recalls", "次成功回忆")}</b> ${text("including repeat practice. Immediate retries, matches and placement skips earn no credit.", "包含重复练习。即时重试、配对和测试跳过的单词不计入。")}</p>
 ${grid(t("New words studied"), recalled.studied)}${grid(t("Words recalled"), recalled)}`,
  );
}
let goalsOpen = false;
function home() {
  const p = plan();
  nextReviewTime = Math.min(...p.later.map((id) => state.words[id].due));
  const load = studyLoad();
  const last = state.history?.at(-1)?.[0];
  if (last && last + breakMs > Date.now())
    nextReviewTime = Math.min(nextReviewTime, last + breakMs);
  const list = daily(p, load.limit);
  const date = new Date().toLocaleDateString(locale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return html`${hero(date, p, list)}
    <div class="study-strip">
      <button data-a="fatigue" class="rhythm">
        ${fragment(rhythm(load.combined))}
      </button>
      <button
        data-a="expandGoals"
        aria-expanded=${String(goalsOpen)}
        aria-controls="study-goals"
      >
        ${text("Daily goals", "每日目标")}${glyph("chevron-right")}
      </button>
    </div>
    <div id="study-goals" class=${goalsOpen ? "expanded" : "compact"}>
      ${dailyTracks(p)}${forecastCard(state, p, report?.finish?.mid, !goalsOpen)}
    </div>
    ${practice()}
    <div class="learn-side">
      ${fragment(garden(p.studied, p.mastered))}
      <div class="record">${fragment(goal(p))}${fragment(tracker())}</div>
    </div>
    <div class="row lower">
      <h2>${t("Vocabulary")}</h2>
      <button data-a="p1" class="small">
        ${t("Word bank")} ${glyph("arrow-right")}
      </button>
    </div>
    ${fragment(stats())}`;
}
const mastered = (i: number) => rec(i)?.level >= 5;
// Known-word edits replace the array, including on restore.
let lastKnown: number[] | undefined;
let knownIds = new Set<number>();
function retired(i: number) {
  if (lastKnown !== state.known) {
    lastKnown = state.known;
    knownIds = new Set(lastKnown);
  }
  return knownIds.has(i);
}
const available = () => ids.filter((i) => !retired(i));
const bandIds = (b: number) => ids.slice(b * 100, b * 100 + 100);
const testable = (i: number) => !retired(i) && !mastered(i);
// The map separates unstudied words from attempts with no review credit.
function stage(i: number) {
  if (retired(i)) return 7;
  const word = rec(i);
  return word ? 1 + Math.min(5, word.level) : 0;
}
function stageLabels() {
  return [
    t("New"),
    text("Started", "已接触"),
    ...[1, 2, 3, 4].map((n) => (zh ? `第 ${n} 步` : `Step ${n}`)),
    t("Mastered"),
    t("Set aside"),
  ];
}
// Learn and Progress share the same 2,000-cell map. Compare the compact
// stage vector before rebuilding thousands of SVG path segments.
let atlas: { zh: boolean; stages: Uint8Array; markup: string } | undefined;
function stats() {
  const stages = Uint8Array.from(ids, stage);
  const previous = atlas;
  if (
    previous &&
    previous.zh === zh &&
    stages.every((level, i) => level === previous.stages[i])
  )
    return previous.markup;
  // One SVG path per stage within each block.
  const labels = stageLabels();
  const counts = labels.map(() => 0);
  const tiles = Array.from({ length: 20 }, (_, band) => {
    const paths = labels.map(() => "");
    for (let n = 0; n < 100; n++) {
      const group = stages[band * 100 + n];
      counts[group]++;
      paths[group] += `M${(n % 10) * 5} ${Math.floor(n / 10) * 5}h4v4h-4Z`;
    }
    const art = paths
      .map((d, k) => (d ? `<path class="c${k}" d="${d}"/>` : ""))
      .join("");
    return btn(
      "band" + band,
      `<svg aria-hidden="true" viewBox="0 0 49 49">${art}</svg>`,
      "tile",
      text("Words ", "单词 ") + (100 * band + 1) + "–" + (100 * band + 100),
    );
  }).join("");
  const total = counts[6],
    percent = +(total / 20).toFixed(2);
  const markup = `<section class="box atlas"><div class="row"><div><strong>${total.toLocaleString("en-US")} <small>/ 2,000</small></strong><div>${t("Words mastered")}</div></div><b style="--pct:${percent}%"><span>${percent}%</span></b></div>
 <div class="map">${tiles}</div>
 <div class="legend">${labels.map((l, k) => '<span><i class="c' + k + '"></i>' + l + " <b>" + counts[k] + "</b></span>").join("")}</div>
 <small>${t("Each square is one word, grouped by frequency. Tap a block to explore 100 words.")}</small></section>`;
  atlas = { zh, stages, markup };
  return markup;
}
function band(b: number) {
  const group = bandIds(b);
  const labels = stageLabels();
  popup(
    text("Words ", "单词 ") + (b * 100 + 1) + "–" + (b + 1) * 100,
    "<p>" +
      group.filter((i) => stage(i) === 6).length +
      text(" of 100 mastered</p>", " / 100 已掌握</p>") +
      (group.some(testable)
        ? btn("test" + b, t("Take vocabulary test") + " " + icon("arrow-right"))
        : "") +
      (group.some(retired)
        ? btn("restoreBand" + b, t("Return skipped words to lessons"))
        : "") +
      '<div class="details">' +
      group
        .map(
          (i) =>
            '<div class="entry"><i class="c' +
            stage(i) +
            '"></i><div class="grow">' +
            deck[i][0] +
            " · " +
            deck[i][1] +
            "<br><small>" +
            labels[stage(i)] +
            "</small></div>" +
            (retired(i) ? btn("undo" + i, t("Restore"), "small") : "") +
            "</div>",
        )
        .join("") +
      "</div>",
  );
}
function placement(b: number) {
  const pool = bandIds(b).filter(testable);
  if (!pool.length) return;
  const sample = shuffle(pool).slice(0, 10);
  modal.close();
  round = {
    mode: "Vocabulary test",
    badge: milestone(state),
    score: 0,
    attempts: 0,
    points: 0,
    firstTotal: sample.length,
    test: { pool, sample, correct: [], passed: [] },
    total: sample.length * 2,
    done: 0,

    queue: [
      ...sample.map((i) => ({ i })),
      ...shuffle(sample).map((i) => ({ i, spell: true })),
    ],
  };
  head.hidden = true;
  lockLesson(main);
  next();
}
function finishTest(r: NonNullable<Lesson["test"]>) {
  const missed = r.sample.filter((i) => !r.passed.includes(i));
  const canSkip = r.passed.length >= 9 && r.pool.length > r.sample.length;
  mount(
    fragment(`<section class="box panel finish">${target}<h2>${r.passed.length} ${text("of", "/")} ${r.sample.length} ${text("passed", "通过")}</h2><p>${text("Words you got right in both directions are now set aside. Restore them anytime in Word bank → Set aside.", "双向答对的单词已跳过，可随时在“词库 → 已跳过”中恢复。")}</p>
 ${missed.length ? text("<p>Keep learning · ", "<p>继续学习 · ") + missed.map((i) => deck[i][0]).join(", ") + "</p>" : ""}
 ${canSkip ? text("<p>Confident with the rest of this block? Skip the ", "<p>确定已熟悉其余单词？还可跳过 ") + (r.pool.length - r.sample.length) + text(" untested words too. Missed words stay in lessons.</p>", " 个未测试的词。错词将保留在课程中。</p>") + btn("skipBand", t("Skip remaining words"), "secondary") : ""}
 ${btn("exit", t("Done"), "primary")}</section>`),
    main,
  );
}
function setKnown(list: number[], known: boolean, persist = true) {
  const set = new Set(state.known || []);
  for (const i of list) known ? set.add(i) : set.delete(i);
  state.known = [...set];
  invalidateInsights();
  if (persist) save();
}
// Use one recent successful entry per word so a frequently practised
// short word cannot dominate the personal median. Keep the tasks separate.
function typingStats() {
  const rows = (["spelling", "gap", "dock"] as const)
    .map((mode, index) => {
      const times = Object.entries(state.activity ?? {}).flatMap(
        ([id, stats]) => {
          const timing = stats.entry?.[mode];
          return timing
            ? [{ first: timing.firstMs, pace: perLetter(timing, deck[+id][0]) }]
            : [];
        },
      );
      if (!times.length) return "";
      const median = (key: "first" | "pace") => {
        const sorted = times.map((t) => t[key]).sort((a, b) => a - b);
        return (
          (sorted[Math.floor((sorted.length - 1) / 2)] +
            sorted[Math.floor(sorted.length / 2)]) /
          2
        );
      };
      const label = [
        text("Typing", "拼写"),
        text("In context", "语境填空"),
        text("Letter tiles", "字母拼词"),
      ][index];
      return `<div class="row"><span>${label} (${times.length})</span><b>${(median("first") / 1000).toFixed(1)}${text(" s", " 秒")} · ${Math.round(median("pace"))}${text(" ms/letter", " 毫秒/字母")}</b></div>`;
    })
    .join("");
  return rows
    ? `<h4>${text("Typing pace", "拼写速度")}</h4>${rows}<small>${text("Median time to the first letter, then time per additional letter. Each word contributes its latest correct entry per task.", "先显示输入首字母所需时间的中位数，再显示后续每个字母的用时中位数。每项任务每个词只取最近一次有效的正确输入。")}</small>`
    : "";
}
function adaptive() {
  const n = state.model?.n || 0;
  const medians = selectionMedians(state);
  const seconds = (value?: number) =>
    value ? (value / 1000).toFixed(1) + text(" s", " 秒") : "—";
  return `<section class="box panel adaptive"><div class="row"><h3>${t("Smart review")}</h3><b>${n >= threshold ? t("Active") : t("Learning")}</b></div>
 <div class="response-times"><span>${text("Reading", "阅读")} <b>${seconds(medians.reading)}</b></span><span>${t("Listening")} <b>${seconds(medians.listening)}</b></span></div>
 <small>${text("Median choice time after five different words per mode. Slower correct answers move up the due list. Guesses don’t count.", "每种模式答对五个不同的词后显示选择用时中位数。答对但用时较长的词会优先复习。猜测不计入。")}</small>
 ${typingStats()}
 <p>${n >= threshold ? text("Your model prioritizes likely misses among due words. Very overdue words still get a turn.", "智能复习优先安排到期且容易忘记的词，也会安排过期较久的词。") : text("Review previously studied words at least 10 minutes later to personalize your review order.", "学习后至少间隔十分钟再复习，帮助系统为你调整复习顺序。")}</p>
 ${n < threshold ? meter(n / threshold) : ""}<small>${n.toLocaleString("en-US")}${n < threshold ? " / " + threshold : ""} ${text("spaced answers · Trained on this device", "次间隔答题 · 本机训练")}</small></section>`;
}
function retention() {
  const checks = Object.values(state.words).filter((w) => w.check30);
  const passed = checks.filter((w) => w.check30!.passed).length;
  return `<section class="box panel retention"><h3>${t("30-day recall")}</h3>
 <p><strong>${checks.length ? Math.round((passed / checks.length) * 100) + "%" : "—"}</strong> · ${passed} ${text("of", "/")} ${checks.length} ${text("words passed", "个词通过")}</p>
 ${meter(passed / (checks.length || 1))}
 <p>${text("After mastery, type the Dutch word on a due review at least 30 days after your last recorded attempt. Only the latest qualifying result for each word counts. Guesses don’t pass.", "掌握后，间隔至少 30 天，在到期复习时拼写荷兰语单词。每个词仅计最近一次符合条件的成绩，猜测不算通过。")}</p>
 ${checks.length ? btn("checks", t("See checked words") + " " + icon("arrow-right"), "small") : ""}</section>`;
}
function exposure(i: number, kind: "intro" | "flip" | "lookup" | "replay") {
  const record = activity(state, i);
  record[kind] = (record[kind] ?? 0) + 1;
  save(i);
}
function progress() {
  const score = totals(state);
  const p = plan();
  const all = Object.values(state.words),
    total = all.reduce((a, r) => a + r.count, 0);
  return html`<h2>${t("Progress")}</h2>
    ${forecastCard(state, p, report?.finish?.mid)}${insights(report, failed, horizon, block, selectMemory)}${statsCard(state)}${fragment(garden(p.studied, p.mastered))}${fragment(tracker())}${fragment(goal(p))}${fragment(stats())}${fragment(retention())}${fragment(adaptive())}
    <section class="box panel">
      <h3>${t("Learning history")}</h3>
      ${[
        [t("Day streak"), streak()],
        [t("Days active"), Object.keys(state.days).length],
        [t("Answers"), score.attempts],
        [
          text("Practice score", "练习得分"),
          score.correct + " / " + score.attempts,
        ],
        [text("Guesses", "猜测"), score.guesses],
        [text("Word views", "单词浏览"), score.exposures],
        [text("Listening replays", "听力重播"), score.replays],
        [
          t("First try accuracy"),
          total
            ? Math.round(
                (all.reduce((a, r) => a + r.right - (r.guessedRight ?? 0), 0) *
                  100) /
                  total,
              ) + "%"
            : "—",
        ],
        [t("Due now"), ids.filter(due).length],
      ].map(([t, n]) => html`<p class="row">${t}<b>${n}</b></p>`)}<small
        >${text("Mastered words have passed five spaced reviews including the first\n        successful recall. You’ll keep seeing them at longer intervals.", "按计划答对五次（含首次成功回忆）即算掌握。之后仍会复习，间隔更长。")}</small
      >
    </section>
    <button data-a="info" class="small">
      ${t("Research & method")} ${glyph("info")}
    </button>`;
}
const hear = (i: number) =>
  btn("hear" + i, icon("volume-2"), "sound", t("Hear Dutch"));
let limit = 60;
const filtered = () => filterWords(state, filter, q);
function results() {
  mount(rows(state, filtered(), limit, filter), main.querySelector("article")!);
}
function search(value: string) {
  q = value;
  limit = 60;
  results();
}
let renderedDay: string;
let nextReviewTime = Infinity;
function render(animateFilter = false) {
  renderedDay = day();
  if (starting) {
    head.hidden = true;
    main.className = "welcome";
    mount(welcome(restore, storyPage, storyChoice), main);
    return;
  }
  mount(navigation(page, streak()), head);
  renderPage(main, page, animateFilter);
}
// Reuse expensive deck summaries across quick tab switches. Never reuse
// across a save, language change, calendar rollover or newly due review.
// Keep search and filters live since they change on every keystroke.
const tabViews = new Map<
  number,
  {
    value: ReturnType<typeof home>;
    expires: number;
    language: boolean;
    date: string;
  }
>();
function dashboard(index: number) {
  const now = Date.now(),
    date = day(),
    cached = tabViews.get(index);
  if (
    cached &&
    cached.language === zh &&
    cached.date === date &&
    now < cached.expires
  )
    return cached.value;
  let expires = now + 15000;
  for (const id of ids) {
    const due = state.words[id]?.due;
    if (due > now && due < expires) expires = due;
  }
  const value = index === 0 ? home() : progress();
  tabViews.set(index, { value, expires, language: zh, date });
  return value;
}
function renderPage(target: HTMLElement, index: number, animateFilter = false) {
  requestInsights(index);
  target.dataset.tab = String(index);
  mount(index === 1 ? bank(filter, q, search) : dashboard(index), target);
  if (index === 1) {
    const chips = target.querySelector<HTMLElement>(".filters")!;
    const chip = chips.querySelector<HTMLElement>(".active")!;
    // Opening the default filter needs no layout read before rendering rows.
    chips.scrollTo({
      left: filter
        ? chip.offsetLeft - chips.clientWidth / 2 + chip.offsetWidth / 2
        : 0,
      behavior:
        animateFilter &&
        matchMedia("(prefers-reduced-motion:no-preference)").matches
          ? "smooth"
          : "instant",
    });
    mount(
      rows(state, filtered(), limit, filter),
      target.querySelector("article")!,
    );
  }
}
const navigate = tabNavigation(
  () => (starting || round || game || modal.open ? -1 : page),
  renderPage,
  (target, index) => {
    page = index;
    main = target;
    // A worker can finish while the destination is still under the finger.
    if (index !== 1 && !tabViews.has(index)) renderPage(target, index);
    renderedDay = day();
    mount(navigation(page, streak()), head);
  },
);
const shuffle = <T>(a: T[]) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// Matching earns practice points without scheduling a new card.
const senses = (i: number) =>
  deck[i][1].split(" / ").map((s) => s.replace(/(?: \(.+\)|（.+）)$/, ""));
function quickMatch() {
  const pool = order.filter((i) => !retired(i));
  const selected: number[] = [],
    used = new Set();
  const preferred = pool.filter((i) => rec(i) || star(i));
  for (const i of [
    ...shuffle(preferred),
    ...shuffle(pool.slice(0, 20)),
    ...pool,
  ]) {
    const meanings = senses(i);
    if (meanings.some((m) => used.has(m))) continue;
    selected.push(i);
    meanings.forEach((m) => used.add(m));
    if (selected.length === 4) break;
  }
  if (selected.length < 2)
    return toast(t("Restore more words in the word bank to play."));
  const right = shuffle(selected);
  if (right.every((i, k) => i === selected[k])) right.push(right.shift()!);
  const column = (list: number[], side: string) =>
    list
      .map((i) => btn(side + i, deck[i][side === "nl" ? 0 : 1], "pair"))
      .join("");
  game = { pairs: 0, misses: 0, total: selected.length };
  head.hidden = true;
  lockLesson(main, true);
  mount(
    fragment(`<div class="row">${btn("exit", icon("x"), "", t("End game"))}${meter(0)}<b id="score">0 / ${selected.length}</b></div>
 <h2>${t("Quick match")}</h2><p>${t("Pair each Dutch word with its meaning.")}</p>
 <div class="board"><section lang="nl">${column(selected, "nl")}</section><section>${column(right, "en")}</section></div>
 <p class="verdict" aria-live="polite">${t("Pick a card to start.")}</p><div id="again"></div>`),
    main,
  );
  document
    .querySelectorAll(".pair")
    .forEach((b) => b.setAttribute("aria-pressed", "false"));
}
function pickPair(b: HTMLButtonElement) {
  const r = game!,
    first = r.pick;
  const say = (text: string) => ($(".verdict").textContent = text);
  for (const el of document.querySelectorAll(".pair.wrong"))
    el.classList.remove("wrong");
  if (first) first.setAttribute("aria-pressed", "false");
  r.pick = null;
  if (first === b) return say(t("Pick a card to start."));
  const side = b.dataset.a!.slice(0, 2);
  if (!first || first.dataset.a!.startsWith(side)) {
    r.pick = b;
    b.setAttribute("aria-pressed", "true");
    return say(
      side === "nl"
        ? t("Find the English meaning.")
        : t("Find the Dutch word."),
    );
  }
  const i = +b.dataset.a!.slice(2);
  const source = +first.dataset.a!.slice(2);
  practiceAttempt(state, source, "match", source === i)(false);
  save(source);
  if (source !== i) {
    effect("incorrect");
    r.misses++;
    for (const el of [first, b]) el.classList.add("wrong");
    return say(t("Give that pair another try."));
  }
  for (const el of [first, b]) {
    el.disabled = true;
    el.classList.add("matched");
  }
  r.pairs++;
  effect(r.pairs === r.total ? "complete" : "correct");
  $(".meter div").style.width = (r.pairs / r.total) * 100 + "%";
  $("#score").textContent = r.pairs + " / " + r.total;
  say("Goed zo! " + deck[i][0] + " · " + deck[i][1]);
  if (r.pairs === r.total) {
    say(
      r.misses
        ? t("Lekker bezig! You found every pair.")
        : t("Perfect round! Every pair on the first try."),
    );
    $("#again").innerHTML =
      btn("match", t("Play again") + " " + icon("rotate-ccw"), "primary") +
      btn("exit", t("Back to lessons"), "small");
  }
}

function speak(i: number) {
  play(i, deck[i][0], toast, state.deviceVoice);
}
preload(0);
function uniqueCues() {
  const cues = deck.map(([word, meaning]) =>
    [meaning, word[0], word.length].join("|"),
  );
  const counts = new Map<string, number>();
  for (const cue of cues) counts.set(cue, (counts.get(cue) ?? 0) + 1);
  return new Set(ids.filter((i) => counts.get(cues[i]) === 1));
}
let uniqueCue = uniqueCues();
function skillPractice(skill: "context" | "listening", band?: Band) {
  // Quick practice reviews studied words. Explicit band checks can sample new ones.
  const pool = (band ? sets[band] : bands.flatMap((b) => sets[b])).filter(
    (i) => !retired(i) && (band !== undefined || rec(i)?.count > 0),
  );
  if (!pool.length && !band)
    return toast(
      t("Study words in a daily lesson to unlock sentence practice."),
    );
  if (!pool.length)
    return toast(
      t("These words are set aside. Restore them in Word bank to practice."),
    );
  const rank = (i: number) =>
    rec(i)?.[skill] === undefined ? 0 : rec(i)[skill] ? 2 : 1;
  const list = shuffle(pool)
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, 10);
  start(skill === "context" ? "In context" : "Listening", list);
}
// Snapshot the remaining work once per lesson. Answering a choice must
// never require scanning the entire course to check for a celebration.
function dailyTargets(date: string) {
  const p = plan();
  return { date, fresh: p.fresh, reviews: new Set([...p.reviews, ...p.later]) };
}
function celebrateGoal(kind: "fresh" | "reviews", complete: boolean) {
  document.querySelector(".goal-award")?.remove();
  const badge = document.createElement("div");
  badge.className = "goal-award";
  badge.dataset.goal = kind;
  badge.dataset.complete = String(complete);
  badge.setAttribute("aria-live", "polite");
  const label =
    kind === "fresh"
      ? text("New words complete", "新词目标达成")
      : text("Reviews complete", "复习目标达成");
  badge.innerHTML =
    medal +
    "<div>" +
    label +
    (complete ? "<small>" + t("Daily goal reached") + "</small>" : "") +
    "</div>" +
    Array.from(
      { length: complete ? 18 : 10 },
      (_, i) =>
        `<i style="--angle:${i * (complete ? 20 : 36)}deg;--reach:${52 + (i % 4) * 13}px"></i>`,
    ).join("");
  document.body.append(badge);
  window.setTimeout(() => badge.remove(), 2200);
}
function start(mode: string, list: number[]) {
  if (!list.length) list = shuffle(available()).slice(0, 10);
  if (!list.length)
    return toast(t("All words set aside. Restore some in the word bank."));
  navigator.storage?.persist?.().catch(() => {});
  goalsOpen = false;
  tabViews.delete(0);
  const initialLoad = mode === "Daily lesson" ? studyLoad().combined.level : 0;
  lessonAnswers = 0;
  const goals = dailyTargets(day());
  round = {
    badge: milestone(state),
    mode,
    initialLoad,
    goals,
    total: list.length,
    score: 0,
    attempts: 0,
    points: 0,
    firstTotal: list.length,
    queue: [],
    done: 0,
  };
  const extra = mode === "Daily lesson" && !goals.fresh && !goals.reviews.size;
  const previous = new Map<number, string>();
  if (extra) {
    for (const [, id, format] of state.history ?? []) previous.set(id, format);
  }
  for (let j = 0; j < list.length;) {
    const group = list.slice(j, j + 4);
    if (mode === "Daily lesson" && rec(group[0])) {
      const split = group.findIndex((i) => !rec(i));
      if (split > 0) group.splice(split);
    }
    j += group.length;
    if (mode === "Daily lesson")
      round.queue.push(
        ...group.filter((i) => !rec(i)).map((i) => ({ i, intro: true })),
      );
    round.queue.push(
      ...shuffle(group).map((i) => ({
        i,
        // Alternate production with recognition. Keep the same task on retries.
        spell:
          mode === "In context" ||
          (mode === "Daily lesson" &&
            (extra && rec(i) && previous.has(i)
              ? previous.get(i) === "read"
              : [1, 3, 5, 6, 7].includes(rec(i)?.level) || rec(i)?.unsure) &&
            (!!gaps[i] || uniqueCue.has(i))),
      })),
    );
  }
  // In very small pools even a shuffled group could start on the last card.
  if (
    extra &&
    round.queue.length > 1 &&
    round.queue[0].i === state.history?.at(-1)?.[1]
  ) {
    const other = round.queue.findIndex((q) => q.i !== round!.queue[0].i);
    if (other > 0)
      [round.queue[0], round.queue[other]] = [
        round.queue[other],
        round.queue[0],
      ];
  }
  // Separate new-word repetitions from the guided first pass.
  const repeats = shuffle(
    round.queue
      .filter((item) => item.intro)
      .map(({ i }) => ({ i, repeat: true })),
  );
  if (repeats.length > 1 && repeats[0].i === round.queue.at(-1)?.i)
    repeats.reverse();
  // Vary the practice pass without replacing scheduled recall or adding turns.
  round.queue.push(
    ...repeats.map((item, index) => {
      const format = index % 3;
      if (format === 0 && autoplay.enabled) return { ...item, canal: true };
      if (format === 1 && deck[item.i][0].length > 1)
        return { ...item, tiles: true };
      return item;
    }),
  );
  round.total += repeats.length;
  head.hidden = true;
  lockLesson(main);
  next();
}
function example(i: number) {
  const word = deck[i][0],
    sentence = examples[i],
    hint = traps[word] || links[word];
  return (
    (sentence
      ? '<p lang="nl">' +
        sentence[0] +
        '<br><small lang="' +
        locale() +
        '">' +
        sentence[1] +
        "</small></p>"
      : "") +
    (hint
      ? '<p class="note"><b>' +
        (traps[word] ? t("False friend") : t("English link")) +
        "</b> · " +
        hint +
        "</p>"
      : "")
  );
}
function choices(i: number) {
  const options = [i],
    meanings = new Set(senses(i));
  // Partial Fisher-Yates usually needs only three draws from the deck.
  const pool = ids.slice();
  while (pool.length && options.length < 4) {
    const j = Math.floor(Math.random() * pool.length),
      k = pool[j];
    pool[j] = pool[pool.length - 1];
    pool.pop();
    const glosses = senses(k);
    if (glosses.some((s) => meanings.has(s))) continue;
    options.push(k);
    glosses.forEach((s) => meanings.add(s));
  }
  return shuffle(options);
}
// Warm only the next item, after paint. A rapid Next or an abandoned
// round skips the work. Never start playback, focus or grading in advance.
function prepareNext(r: Lesson) {
  const current = r.item!;
  const nextItem = r.queue[0];
  requestAnimationFrame(() =>
    setTimeout(() => {
      if (round !== r || r.item !== current || document.hidden) return;
      warmCues();
      if (!current.intro && !r.lock)
        prepareFeedback(r, current, state.drawings?.[current.i]);
      if (!nextItem || r.queue[0] !== nextItem) return;
      const { i } = nextItem;
      if (!state.deviceVoice && (autoplay.enabled || r.mode === "Listening"))
        preload(i);
      prepareControls(r, nextItem, () => choices(i));
    }, 0),
  );
}
function next() {
  stop();
  const r = round!;
  r.regrade = undefined;
  r.misclick = undefined;
  r.hard = false;
  r.shownAt = undefined;
  r.item = r.queue.shift();
  if (!r.item) {
    effect("complete");
    if (r.test) return finishTest(r.test);
    const earned = milestone(state);
    const awards = [];
    if (earned.studied.last > r.badge.studied.last)
      awards.push(earned.studied.last + text(" words studied", " 个已学词"));
    if (earned.last > r.badge.last)
      awards.push(earned.last + text(" words recalled", " 个已回忆词"));
    const remaining = plan();
    const load = studyLoad();
    const advice =
      load.combined.level === 2
        ? text("Good work. Take a 10-minute break.", "做得好，休息 10 分钟吧。")
        : load.combined.level === 1
          ? text("Keep the next round short.", "下一轮少学几个词吧。")
          : "";
    const followup =
      r.mode === "Daily lesson" && remaining.pending > 0
        ? btn(
            "daily",
            (remaining.reviewsLeft
              ? text("Review now", "开始复习")
              : t("Continue")) +
              " · " +
              daily(remaining, load.limit).length +
              text(" words", " 个词") +
              icon("arrow-right"),
            "primary",
          )
        : "";
    mount(
      fragment(
        `<section class="box panel finish">${awards.length ? '<div class="celebrate">' + medal + "</div><h2>" + awards.join("<br>") + "</h2>" : target + "<h2>Goed gedaan!</h2>"}<p>${r.score} ${text("of", "/")} ${r.firstTotal} ${text("correct on the first try", "首次答对")}<br><b>${text("Practice score", "练习得分")} · ${r.points} / ${r.attempts}</b></p>${advice ? btn("fatigue", energy(load.combined) + advice, "load-advice") : tracker()}${followup}${btn("exit", followup ? t("Finish for now") : t("Done"), followup ? "small" : "primary")}<div>${btn("shareFile", icon("download") + " " + t("Save a backup"), "small")}</div></section>`,
      ),
      main,
    );

    return;
  }
  const load = studyLoad();
  if (r.mode === "Daily lesson" && r.item.spell && !r.item.retry) {
    // Re-evaluate only between prompts. Prefer moving a nearby recognition
    // question forward, keeping the planned typing task in the same round.
    const level = Math.max(r.initialLoad ?? 0, load.combined.level);
    if (needsChoice(state.history ?? [], level)) {
      const index = r.queue.findIndex(
        (q) => !q.spell && !q.retry && !q.intro && !q.repeat && !!rec(q.i),
      );
      if (index >= 0) {
        const [lighter] = r.queue.splice(index, 1);
        r.queue.unshift(r.item);
        r.item = lighter;
      } else if (level > 0) {
        const w = rec(r.item.i);
        // Keep long-delay retention checks and the last pre-mastery
        // production opportunity for words never successfully produced.
        const protectedCheck =
          w &&
          ((w.level >= 5 &&
            w.last !== undefined &&
            Date.now() - w.last >= 30 * 86400000) ||
            (w.level === 3 && !w.typing && !w.context));
        // A new identity bypasses the old pre-rendered spelling controls.
        if (!protectedCheck) r.item = { ...r.item, spell: false };
      }
    }
  }
  const { i } = r.item;
  r.promptAt = document.hidden ? undefined : performance.now();
  r.lock = false;
  r.guess = false;
  mount(
    question(
      r,
      r.item,
      star(i),
      () => choices(i),
      state.drawings?.[i],
      r.test ? undefined : energy(load.combined),
    ),
    main,
  );
  if (r.item.intro) exposure(i, "intro");
  if (!state.deviceVoice) preload(i);

  const input = main.querySelector("input");
  r.entryMs = undefined;
  r.clock =
    (input || r.item.tiles) && r.promptAt !== undefined
      ? entryClock(r.promptAt)
      : undefined;
  if (input && r.clock) input.addEventListener("input", r.clock.mark);
  if (r.item.tiles)
    bindTiles(main, deck[i][0], answer, shuffle, () => r.clock?.mark());
  if (input) bindAnswer(input, deck[i][0], answer);
  if (
    !r.test &&
    !r.item.retry &&
    main.querySelector("[data-a^=answer]") &&
    !document.hidden
  )
    r.shownAt = performance.now();
  // Audio-first questions and device speech still start on the gesture.
  if (r.mode === "Listening" || r.item.canal) speak(i);
  else if (autoplay.enabled && !input && !r.item.tiles) {
    if (state.deviceVoice) speak(i);
    else
      afterPrompt(() => {
        if (!r.lock) speak(i);
      });
  }
  prepareNext(r);
}
function interruptTiming() {
  if (round) {
    round.shownAt = undefined;
    round.clock = undefined;
  }
}
// Touch-down acknowledges the press. Only a click commits an answer, so a
// cancelled gesture never scores. Keep the visual independent of correctness.
let pressedChoice: HTMLButtonElement | undefined;

function releaseChoice() {
  pressedChoice?.classList.remove("pressing");
  pressedChoice = undefined;
}
document.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  const button = (e.target as Element).closest<HTMLButtonElement>(
    ".lesson .opts button:enabled",
  );
  if (!button) return;
  pressedChoice = button;
  button.classList.add("pressing");
});
for (const type of ["pointerup", "pointercancel"] as const) {
  window.addEventListener(type, (e) => {
    if (e.isPrimary) releaseChoice();
  });
}

// Grade on click. Only the atomic storage write waits for a paint. Flush
// before another action or suspension, even if animation frames are paused.
let pendingSave: (() => void) | undefined;
function flushAnswer() {
  pendingSave?.();
}
function saveAfterResult(i: number, today?: string) {
  flushAnswer();
  const write = () => {
    if (pendingSave !== write) return;
    pendingSave = undefined;
    clearTimeout(fallback);
    save(i, today);
  };
  pendingSave = write;
  const fallback = setTimeout(write, 80);
  requestAnimationFrame(() => {
    if (pendingSave === write) setTimeout(write, 0);
  });
}
window.addEventListener("pagehide", flushAnswer);
function pauseTiming() {
  releaseChoice();
  flushAnswer();
  interruptTiming();
  if (round) round.promptAt = undefined;
}
document.addEventListener("visibilitychange", pauseTiming);
window.addEventListener("blur", pauseTiming);
function answer(ok: boolean) {
  const at = performance.now();
  const r = round!;
  if (r.lock) return;
  r.lock = true;
  if (!r.item) return;
  const { i, retry } = r.item;
  const revealWord =
    autoplay.enabled &&
    (!!r.item.tiles || !!main.querySelector("#actions input"));

  const item = r.item;
  const today = day();
  const restore = beforeAnswer(state, r, item, today);
  const previousAnswers = lessonAnswers;
  if (!r.test && !retry && !item.repeat) lessonAnswers++;
  r.misclick = () => {
    restore();
    lessonAnswers = previousAnswers;
    r.goals = dailyTargets(day());
    document.querySelector(".goal-award")?.remove();
    invalidateInsights();
    save(i, today);
    next();
  };
  const elapsed = r.shownAt === undefined ? 0 : Math.round(at - r.shownAt);
  const ms = elapsed >= 200 && elapsed <= 30000 ? elapsed : undefined;
  $(".guess")?.remove();
  let answeredDay: string | undefined;
  let grade: (guessed: boolean) => boolean = () => false;
  if (r.test) {
    const test = r.test;
    grade = (guessed) => {
      if (ok) {
        const accepted = !guessed;
        if (!item.spell) {
          test.correct = test.correct.filter((id) => id !== i);
          if (accepted) test.correct.push(i);
        } else if (test.correct.includes(i)) {
          test.passed = test.passed.filter((id) => id !== i);
          if (accepted) test.passed.push(i);
          setKnown([i], accepted, false);
        }
      }
      return false;
    };
    r.done++;
    $(".unsure")?.remove();
  } else if (!retry && !item.repeat) {
    const now = Date.now();
    state.plan ??= { months: defaultMonths, start: now };
    const skill =
      r.mode === "Listening"
        ? "listening"
        : item.spell && gaps[i]
          ? "context"
          : r.mode === "Typing" || item.spell
            ? "typing"
            : undefined;
    // Exclude interrupted prompts and idle time from speed analysis.
    const durationMs =
      r.promptAt === undefined ? 0 : Math.round(at - r.promptAt);
    const record = observation(
      state,
      i,
      skill === "listening"
        ? "listen"
        : skill === "typing"
          ? "type"
          : skill === "context"
            ? "context"
            : r.mode === "Flashcards"
              ? "flash"
              : "read",
      now,
      ms ?? 0,
      durationMs <= 90000 ? durationMs : 0,
    );
    if (r.goals?.date !== today) r.goals = dailyTargets(today);
    const goals = r.goals;
    const apply = gradeableAttempt(
      state,
      i,
      deck[i][0],
      today,
      now,
      ok,
      skill,
      ms,
      r.mode === "Daily lesson" && goals.reviews.has(i),
    );
    const score = r.score;
    answeredDay = today;
    const reached =
      !state.words[i] && goals.fresh > 0 && --goals.fresh === 0
        ? "fresh"
        : goals.reviews.delete(i) && !goals.reviews.size
          ? "reviews"
          : undefined;
    if (reached) {
      requestAnimationFrame(() => {
        if (round === r && r.item === item && !document.hidden)
          celebrateGoal(reached, !goals.fresh && !goals.reviews.size);
      });
    }
    const answered = (state.days[today] ??= []);
    if (!answered.includes(i)) answered.push(i);
    grade = (guessed) => {
      const delayed = apply(guessed, r.hard);
      record(ok && !guessed);
      invalidateInsights();
      r.score = score + Number(ok && !guessed);
      return delayed;
    };
  }
  const kind = r.test
    ? "placement"
    : retry
      ? "retry"
      : item.repeat
        ? "repeat"
        : undefined;
  const practice = kind ? practiceAttempt(state, i, kind, ok) : undefined;
  const points = r.points;
  const previous = state.activity?.[i];
  const deduction = previous?.quartersOff;
  const entries = previous?.entry;
  const time = ok ? r.clock?.read() : undefined;
  const mode = item.tiles ? "dock" : item.spell && gaps[i] ? "gap" : "spelling";
  if (time && perLetter(time, deck[i][0]) >= 30)
    r.entryMs = time.firstMs + time.spanMs;
  r.attempts++;
  if (!r.test) {
    if (!ok && !retry) {
      let at = Math.min(3, r.queue.length);
      while (
        at < r.queue.length &&
        (r.queue[at - 1]?.i === i || r.queue[at]?.i === i)
      )
        at++;
      r.queue.splice(at, 0, { ...item, retry: true });
    } else r.done++;
  }
  $(".lesson .meter div").style.transform = "scaleX(" + r.done / r.total + ")";
  $(".lesson > .row > b").textContent = r.done + " / " + r.total;
  document.querySelectorAll<HTMLButtonElement>(".opts button").forEach((b) => {
    b.disabled = true;
    if (b.dataset.a === "answer" + i) b.classList.add("correct");
  });
  const choices = !!$(".opts");
  if (!choices) $("#actions").innerHTML = "";
  const updateResult = (deferSave = false) => {
    const delayed = grade(!!r.guess);
    practice?.(!!r.guess);
    const typed = r.mode === "Typing" || !!item.spell;
    r.points = points + (!ok || r.guess ? 0 : r.hard ? unsureCredit(typed) : 1);
    // Confidence changes replace the contribution of this attempt.
    if (r.hard || state.activity?.[i]?.quartersOff !== deduction) {
      const stats = activity(state, i);
      if (r.hard) stats.quartersOff = (deduction ?? 0) + (typed ? 1 : 2);
      else if (deduction === undefined) delete stats.quartersOff;
      else stats.quartersOff = deduction;
    }
    if (r.entryMs && time && !r.test && !retry) {
      const stats = activity(state, i);
      if (!r.guess) stats.entry = { ...entries, [mode]: time };
      else stats.entry = entries;
    }
    if (deferSave) saveAfterResult(i, answeredDay);
    else save(i, answeredDay);
    showFeedback(r, item, ok, delayed, ms ?? r.entryMs, state.drawings?.[i]);
  };
  r.regrade = updateResult;
  updateResult(choices);
  answerCue(ok, revealWord ? () => speak(i) : undefined);
}
draggableSheet(modal);
modal.addEventListener("click", (e) => {
  if (e.target !== modal) return;
  const r = modal.getBoundingClientRect();
  if (
    e.clientY < r.top ||
    e.clientY > r.bottom ||
    e.clientX < r.left ||
    e.clientX > r.right
  )
    modal.close();
});
function popup(title: string, s: string) {
  changeSheet(modal, () => {
    modal.setAttribute("aria-label", title);
    mount(
      html`<div class="row sheet-title">
          <h3 tabindex="-1" autofocus>${title}</h3>
          <button data-a="close" aria-label=${t("Close")}>${glyph("x")}</button>
        </div>
        <div class="sheet-body">${fragment(s)}</div>`,
      modal,
    );
    if (!modal.open) modal.showModal();
    modal.querySelector(".sheet-body")!.scrollTop = 0;
    modal.querySelector("h3")!.focus({ preventScroll: true });
  });
}
let installPrompt: InstallPrompt | null = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  toast(t("Woord installed"));
});
const native = import.meta.env.MODE === "native";
const installed = () =>
  native ||
  window.matchMedia("(display-mode: standalone)").matches ||
  navigator.standalone;
async function install() {
  if (installed())
    return popup(
      t("Woord is installed"),
      "<p>" +
        text(
          "Open Woord online once to cache lessons and pronunciation for offline study.",
          "联网打开一次 Woord，即可缓存课程和发音，供离线学习。",
        ) +
        "</p>",
    );
  if (installPrompt) {
    const prompt = installPrompt;
    installPrompt = null;
    try {
      await prompt.prompt();
      await prompt.userChoice;
      return;
    } catch {}
  }
  popup(
    t("Install Woord"),
    `<h4>Android</h4><p>${text("Open Woord in Chrome. Tap ⋮ → Add to Home screen → Install. On some phones choose Install app directly from the menu.", "在 Chrome 打开 Woord，点按 ⋮ → 添加到主屏幕 → 安装。部分设备可直接选择安装应用。")}</p>
 <h4>${text("iPhone or iPad", "iPhone 或 iPad")}</h4><p>${text("In Safari, tap Share → Add to Home Screen. Enable Open as Web App if shown, then tap Add.", "在 Safari 中点按分享 → 添加到主屏幕。如有“作为网页 App 打开”选项，请启用后点按添加。")}</p>
 <p>${text("Save your progress to a file before switching browsers or reinstalling. The Home Screen app may have separate storage. Open it online once to download lessons and audio.", "切换浏览器或重新安装前请备份。主屏幕应用可能使用独立存储。请先联网打开一次，下载课程和录音。")}</p>`,
  );
}
function soundSwitch(
  action: "effects" | "autoplay",
  label: string,
  enabled: boolean,
) {
  return `<button data-a="${action}" role="switch" aria-checked="${enabled}">${icon(action === "effects" ? "bell" : "volume-2")}<span>${label}</span><i class="effect-toggle" aria-hidden="true"></i></button>`;
}
function settings() {
  const item = (
    action: string,
    label: string,
    symbol: Parameters<typeof icon>[0],
    value = "",
  ) =>
    btn(
      action,
      icon(symbol) +
        "<span>" +
        label +
        "</span>" +
        (value ? "<small>" + value + "</small>" : "") +
        ([
          "language",
          "appearance",
          "goal",
          "voice",
          "recovery",
          "backupHelp",
          "info",
        ].includes(action)
          ? icon("chevron-right")
          : ""),
    );
  popup(
    t("Settings"),
    '<section class="settings-group">' +
      item(
        "language",
        text("Language", "语言"),
        "languages",
        text("English", "简体中文"),
      ) +
      item(
        "appearance",
        t("Appearance"),
        "moon",
        t(window.woordTheme.preference),
      ) +
      item("goal", t("Study intensity"), "target", duration(plan().months)) +
      item(
        "voice",
        t("Pronunciation"),
        "volume-2",
        state.deviceVoice && deviceVoice() ? t("Device") : t("Offline"),
      ) +
      soundSwitch(
        "effects",
        text("Sound effects", "练习音效"),
        effects.enabled,
      ) +
      (native ? "" : item("update", t("Update app"), "rotate-ccw")) +
      "</section><h4>" +
      t("Backup & restore") +
      '</h4><section class="settings-group">' +
      item("shareFile", t("Save a backup"), "download") +
      item("import", t("Restore a backup"), "upload") +
      item("recovery", t("Find missing progress"), "search") +
      item("backupHelp", t("How backups work"), "info") +
      '<input hidden type=file accept=".json,application/json">' +
      "</section><h4>" +
      t("About Woord") +
      '</h4><section class="settings-group">' +
      (installed() ? "" : item("install", t("Install Woord"), "smartphone")) +
      item("info", t("Research & method"), "book-open") +
      "</section>",
  );
  modal.querySelector("input")!.onchange = restore;
}
function fileError(message: string) {
  popup(
    t("Backup & restore"),
    "<p>" + message + "</p>" + btn("close", t("OK"), "primary"),
  );
}
async function saveBackup() {
  let file;
  try {
    const time = new Date().toISOString().replaceAll(":", "-").slice(0, 19);
    file = new File(
      [makeBackup(state, deck.length, deck)],
      "woord-dutch-" + time + "Z.json",
      { type: "application/json" },
    );
  } catch {
    return fileError(t("Could not export Dutch progress."));
  }
  if (window.showSaveFilePicker) {
    let handle;
    try {
      handle = await window.showSaveFilePicker({
        id: "woord-progress",
        suggestedName: file.name,
        types: [
          {
            description: "Woord JSON backup",
            accept: { "application/json": [".json"] },
          },
        ],
      });
      const output = await handle.createWritable();
      try {
        await output.write(file);
        await output.close();
      } catch (error) {
        await output.abort().catch(() => {});
        throw error;
      }
      toast(t("Backup saved"));
      return;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      if (handle)
        return fileError(
          t(
            "Could not save this file. Try saving your backup in another folder.",
          ),
        );
    }
  }
  if (navigator.share) {
    try {
      const payload = { files: [file] };
      if (navigator.canShare?.(payload)) {
        await navigator.share(payload);
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
  }
  const link = document.createElement("a");
  link.download = file.name;
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
async function restore(e: Event) {
  if (!(e.target instanceof HTMLInputElement) || !e.target.files) return;
  let data;
  try {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    data = parseBackup(await file.text(), deck.length);
  } catch {
    return fileError(t("Invalid Woord backup. Progress has not been changed."));
  }
  restoreData(data);
}
function restoreData(data: Progress) {
  popup(
    t("Restore progress?"),
    (zh
      ? `<p>文件中有 <b>${Object.keys(data.words).length} 个已学词</b>，另有 ${data.known?.length || 0} 个已跳过。恢复将替换本机当前的学习记录。</p>`
      : `<p>This file contains <b>${Object.keys(data.words).length} words studied</b> and ${data.known?.length || 0} set aside. Restoring replaces the current learning record on this device.</p>`) +
      btn("restoreNow", t("Replace progress"), "primary") +
      btn(starting ? "close" : "settings", t("Cancel")),
  );
  modal.querySelector<HTMLButtonElement>('[data-a="restoreNow"]')!.onclick =
    () => applyRestore(data);
}
function applyRestore(data: Progress) {
  try {
    progressStore.replace(data);
  } catch {
    return fileError(t("Could not restore progress. Check available storage."));
  }
  lessonAnswers = 0;
  state = data;
  invalidateInsights();
  if (starting) enterApp();
  blocked = "";
  $("#storage-warning")?.remove();
  modal.close();
  render();
  toast(t("Backup restored"));
}
document.onclick = (e) => {
  flushAnswer();
  const b = (e.target as Element).closest("button");
  if (!b) return;
  const a = b.dataset.a || "",
    n = Number(a.match(/\d+$/)?.[0]);
  if (a === "language")
    return popup(
      text("Language", "语言"),
      btn("langEn", "English" + (!zh ? icon("check") : "")) +
        btn("langZh", "简体中文" + (zh ? icon("check") : "")),
    );
  if (a === "langEn" || a === "langZh") {
    const persisted = chooseLanguage(a === "langZh");
    localizeCourse();
    uniqueCue = uniqueCues();
    q = "";
    render();
    if (!starting) settings();
    if (!persisted)
      toast(
        text(
          "Language changed for this session only.",
          "语言设置仅在本次使用中有效。",
        ),
      );
    return;
  }
  if (a === "story") {
    modal.close();
    starting = true;
    storyPage = 0;
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (starting && storyPage === 1 && (a === "try-koffie" || a === "try-thee")) {
    storyChoice = a.slice(4);
    effect(storyChoice === "koffie" ? "correct" : "incorrect");
    render();
    return;
  }
  if (starting && /^panel[0-2]$/.test(a)) {
    storyChoice = undefined;
    storyPage = n;
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (a === "offline") return enterApp();
  if (a === "startRestore") return main.querySelector("input")!.click();
  if (/^p\d/.test(a) || a === "checks") {
    if (a === "checks") {
      q = "";
      filter = filters.indexOf("30-day checks");
      limit = 60;
    }
    if (page === 0 && goalsOpen && n !== 0) {
      goalsOpen = false;
      tabViews.delete(0);
    }
    navigate(a === "checks" ? 1 : n);
  }
  if (/^f\d/.test(a)) {
    const previous = filter;
    filter = n;
    limit = 60;
    render(true);
    if (previous !== filter) reveal($("article"), filter - previous);
  }
  if (a === "misclick" && round?.lock) return round.misclick?.();
  if ((a === "guessed" || a === "hard") && round?.lock && round.regrade) {
    main
      .querySelector<HTMLDetailsElement>(".adjustment")
      ?.removeAttribute("open");
    round.guess = a === "guessed" && !round.guess;
    round.hard = a === "hard" && !round.hard;
    round.regrade();
    return;
  }
  if (a === "guess") {
    if (!round || round.lock) return;
    round.guess = !round.guess;
    b.setAttribute("aria-pressed", String(round.guess));
    b.textContent = round.guess
      ? round.item?.retry || round.item?.repeat
        ? text("✓ Guessing · No point", "✓ 猜测 · 不计分")
        : t("✓ Guessing · Review sooner")
      : t("I’m guessing");
  }
  if (a === "more") {
    limit += 60;
    results();
  }
  if (a.startsWith("hear")) {
    if (
      round &&
      (round.mode === "Listening" || round.item?.canal) &&
      !round.lock &&
      round.item?.i === n
    )
      exposure(n, "replay");
    interruptTiming();
    speak(n);
  }
  if (a.startsWith("star")) {
    interruptTiming();
    state.stars = star(n)
      ? state.stars.filter((i) => i !== n)
      : [...state.stars, n];
    save();
    if (round) {
      b.classList.toggle("marked", star(n));
      b.setAttribute("aria-label", star(n) ? t("Unsave") : t("Save word"));
    } else results();
  }
  if (a === "recovery") {
    if (round || game) {
      round = null;
      game = null;
      head.hidden = false;
      main.className = "";
      render();
    }
    return recovery();
  }
  if (/^recover\d+$/.test(a)) return restoreData(recoveries[n].value);
  if (a === "update") {
    try {
      progressStore.current();
      if (blocked) throw Error();
    } catch {
      return recovery();
    }
    return update(b, prepareUpdate);
  }
  if (a === "placement") {
    const first = ids.find(testable);
    if (first === undefined)
      return toast(t("All words mastered or set aside."));
    const index = Math.floor(first / 100);
    popup(
      t("Vocabulary test"),
      text(
        "<p>Pick a frequency range. You’ll match up to 10 words to their meanings, then spell them in ",
        "<p>选择词频范围。先选择词义，再拼写荷兰语单词。每次最多测试 10 个词。两题都答对，即可在后续课程中跳过该词。",
      ) +
        (zh
          ? ""
          : language + ". Get both right to skip a word in future lessons.") +
        '</p><select aria-label="' +
        t("Frequency range") +
        '">' +
        Array.from(
          { length: 20 },
          (_, j) =>
            '<option value="' +
            j +
            '" ' +
            (index === j ? "selected" : "") +
            (!bandIds(j).some(testable) ? " disabled" : "") +
            ">" +
            text("Words ", "单词 ") +
            (100 * j + 1) +
            "–" +
            (100 * j + 100) +
            "</option>",
        ).join("") +
        "</select>" +
        btn("begin", t("Start test") + " " + icon("arrow-right"), "primary"),
    );
    return;
  }
  if (a === "begin") return placement(+$("select").value);
  if (/^test\d/.test(a)) return placement(n);
  if (/^band\d/.test(a)) return band(n);
  if (a.startsWith("undo") || a.startsWith("restoreBand")) {
    const group = a.startsWith("undo") ? [n] : bandIds(n);
    setKnown(group, false);
    if (modal.open) {
      render();
      band(Math.floor(group[0] / 100));
    } else results();
    return;
  }
  if (a === "skipBand") {
    setKnown(
      round!.test!.pool.filter((i) => !round!.test!.sample.includes(i)),
      true,
    );
    return $('[data-a="exit"]').click();
  }
  if (a === "criteria") return popup(t("About your skill stats"), criteria());
  if (a === "context") return skillPractice("context");
  if (a.startsWith("gapBand")) return skillPractice("context", bands[n]);
  if (a.startsWith("listenBand")) return skillPractice("listening", bands[n]);
  if (a === "match") return quickMatch();
  if (b.classList.contains("pair")) return pickPair(b);
  if (a === "daily") start("Daily lesson", daily());
  if (a.startsWith("mode")) {
    let pool = available().filter((i) => rec(i) || star(i));
    start(
      modes[n],
      shuffle(
        pool.length ? pool : order.filter((i) => !retired(i)).slice(0, 10),
      ).slice(0, 10),
    );
  }
  if (a === "custom")
    start(
      "Flashcards",
      shuffle(filtered().filter((i) => !retired(i))).slice(0, 10),
    );
  if (a === "exit") {
    document.querySelector(".goal-award")?.remove();
    stop();
    round = null;
    game = null;
    head.hidden = false;
    main.className = "";
    render();
    reveal(main, -1);
    window.scrollTo(0, 0);
  }
  if (a === "next") next();
  if (a === "flip") {
    exposure(round!.item!.i, "flip");
    $("#actions").innerHTML =
      "<h3>" +
      deck[round!.item!.i][1] +
      "</h3>" +
      (state.drawings?.[round!.item!.i]
        ? picture(round!.item!.i, state.drawings[round!.item!.i])
        : "") +
      example(round!.item!.i) +
      '<div class="opts">' +
      btn("miss", t("Again"), "secondary") +
      btn("hit", t("Got it"), "primary") +
      "</div>";
  }
  if (a === "hit" || a === "miss" || a.startsWith("answer")) {
    if (!round?.item || round.lock) return;
    releaseChoice();
    const ok = a === "hit" || a === "answer" + round.item.i;
    if (!ok && a !== "miss") b.classList.add("wrong");
    return answer(ok);
  }
  if (a === "close") modal.close();
  if (a === "guide")
    popup(
      t("Dutch starter lessons"),
      "<p>" +
        text(
          "Start with 100 words in everyday situations. Daily lessons introduce the remaining words in subtitle frequency order. Due reviews always come first in daily lessons.",
          "从日常场景的 100 个单词开始，其他词按字幕词频学习。每日课程优先复习到期单词。",
        ) +
        "</p>" +
        '<section class="settings-group">' +
        groups
          .map(({ title, ids }, j) => {
            const count = ids.filter((i) => rec(i) || retired(i)).length;
            return btn(
              "topic" + j,
              String(j + 1).padStart(2, "0") +
                " · " +
                title +
                "<small>" +
                count +
                text(" / 10 seen</small>", " / 10 已学</small>"),
            );
          })
          .join("") +
        "</section>",
    );
  if (a.startsWith("topic")) {
    const list = groups[n].ids.filter((i) => !retired(i));
    if (!list.length)
      return popup(
        groups[n].title,
        "<p>" +
          text(
            "All ten words are set aside. Restore them in the word bank to practice again.",
            "十个词均已跳过。可在词库恢复后练习。",
          ) +
          "</p>",
      );
    modal.close();
    start("Daily lesson", list);
  }
  if (/^draw\d+$/.test(a)) {
    const initial = state.drawings?.[n] ?? "";
    popup(deck[n][0], sketchForm(n, initial));
    sketchEditor(modal, initial, (path) => {
      if (path) (state.drawings ??= {})[n] = path;
      else if (state.drawings) delete state.drawings[n];
      save();
      if (round?.item?.intro && round.item.i === n) {
        modal.close();
        mount(
          question(
            round,
            round.item,
            star(n),
            () => choices(n),
            state.drawings?.[n],
            round.test ? undefined : energy(studyLoad().combined),
          ),
          main,
        );
      } else showWord(n);
    });
    return;
  }
  if (a.startsWith("detail")) {
    exposure(n, "lookup");
    showWord(n);
    return;
  }
  function showWord(n: number) {
    const score = totals(state, n);
    popup(
      deck[n][0],
      '<div class="row"><b>' +
        deck[n][1] +
        "</b>" +
        hear(n) +
        "</div>" +
        picture(n, state.drawings?.[n], true) +
        `<p class="row">${text("Practice score", "练习得分")}<b>${score.correct} / ${score.attempts}</b></p>
        <small>${score.guesses} ${text("guesses", "次猜测")} · ${score.exposures} ${text("views", "次浏览")} · ${score.replays} ${text("listening replays", "次听力重播")}</small>` +
        wordRecall(rec(n)) +
        `<details class="estimate-help"><summary>${text("Study effort", "学习用时系数")} · ${effortLabel(workload.weights[n])} ${icon("chevron-right")}</summary><p>${text("Up to five letters counts as 1×. Each extra letter adds 5% to the planned time, up to 1.5×. Every word still earns one mastery credit.", "五个字母以内按 1 倍计算，之后每个字母增加 5%，最高 1.5 倍。每个词仍只计一次掌握。")}</p></details>` +
        example(n) +
        (family[n]
          ? "<h4>" +
            t("Related verb forms") +
            "</h4>" +
            family[n]
              .map(
                (i) =>
                  '<div class="entry">' +
                  hear(i) +
                  "<span><strong>" +
                  deck[i][0] +
                  "</strong> · " +
                  deck[i][1] +
                  "</span></div>",
              )
              .join("")
          : ""),
    );
  }
  if (a === "effects" || a === "autoplay") {
    const preference = a === "effects" ? effects : autoplay;
    const saved = preference.toggle();
    b.setAttribute("aria-checked", String(preference.enabled));
    if (a === "effects" && preference.enabled) effect("correct");
    else stop();
    if (!saved)
      toast(
        text(
          "Audio preference changed for this session only.",
          "声音设置仅在本次使用中有效。",
        ),
      );
    return;
  }
  if (a === "voice") {
    const sample = order[0];
    const v = deviceVoice();
    popup(
      text(language + " pronunciation", "荷兰语发音"),
      '<section class="settings-group">' +
        soundSwitch(
          "autoplay",
          text("Autoplay words", "自动播放单词"),
          autoplay.enabled,
        ) +
        "</section><p>" +
        text(
          "Play each word when it appears. In spelling exercises, hear it after answering. Listening always plays audio.",
          "显示单词时自动朗读，拼写题在回答后朗读。听力练习始终播放发音。",
        ) +
        "</p><p>" +
        text(
          "Supertonic 3 generated 1,990 Dutch pronunciations with AI. The other 10 are human recordings. Offline audio uses media volume. Device speech can depend on Silent Mode and installed voices.",
          "离线发音中有 1,990 个由 Supertonic 3 人工智能合成，另有 10 个为真人录音。离线发音使用媒体音量，系统语音可能受静音模式和已安装语音包影响。",
        ) +
        "</p>" +
        btn(
          "offlineVoice",
          t("Offline audio") + (!state.deviceVoice || !v ? icon("check") : ""),
        ) +
        (v
          ? btn(
              "systemVoice",
              t("Device voice") + (state.deviceVoice ? icon("check") : ""),
            )
          : "<small>" + t("No matching device voice found.") + "</small>") +
        btn(
          "hear" + sample,
          text("Play “", "播放“") + deck[sample][0] + "” " + icon("volume-2"),
        ),
    );
    return;
  }
  if (a === "offlineVoice" || a === "systemVoice") {
    state.deviceVoice = a === "systemVoice";
    save();
    speak(order[0]);
    settings();
    return;
  }
  if (a === "appearance") {
    const { options, preference } = window.woordTheme;
    return popup(
      t("Appearance"),
      `<div class="scheme">${options.map((value, i) => `<button data-a="theme${i}" aria-pressed="${preference === value}">${t(value)}</button>`).join("")}</div>
        <p>${t("System follows the light or dark setting on this device.")}</p>`,
    );
  }
  if (/^theme[0-2]$/.test(a)) {
    const theme = window.woordTheme;
    try {
      theme.choose(theme.options[n]);
    } catch {
      return popup(
        t("Appearance"),
        "<p>" +
          t("Appearance changed for this session only.") +
          "</p>" +
          btn("settings", t("Back to Settings"), "primary"),
      );
    }
    return settings();
  }
  if (a === "settings") settings();
  if (a === "backupHelp")
    popup(
      t("How backups work"),
      (zh
        ? `<p>一份 JSON 备份包含荷兰语学习计划、练习历史、记忆图、复习进度、收藏、词汇测试结果和智能复习模型。</p>
<h4>保存到手机</h4><p>在这里或课程结束后点按“保存备份”，选择文件夹或存储应用。未出现选择器时，请查看下载文件夹。</p>
<p>Android 可在保存或分享菜单选择文件管理器或云盘。iPhone 可选择“存储到文件 → iCloud 云盘 → 存储”。文件名包含日期和时间。</p>
<h4>恢复学习记录</h4><p>点按“从备份恢复”，选择文件并确认。恢复会替换当前记录。如需保留两份记录，请先保存新备份。</p>
<p>Woord 仅在本机自动保存。学习后请重新备份。文件内的记录可直接读取，请保存在可信的位置。</p>`
        : `<p>One JSON file contains your Dutch study plan, practice history, drawings, review schedule, bookmarks, placement results and smart review model.</p>
 <h4>Save on your phone</h4><p>Tap <b>Save a backup</b> here or after a lesson. Choose a folder or storage app. If no picker opens, look in Downloads.</p>
 <p><b>Android</b> · Choose Files or a cloud drive in the save or share menu. You can also move the JSON file from Downloads.</p>
 <h4>In Files or iCloud Drive</h4><p><b>iPhone</b> · Choose Save to Files → iCloud Drive → Save. Each filename includes the date and time.</p>
 <p>Only choose a destination you trust. Your JSON file is readable and contains your study history. You choose where the file goes.</p>
 <p>To restore, tap <b>Restore a backup</b>, choose the file and confirm. This replaces your Dutch progress. Export a fresh copy first if you want to keep both versions.</p>
 <p>Woord saves progress only on this device. Save a new backup after studying to keep your external copy current.</p>`) +
        btn("settings", t("Back to Settings"), "primary"),
    );
  if (a === "garden") return badges();
  if (a === "expandGoals") {
    goalsOpen = !goalsOpen;
    tabViews.delete(0);
    renderPage(main, 0);
    return;
  }
  if (a === "fatigue") {
    if (round) pauseTiming();
    return popup(
      text("Fatigue estimate", "疲劳估算"),
      loadDetails(studyLoad(), !!round) + btn("close", t("OK"), "primary"),
    );
  }
  if (a === "milestones") badges();
  if (a === "timeline" || a === "forecast" || a === "today") timeline();
  if (a === "goal") compareGoals();
  if (a === "adaptivePace" || a === "lockedPace") {
    const locked = a === "lockedPace";
    if (!!state.paceLocked === locked) return;
    state.paceLocked = locked;
    invalidateInsights();
    save();
    render();
    return compareGoals();
  }
  if (/^set\d/.test(a)) {
    if (!state.plan || state.plan.months !== n || plan().behind)
      state.plan = { months: n, start: Date.now() };
    save();
    modal.close();
    render();
  }
  if (a === "install") return install();
  if (a === "info") popup(t("Research & method"), research());
  if (a === "shareFile") return saveBackup();
  if (a === "import") modal.querySelector("input")!.click();
};
const recoverable =
  !blocked &&
  !Object.keys(state.words).length &&
  progressStore.candidates().length > 0;
if (!blocked && !recoverable) {
  try {
    starting =
      localStorage.getItem(key) === null && !localStorage.getItem(startedKey);
  } catch {}
}
render();

if (blocked) warn(blocked);
else if (recoverable) recovery();
portraitOnPhones(pauseTiming, () =>
  text("Turn your phone upright to continue", "请将手机转回竖屏继续学习"),
);

// An installed PWA may resume on another day without a reload.
function refreshPlan() {
  if (!document.hidden && !round && !game && !modal.open && page !== 1)
    render();
}
document.addEventListener("visibilitychange", refreshPlan);
window.addEventListener("pageshow", refreshPlan);
setInterval(() => {
  if (renderedDay !== day() || (page === 0 && Date.now() >= nextReviewTime))
    refreshPlan();
}, 60000);

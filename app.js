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
} from "./forecast.js";
import {
  groups,
  order,
  topic,
  gaps,
  links,
  traps,
  family,
  language,
  deck,
  examples,
  key,
} from "./course.js";
import { makeBackup, parseBackup, emptyProgress } from "./backup.js";
import { recordAttempt } from "./review.js";
import { garden } from "./garden.js";
import { research } from "./research.js";
import { reviewOrder, threshold } from "./memory.js";
import { deviceVoice, preload, play, stop } from "./playback.js";
import { openProgress } from "./progress.js";
import { update } from "./update.js";

import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/dm-sans";
import "./style.css";
import "./edition.css";

import {
  createIcons,
  Moon,
  House,
  BookOpen,
  ChartNoAxesColumn,
  Settings,
  ArrowRight,
  RotateCcw,
  Layers,
  ChevronRight,
  Check,
  Star,
  Volume2,
  X,
  Search,
  Download,
  Upload,
  Info,
  Smartphone,
  Target,
  ArrowUpRight,
  Clock,
  Headphones,
  Keyboard,
  Bookmark,
} from "lucide";
const icons = () =>
  createIcons({
    icons: {
      Moon,
      House,
      BookOpen,
      ChartNoAxesColumn,
      Settings,
      ArrowRight,
      RotateCcw,
      Layers,
      ChevronRight,
      Check,
      Star,
      Volume2,
      X,
      Search,
      Download,
      Upload,
      Info,
      Smartphone,
      Target,
      ArrowUpRight,
      Clock,
      Headphones,
      Keyboard,
      Bookmark,
    },
  });
const $ = (s) => document.querySelector(s),
  main = $("main"),
  head = $("header"),
  modal = $("dialog");
const icon = (n) => '<i data-lucide="' + n + '"></i>';
const btn = (a, t, c = "", label = "") =>
  `<button data-a="${a}" class="${c}" ${label ? 'aria-label="' + label + '"' : ""}>${t}</button>`;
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
  round,
  timer;
function toast(s) {
  clearTimeout(timer);
  $("[role=status]").textContent = s;
  timer = setTimeout(() => ($("[role=status]").textContent = ""), 4200);
}
const progressStore = openProgress(key, deck.length);
state = progressStore.data;
let blocked = progressStore.issue;
function warn(message) {
  blocked = message;
  if (!$("#storage-warning")) {
    const banner = document.createElement("button");
    banner.id = "storage-warning";
    banner.dataset.a = "recovery";
    document.body.append(banner);
  }
  $("#storage-warning").textContent = message + " Tap for recovery.";
}
function save() {
  try {
    progressStore.save(state);
  } catch {
    warn("Progress could not be saved. Export JSON before closing.");
  }
}
function prepareUpdate(transfer) {
  try {
    if (blocked) throw Error();
    progressStore.prepare(state, transfer);
    return true;
  } catch {
    warn("Update paused. Keep this window open and export your progress.");
    return false;
  }
}
addEventListener("storage", (e) => {
  if (e.key !== key && e.key !== null) return;
  try {
    progressStore.current();
  } catch {
    warn(
      "The saved record changed in another window. This window won’t overwrite it.",
    );
  }
});
let recoveries = [];
function recovery() {
  recoveries = progressStore.candidates();
  const describe = (data) =>
    Object.keys(data.words).length +
    " words studied · " +
    Object.keys(data.days).length +
    " days active";
  popup(
    "Find progress",
    `<p>${blocked || "Open in this window"}<br><b>${describe(state)}</b></p>
 ${recoveries.map(({ name, value }, i) => btn("recover" + i, name + " · " + describe(value))).join("")}
 <p>If you used Woord in Safari or a different Home Screen installation, open it there. Choose Settings → Save a backup, then restore that file here. Check Downloads and your cloud drive for a Woord JSON file.</p>
 <p>Woord stores progress on your device. If the original app and its data were deleted, recovery needs another saved copy.</p>
 ${btn("export", "Save current JSON to Files" + icon("download"))}
 ${btn("import", "Restore from JSON" + icon("upload"))}
 <input hidden type=file accept=".json,application/json">
 ${btn("settings", "Back to Settings", "small")}`,
  );
  $("dialog input").onchange = restore;
}
const rec = (i) => state.words[i],
  due = (i) => !retired(i) && rec(i)?.due <= Date.now(),
  star = (i) => state.stars.includes(i);
const streak = () => {
  let n = 0,
    start = state.days[day()] ? 0 : 1;
  while (state.days[day(-start - n)]) n++;
  return n;
};
function daily(p = plan()) {
  const reviews = reviewOrder(state, deck, p.reviews);
  const fresh = order.filter((i) => !retired(i) && !rec(i));
  if (!reviews.length && !p.fresh)
    return reviewOrder(state, deck, ids.filter(due)).concat(fresh).slice(0, 10);
  return reviews.concat(fresh.slice(0, p.fresh)).slice(0, 10);
}
const meter = (n) =>
  `<div class="meter"><div style="width:${Math.min(n * 100, 100)}%"></div></div>`;
function week() {
  const mon = (new Date().getDay() + 6) % 7;
  return (
    '<div class="week">' +
    [..."MTWTFSS"]
      .map(
        (l, i) =>
          `<span class="${i === mon ? "today" : ""}">${l}<b class="${state.days[day(i - mon)] ? "done" : ""}">${state.days[day(i - mon)] ? icon("check") : ""}</b></span>`,
      )
      .join("") +
    "</div>"
  );
}
const plan = (months) => pace(state, deck.length, day(), months);
const longDate = (date) =>
  date.toLocaleDateString("en-GB", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
function forecastCard(p) {
  const f = forecast(state, p);
  const title = f.estimated
    ? longDate(f.estimated)
    : f.active
      ? "Plan complete"
      : "All words set aside";
  const timing =
    f.days === 0 ? "Today" : f.days === 1 ? "Tomorrow" : f.days + " days left";
  const progress = f.active ? (100 * p.mastered) / f.active : 0;
  const percent = progress > 0 && progress < 1 ? "&lt;1" : Math.floor(progress);
  const count =
    p.mastered.toLocaleString("en-US") +
    " / " +
    f.active.toLocaleString("en-US");
  const label = f.estimated ? "Estimated mastery" : "Study plan";
  return btn(
    "forecast",
    `
 <span class="forecast-copy">
 <span class="forecast-head"><span>${label}</span>${f.estimated ? `<span class="countdown">${icon("clock")}${timing}</span>` : ""}</span>
 <strong>${title}</strong>
 ${
   f.active
     ? `<span class="mastery-line" aria-hidden="true"><span style="width:${progress}%"></span></span>
 <span class="mastery-numbers"><span>${count} mastered</span><b>${percent}%</b></span>`
     : ""
 }
 </span>${icon("chevron-right")}`,
    "forecast-card",
    `${label} · ${title} · ${duration(p.months)} · ${count} mastered. Open timeline`,
  );
}
function goal(p = plan()) {
  const reviewText =
    p.reviewed + p.reviews.length
      ? `${p.reviewed} reviewed · ${p.reviews.length} left`
      : "No reviews due";
  return `<section class="goal box"><div class="grow">
 <div class="row"><h3>Daily goal</h3>${btn("goal", (p.quota ? p.completed + " / " + p.quota + " new" : "No new words left") + icon("chevron-right"), "small")}</div>
 ${p.quota ? meter(p.completed / p.quota) : ""}
 <div class="today-detail">${p.extra ? "+" + p.extra + " extra new · " : ""}${reviewText}</div></div>${week()}
 ${btn("goal", icon("clock") + "<div><strong>" + duration(p.months) + " · " + names[plans.indexOf(p.months)] + "</strong><span>Target · " + formatDate(p.end) + "</span></div>" + icon("chevron-right"), "timeline")}
 </section>`;
}
function compareGoals() {
  const current = plan();
  popup(
    "Study intensity",
    "<p>Choose your target. Each option shows today’s new-word goal and target date. Reviews are extra.</p>" +
      plans
        .map((m, i) => {
          const p = plan(m),
            selected = current.months === m;
          return btn(
            "set" + m,
            `<div><b>${duration(m)}</b> · ${names[i]} ${selected ? icon("check") : ""}</div><div>${p.quota ? p.quota + " new/day" : "Reviews only"}<small>${p.behind ? "Replan from today" : formatDate(p.end)}</small></div>`,
            "plan" + (selected ? " chosen" : ""),
          );
        })
        .join("") +
      btn("timeline", "View mastery timeline " + icon("arrow-right")),
  );
}
function timeline() {
  const p = plan(),
    f = forecast(state, p);
  const row = (label, value) =>
    `<div><span>${label}</span><b>${value}</b></div>`;
  const progress = f.active
    ? `${p.mastered.toLocaleString("en-US")} of ${f.active.toLocaleString("en-US")} mastered`
    : "All words set aside";
  popup(
    "Mastery timeline",
    `<section class="forecast-summary">
 <span>${duration(p.months)} · ${f.started ? "Day " + f.dayNumber : "Starts with your first answer"}</span>
 <h3>${f.estimated ? longDate(f.estimated) : f.active ? "Plan complete" : "No active words"}</h3>
 <p>${f.estimated ? "Estimated mastery · " + (f.days ? f.days + " day" + (f.days === 1 ? "" : "s") + " left" : "Today") : ""}</p>
 <b>${progress}</b></section>
 <div class="forecast-list">
 ${row("Today’s new words", p.learned + " of " + p.quota)}
 ${row("Reviews left today", p.reviews.length)}
 ${f.recent !== null ? row("Last 7 full days", f.recent + " new words") : ""}
 ${f.nextDate ? row(f.nextMark === 1 ? "First word mastered" : f.nextMark.toLocaleString("en-US") + " mastered", formatDate(f.nextDate)) : ""}
 ${row("Last new word", f.lastNew ? formatDate(f.lastNew) : "None left")}
 ${row("Plan target", formatDate(p.end))}
 </div>
 ${f.delay ? `<p>Your estimate is ${f.delay} day${f.delay === 1 ? "" : "s"} past the target. You can choose a fresh timeline without losing progress.</p>` : ""}
 <p>${p.remaining.toLocaleString("en-US")} words left to master. ${deck.length - f.active ? deck.length - f.active + " set aside by placement." : ""}</p>
 <details class="estimate-help"><summary>How the dates are calculated</summary>
 <p>The estimate assumes you finish each day’s new words and answer scheduled reviews correctly when due. It uses each word’s current level and next review date.</p>
 <p>A new word needs five successful scheduled answers. The four review gaps add up to 25 days. The daily goal adjusts to your remaining time, up to 60 new words per day. Missed days, guesses and incorrect answers can move the estimate.</p></details>
 ${btn("goal", "Change study intensity", "primary")}`,
  );
}
const medal =
  '<svg class="medal" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="26" fill="none" stroke="currentColor"/><circle cx="28" cy="28" r="22" fill="none" stroke="currentColor" stroke-width=".6"/><path d="M12 19Q20 18 28 24Q36 18 44 19V36Q35 35 28 41Q21 35 12 36ZM28 24V41M16 24L24 26M16 28L24 30M32 26L40 24M32 30L40 28" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
function tracker() {
  const recalled = milestone(state);
  const line = (label, track) =>
    `<div class="row"><h3>${label}</h3><b>${track.count} / ${track.next ?? track.last}</b></div><div class="track"><div style="width:${track.percent}%"></div></div>`;
  const remaining = recalled.next - recalled.count;
  return btn(
    "milestones",
    medal +
      `<div class="grow">${line("New words studied", recalled.studied)}${line("Words recalled", recalled)}
 <span>${recalled.next ? remaining + " more word" + (remaining === 1 ? "" : "s") + " to your next recall milestone" : "All 2,000 words recalled"}</span></div>`,
    "tracker",
  );
}
function badges() {
  const recalled = milestone(state);
  const grid = (label, track) =>
    `<h4>${label} · ${track.count} / 2,000</h4><div class="badges">${milestones.map((n) => '<div class="' + (n <= track.count ? "earned" : n === track.next ? "upnext" : "locked") + '">' + medal + "<b>" + n + "</b></div>").join("")}</div>`;
  popup(
    "Word milestones",
    `<p>Your tulips grow as you study new words. Each word counts once when you first answer it, even if you miss. It also earns recall credit when you get it right on a first try without marking a guess.</p>
 <p><b>${recalled.recalls.toLocaleString()} successful recalls</b> including repeat practice. Immediate retries, matches and placement skips earn no credit.</p>
 ${grid("New words studied", recalled.studied)}${grid("Words recalled", recalled)}`,
  );
}
function home() {
  const p = plan();
  let list = daily(p),
    n = list.filter(due).length;
  const date = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return `<div class="dateline"><span>${date}</span>${btn("info", "Research " + icon("arrow-up-right"), "small")}</div><section class="hero"><button class="badge" data-a="guide" aria-label="Explore Dutch starter lessons">Dutch · 2,000 words ${icon("chevron-right")}</button><h1>${!p.pending ? "Goed zo!" : p.learned || p.reviewed ? "Welkom!" : "Hallo!"}</h1>
 <div class="meta">${!p.pending ? "Daily goal reached" : n ? "Time to review" : list.length ? topic[list[0]] || "Today’s Dutch" : "All caught up"} </div><div class="lesson-count">${list.length ? list.length + (list.length === 1 ? " word" : " words") + " this lesson" : ""}</div>
 ${btn("daily", (list.length ? (!p.pending ? "Extra lesson" : p.learned || p.reviewed ? "Continue lesson" : "Start lesson") : "Practice words") + icon("arrow-right"), "primary")}</section>
 ${forecastCard(p)}<div class="play-title"><h2>Quick practice</h2>${btn("placement", "Placement test " + icon("chevron-right"), "small")}</div>
 <section class="modes">${["Match", ...modes].map((m, i) => btn(i === 0 ? "match" : "mode" + (i - 1), icon(["layers", "book-open", "headphones", "keyboard"][i]) + "<div><h3>" + m + "</h3><span>" + ["Pair four words", "Recall meanings", "Train your ear", "Spell in Dutch"][i] + "</span></div>")).join("")}</section>
 ${garden(p.studied, p.mastered)}<div class="record">${goal(p)}${tracker()}</div>
 <div class="row lower"><h2>Vocabulary</h2>${btn("p1", "Word bank " + icon("arrow-right"), "small")}</div>${stats()}`;
}
const mastered = (i) => rec(i)?.level >= 5;
const retired = (i) => state.known?.includes(i) || false;
const available = () => ids.filter((i) => !retired(i));
const bandIds = (b) => ids.slice(b * 100, b * 100 + 100);
const category = (i) => (retired(i) ? 3 : mastered(i) ? 2 : rec(i) ? 1 : 0);
const labels = ["New", "Learning", "Mastered", "Set aside"];
function stats() {
  const counts = labels.map(
    (_, k) => ids.filter((i) => category(i) === k).length,
  );
  const total = counts[2],
    percent = +(total / 20).toFixed(2);
  return `<section class="box atlas"><div class="row"><div><strong>${total.toLocaleString("en-US")} <small>/ 2,000</small></strong><div>Words mastered</div></div><b style="--pct:${percent}%"><span>${percent}%</span></b></div>
 <div class="map">${Array.from({ length: 20 }, (_, b) =>
   btn(
     "band" + b,
     bandIds(b)
       .map((i) => '<i class="c' + category(i) + '"></i>')
       .join(""),
     "tile",
     "Words " + (100 * b + 1) + "–" + (100 * b + 100),
   ),
 ).join("")}</div>
 <div class="legend">${labels.map((l, k) => '<span><i class="c' + k + '"></i>' + l + " <b>" + counts[k] + "</b></span>").join("")}</div>
 <small>Each square is one word, grouped by frequency. Tap a block to explore 100 words.</small></section>`;
}
function band(b) {
  const group = bandIds(b);
  popup(
    "Words " + (b * 100 + 1) + "–" + (b + 1) * 100,
    "<p>" +
      group.filter((i) => category(i) === 2).length +
      " of 100 mastered</p>" +
      (group.some((i) => category(i) < 2)
        ? btn("test" + b, "Take vocabulary test " + icon("arrow-right"))
        : "") +
      (group.some(retired)
        ? btn("restoreBand" + b, "Return skipped words to lessons")
        : "") +
      '<div class="details">' +
      group
        .map(
          (i) =>
            '<div class="entry"><i class="c' +
            category(i) +
            '"></i><div class="grow">' +
            deck[i][0] +
            " · " +
            deck[i][1] +
            "</div>" +
            (retired(i) ? btn("undo" + i, "Restore", "small") : "") +
            "</div>",
        )
        .join("") +
      "</div>",
  );
  modal.scrollTop = 0;
}
function placement(b) {
  const pool = bandIds(b).filter((i) => category(i) < 2);
  if (!pool.length) return;
  const sample = shuffle(pool).slice(0, 10);
  modal.close();
  round = {
    mode: "Vocabulary test",
    pool,
    sample,
    total: sample.length * 2,
    done: 0,
    correct: [],
    passed: [],
    queue: [
      ...sample.map((i) => ({ i })),
      ...shuffle(sample).map((i) => ({ i, spell: true })),
    ],
  };
  head.hidden = true;
  main.className = "lesson";
  next();
}
function finishTest(r) {
  const missed = r.sample.filter((i) => !r.passed.includes(i));
  const canSkip = r.passed.length >= 9 && r.pool.length > r.sample.length;
  main.innerHTML = `<section class="box panel finish">${target}<h2>${r.passed.length} of ${r.sample.length} passed</h2><p>Words you got right in both directions are now set aside. Restore them anytime in Word bank → Set aside.</p>
 ${missed.length ? "<p>Keep learning · " + missed.map((i) => deck[i][0]).join(", ") + "</p>" : ""}
 ${canSkip ? "<p>Confident with the rest of this block? Skip the " + (r.pool.length - r.sample.length) + " untested words too. Missed words stay in lessons.</p>" + btn("skipBand", "Skip remaining words", "secondary") : ""}
 ${btn("exit", "Done", "primary")}</section>`;
}
function setKnown(list, known) {
  const set = new Set(state.known || []);
  for (const i of list) known ? set.add(i) : set.delete(i);
  state.known = [...set];
  save();
}
function adaptive() {
  const n = state.model?.n || 0;
  return `<section class="box panel adaptive"><div class="row"><h3>Smart review</h3><b>${n >= threshold ? "Active" : "Learning"}</b></div>
 <p>${n >= threshold ? "Your model prioritizes likely misses among due words. Very overdue words still get a turn." : "Review previously studied words at least 10 minutes later to personalize your review order."}</p>
 ${n < threshold ? meter(n / threshold) : ""}<small>${n.toLocaleString("en-US")}${n < threshold ? " / " + threshold : ""} spaced answers · Trained on this device</small></section>`;
}
function retention() {
  const checks = Object.values(state.words).filter((w) => w.check30);
  const passed = checks.filter((w) => w.check30.passed).length;
  return `<section class="box panel retention"><h3>30-day recall</h3>
 <p><strong>${checks.length ? Math.round((passed / checks.length) * 100) + "%" : "—"}</strong> · ${passed} of ${checks.length} words passed</p>
 ${meter(passed / (checks.length || 1))}
 <p>After mastery, type the Dutch word on a due review at least 30 days after your last recorded attempt. Only the latest qualifying result for each word counts. Guesses don’t pass.</p>
 ${checks.length ? btn("checks", "See checked words " + icon("arrow-right"), "small") : ""}</section>`;
}
function progress() {
  const p = plan();
  const all = Object.values(state.words),
    total = all.reduce((a, r) => a + r.count, 0);
  return `<h2>Progress</h2>${forecastCard(p)}${garden(p.studied, p.mastered)}${tracker()}${goal(p)}${stats()}${retention()}${adaptive()}<section class="box panel"><h3>Learning history</h3>${[
    ["Day streak", streak()],
    ["Days active", Object.keys(state.days).length],
    ["Answers", total],
    [
      "First try accuracy",
      total
        ? Math.round((all.reduce((a, r) => a + r.right, 0) * 100) / total) + "%"
        : "—",
    ],
    ["Due now", ids.filter(due).length],
  ]
    .map(([t, n]) => '<p class="row">' + t + "<b>" + n + "</b></p>")
    .join(
      "",
    )}<small>Mastered words have passed five spaced reviews including the first successful recall. You’ll keep seeing them at longer intervals.</small></section>${btn("info", "Research & method " + icon("info"), "small")}`;
}
const filters = [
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
const filtered = () =>
  ids.filter(
    (i) =>
      [
        true,
        star(i),
        due(i),
        category(i) === 1,
        category(i) === 2,
        category(i) === 0,
        retired(i),
        examples[i],
        links[deck[i][0]],
        traps[deck[i][0]],
        family[i],
        rec(i)?.unsure,
        rec(i)?.check30,
      ][filter] &&
      deck[i]
        .slice(0, 2)
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
const mark = (i) =>
  btn(
    "star" + i,
    icon("bookmark"),
    star(i) ? "marked" : "",
    star(i) ? "Unsave" : "Save word",
  );
const hear = (i) =>
  btn("hear" + i, icon("volume-2"), "sound", "Hear " + language);
function bank() {
  return `<h2>Word bank</h2><label>${icon("search")}<input type="search" placeholder="Search words or meanings" maxlength="60"></label><div class="filters">${filters.map((t, i) => btn("f" + i, t, i === filter ? "active" : "")).join("")}</div><article></article>`;
}
let limit = 60;
function results() {
  const list = filtered();
  $("article").innerHTML =
    `<div class="row"><b>${list.length} words</b>${list.some((i) => !retired(i)) ? btn("custom", "Practice set " + icon("arrow-right"), "small") : ""}</div>` +
    list
      .slice(0, limit)
      .map(
        (i) =>
          `<div class="entry"><small>${i + 1}</small>${hear(i)}<button class="grow detail" data-a="detail${i}"><strong>${deck[i][0]}</strong><br>${deck[i][1]}${rec(i)?.check30 && filters[filter] === "30-day checks" ? "<br><span>" + (rec(i).check30.passed ? "Passed" : "Missed") + " · " + new Date(rec(i).check30.at).toLocaleDateString() + "</span>" : ""}</button>${retired(i) ? btn("undo" + i, "Restore", "small") : mark(i)}</div>`,
      )
      .join("") +
    (list.length > limit
      ? btn("more", "Show more", "secondary")
      : list.length
        ? ""
        : "<p>No words here yet.</p>");
  icons();
}
let renderedDay;
function render() {
  renderedDay = day();
  head.innerHTML = `<div class="wrap">${btn("p0", '<img src="./logo.svg" alt="">Woord', "logo")}<nav>${["Learn", "Word bank", "Progress"].map((t, i) => btn("p" + i, icon(["house", "book-open", "chart-no-axes-column"][i]) + t, page === i ? "active" : "")).join("")}</nav><aside>${btn("p2", streak() ? streak() + (streak() === 1 ? " day" : " days") : "Study record", "fire", "Day streak: " + streak())}${btn("settings", icon("settings"), "", "Settings")}</aside></div>`;
  main.innerHTML = [home, bank, progress][page]();
  $("nav .active")?.setAttribute("aria-current", "page");
  if (page === 1) {
    const chip = $(".filters .active");
    $(".filters").scrollLeft =
      chip.offsetLeft - $(".filters").clientWidth / 2 + chip.offsetWidth / 2;
    $("input").value = q;
    $("input").oninput = (e) => {
      q = e.target.value;
      limit = 60;
      results();
    };
    results();
  }
  icons();
}
const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
// Recreational rounds are deliberately separate from recorded review attempts.
function quickMatch() {
  const pool = order.filter((i) => !retired(i));
  const selected = [],
    used = new Set();
  const preferred = pool.filter((i) => rec(i) || star(i));
  for (const i of [
    ...shuffle(preferred),
    ...shuffle(pool.slice(0, 20)),
    ...pool,
  ]) {
    const meanings = deck[i][1]
      .split(" / ")
      .map((s) => s.replace(/ \(.+\)$/, ""));
    if (meanings.some((m) => used.has(m))) continue;
    selected.push(i);
    meanings.forEach((m) => used.add(m));
    if (selected.length === 4) break;
  }
  if (selected.length < 2)
    return toast("Restore more words in the word bank to play.");
  const right = shuffle(selected);
  if (right.every((i, k) => i === selected[k])) right.push(right.shift());
  const column = (list, side) =>
    list
      .map((i) => btn(side + i, deck[i][side === "nl" ? 0 : 1], "pair"))
      .join("");
  round = { pairs: 0, misses: 0, total: selected.length };
  head.hidden = true;
  main.className = "lesson match";
  main.innerHTML = `<div class="row">${btn("exit", icon("x"), "", "End game")}${meter(0)}<b id="score">0 / ${selected.length}</b></div>
 <h2>Quick match</h2><p>Pair each Dutch word with its meaning.</p>
 <div class="board"><section lang="nl">${column(selected, "nl")}</section><section>${column(right, "en")}</section></div>
 <p class="verdict" aria-live="polite">Pick a card to start.</p><div id="again"></div>`;
  document
    .querySelectorAll(".pair")
    .forEach((b) => b.setAttribute("aria-pressed", "false"));
  icons();
  window.scrollTo(0, 0);
}
function pickPair(b) {
  const r = round,
    first = r.pick;
  const say = (text) => ($(".verdict").textContent = text);
  for (const el of document.querySelectorAll(".pair.wrong"))
    el.classList.remove("wrong");
  if (first) first.setAttribute("aria-pressed", "false");
  r.pick = null;
  if (first === b) return say("Pick a card to start.");
  const side = b.dataset.a.slice(0, 2);
  if (!first || first.dataset.a.startsWith(side)) {
    r.pick = b;
    b.setAttribute("aria-pressed", "true");
    return say(
      side === "nl" ? "Find the English meaning." : "Find the Dutch word.",
    );
  }
  const i = +b.dataset.a.slice(2);
  if (+first.dataset.a.slice(2) !== i) {
    r.misses++;
    for (const el of [first, b]) el.classList.add("wrong");
    return say("Give that pair another try.");
  }
  for (const el of [first, b]) {
    el.disabled = true;
    el.classList.add("matched");
  }
  r.pairs++;
  $(".meter div").style.width = (r.pairs / r.total) * 100 + "%";
  $("#score").textContent = r.pairs + " / " + r.total;
  say("Goed zo! " + deck[i][0] + " · " + deck[i][1]);
  if (r.pairs === r.total) {
    say(
      r.misses
        ? "Lekker bezig! You found every pair."
        : "Perfect round! Every pair on the first try.",
    );
    $("#again").innerHTML =
      btn("match", "Play again " + icon("rotate-ccw"), "primary") +
      btn("exit", "Back to lessons", "small");
    icons();
    $("#again").scrollIntoView({ block: "nearest" });
  }
}

function speak(i) {
  play(i, deck[i][0], toast, state.deviceVoice);
}
preload(0);
const cues = deck.map(([word, meaning]) =>
  [meaning, word[0], word.length].join("|"),
);
const uniqueCue = new Set(
  ids.filter((i) => cues.indexOf(cues[i]) === cues.lastIndexOf(cues[i])),
);
function start(mode, list) {
  if (!list.length) list = shuffle(available()).slice(0, 10);
  if (!list.length)
    return toast("All words set aside. Restore some in the word bank.");
  navigator.storage?.persist?.().catch(() => {});
  round = {
    badge: milestone(state),
    mode,
    total: list.length,
    score: 0,
    queue: [],
    done: 0,
  };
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
          mode === "Daily lesson" &&
          ([1, 3, 5, 6, 7].includes(rec(i)?.level) || rec(i)?.unsure) &&
          (!!gaps[i] || uniqueCue.has(i)),
      })),
    );
  }
  head.hidden = true;
  main.className = "lesson";
  next();
}
function example(i) {
  const word = deck[i][0],
    sentence = examples[i],
    hint = traps[word] || links[word];
  return (
    (sentence
      ? '<p lang="nl">' +
        sentence[0] +
        '<br><small lang="en">' +
        sentence[1] +
        "</small></p>"
      : "") +
    (hint
      ? '<p class="note"><b>' +
        (traps[word] ? "False friend" : "English link") +
        "</b> · " +
        hint +
        "</p>"
      : "")
  );
}
function next() {
  stop();
  window.scrollTo(0, 0);
  const r = round;
  r.item = r.queue.shift();
  if (!r.item) {
    if (r.sample) return finishTest(r);
    const earned = milestone(state);
    const awards = [];
    if (earned.studied.last > r.badge.studied.last)
      awards.push(earned.studied.last + " words studied");
    if (earned.last > r.badge.last)
      awards.push(earned.last + " words recalled");
    const { pending } = plan();
    const followup =
      r.mode === "Daily lesson" && pending > 0
        ? btn(
            "daily",
            "Continue · " +
              Math.min(10, pending) +
              " words" +
              icon("arrow-right"),
            "primary",
          )
        : "";
    main.innerHTML = `<section class="box panel finish">${awards.length ? '<div class="celebrate">' + medal + "</div><h2>" + awards.join("<br>") + "</h2>" : target + "<h2>Goed gedaan!</h2>"}<p>${r.score} of ${r.total} correct on the first try</p>${tracker()}${followup}${btn("exit", followup ? "Finish for now" : "Done", followup ? "small" : "primary")}<div>${btn("shareFile", icon("download") + " Save a backup", "small")}</div></section>`;
    icons();
    return;
  }
  const { i, intro } = r.item,
    [nl, en] = deck[i],
    listen = r.mode === "Listening",
    context = r.item.spell && r.mode === "Daily lesson" && gaps[i],
    typing = context || r.mode === "Typing" || r.item.spell,
    cards = r.mode === "Flashcards";
  r.lock = false;
  r.guess = false;
  let opts = [i],
    meanings = new Set(en.split(" / "));
  for (let k of shuffle(ids)) {
    if (deck[k][1].split(" / ").some((s) => meanings.has(s))) continue;
    opts.push(k);
    deck[k][1].split(" / ").forEach((s) => meanings.add(s));
    if (opts.length === 4) break;
  }
  main.innerHTML = `<div class="row">${btn("exit", icon("x"), "", "End session")}${meter(r.done / r.total)}<b>${r.done} / ${r.total}</b></div><h2>${intro ? "New word" : cards ? "Recall the meaning" : context ? "Fill in the missing word" : typing ? "Type in " + language : listen ? "What did you hear?" : "Choose the meaning"}</h2>
 <section class="box prompt"><div class="row"><small>#${i + 1} · ${((intro || context) && topic[i]) || r.mode}</small>${mark(i)}</div><h1>${listen ? "" : context ? gaps[i] : typing ? en : nl} ${typing ? "" : hear(i)}</h1>${context ? "<p>" + examples[i][1] + "</p>" : ""}${intro ? "<h3>" + en + "</h3>" + example(i) : ""}</section>
 ${!intro && !cards && !r.sample && !r.item.retry ? '<button data-a="guess" class="guess" aria-pressed="false">I’m guessing</button>' : ""}
 <div id="actions">${
   intro
     ? btn("next", "Continue " + icon("arrow-right"), "primary")
     : cards
       ? btn("flip", "Show meaning", "primary")
       : typing
         ? `<form novalidate><input required autofocus autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${language} · ${nl[0] + "_".repeat(nl.length - 1)}">` +
           btn("submit", "Check", "primary") +
           "</form>"
         : '<div class="opts">' +
           shuffle(opts)
             .map((k) => btn("answer" + k, deck[k][1], "box"))
             .join("") +
           "</div>"
 }</div><div id="feedback"></div>`;
  icons();
  preload(i);
  if (r.sample || typing)
    $("#actions").insertAdjacentHTML(
      "beforeend",
      btn("miss", "I don’t know", "small unsure"),
    );
  if (typing) $("input").focus();
  if (listen) speak(i);
}
function answer(ok) {
  let r = round;
  if (r.lock) return;
  r.lock = true;
  let { i, retry } = r.item;
  const guessed = r.guess;
  let delayed = false;
  $(".guess")?.remove();
  if (r.sample) {
    if (ok && !r.item.spell) r.correct.push(i);
    if (ok && r.item.spell && r.correct.includes(i)) {
      r.passed.push(i);
      setKnown([i], true);
    }
    r.done++;
    $(".unsure")?.remove();
  } else if (!retry) {
    state.plan ??= { months: defaultMonths, start: Date.now() };
    let w = rec(i) || { first: day(), level: 0, count: 0, right: 0 };
    delayed = recordAttempt(
      state,
      w,
      deck[i][0],
      { ok, guessed, typed: !!r.item.spell || r.mode === "Typing" },
      Date.now(),
    );
    if (ok) r.score++;
    state.words[i] = w;
    let d = (state.days[day()] ??= []);
    if (!d.includes(i)) d.push(i);
    save();
  }
  if (!r.sample) {
    if (!ok && !retry) r.queue.splice(3, 0, { ...r.item, retry: true });
    else r.done++;
  }
  document.querySelectorAll(".opts button").forEach((b) => {
    b.disabled = true;
    if (b.dataset.a === "answer" + i) b.classList.add("correct");
  });
  if (!$(".opts")) $("#actions").innerHTML = "";
  $("#feedback").innerHTML =
    `<div class="row"><div><h3>${ok ? "Correct!" : r.sample ? "Keep practicing" : retry ? "Review again later" : "Let’s revisit this"}</h3>${deck[i][0]} — ${deck[i][1]}</div>${hear(i)}</div>${delayed ? "<p>30-day recall · " + (ok && !guessed ? "Passed" : "Missed") + "</p>" : ""}${ok && guessed ? "<p>Correct guess. Your level stays the same. Due again within a day.</p>" : ""}${(!ok || guessed) && !r.sample ? example(i) : ""}${btn("next", "Continue", "primary")}`;
  icons();
  $("#feedback button.primary").scrollIntoView({ block: "nearest" });
}
let sheetY;
modal.addEventListener(
  "touchstart",
  (e) => {
    sheetY = e.target.closest(".sheet-title")
      ? e.touches[0].clientY
      : undefined;
  },
  { passive: true },
);
modal.addEventListener(
  "touchend",
  (e) => {
    if (sheetY !== undefined && e.changedTouches[0].clientY - sheetY > 55)
      modal.close();
    sheetY = undefined;
  },
  { passive: true },
);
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
function popup(t, s) {
  modal.setAttribute("aria-label", t);
  modal.scrollTop = 0;
  modal.innerHTML =
    '<div class="row sheet-title"><h3 tabindex="-1" autofocus>' +
    t +
    "</h3>" +
    btn("close", icon("x"), "", "Close") +
    "</div>" +
    s;
  icons();
  modal.showModal();
  modal.querySelector("h3").focus({ preventScroll: true });
  modal.scrollTop = 0;
}
let installPrompt;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  toast("Woord installed");
});
const installed = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  navigator.standalone;
async function install() {
  if (installed())
    return popup(
      "Woord is installed",
      "<p>Open Woord online once to cache lessons and pronunciation for offline study.</p>",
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
    "Install Woord",
    `<h4>Android</h4><p>Open Woord in Chrome. Tap ⋮ → Add to Home screen → Install. On some phones choose Install app directly from the menu.</p>
 <h4>iPhone or iPad</h4><p>In Safari, tap Share → Add to Home Screen. Enable Open as Web App if shown, then tap Add.</p>
 <p>Save your progress to a file before switching browsers or reinstalling. The Home Screen app may have separate storage. Open it online once to download lessons and audio.</p>`,
  );
}
function settings() {
  popup(
    "Settings",
    '<section class="settings-group">' +
      btn(
        "appearance",
        "Appearance · " + window.woordTheme.preference + icon("moon"),
      ) +
      btn(
        "goal",
        "Study intensity · " + duration(plan().months) + icon("target"),
      ) +
      btn(
        "voice",
        "Pronunciation · " +
          (state.deviceVoice && deviceVoice() ? "Device" : "Offline") +
          icon("volume-2"),
      ) +
      btn("update", "Update app" + icon("rotate-ccw")) +
      '</section><h4>Backup & restore</h4><section class="settings-group">' +
      btn("recovery", "Find missing progress" + icon("search")) +
      btn("backupHelp", "How backups work" + icon("info")) +
      btn("shareFile", "Save a backup" + icon("download")) +
      btn("export", "Download JSON" + icon("download")) +
      btn("import", "Restore from JSON" + icon("upload")) +
      '<input hidden type=file accept=".json,application/json">' +
      '</section><h4>About Woord</h4><section class="settings-group">' +
      (installed()
        ? ""
        : btn("install", "Install Woord" + icon("smartphone"))) +
      btn("info", "Research & method" + icon("info")) +
      "</section><small>Progress saves automatically in Woord. Keep a separate JSON file in a folder you own. No Woord account is required.</small>",
  );
  $("dialog input").onchange = restore;
}
function fileError(message) {
  popup(
    "Backup & restore",
    "<p>" + message + "</p>" + btn("close", "OK", "primary"),
  );
}
async function exportFile(share) {
  let file;
  try {
    const time = new Date().toISOString().replaceAll(":", "-").slice(0, 19);
    file = new File(
      [makeBackup(state, deck.length, deck)],
      "woord-dutch-" + time + "Z.json",
      { type: "application/json" },
    );
  } catch {
    return fileError("Could not export Dutch progress.");
  }
  if (share && window.showSaveFilePicker) {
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
      toast("Backup saved");
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
      if (handle)
        return fileError(
          "Could not save this file. Try another location or Download JSON in Settings.",
        );
    }
  }
  if (share && navigator.share) {
    try {
      const payload = { files: [file] };
      if (navigator.canShare?.(payload)) {
        await navigator.share(payload);
        return;
      }
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  const link = document.createElement("a");
  link.download = file.name;
  link.href = URL.createObjectURL(file);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
async function restore(e) {
  let data;
  try {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    data = parseBackup(await file.text(), deck.length);
  } catch {
    return fileError("Invalid Woord backup. Progress has not been changed.");
  }
  restoreData(data);
}
function restoreData(data) {
  popup(
    "Restore progress?",
    `<p>This file contains <b>${Object.keys(data.words).length} words studied</b> and ${data.known?.length || 0} set aside. Restoring replaces the current learning record on this device.</p>` +
      btn("restoreNow", "Replace progress", "primary") +
      btn("settings", "Cancel"),
  );
  modal.querySelector('[data-a="restoreNow"]').onclick = () =>
    applyRestore(data);
}
function applyRestore(data) {
  try {
    progressStore.replace(data);
  } catch {
    return fileError("Could not restore progress. Check available storage.");
  }
  state = data;
  blocked = "";
  $("#storage-warning")?.remove();
  modal.close();
  render();
  toast("Backup restored");
}
document.onsubmit = (e) => {
  e.preventDefault();
  if (!e.target.querySelector("input").value.trim())
    return e.target.querySelector("input").focus();
  answer(
    $("input").value.trim().normalize().toLowerCase() === deck[round.item.i][0],
  );
};
document.onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const a = b.dataset.a,
    n = Number(a.match(/\d+$/)?.[0]);
  if (/^p\d/.test(a)) {
    page = n;
    render();
    window.scrollTo(0, 0);
  }
  if (/^f\d/.test(a)) {
    filter = n;
    limit = 60;
    render();
  }
  if (a === "checks") {
    page = 1;
    q = "";
    filter = filters.indexOf("30-day checks");
    limit = 60;
    render();
    window.scrollTo(0, 0);
  }
  if (a === "guess") {
    if (round.lock) return;
    round.guess = !round.guess;
    b.setAttribute("aria-pressed", String(round.guess));
    b.textContent = round.guess ? "✓ Guessing · Review sooner" : "I’m guessing";
  }
  if (a === "more") {
    limit += 60;
    results();
  }
  if (a.startsWith("hear")) speak(n);
  if (a.startsWith("star")) {
    state.stars = star(n)
      ? state.stars.filter((i) => i !== n)
      : [...state.stars, n];
    save();
    if (round) {
      b.outerHTML = mark(n);
      icons();
    } else results();
  }
  if (a === "recovery") {
    if (round) {
      round = null;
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
    const first = ids.find((i) => category(i) < 2);
    if (first === undefined) return toast("All words mastered or set aside.");
    const index = Math.floor(first / 100);
    popup(
      "Vocabulary test",
      "<p>Pick a frequency range. You’ll match up to 10 words to their meanings, then spell them in " +
        language +
        '. Get both right to skip a word in future lessons.</p><select aria-label="Frequency range">' +
        Array.from(
          { length: 20 },
          (_, j) =>
            '<option value="' +
            j +
            '" ' +
            (index === j ? "selected" : "") +
            (bandIds(j).every((i) => category(i) > 1) ? " disabled" : "") +
            ">Words " +
            (100 * j + 1) +
            "–" +
            (100 * j + 100) +
            "</option>",
        ).join("") +
        "</select>" +
        btn("begin", "Start test " + icon("arrow-right"), "primary"),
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
      round.pool.filter((i) => !round.sample.includes(i)),
      true,
    );
    return $('[data-a="exit"]').click();
  }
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
    stop();
    round = null;
    head.hidden = false;
    main.className = "";
    render();
    window.scrollTo(0, 0);
  }
  if (a === "next") next();
  if (a === "flip") {
    $("#actions").innerHTML =
      "<h3>" +
      deck[round.item.i][1] +
      "</h3>" +
      example(round.item.i) +
      '<div class="opts">' +
      btn("miss", "Again", "secondary") +
      btn("hit", "Got it", "primary") +
      "</div>";
  }
  if (a === "hit" || a === "miss") answer(a === "hit");
  if (a.startsWith("answer")) {
    if (n !== round.item.i) b.classList.add("wrong");
    answer(n === round.item.i);
  }
  if (a === "close") modal.close();
  if (a === "guide")
    popup(
      "Dutch starter lessons",
      "<p>Start with 100 words in everyday situations. Daily lessons introduce the remaining words in subtitle frequency order. Due reviews always come first in daily lessons.</p>" +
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
                " / 10 seen</small>",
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
        "<p>All ten words are set aside. Restore them in the word bank to practice again.</p>",
      );
    modal.close();
    start("Daily lesson", list);
  }
  if (a.startsWith("detail"))
    popup(
      deck[n][0],
      '<div class="row"><b>' +
        deck[n][1] +
        "</b>" +
        hear(n) +
        "</div>" +
        example(n) +
        (family[n]
          ? "<h4>Related verb forms</h4>" +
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
  if (a === "voice") {
    const v = deviceVoice();
    popup(
      language + " pronunciation",
      "<p>Choose a voice for this course. Offline clips use media volume. Device speech can depend on Silent Mode and installed voices.</p>" +
        btn(
          "offlineVoice",
          "Offline audio" + (!state.deviceVoice || !v ? icon("check") : ""),
        ) +
        (v
          ? btn(
              "systemVoice",
              "Device voice" + (state.deviceVoice ? icon("check") : ""),
            )
          : "<small>No matching device voice found.</small>") +
        btn("hear0", "Play “" + deck[0][0] + "” " + icon("volume-2")),
    );
    return;
  }
  if (a === "offlineVoice" || a === "systemVoice") {
    state.deviceVoice = a === "systemVoice";
    save();
    speak(0);
    settings();
    return;
  }
  if (a === "appearance") {
    const { options, preference } = window.woordTheme;
    return popup(
      "Appearance",
      "<p>System follows the light or dark setting on this device.</p>" +
        options
          .map((value, i) =>
            btn(
              "theme" + i,
              value + (value === preference ? icon("check") : ""),
            ),
          )
          .join(""),
    );
  }
  if (/^theme[0-2]$/.test(a)) {
    const theme = window.woordTheme;
    try {
      theme.choose(theme.options[n]);
    } catch {
      return popup(
        "Appearance",
        "<p>Appearance changed for this session only.</p>" +
          btn("settings", "Back to Settings", "primary"),
      );
    }
    return settings();
  }
  if (a === "settings") settings();
  if (a === "backupHelp")
    popup(
      "How backups work",
      `<p>One JSON file contains your Dutch study plan, practice history, review schedule, bookmarks, placement results and smart review model.</p>
 <h4>Save on your phone</h4><p>Tap <b>Save a backup</b> here or after a lesson. Choose a folder or storage app. If no picker opens, look in Downloads.</p>
 <p><b>Android</b> · Choose Files or a cloud drive in the save or share menu. You can also move the JSON file from Downloads.</p>
 <h4>In Files or iCloud Drive</h4><p><b>iPhone</b> · Choose Save to Files → iCloud Drive → Save. Each filename includes the date and time.</p>
 <p>Only choose a destination you trust. Your JSON file is readable and contains your study history. Woord never uploads it.</p>
 <p>To restore, tap <b>Restore from JSON</b>, choose the file and confirm. This replaces your Dutch progress. Export a fresh copy first if you want to keep both versions.</p>
 <p>Backups are manual. Woord doesn’t sync changes between devices.</p>` +
        btn("settings", "Back to Settings", "primary"),
    );
  if (a === "garden") return badges();
  if (a === "milestones") badges();
  if (a === "timeline" || a === "forecast") timeline();
  if (a === "goal") compareGoals();
  if (/^set\d/.test(a)) {
    if (!state.plan || state.plan.months !== n || plan().behind)
      state.plan = { months: n, start: Date.now() };
    save();
    modal.close();
    render();
  }
  if (a === "install") return install();
  if (a === "info") popup("Research & method", research);
  if (a === "shareFile" || a === "export") return exportFile(a === "shareFile");
  if (a === "import") $("dialog input").click();
};
render();

if (blocked) warn(blocked);
else if (!Object.keys(state.words).length && progressStore.candidates().length)
  recovery();

// An installed PWA may resume on another day without a reload.
function refreshPlan() {
  if (!document.hidden && !round && !modal.open && page !== 1) render();
}
document.addEventListener("visibilitychange", refreshPlan);
window.addEventListener("pageshow", refreshPlan);
setInterval(() => {
  if (renderedDay !== day()) refreshPlan();
}, 60000);

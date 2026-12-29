import {
  plans,
  names,
  intervals,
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
  active,
} from "./course.js";
import { makeBackup, parseBackup, emptyProgress } from "./backup.js";
import { observe, reviewOrder, threshold } from "./memory.js";
import { deviceVoice, preload, play, stop } from "./playback.js";
import { update } from "./update.js";

import "@fontsource-variable/nunito";
import "./style.css";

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
const flame =
  '<svg viewBox="0 0 32 36"><path fill="#ff622e" d="M12 1C22 5 24 11 23 16Q27 14 27 10C44 43 -7 42 3 17Q4 13 9 10Q7 17 10 18Q16 10 12 1"/><path fill="#ffc33b" d="M15 16Q29 31 16 33Q4 31 15 16"/></svg>';
const art = [
  '<g transform="rotate(-16 50 50)"><rect x="14" y="12" rx="8" width="56" height="70" fill="#227963"/><rect x="14" y="9" rx="8" width="56" height="70" fill="#5ac6a0"/></g><g transform="rotate(10 55 50)"><rect x="31" y="19" width="54" height="71" rx="8" fill="#17765e"/><rect x="31" y="16" width="54" height="70" rx="8" stroke="#199372" stroke-width="3" fill="#fffdf3"/><path d="M58 29L64 42L78 44L68 55L70 68L58 62L46 68L48 55L38 44L52 42Z" fill="#ffb632"/></g>',
  '<g transform="rotate(12 50 50)"><path d="M14 60V47A36 36 0 0 1 86 47V60" fill="none" stroke="#6146ba" stroke-width="12"/><path d="M14 46A36 36 0 0 1 86 46" fill="none" stroke="#a08af6" stroke-width="9"/><rect x="5" y="49" width="90" height="29" rx="14" fill="#6245bb"/><rect x="30" y="48" width="40" height="31" fill="#eee9ff"/><path d="M24 55V76M76 55V76" stroke="#6146ba" stroke-width="21" stroke-linecap="round"/><path d="M22 52V72M74 52V72" stroke="#9675ee" stroke-width="17" stroke-linecap="round"/></g>',
  '<g transform="rotate(-11 50 50)"><rect x="4" y="26" width="92" height="60" rx="11" fill="#326bb2"/><rect x="4" y="20" width="92" height="60" rx="11" fill="#599ef3"/><path d="M18 34H82M18 49H82" stroke="white" stroke-width="9" stroke-dasharray="9 5"/><rect x="28" y="60" width="44" height="9" rx="3" fill="white"/></g>',
];
const draw = (s) => '<svg class="art" viewBox="0 0 100 100">' + s + "</svg>";
const target = draw(
  '<circle cx="46" cy="55" r="41" fill="#f35a32"/><circle cx="46" cy="55" r="28" fill="white"/><circle cx="46" cy="55" r="15" fill="#f35a32"/><path d="M46 55L82 18" stroke="#21344c" stroke-width="6" stroke-linecap="round"/><path d="M67 31V16L83 0V15H99L82 31Z" fill="#ffad20"/>',
);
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
try {
  state = JSON.parse(localStorage.getItem(key)) || state;
} catch {
  toast("Storage unavailable. Export progress before closing.");
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    toast("Could not save on device. Export a backup in Settings.");
  }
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
const today = () => state.days[day()]?.length || 0;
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
function goal(p = plan()) {
  const label = p.remaining
    ? p.behind
      ? "Adjust your target"
      : "Target · " + formatDate(p.end)
    : "Deck complete";
  return `<section class="goal box">${target}<div class="grow"><div class="row"><h3>Daily goal</h3>${btn("goal", (p.total ? today() + " / " + p.total + " words" : "All caught up") + icon("chevron-right"), "small")}</div>${meter(p.total ? today() / p.total : 1)}</div>${week()}
 ${btn("goal", icon("clock") + "<div><strong>" + duration(p.months) + " · " + names[plans.indexOf(p.months)] + "</strong><span>" + label + "</span></div>" + icon("chevron-right"), "timeline")}
 </section>`;
}
function compareGoals() {
  popup(
    "Study intensity",
    "<p>Choose your target for the remaining words. Daily reviews are added separately.</p>" +
      plans
        .map((m, i) => {
          const p = plan(m);
          return btn(
            "set" + m,
            `<div><b>${duration(m)}</b> · ${names[i]} ${plan().months === m ? icon("check") : ""}</div><div>${p.quota ? p.quota + " new/day" : "Reviews only"}<small>${p.behind ? "Replan from today" : formatDate(p.end)}</small></div>`,
            "plan" + (plan().months === m ? " chosen" : ""),
          );
        })
        .join("") +
      btn("timeline", "How the plan works " + icon("info")),
  );
}
function timeline() {
  const p = plan();
  popup(
    "Your study plan",
    `<p><b>${p.remaining.toLocaleString()} words left</b> to reach mastery for the first time. Placement skips are excluded.</p>
 <p>Today you have ${p.fresh} new words and ${p.reviews.length} reviews left. Lessons cover up to 10 words at a time.</p>
 <p>We spread new words across your plan and reserve the last 25 days for reviews. Five correct scheduled answers in a row earn mastery. Reviews come after 1, 3, 7 and 14 days, then continue at longer intervals.</p>
 <p>Dates are targets. Missed answers and days off can delay mastery. The daily pace adjusts up to 60 new words. You can start a fresh timeline without losing progress.</p>
 ${btn("goal", "Compare plans", "primary")}`,
  );
}
const medal = `<svg class="medal" viewBox="0 0 80 82" aria-hidden="true"><path fill="#3176cd" d="M22 40L9 80L25 74L34 82L42 52L50 82L60 72L74 76L57 38Z"/><circle cx="40" cy="35" r="32" fill="#ed901d"/><circle cx="40" cy="32" r="31" fill="#ffce47"/><circle cx="40" cy="32" r="24" fill="#f8a11e" stroke="#fff1a1" stroke-width="3"/><path d="M40 11L46 24L61 26L50 37L53 52L40 45L27 52L30 37L19 26L34 24Z" fill="#fff3ac"/><path d="M6 3L8 9L14 11L8 13L6 19L4 13L0 11L4 9ZM72 42L74 48L80 50L74 52L72 58L70 52L64 50L70 48Z" fill="#f8a11e"/></svg>`;
function tracker() {
  const { count, last, next, percent } = milestone(state);
  const left = next - count;
  return btn(
    "milestones",
    medal +
      `<div class="grow"><div class="row"><h3>${next ? next + "-word badge" : "All badges earned!"}</h3><b>${count} / ${next ?? last}</b></div>
 <div class="track"><div style="width:${percent}%"></div></div><span>${!count ? "Recall your first 10 words to earn it" : next ? left + " more " + (left === 1 ? "word" : "words") + (last ? " · " + last + "-word badge earned" : " to your first badge") : "2,000 words recalled"}</span></div>`,
    "tracker",
  );
}
function badges() {
  const { count, next } = milestone(state);
  popup(
    "Word badges",
    `<p>You've recalled <b>${count.toLocaleString()}</b> different words on the first try. Each word counts once. Reviews keep your memory fresh and earned badges stay yours.</p><div class="badges">${milestones.map((n) => '<div class="' + (n <= count ? "earned" : n === next ? "upnext" : "locked") + '">' + medal + "<b>" + n + "</b></div>").join("")}</div>`,
  );
}
function home() {
  const p = plan();
  let list = daily(p),
    n = list.filter(due).length;
  return `<section class="hero"><button class="badge" data-a="guide" aria-label="Dutch starter lessons"><span aria-hidden="true">${active.flag}</span>${language} • 2,000 words ${icon("chevron-right")}</button><h1>${today() >= p.total ? "Goal reached!" : "Daily lesson"}</h1>
 <div class="meta">${icon("layers")}${list.length - n} new words <em></em>${icon("rotate-ccw")}${n} review${n === 1 ? "" : "s"}</div>
 ${btn("daily", (list.length ? (today() >= p.total ? "Extra lesson" : today() ? "Continue lesson" : "Start lesson") : "Practice words") + icon("arrow-right"), "primary")}</section>
 ${tracker()}${goal(p)}${btn("placement", icon("target") + "<div><h3>Vocabulary test</h3><span>Skip words you already know.</span></div>" + icon("chevron-right"), "box placement")}<h2>Practice</h2><section class="modes">${modes.map((m, i) => btn("mode" + i, draw(art[i]) + "<div><h3>" + m + "</h3><span>" + ["Review at your pace", "Train your ear", "Spell the word"][i] + "</span></div>" + icon("arrow-up-right"))).join("")}</section>
 <div class="row lower"><h2>Vocabulary</h2>${btn("p1", "Word bank " + icon("arrow-right"), "small")}</div>${stats()}`;
}
const mastered = (i) => rec(i)?.level >= 5;
const retired = (i) => state.known?.includes(i) || false;
const available = () => ids.filter((i) => !retired(i));
const bandIds = (b) => ids.slice(b * 100, b * 100 + 100);
const category = (i) => (retired(i) ? 3 : mastered(i) ? 2 : rec(i) ? 1 : 0);
const labels = ["New", "Learning", "Mastered", "Tested out"];
function stats() {
  const counts = labels.map(
    (_, k) => ids.filter((i) => category(i) === k).length,
  );
  const total = counts[2] + counts[3],
    percent = +(total / 20).toFixed(2);
  return `<section class="box atlas"><div class="row"><div><strong>${total.toLocaleString("en-US")} <small>/ 2,000</small></strong><div>Words conquered</div></div><b style="--pct:${percent}%"><span>${percent}%</span></b></div>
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
      group.filter((i) => category(i) > 1).length +
      " of 100 conquered</p>" +
      (group.some((i) => category(i) < 2)
        ? btn("test" + b, "Take vocabulary test " + icon("arrow-right"))
        : "") +
      (group.some(retired)
        ? btn("restoreBand" + b, "Return tested words to lessons")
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
  main.innerHTML = `<section class="box panel finish">${target}<h2>${r.passed.length} of ${r.sample.length} conquered</h2><p>Words you got right in both directions are now out of practice. Restore them anytime in Word bank → Tested out.</p>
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
function progress() {
  const all = Object.values(state.words),
    total = all.reduce((a, r) => a + r.count, 0);
  return `<h2>Progress</h2>${tracker()}${goal()}${stats()}${adaptive()}<section class="box panel"><h3>Learning history</h3>${[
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
    )}<small>Mastered words have passed five spaced reviews including the first successful recall. You’ll keep seeing them at longer intervals.</small></section>${btn("info", "Learning method & sources " + icon("info"), "small")}`;
}
const filters = [
  "All",
  "Saved",
  "Due",
  "Learning",
  "Mastered",
  "New",
  "Tested out",
  "In context",
  "English links",
  "False friends",
  "Verb forms",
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
          `<div class="entry"><small>${i + 1}</small>${hear(i)}<button class="grow detail" data-a="detail${i}"><strong>${deck[i][0]}</strong><br>${deck[i][1]}</button>${retired(i) ? btn("undo" + i, "Restore", "small") : mark(i)}</div>`,
      )
      .join("") +
    (list.length > limit
      ? btn("more", "Show more", "secondary")
      : list.length
        ? ""
        : "<p>No words here yet.</p>");
  icons();
}
function render() {
  head.innerHTML = `<div class="wrap">${btn("p0", '<img src="./logo.svg" alt="">Woord', "logo")}<nav>${["Learn", "Word bank", "Progress"].map((t, i) => btn("p" + i, icon(["house", "book-open", "chart-no-axes-column"][i]) + t, page === i ? "active" : "")).join("")}</nav><aside>${btn("p2", flame + streak(), "fire", "Day streak: " + streak())}${btn("settings", icon("settings"), "", "Settings")}</aside></div>`;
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
    return toast("All words tested out. Restore some in the word bank.");
  navigator.storage?.persist?.().catch(() => {});
  round = {
    badge: milestone(state).last,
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
          [1, 3, 5, 7].includes(rec(i)?.level) &&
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
    const earned = milestone(state).last;
    const pending = plan().total - today();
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
    main.innerHTML = `<section class="box panel finish">${earned > r.badge ? '<div class="celebrate">' + medal + "</div><h2>" + earned + "-word badge earned!</h2>" : target + "<h2>Session complete!</h2>"}<p>${r.score} of ${r.total} correct on the first try</p>${tracker()}${followup}${btn("exit", followup ? "Finish for now" : "Done", followup ? "small" : "primary")}</section>`;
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
 <div id="actions">${
   intro
     ? btn("next", "Continue " + icon("arrow-right"), "primary")
     : cards
       ? btn("flip", "Show meaning", "primary")
       : typing
         ? `<form><input required autofocus autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${language} · ${nl[0] + "_".repeat(nl.length - 1)}">` +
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
  if (r.sample) {
    if (ok && !r.item.spell) r.correct.push(i);
    if (ok && r.item.spell && r.correct.includes(i)) {
      r.passed.push(i);
      setKnown([i], true);
    }
    r.done++;
    $(".unsure")?.remove();
  } else if (!retry) {
    state.plan ??= { months: 12, start: Date.now() };
    let w = rec(i) || { first: day(), level: 0, count: 0, right: 0 };
    if (w.level >= 5) w.reached = true;
    observe(state, w, deck[i][0], ok, Date.now());
    if (ok) {
      if (!rec(i) || due(i)) w.level = Math.min(7, w.level + 1);
      if (w.level >= 5) w.reached = true;
      w.right++;
      r.score++;
    } else w.level = 0;
    w.count++;
    if (!ok || due(i) || !w.due)
      w.due = Date.now() + intervals[w.level] * 86400000;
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
    `<div class="row"><div><h3>${ok ? "Correct!" : r.sample ? "Keep practicing" : retry ? "Review again later" : "Let’s revisit this"}</h3>${deck[i][0]} — ${deck[i][1]}</div>${hear(i)}</div>${!ok && !r.sample ? example(i) : ""}${btn("next", "Continue", "primary")}`;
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
    '<div class="row sheet-title"><h3>' +
    t +
    "</h3>" +
    btn("close", icon("x"), "", "Close") +
    "</div>" +
    s;
  icons();
  modal.showModal();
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
      btn("backupHelp", "How backups work" + icon("info")) +
      btn("export", "Save JSON to Files" + icon("download")) +
      btn("import", "Restore from JSON" + icon("upload")) +
      '<input hidden type=file accept=".json,application/json">' +
      '</section><h4>About Woord</h4><section class="settings-group">' +
      btn("install", "Install on iPhone" + icon("smartphone")) +
      btn("info", "Learning method & sources" + icon("info")) +
      "</section><small>Progress saves automatically in Woord. Save a JSON file to iCloud Drive for a separate backup.</small>",
  );
  $("dialog input").onchange = restore;
}
async function restore(e) {
  let data;
  try {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    data = parseBackup(await file.text(), deck.length);
  } catch {
    return alert("Invalid Woord backup. Progress has not been changed.");
  }
  if (
    !confirm(
      `Replace Dutch progress with this backup?\n\n${Object.keys(data.words).length} studied · ${data.known?.length || 0} tested out`,
    )
  )
    return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    return alert("Could not restore progress. Check available storage.");
  }
  state = data;
  modal.close();
  render();
  toast("Backup restored");
}
document.onsubmit = (e) => {
  e.preventDefault();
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
  if (a === "update") return update(b);
  if (a === "placement") {
    const first = ids.find((i) => category(i) < 2);
    if (first === undefined) return toast("All 2,000 words conquered!");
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
              title + "<small>" + count + " / 10 seen</small>",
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
      alert("Appearance changed for this session only.");
    }
    return settings();
  }
  if (a === "settings") settings();
  if (a === "backupHelp")
    popup(
      "How backups work",
      `<p>One JSON file contains your Dutch study plan, practice history, review schedule, bookmarks, placement results and smart review model.</p>
 <h4>In Files or iCloud Drive</h4><p>Tap <b>Save JSON to Files</b>. On iPhone, choose Save to Files if prompted or check Downloads. Keep the file in iCloud Drive to transfer it to another phone.</p>
 <p>To restore, tap <b>Restore from JSON</b>, choose the file and confirm. This replaces your Dutch progress. Export a fresh copy first if you want to keep both versions.</p>
 <p>Backups are manual. Woord doesn’t sync changes between devices.</p>` +
        btn("settings", "Back to Settings", "primary"),
    );
  if (a === "milestones") badges();
  if (a === "timeline") timeline();
  if (a === "goal") compareGoals();
  if (/^set\d/.test(a)) {
    if (!state.plan || state.plan.months !== n || plan().behind)
      state.plan = { months: n, start: Date.now() };
    save();
    modal.close();
    render();
  }
  if (a === "install")
    popup(
      "Install on iPhone",
      "<p>Open this site in Safari. Tap Share, then Add to Home Screen. Enable Open as Web App if shown, then tap Add.</p><p>Open the installed app online once before going offline. Safari and the installed app may have separate progress. Use Export and Restore to transfer it.</p>",
    );
  if (a === "info")
    popup(
      "How Woord works",
      `<p>Recall words before revealing their meanings. Reviews come first. Correct answers when due schedule practice after 1, 3, 7, 14, 30, 60 and 120 days. A miss resets the interval to 10 minutes and adds a retry.</p><p>Research supports <a href="https://doi.org/10.1111/lang.12479">spreading practice over time</a> and <a href="https://doi.org/10.1126/science.1152408">testing again after success</a>. The intervals, starter sequence and mastery threshold are Woord’s design choices. <a href="https://doi.org/10.1111/0023-8333.00110">Similar words</a> can be easier to learn. English links are hints and never count as a correct answer.</p><p>2,000 word forms from <a href="https://github.com/hermitdave/FrequencyWords">Hermit Dave’s FrequencyWords</a> (OpenSubtitles 2018), filtered and translated under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Includes slang and adult language. Meanings depend on context. Supplement with real conversations.</p><p><a href="./credits.html">Pronunciation sources and credits</a></p>`,
    );
  if (a === "export") {
    let link = document.createElement("a");
    link.download = "woord-dutch-" + day() + ".json";
    let json;
    try {
      json = makeBackup(state, deck.length);
    } catch {
      return alert("Could not export Dutch progress.");
    }
    link.href = URL.createObjectURL(
      new Blob([json], {
        type: "application/json",
      }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  if (a === "import") $("dialog input").click();
};
render();

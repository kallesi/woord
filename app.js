import examples from "./examples.json";
import "@fontsource-variable/nunito";
import "./style.css";
import deck from "./deck.json";
import {
  createIcons,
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
const key = "woord-v1",
  ids = deck.map((_, i) => i),
  modes = ["Flashcards", "Listening", "Typing"];
const day = (offset = 0) => {
  let d = new Date();
  d.setDate(d.getDate() + offset);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
};
let state = { goal: 10, words: {}, stars: [], days: {} },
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
  due = (i) => rec(i)?.due <= Date.now(),
  star = (i) => state.stars.includes(i);
const streak = () => {
  let n = 0,
    start = state.days[day()] ? 0 : 1;
  while (state.days[day(-start - n)]) n++;
  return n;
};
const today = () => state.days[day()]?.length || 0;
function daily() {
  const reviews = ids.filter(due).sort((a, b) => rec(a).due - rec(b).due);
  const size = Math.max(1, state.goal - today());
  return reviews
    .concat(ids.filter((i) => !rec(i)))
    .slice(0, today() >= state.goal ? 10 : size);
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
function goal() {
  return `<section class="goal box">${target}<div class="grow"><div class="row"><h3>Daily goal</h3>${btn("goal", today() + " / " + state.goal + " words " + icon("chevron-right"), "small")}</div>${meter(today() / state.goal)}</div>${week()}</section>`;
}
function home() {
  let list = daily(),
    n = list.filter(due).length;
  return `<section class="hero"><div class="badge"><span></span>Dutch • 2,000 words</div><h1>${today() >= state.goal ? "Goal reached!" : "Daily lesson"}</h1>
 <div class="meta">${icon("layers")}${list.length - n} new words <em></em>${icon("rotate-ccw")}${n} review${n === 1 ? "" : "s"}</div>
 ${btn("daily", (list.length ? (today() >= state.goal ? "Extra lesson" : today() ? "Continue lesson" : "Start lesson") : "Practice words") + icon("arrow-right"), "primary")}</section>
 ${goal()}<h2>Practice</h2><section class="modes">${modes.map((m, i) => btn("mode" + i, draw(art[i]) + "<div><h3>" + m + "</h3><span>" + ["Review at your pace", "Train your ear", "Spell the word"][i] + "</span></div>" + icon("arrow-up-right"))).join("")}</section>
 <div class="row lower"><h2>Vocabulary</h2>${btn("p1", "Word bank " + icon("arrow-right"), "small")}</div>${stats()}`;
}
const mastered = (i) => rec(i)?.level >= 5;
function stats() {
  let known = ids.filter(mastered).length,
    seen = Object.keys(state.words).length;
  return `<section class="box summary">${[
    ["New", 2000 - seen],
    ["Learning", seen - known],
    ["Mastered", known],
  ]
    .map(
      ([t, n]) =>
        "<div><strong>" +
        n.toLocaleString("en-US") +
        "</strong>" +
        t +
        "</div>",
    )
    .join("")}</section>`;
}
function progress() {
  const all = Object.values(state.words),
    total = all.reduce((a, r) => a + r.count, 0);
  return `<h2>Progress</h2>${goal()}${stats()}<section class="box panel"><h3>Learning history</h3>${[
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
const filters = ["All", "Saved", "Due", "Learning", "Mastered", "New"];
const filtered = () =>
  ids.filter(
    (i) =>
      [true, star(i), due(i), rec(i) && !mastered(i), mastered(i), !rec(i)][
        filter
      ] &&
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
const hear = (i) => btn("hear" + i, icon("volume-2"), "sound", "Hear Dutch");
function bank() {
  return `<h2>Word bank</h2><label>${icon("search")}<input type="search" placeholder="Search Dutch or English" maxlength="60"></label><div class="filters">${filters.map((t, i) => btn("f" + i, t, i === filter ? "active" : "")).join("")}</div><article></article>`;
}
let limit = 60;
function results() {
  const list = filtered();
  $("article").innerHTML =
    `<div class="row"><b>${list.length} words</b>${list.length ? btn("custom", "Practice set " + icon("arrow-right"), "small") : ""}</div>` +
    list
      .slice(0, limit)
      .map(
        (i) =>
          `<div class="entry"><small>${i + 1}</small>${hear(i)}<div class="grow"><strong>${deck[i][0]}</strong><br>${deck[i][1]}</div>${mark(i)}</div>`,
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
  if (page === 1) {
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
  const failed = () =>
    toast("Dutch audio unavailable. Install a Dutch voice or use flashcards.");
  if (!window.speechSynthesis) return failed();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(deck[i][0]);
  u.lang = "nl-NL";
  u.rate = 0.85;
  const v = speechSynthesis.getVoices().find((v) => v.lang.startsWith("nl"));
  if (v) u.voice = v;
  u.onerror = (e) => {
    if (!["canceled", "interrupted"].includes(e.error)) failed();
  };
  speechSynthesis.speak(u);
}
function start(mode, list) {
  if (!list.length) list = shuffle(ids).slice(0, 10);
  navigator.storage?.persist?.().catch(() => {});
  round = { mode, total: list.length, score: 0, queue: [], done: 0 };
  for (let j = 0; j < list.length; j += 4) {
    const group = list.slice(j, j + 4);
    if (mode === "Daily lesson")
      round.queue.push(
        ...group.filter((i) => !rec(i)).map((i) => ({ i, intro: true })),
      );
    round.queue.push(...shuffle(group).map((i) => ({ i })));
  }
  head.hidden = true;
  main.className = "lesson";
  next();
}
function example(i) {
  return examples[i]
    ? "<p>" + examples[i][0] + "<br><small>" + examples[i][1] + "</small></p>"
    : "";
}
function next() {
  window.scrollTo(0, 0);
  const r = round;
  r.item = r.queue.shift();
  if (!r.item) {
    main.innerHTML = `<section class="box panel finish">${target}<h2>Session complete!</h2><p>${r.score} of ${r.total} correct on the first try</p>${btn("exit", "Done", "primary")}</section>`;
    icons();
    return;
  }
  const { i, intro } = r.item,
    [nl, en] = deck[i],
    listen = r.mode === "Listening",
    typing = r.mode === "Typing",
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
  main.innerHTML = `<div class="row">${btn("exit", icon("x"), "", "End session")}${meter(r.done / r.total)}<b>${r.done} / ${r.total}</b></div><h2>${intro ? "New word" : cards ? "Recall the meaning" : typing ? "Type in Dutch" : listen ? "What did you hear?" : "Choose the meaning"}</h2>
 <section class="box prompt"><div class="row"><small>#${i + 1} · ${r.mode}</small>${mark(i)}</div><h1>${listen ? "" : typing ? en : nl} ${typing ? "" : hear(i)}</h1>${intro ? "<h3>" + en + "</h3>" + example(i) : ""}</section>
 <div id="actions">${
   intro
     ? btn("next", "Continue " + icon("arrow-right"), "primary")
     : cards
       ? btn("flip", "Show meaning", "primary")
       : typing
         ? `<form><input required autofocus autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Dutch · ${nl[0] + "_".repeat(nl.length - 1)}">` +
           btn("submit", "Check", "primary") +
           "</form>"
         : '<div class="opts">' +
           shuffle(opts)
             .map((k) => btn("answer" + k, deck[k][1], "box"))
             .join("") +
           "</div>"
 }</div><div id="feedback"></div>`;
  icons();
  if (typing) $("input").focus();
  if (listen) speak(i);
}
function answer(ok) {
  let r = round;
  if (r.lock) return;
  r.lock = true;
  let { i, retry } = r.item;
  if (!retry) {
    let w = rec(i) || { level: 0, count: 0, right: 0 };
    if (ok) {
      if (!rec(i) || due(i)) w.level = Math.min(7, w.level + 1);
      w.right++;
      r.score++;
    } else w.level = 0;
    w.count++;
    if (!ok || due(i) || !w.due)
      w.due =
        Date.now() + [10 / 1440, 1, 3, 7, 14, 30, 60, 120][w.level] * 86400000;
    state.words[i] = w;
    let d = (state.days[day()] ??= []);
    if (!d.includes(i)) d.push(i);
    save();
  }
  if (!ok && !retry) r.queue.splice(3, 0, { i, retry: true });
  else r.done++;
  document.querySelectorAll(".opts button").forEach((b) => {
    b.disabled = true;
    if (b.dataset.a === "answer" + i) b.classList.add("correct");
  });
  if (!$(".opts")) $("#actions").innerHTML = "";
  $("#feedback").innerHTML =
    `<div class="row"><div><h3>${ok ? "Correct!" : retry ? "Review again later" : "Let’s revisit this"}</h3>${deck[i][0]} — ${deck[i][1]}</div>${hear(i)}</div>${btn("next", "Continue", "primary")}`;
  icons();
  $("#feedback button.primary").scrollIntoView({ block: "nearest" });
}
function popup(t, s) {
  modal.innerHTML =
    '<div class="row"><h3>' +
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
    btn("goal", "Daily goal · " + state.goal + " words" + icon("target")) +
      btn("export", "Export progress" + icon("download")) +
      btn("import", "Restore backup" + icon("upload")) +
      '<input hidden type=file accept=".json,application/json">' +
      btn("install", "Install on iPhone" + icon("smartphone")) +
      btn("info", "Learning method & sources" + icon("info")) +
      "<small>Progress stays on this device. Save a backup to Files regularly. Clearing app data can erase progress.</small>",
  );
  $("dialog input").onchange = restore;
}
async function restore(e) {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const s = JSON.parse(await file.text());
    const valid = (i) => Number.isInteger(i) && i >= 0 && i < 2000;
    if (
      s.version !== 1 ||
      ![5, 10, 15, 20, 30].includes(s.goal) ||
      !s.stars.every(valid) ||
      !Object.entries(s.words).every(
        ([i, w]) =>
          valid(+i) &&
          String(+i) === i &&
          Number.isFinite(w.due) &&
          Number.isInteger(w.level) &&
          w.level >= 0 &&
          w.level <= 7 &&
          Number.isInteger(w.count) &&
          Number.isInteger(w.right),
      ) ||
      !Object.entries(s.days).every(
        ([d, v]) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(d) && v.every(valid),
      )
    )
      throw Error();
    if (
      confirm(
        "Replace progress on this device with the backup of " +
          Object.keys(s.words).length +
          " words?",
      )
    ) {
      state = s;
      save();
      modal.close();
      render();
    }
  } catch {
    alert("Invalid Woord backup. Progress has not been changed.");
  }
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
  if (a === "daily") start("Daily lesson", daily());
  if (a.startsWith("mode")) {
    let pool = ids.filter((i) => rec(i) || star(i));
    start(
      modes[n],
      shuffle(pool.length ? pool : ids.slice(0, 10)).slice(0, 10),
    );
  }
  if (a === "custom") start("Flashcards", shuffle(filtered()).slice(0, 10));
  if (a === "exit") {
    window.speechSynthesis?.cancel();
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
  if (a === "settings") settings();
  if (a === "goal")
    popup(
      "Daily goal",
      "<p>Count each word once per day, including reviews.</p>" +
        [5, 10, 15, 20, 30]
          .map((v) =>
            btn(
              "set" + v,
              v + " words" + (v === state.goal ? icon("check") : ""),
            ),
          )
          .join(""),
    );
  if (/^set\d/.test(a)) {
    state.goal = n;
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
      `<p>Recall words before revealing their meanings. Reviews come first. Correct answers when due schedule practice after 1, 3, 7, 14, 30, 60 and 120 days. A miss resets the interval to 10 minutes and adds a retry.</p><p>This schedule is a heuristic based on <a href="https://doi.org/10.1037/0033-2909.132.3.354">spacing</a> and <a href="https://doi.org/10.1111/j.1467-9280.2006.01693.x">retrieval practice</a>.</p><p>2,000 word forms from <a href="https://github.com/hermitdave/FrequencyWords">Hermit Dave’s FrequencyWords</a> (OpenSubtitles 2018), filtered and translated under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Includes slang and adult language. Meanings depend on context. Supplement with real conversations.</p>`,
    );
  if (a === "export") {
    let link = document.createElement("a");
    link.download = "woord-" + day() + ".json";
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify({ ...state, version: 1 })], {
        type: "application/json",
      }),
    );
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  if (a === "import") $("dialog input").click();
};
render();

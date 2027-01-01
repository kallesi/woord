import { launchBrowser } from "../scripts/browser.ts";
import type { Progress, Deck } from "../src/model.ts";
declare global {
  interface Window {
    played: number;
    sharedFile: {
      courses: { nl: Progress };
      wordIndex: Record<string, string>;
    };
    selectedName: string;
    backupText: string;
    saved: boolean;
  }
}
import { preview } from "vite";
const server = await preview({ preview: { port: 4191, strictPort: true } });
import { devices } from "playwright";
import assert from "node:assert/strict";
const browser = await launchBrowser();
const p = await browser.newPage();
p.on("pageerror", console.error);
p.setDefaultTimeout(2500);
p.setDefaultNavigationTimeout(15000);
await p.addInitScript(() => {
  // Exercise the file sharing and download paths even after a reload.
  Object.defineProperty(window, "showSaveFilePicker", {
    configurable: true,
    value: undefined,
  });
  window.played = 0;
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    this.onended = () => window.played++;
    return play.call(this);
  };
});
await p.goto("http://localhost:4191/");
assert.equal(await p.locator('[data-a="drive"]').count(), 0);
await p.locator('[data-a="startRestore"]').waitFor();
await p.click('[data-a="offline"]');
await p.waitForSelector(".hero");
await p.evaluate(() => document.fonts.ready);
await p.locator(".hero h1").dblclick();
assert.equal(await p.evaluate(() => getSelection()!.toString()), "");
await p.keyboard.press("Control+a");
assert.equal(await p.evaluate(() => getSelection()!.toString()), "");
assert.equal(
  await p
    .locator(".hero h1")
    .evaluate((el) =>
      el.dispatchEvent(new Event("copy", { bubbles: true, cancelable: true })),
    ),
  false,
);

for (let width of [1280, 768, 320, 390]) {
  await p.setViewportSize({ width, height: 900 });
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  await p.screenshot({ path: "test-results/" + width + ".png" });
  const bar = p.locator("header");
  const before = await bar.boundingBox();
  assert.ok((await p.locator(".hero").boundingBox())!.y >= before!.height);
  await p.evaluate(() => window.scrollTo(0, 320));
  assert.ok(await p.evaluate(() => window.scrollY > 0));
  assert.deepEqual(await bar.boundingBox(), before);
  assert.notEqual(
    await bar.evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgba(0, 0, 0, 0)",
  );
  await p.screenshot({ path: "test-results/scrolled-" + width + ".png" });
  await p.evaluate(() => window.scrollTo(0, 0));
}
const click = async (a: string) => {
  await p.click('[data-a="' + a + '"]');
  // Both panels are mounted during a tab slide. Inspect the settled screen.
  if (/^p[012]$/.test(a))
    await p.waitForSelector(".tab-layer", { state: "detached" });
};
const state = () => p.evaluate(() => JSON.parse(localStorage["woord-v1"]));
await p.evaluate(() => navigator.serviceWorker.ready);
await p.context().setOffline(true);
await p.reload();
await click("context");
assert.match(await p.innerText("[role=status]"), /daily lesson/);
assert.equal(await p.locator(".prompt").count(), 0);
const theme = () => p.locator("html").getAttribute("data-theme");
await p.emulateMedia({ colorScheme: "dark" });
await p.waitForSelector('html[data-theme="dark"]');
for (const width of [1280, 390]) {
  await p.setViewportSize({ width, height: 900 });
  await p.screenshot({
    path: "test-results/night" + width + ".png",
    fullPage: true,
  });
}
await click("settings");
assert.equal(
  await p
    .locator("dialog [data-a=close]")
    .evaluate((el) => getComputedStyle(el).outlineStyle),
  "none",
);
await p.keyboard.press("Tab");
assert.equal(
  await p.evaluate(() => (document.activeElement as HTMLElement).dataset.a),
  "close",
);
assert.equal(
  await p
    .locator("dialog [data-a=close]")
    .evaluate((el) => getComputedStyle(el).outlineStyle),
  "solid",
);
await click("appearance");
assert.equal(await p.locator(".scheme button").count(), 3);
assert.equal(await p.getAttribute("[data-a=theme0]", "aria-pressed"), "true");
await click("theme1");
assert.equal(await theme(), "light");
await click("appearance");
await click("theme2");
await p.emulateMedia({ colorScheme: "light" });
await p.reload();
assert.equal(await theme(), "dark");
await click("p1");
await p.screenshot({ path: "test-results/wordsdark.png" });
await click("p0");
await click("expandGoals");
assert.match(
  (await p.getAttribute(".forecast-card", "aria-label"))!,
  /6 months/,
);
assert.match(await p.innerText(".mastery-numbers"), /0 \/ 2,000 mastered/);
assert.equal(
  await p.locator(".mastery-line span").evaluate((el) => el.style.width),
  "0%",
);
const initialDate = await p.innerText(".forecast-card strong");
await click("forecast");
assert.equal(await p.innerText(".forecast-summary h3"), initialDate);
await p
  .locator("dialog")
  .screenshot({ path: "test-results/woord-master-date.png" });
await click("close");
await click("goal");
await p.locator("dialog").screenshot({ path: "test-results/plans.png" });
await click("set2");
assert.notEqual(await p.innerText(".forecast-card strong"), initialDate);
await click("settings");
await p.locator("dialog [data-a=info]").click();
assert.equal(await p.locator(".study a[href^='https://doi.org/']").count(), 11);
await p.locator(".study summary").first().click();
assert.match(await p.innerText(".study[open]"), /80%/);
assert.ok(
  await p.locator("dialog").evaluate((el) => el.scrollWidth <= el.clientWidth),
);
await p.screenshot({ path: "test-results/woord-research.png" });
await click("close");
const beforeGame = await state();
await click("match");
const matches = await p
  .locator(".board [lang=nl] button")
  .evaluateAll((els) => els.map((el) => el.dataset.a!.slice(2)));
assert.equal(matches.length, 4);
await click("nl" + matches[0]);
await click("en" + matches[1]);
assert.equal(await p.locator(".pair.wrong").count(), 2);
await p.screenshot({ path: "test-results/woord-match.png" });
for (const id of matches) {
  await click("en" + id);
  await click("nl" + id);
}
assert.equal(await p.locator(".pair.matched").count(), 8);
await click("match");
assert.equal(await p.innerText("#score"), "0 / 4");
await click("exit");
const played = await state();
assert.deepEqual(played.words, beforeGame.words);
assert.equal(played.activity[matches[0]].match.attempts, 2);
assert.equal(played.activity[matches[0]].match.correct, 1);
assert.match(await p.innerText(".garden"), /0 \/ 2,000/);
await click("garden");
assert.match(await p.innerText("dialog"), /tulips grow/);
await click("close");
await click("guide");
assert.equal(await p.locator("dialog [data-a^=topic]").count(), 10);
await click("close");
await click("daily");
assert.match(await p.innerText(".prompt"), /Hallo, hoe gaat het/);
const deck: Deck = JSON.parse(
  (await import("node:fs")).readFileSync("data/deck.json", "utf8"),
);
let attempts = 0;
while (await p.locator(".prompt").count()) {
  if (await p.locator(".opts, .letters").count()) {
    const id = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
    if (attempts++ === 0)
      await p.click('.opts button:not([data-a="answer' + id + '"])');
    else if (await p.locator(".letters").count()) {
      for (const c of deck[id][0])
        await p
          .locator(".letters button:enabled")
          .filter({ hasText: c })
          .first()
          .click();
    } else await click("answer" + id);
    if (attempts === 21) {
      await click("adjust");
      await click("guessed");
      assert.equal((await state()).activity[id].repeat.correct, 0);
      await click("adjust");
      await click("guessed");
    }
    if (attempts === 1) {
      await click("adjust");
      await click("guessed");
      assert.equal((await state()).words[id].guessedWrong, 1);
      await click("adjust");
      await click("guessed");
      assert.equal((await state()).words[id].guessedWrong, undefined);
      await p.screenshot({ path: "test-results/answerdark.png" });
      const fill = (sel: string) =>
        p.locator(sel).evaluate((el) => getComputedStyle(el).backgroundColor);
      assert.notEqual(await fill(".opts .correct"), await fill(".opts .wrong"));
    }
  }
  await click("next");
}
assert.equal(attempts, 21);
assert.match(await p.innerText(".finish"), /20 \/ 21/);
const completed = await state();
for (const id of Object.keys(completed.words)) {
  assert.equal(completed.words[id].count, 1);
  assert.equal(completed.activity[id].intro, 1);
  assert.deepEqual(completed.activity[id].repeat, {
    attempts: 1,
    correct: 1,
    guesses: 0,
  });
}
assert.equal(
  Object.values(completed.activity).filter((a: any) => a.retry).length,
  1,
);
assert.match(await p.innerText(".tracker"), /1 more word/);
assert.match(await p.innerText(".tracker"), /New words studied\s*10 \/ 25/);
assert.match(await p.innerText(".tracker"), /Words recalled\s*9 \/ 10/);
await p.screenshot({ path: "test-results/woord-milestones.png" });
await p.evaluate(() => {
  Object.defineProperty(navigator, "canShare", {
    configurable: true,
    value: () => true,
  });
  Object.defineProperty(navigator, "share", {
    configurable: true,
    value: async ({ files }: { files: File[] }) => {
      window.sharedFile = JSON.parse(await files[0].text());
    },
  });
});
await click("shareFile");
await p.waitForFunction(() => window.sharedFile);
assert.deepEqual(
  await p.evaluate(() => window.sharedFile.courses.nl),
  await state(),
);
assert.ok(
  Object.values(await p.evaluate(() => window.sharedFile.wordIndex)).includes(
    "hallo",
  ),
);
await p.evaluate(() => {
  Reflect.deleteProperty(navigator, "canShare");
  Reflect.deleteProperty(navigator, "share");
});
await click("milestones");
await p.waitForSelector(".badges .upnext");
await click("close");
assert.equal(Object.keys((await state()).words).length, 10);
await click("exit");
await click("p1");
await p.fill("input", "hallo");
await p.locator(".detail").first().click();
await p.click(".word-recall summary");
assert.match(await p.innerText(".word-recall"), /Stability/);
await click("close");
await p.fill("input", "slim");
await p.locator(".detail").first().click();
assert.match(await p.innerText("dialog"), /slank/);
assert.match(await p.innerText("dialog"), /Study effort · 1×/);
await click("close");
await p.fill("input", "test");
await p.keyboard.press("Control+a");
await p.keyboard.type("fiets");
assert.equal(await p.inputValue("input"), "fiets");
await p.fill("input", "water");
await p.locator(".entry button:last-child").first().click();
assert.equal((await state()).stars.length, 1);
await click("settings");
await click("voice");
await click("offlineVoice");
await p.waitForFunction(() => window.played > 0, null, { timeout: 6000 });
await click("backupHelp");
await p.getByText("In Files or iCloud Drive", { exact: true }).waitFor();
await p.locator("dialog [data-a=settings]").click();
assert.doesNotMatch(await p.innerText("dialog"), /Download JSON/);
assert.equal(await p.locator('dialog [data-a="shareFile"]').count(), 1);
let dl = p.waitForEvent("download");
await click("shareFile");
let file = await (await dl).path();
const exported = JSON.parse(
  (await import("node:fs")).readFileSync(file, "utf8"),
);
assert.deepEqual(Object.keys(exported.courses), ["nl"]);
assert.deepEqual(exported.courses.nl, await state());
await click("close");
await click("p0");
await click("expandGoals");
await click("goal");
await click("timeline");
await p.locator("dialog [data-a=goal]").click();
await click("set36");
assert.match(await p.innerText(".goal"), /2 \/ 2 new/);
assert.match(await p.innerText(".today-detail"), /8 extra new/);
assert.match(await p.innerText(".garden"), /10 \/ 2,000/);
assert.equal(
  await p.locator(".goal .meter div").evaluate((el) => el.style.width),
  "100%",
);
assert.match(await p.innerText(".timeline"), /Target/);
await click("goal");
await click("set3");
const goalNow = await p.innerText(".goal");
const forecastNow = await p.innerText(".forecast-card");
assert.match(forecastNow, /0.09%/);
assert.match(forecastNow, /10 in progress/);
await click("forecast");
assert.match(await p.innerText(".forecast-summary"), /0.09%/);
assert.match(await p.innerText("dialog"), /9 \/ 10,000 mastery steps/);
await click("close");
assert.match(goalNow, /10 \/ 3\d new/);
assert.match(await p.innerText(".garden"), /10 \/ 2,000/);
await click("p2");
assert.equal(await p.innerText(".goal"), goalNow);
assert.equal(await p.innerText(".forecast-card"), forecastNow);
assert.match(await p.innerText(".garden"), /10 \/ 2,000/);
await click("p0");
assert.equal((await state()).plan.months, 3);
await click("settings");

await p.setInputFiles("dialog input", file);
await p.locator("dialog [data-a=settings]").click();
assert.equal((await state()).plan.months, 3);
await p.setInputFiles("dialog input", file);
await click("restoreNow");
await p.waitForSelector("dialog", { state: "hidden" });
assert.equal((await state()).plan.months, 2);
await click("mode2");
await p.fill("input", "x".repeat(24));
await p.waitForSelector("#feedback .primary");
await click("exit");
await click("mode0");
await click("flip");
await click("hit");
await click("exit");
await p.evaluate(() => {
  window.played = 0;
});
await click("mode1");
const listeningId = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
assert.equal((await state()).activity[listeningId]?.replay, undefined);
await click("hear" + listeningId);
assert.equal((await state()).activity[listeningId].replay, 1);
await p.waitForFunction(() => window.played > 0, null, { timeout: 6000 });
await p.click(".opts button");
await click("exit");
await p.reload();
assert.equal((await state()).stars.length, 1);
await click("placement");
await click("begin");
let missed;
for (let j = 0; j < 20; j++) {
  const id = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
  if (j === 0) {
    missed = id;
    await click("miss");
  } else if (j < 10) await click("answer" + id);
  else {
    await p.fill("input", deck[id][0]);
    await p.waitForSelector("#feedback .primary");
  }
  await click("next");
}
assert.equal((await state()).known.length, 9);
await click("skipBand");
assert.equal((await state()).known.length, 99);
assert.ok(!(await state()).known.includes(missed));
await p.reload();
await click("settings");
assert.equal(
  await p.locator('[data-a="snapshot"], [data-a="rollback"]').count(),
  0,
);
const secondDownload = p.waitForEvent("download");
await click("shareFile");
const secondFile = await (await secondDownload).path();
assert.equal(
  await p.evaluate(() => localStorage.getItem("woord-backup-all-v2")),
  null,
);
await p.screenshot({ path: "test-results/settings.png" });
await click("close");
await click("p2");
await p.locator(".atlas").screenshot({ path: "test-results/atlas.png" });
await click("band0");
await click("restoreBand0");
await click("close");
assert.equal((await state()).known.length, 0);
await click("settings");
await p.setInputFiles("dialog input", secondFile);
await click("restoreNow");
await p.waitForSelector("dialog", { state: "hidden" });
assert.equal((await state()).known.length, 99);
await click("p0");
await click("settings");
await click("update");
assert.match(await p.innerText('[data-a="update"]'), /Connect/);
await click("close");
await p.context().setOffline(false);
await click("settings");
await click("update");
await p.getByText("App is up to date").waitFor({ timeout: 10000 });
await click("close");
assert.equal((await state()).known.length, 99);
await click("settings");
await click("appearance");
await click("theme0");
assert.equal(await theme(), "light");
await click("close");
await p.evaluate((deck) => {
  const s: Progress = JSON.parse(localStorage["woord-v1"]);
  s.known = [];
  s.days = {}; // Simulate the following day.
  delete s.words[deck.findIndex(([word]) => word === "water")];
  for (const w of Object.values(s.words)) {
    w.level = 1;
    w.first = "2024-1-1";
    w.due = Date.now() - 10000;
  }
  localStorage["woord-v1"] = JSON.stringify(s);
}, deck);
await p.reload();
await click("daily");
await p.waitForSelector(".prompt h1 .word-blank");
const reviewId = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
await p.fill("input", deck[reviewId][0]);
await p.waitForSelector("#feedback .primary");
assert.equal((await state()).words[reviewId].level, 2);
await click("exit");
await click("expandGoals");
assert.match(await p.innerText(".today-detail"), /1 reviewed/);
assert.match(await p.innerText(".goal"), /0 \/ \d+ new/);
await click("guide");
await click("topic1");
assert.match(await p.innerText(".prompt"), /Mag ik wat water/);
for (let i = 0; i < 4; i++) await click("next");
await click("guess");
const guessedId = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
await click("answer" + guessedId);
assert.match(await p.innerText("#feedback"), /Correct guess/);
// Choice persistence deliberately follows the feedback paint.
await p.waitForFunction(
  (id) => JSON.parse(localStorage["woord-v1"]).words[id]?.level === 0,
  guessedId,
);
assert.equal((await state()).words[guessedId].level, 0);
await click("exit");
await p.evaluate((id) => {
  const s: Progress = JSON.parse(localStorage["woord-v1"]);
  s.days = {};
  s.words = {
    [id]: {
      ...s.words[id],
      level: 5,
      last: Date.now() - 31 * 86400000,
      due: Date.now() - 1000,
      first: "2024-1-1",
    },
  };
  localStorage["woord-v1"] = JSON.stringify(s);
}, reviewId);
await p.reload();
await click("daily");
await p.fill("input", deck[reviewId][0]);
await p.waitForSelector("#feedback .primary");
assert.equal((await state()).words[reviewId].check30.passed, true);
await click("exit");
await click("p2");
assert.match(await p.innerText(".retention"), /1 of 1/);
assert.match(await p.innerText(".recall-summary"), /1 word scored/);
await click("checks");
assert.match(await p.innerText(".entry"), /Passed/);
await click("p0");
await click("context");
await p.waitForSelector(".sentence .word-blank");
const gapId = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
assert.equal(gapId, reviewId);
assert.match(await p.innerText(".lesson > .row"), /0 \/ 1/);
await p.fill("input", deck[gapId][0]);
await p.waitForSelector("#feedback .primary");
assert.equal((await state()).words[gapId].context, true);
assert.ok(await p.locator("#feedback [lang=nl]").count());
await click("exit");
await click("p2");
assert.equal(await p.locator(".band-scores").count(), 3);
await click("criteria");
assert.match(await p.innerText("dialog"), /CEFR/);
await click("close");
await click("gapBand2");
await p.waitForSelector(".sentence .word-blank");
await click("miss");
await click("exit");
await click("listenBand1");
const audioId = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
await p.waitForTimeout(500);
await click("answer" + audioId);
await p.waitForFunction(
  (id) =>
    JSON.parse(localStorage["woord-v1"]).words[id]?.selection?.mode ===
    "listening",
  audioId,
);
const timed = (await state()).words[audioId];
assert.equal(timed.selection?.mode, "listening");
assert.ok(timed.selection.ms >= 450);
await click("adjust");
await click("guessed");
const guessed = (await state()).words[audioId];
assert.equal(guessed.count, timed.count);
assert.equal(guessed.listening, false);
assert.equal(guessed.selection, undefined);
await click("adjust");
await click("guessed");
assert.deepEqual((await state()).words[audioId], timed);
assert.equal((await state()).words[audioId].listening, true);
const beforeReplay = (await state()).activity[audioId]?.replay;
await p.click("#feedback .sound");
assert.equal((await state()).activity[audioId]?.replay, beforeReplay);
await click("exit");
assert.match(await p.innerText("[data-a=listenBand1]"), /1\/1/);
const mobile = await browser.newPage({ ...devices["Pixel 7"] });
await mobile.goto("http://localhost:4191/");
await mobile.click('[data-a="offline"]');
await mobile.evaluate(() => navigator.serviceWorker.ready);
const tap = (a: string) => mobile.tap('[data-a="' + a + '"]');
assert.deepEqual(
  await mobile.evaluate(() =>
    [1, 2, 1, 0].map((n, index) => {
      const touches = Array.from(
        { length: n },
        (_, identifier) => new Touch({ target: document.body, identifier }),
      );
      document.body.dispatchEvent(
        new TouchEvent(index < 2 ? "touchstart" : "touchend", { touches }),
      );
      return document.body.dispatchEvent(
        new TouchEvent("touchmove", { cancelable: true, touches }),
      );
    }),
  ),
  [true, false, true, true],
);
await tap("settings");
assert.equal(
  await mobile
    .locator("dialog [data-a=close]")
    .evaluate((el) => getComputedStyle(el).outlineStyle),
  "none",
);
await tap("install");
await mobile.waitForSelector("dialog h4");
assert.match(await mobile.innerText("dialog"), /Android/);
await tap("close");
await tap("settings");
await mobile.addInitScript(() => {
  Object.assign(window, {
    showSaveFilePicker: async (options: { suggestedName: string }) => {
      window.selectedName = options.suggestedName;
      return {
        createWritable: async () => ({
          write: async (file: File) => {
            window.backupText = await file.text();
          },
          close: async () => {
            window.saved = true;
          },
        }),
      };
    },
  });
});

await mobile.setInputFiles("dialog input", file);
await tap("restoreNow");
await mobile.waitForSelector("dialog", { state: "hidden" });
await mobile.context().setOffline(true);
await mobile.reload();
await tap("settings");
await tap("shareFile");
await mobile.waitForFunction(() => window.saved, null, { timeout: 4000 });
assert.deepEqual(
  JSON.parse(await mobile.evaluate(() => window.backupText)).courses.nl,
  exported.courses.nl,
);
assert.match(
  await mobile.evaluate(() => window.selectedName),
  /woord-dutch-.*json$/,
);
await mobile.screenshot({ path: "test-results/woord-android.png" });
let downloads = 0;
mobile.on("download", () => downloads++);
await mobile.evaluate(() => {
  window.showSaveFilePicker = async () => {
    throw new DOMException("cancel", "AbortError");
  };
});
await tap("shareFile");
await tap("close");
assert.equal(downloads, 0);
assert.deepEqual(
  await mobile.evaluate(() => JSON.parse(localStorage["woord-v1"])),
  exported.courses.nl,
);
assert.match(await mobile.innerText(".garden"), /10 \/ 2,000/);
await mobile.locator(".garden").screenshot({ path: "test-results/garden.png" });
await browser.close();
await server.close();
console.log("Offline practice, retries, persistence and restore passed");

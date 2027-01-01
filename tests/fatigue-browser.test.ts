import { readFileSync } from "node:fs";
import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";
const server = await preview({ preview: { port: 4298, strictPort: true } });
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(7500);
  const tap = (name: string) => page.tap('[data-a="' + name + '"]');
  await page.clock.setFixedTime(new Date(2027, 0, 8, 17));
  await page.goto("http://localhost:4298");
  await tap("offline");
  await page.evaluate(() => {
    const now = Date.now();
    localStorage["woord-v1"] = JSON.stringify({
      stars: [],
      days: {},
      paceLocked: true,
      plan: { months: 2, start: now },
      words: {
        0: {
          first: "2027-1-1",
          level: 1,
          right: 90,
          count: 90,
          due: now + 86400000,
        },
      },
      history: Array.from({ length: 90 }, (_, i) => [
        now - (89 - i) * 30000,
        0,
        "read",
        1,
        0,
        -1,
        0,
        30000,
      ]),
    });
  });
  await page.reload();
  await page.waitForSelector(".study-strip");
  assert.equal(await page.isVisible(".forecast-card strong"), false);
  assert.equal(await page.isVisible(".step-meter"), true);
  assert.match(await page.innerText(".mastery-numbers"), /1 in progress/);
  await page.screenshot({ path: "test-results/overall-progress.png" });
  assert.equal(await page.isVisible(".goal"), false);
  assert.equal(await page.isVisible(".daily-tracks"), false);
  assert.match(await page.innerText(".rhythm"), /break/);
  assert.match(await page.innerText(".lesson-count"), /^4 words/);
  await tap("expandGoals");
  await page.waitForSelector(".daily-tracks");
  const goal = await page.innerText(".daily-heading");
  await tap("expandGoals");
  await tap("daily");
  assert.equal(await page.innerText(".lesson>.row>b"), "0 / 8");
  await tap("fatigue");
  await page.waitForSelector(".load-details");
  assert.equal(await page.locator(".load-details>div").count(), 4);
  await page.waitForTimeout(360);
  await page.screenshot({ path: "test-results/fatigue.png" });
  await page.tap(".sheet-title button");
  await tap("exit");
  await page.clock.setFixedTime(new Date(2027, 0, 8, 17, 11));
  await page.reload();
  await page.waitForSelector(".study-strip");
  assert.match(await page.innerText(".lesson-count"), /^10 words/);
  await tap("expandGoals");
  assert.equal(await page.innerText(".daily-heading"), goal);
  // Four context-ready reviews under high load. Answer the first in
  // writing, then make sure prepared controls actually switch to choices.
  const deck: string[][] = JSON.parse(readFileSync("data/deck.json", "utf8"));
  const ids = ["ik", "ben", "jij", "hoe"].map((word) =>
    deck.findIndex((row) => row[0] === word),
  );
  await page.evaluate((ids) => {
    const s = JSON.parse(localStorage["woord-v1"]);
    for (const id of ids)
      s.words[id] = {
        level: 1,
        first: "2027-1-2",
        count: 1,
        right: 1,
        due: Date.now() - 1,
      };
    for (const r of s.history) r[0] += 11 * 60000;
    localStorage["woord-v1"] = JSON.stringify(s);
  }, ids);
  await page.reload();
  await tap("daily");
  const current = async () =>
    parseInt((await page.innerText(".prompt small")).slice(1)) - 1;
  await page.waitForSelector("#actions input");
  await page.fill("#actions input", deck[await current()][0]);
  await page.waitForSelector("#feedback .primary");
  await tap("next");
  for (let n = 0; n < 3; n++) {
    await page.waitForSelector(".opts");
    await tap("answer" + (await current()));
    await tap("next");
  }
  await page.waitForSelector(".finish");
  await tap("exit");
  assert.deepEqual(
    await page.evaluate(() =>
      JSON.parse(localStorage["woord-v1"])
        .history.slice(-4)
        .map((r: unknown[]) => r[2]),
    ),
    ["context", "read", "read", "read"],
  );
  await tap("mode2");
  await page.waitForSelector("#actions input");
  await tap("exit");
  // A 30-day check still needs unassisted recall under load.
  await page.evaluate(
    (id) => {
      const s = JSON.parse(localStorage["woord-v1"]);
      s.words[id] = {
        level: 5,
        first: "2026-10-1",
        count: 6,
        right: 6,
        due: Date.now() - 1,
        last: Date.now() - 31 * 86400000,
      };
      s.history.push([Date.now(), 0, "type", 1, 0, -1, 0, 2000]);
      localStorage["woord-v1"] = JSON.stringify(s);
    },
    deck.findIndex((row) => row[0] === "hallo"),
  );
  await page.reload();
  await tap("daily");
  await page.waitForSelector("#actions input");
  await tap("miss");
  await tap("next");
  await page.waitForSelector("#actions input");
  console.log("Fatigue, recovery, hidden goals and locked target passed");
} finally {
  await browser.close();
  await server.close();
}

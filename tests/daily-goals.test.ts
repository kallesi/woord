import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";

const server = await preview({ preview: { port: 4277, strictPort: true } });
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(7500);
  const tap = (id: string) => page.tap(`[data-a="${id}"]`);
  await page.goto("http://localhost:4277");
  await tap("offline");
  await tap("expandGoals");
  await page.waitForSelector(".daily-tracks");
  await page.evaluate(() => {
    localStorage["woord-v1"] = JSON.stringify({
      stars: [],
      days: {},
      plan: { months: 36, start: Date.now() },
      words: {
        0: {
          first: "2024-1-1",
          level: 0,
          count: 1,
          right: 0,
          due: Date.now() - 60000,
        },
      },
    });
  });
  await page.reload();
  const tracks = page.locator(".daily-track b");
  await tap("expandGoals");
  await page.waitForSelector(".daily-tracks");
  assert.deepEqual(await tracks.allTextContents(), ["0/2", "0/1"]);
  await page.screenshot({ path: "test-results/goals.png" });
  await tap("today");
  assert.match(await page.innerText("dialog"), /Today’s reviews\s*0 of 1/);
  await tap("close");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tap("daily");
  const correct = async () => {
    const id = parseInt((await page.innerText(".prompt small")).slice(1)) - 1;
    await tap("answer" + id);
    await page.waitForSelector("#feedback .primary");
  };
  await correct();
  await page.waitForSelector(
    '.goal-award[data-goal="reviews"][data-complete="false"]',
  );
  assert.equal(
    await page
      .locator(".goal-award")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await tap("next");
  await page.waitForSelector(".finish");
  await tap("daily");
  await tap("next");
  await tap("next");
  await correct();
  await tap("next");
  await correct();
  await page.waitForSelector(
    '.goal-award[data-goal="fresh"][data-complete="true"]',
  );
  assert.equal(
    await page
      .locator(".goal-award svg")
      .evaluate((el) => getComputedStyle(el).color),
    "rgb(255, 206, 96)",
  );
  await page.waitForTimeout(330);
  await page.screenshot({ path: "test-results/goals-won.png" });
  await tap("adjust");
  await tap("guessed");
  await tap("exit");
  assert.deepEqual(await tracks.allTextContents(), ["2/2", "1/1"]);
  assert.match(await page.innerText(".hero"), /Daily goal reached/);
  await page.reload();
  await tap("expandGoals");
  await page.waitForSelector(".daily-tracks");
  assert.equal(await page.locator(".goal-award").count(), 0);
  assert.deepEqual(await tracks.allTextContents(), ["2/2", "1/1"]);
  await tap("goal");
  await tap("set6");
  assert.match(await tracks.first().innerText(), /^2\/1\d/);
  assert.equal(await tracks.last().innerText(), "1/1");
  // Reproduce a completed new-word quota and 123/143 reviews, all twenty
  // remaining cards scheduled after the current time. Tomorrow is excluded.
  await page.clock.setFixedTime(new Date(2026, 11, 31, 14, 20));
  await page.evaluate(() => {
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join(
      "-",
    );
    const later = new Date(now).setHours(22);
    const tomorrow = new Date(now).setHours(24, 0, 0, 0);
    const ids = Array.from({ length: 198 }, (_, i) => i);
    localStorage["woord-v1"] = JSON.stringify({
      stars: [],
      plan: { months: 6, start: +now },
      days: {
        [day]: ids.slice(0, 177),
        ...Object.fromEntries(
          [28, 29, 30].map((d) => ["2026-12-" + d, ids.slice(54, 197)]),
        ),
      },
      words: Object.fromEntries(
        ids.map((i) => [
          i,
          {
            first: i < 54 ? day : "2026-12-01",
            level: 0,
            count: 1,
            right: 0,
            due: i >= 177 && i < 197 ? later : tomorrow,
          },
        ]),
      ),
    });
  });
  await page.reload();
  await tap("expandGoals");
  await page.waitForSelector(".daily-tracks");
  assert.equal(await tracks.last().innerText(), "123/143");
  assert.match(await page.innerText(".hero"), /Review now/);
  await tap("daily");
  for (let batch = 0; batch < 2; batch++) {
    for (let i = 0; i < 10; i++) {
      const index =
        parseInt((await page.innerText(".prompt small")).slice(1)) - 1;
      assert.ok(index >= 177 && index < 197);
      await correct();
      await tap("next");
    }
    await page.waitForSelector(".finish");
    if (!batch) {
      assert.match(
        await page.innerText(".finish [data-a=daily]"),
        /Review now.*10/,
      );
      await tap("daily");
    }
  }
  await tap("exit");
  assert.equal(await tracks.last().innerText(), "143/143");
  assert.match(await page.innerText(".hero"), /Daily goal reached/);
  const words = await page.evaluate(
    () => JSON.parse(localStorage["woord-v1"]).words,
  );
  for (let i = 177; i < 197; i++) assert.equal(words[i].level, 1);
  assert.equal(words[197].count, 1);
  assert.equal(Object.keys(words).length, 198);
  // Once Adaptive switches to optional practice, the twenty just answered
  // must rest, even across a reload and with all timestamps identical.
  await tap("expandGoals");
  await tap("goal");
  await tap("set2");
  assert.match(await page.innerText(".hero"), /Practice words/);
  const seen = new Set<number>();
  for (let batch = 0; batch < 3; batch++) {
    if (batch === 1) await page.reload();
    await tap("daily");
    for (let i = 0; i < 10; i++) {
      const index =
        parseInt((await page.innerText(".prompt small")).slice(1)) - 1;
      assert.ok(index < 177 || index === 197);
      assert(!seen.has(index), "Repeated extra word " + index);
      seen.add(index);
      await correct();
      await tap("next");
    }
    await page.waitForSelector(".finish");
    await tap("exit");
  }
  assert.equal(seen.size, 30);
  // Same target date and review roster across modes, including a reload.
  await page.evaluate(() => {
    localStorage["woord-v1"] = JSON.stringify({
      stars: [],
      days: Object.fromEntries(
        [28, 29, 30].map((d) => [
          "2026-12-" + d,
          Array.from({ length: d === 28 ? 123 : 143 }, (_, i) => i),
        ]),
      ),
      plan: { months: 2, start: Date.now() },
      words: Object.fromEntries(
        Array.from({ length: 143 }, (_, id) => [
          id,
          {
            first:
              id >= 123 ? "2026-12-29" : id < 80 ? "2026-12-28" : "2026-12-01",
            level: 2,
            right: 2,
            count: 2,
            due: Date.now() - 1,
          },
        ]),
      ),
    });
  });
  await page.reload();
  await tap("expandGoals");
  await page.waitForSelector(".daily-tracks");
  assert.deepEqual(await tracks.allTextContents(), ["0/10", "0/143"]);
  const target = await page.innerText(".daily-heading");
  const estimate = await page.innerText(".forecast-card strong");
  await page.screenshot({ path: "test-results/adaptive-load.png" });
  await tap("settings");
  await page.tap("dialog [data-a=goal]");
  await page.waitForTimeout(300);
  await page.screenshot({ path: "test-results/pace-mode.png" });
  await tap("lockedPace");
  assert.equal(
    await page.getAttribute('[data-a="lockedPace"]', "aria-pressed"),
    "true",
  );
  await tap("close");
  const locked = await tracks.allTextContents();
  assert.ok(Number(locked[0].split("/")[1]) > 10);
  assert.equal(locked[1], "0/143");
  assert.equal(await page.innerText(".daily-heading"), target);
  assert.notEqual(await page.innerText(".forecast-card strong"), estimate);
  await page.reload();
  await tap("expandGoals");
  await page.waitForSelector(".daily-tracks");
  assert.deepEqual(await tracks.allTextContents(), locked);
  await tap("goal");
  await tap("adaptivePace");
  await tap("close");
  assert.deepEqual(await tracks.allTextContents(), ["0/10", "0/143"]);
  assert.equal(await page.innerText(".daily-heading"), target);
  assert.equal(await page.innerText(".forecast-card strong"), estimate);
  console.log(
    "Adaptive / locked pace, daily goals, review-only batches, awards, persistence and pacing passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}

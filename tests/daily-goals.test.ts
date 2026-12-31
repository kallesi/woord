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
  await page.waitForSelector(".daily-tracks");
  assert.equal(await page.locator(".goal-award").count(), 0);
  assert.deepEqual(await tracks.allTextContents(), ["2/2", "1/1"]);
  await tap("goal");
  await tap("set6");
  assert.match(await tracks.first().innerText(), /^2\/1\d/);
  assert.equal(await tracks.last().innerText(), "1/1");
  console.log("Daily goals, awards, persistence and pacing passed");
} finally {
  await browser.close();
  server.httpServer.close();
}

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
  console.log("Fatigue, recovery, hidden goals and locked target passed");
} finally {
  await browser.close();
  await server.close();
}

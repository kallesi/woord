import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";
const server = await preview({ preview: { port: 4296, strictPort: true } });
const browser = await launchBrowser();
try {
  for (const dark of [false, true]) {
    const p = await browser.newPage({
      viewport: { width: dark ? 320 : 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      locale: dark ? "zh-CN" : "en-GB",
      colorScheme: dark ? "dark" : "light",
      reducedMotion: "reduce",
      serviceWorkers: "block",
    });
    p.setDefaultTimeout(5000);
    await p.addInitScript(() => {
      const words = Object.fromEntries(
        Array.from({ length: 1400 }, (_, i) => [
          i,
          {
            level: i < 800 ? 5 + (i % 3) : Math.floor((1399 - i) / 120),
            count: 10,
            right: 8,
            due: Date.now() + 86400000,
          },
        ]),
      );
      localStorage.setItem(
        "woord-v1",
        JSON.stringify({ words, days: {}, stars: [], known: [1400, 1401] }),
      );
    });
    await p.goto("http://localhost:4296");
    await p.waitForSelector(".atlas");
    await p.evaluate(() => document.fonts.ready);
    assert.deepEqual(
      (await p.locator(".legend b").allTextContents()).map(Number),
      [598, 120, 120, 120, 120, 120, 800, 2],
    );
    const colors = await p
      .locator(".legend i")
      .evaluateAll((els) =>
        els.map((e) => getComputedStyle(e).backgroundColor),
      );
    assert.equal(new Set(colors).size, 8);
    assert.deepEqual(
      await p
        .locator(".mastery-line i")
        .evaluateAll((els) =>
          els.map((e) => getComputedStyle(e).backgroundColor),
        ),
      colors.slice(2, 7).reverse(),
    );
    assert.ok(
      Math.abs(
        (await p
          .locator(".mastery-line .earned")
          .evaluate((el) => parseFloat((el as HTMLElement).style.width))) -
          (5200 / 9990) * 100,
      ) < 0.001,
    );
    await p
      .locator(".atlas")
      .screenshot({
        path: "test-results/chart-" + (dark ? "dark" : "light") + ".png",
      });
    await p.click('[data-a="band8"]');
    await p.waitForSelector("dialog .details");
    assert.match(
      await p.locator("dialog .details small").first().innerText(),
      /4/,
    );
    assert.equal(await p.locator("dialog [data-a=test8]").count(), 1);
    await p.close();
  }
  console.log("Chart counts, palette, mastery bar and word details passed");
} finally {
  await browser.close();
  await server.close();
}

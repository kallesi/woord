import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";
import sharp from "sharp";
const server = await preview({ preview: { port: 4368, strictPort: true } });
const browser = await launchBrowser();
try {
  for (const width of [1366, 960, 390, 320]) {
    const p = await browser.newPage({
      viewport: { width, height: width > 900 ? 960 : 844 },
      locale: width === 320 ? "zh-CN" : "en-GB",
      colorScheme: width === 320 ? "dark" : "light",
      reducedMotion: "reduce",
      isMobile: width < 900,
    });
    const errors: string[] = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.addInitScript(() => {
      const now = Date.now(),
        day = 86400000;
      const key = (days: number) => {
        const d = new Date(now - day * days);
        return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
      };
      const words = Object.fromEntries(
        Array.from({ length: 600 }, (_, i) => [
          i,
          {
            level: i < 300 ? 5 : i % 5,
            first: key(Math.floor((599 - i) / 10)),
            right: 6,
            count: 8,
            due: now + day,
            last: now - day * (i % 9),
            fsrs: { stability: 1 + (i % 60), difficulty: 2 + (i % 8) },
          },
        ]),
      );
      const history = Array.from({ length: 300 }, (_, j) => [
        now - (299 - j) * 3600000,
        j,
        "read",
        +(j % 5 !== 0),
        500 + j,
        0.83,
        0,
        3200,
      ]);
      const days = Object.fromEntries(
        Array.from({ length: 28 }, (_, age) => [
          key(age + 1),
          Array.from({ length: 80 }, (_, i) => i),
        ]),
      );
      localStorage.setItem(
        "woord-v1",
        JSON.stringify({ words, days, stars: [], history }),
      );
    });
    await p.goto("http://localhost:4368/");
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.context().setOffline(true);
    await p.reload();
    await p.waitForSelector(".hero");
    await p.evaluate(() => document.fonts.ready);
    async function snap(name: string) {
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
      const file = "test-results/" + name + width + ".png";
      await sharp(await p.screenshot())
        .resize(Math.min(width, 880))
        .png()
        .toFile(file);
    }
    if (width > 900) {
      await snap("learn");
      assert(
        await p
          .locator(".week")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      );
    }
    await p.click("[data-a=p2]");
    await p.waitForSelector(".horizons");
    await p.waitForSelector(".insights .window");
    await snap("insight");
    const date = await p.innerText(".forecast-card strong");
    await p.click(".forecast-card");
    assert.equal(await p.innerText(".forecast-summary h3"), date);
    await p.click("[data-a=close]");
    await p.click(".recall-summary summary");
    assert.equal(await p.locator(".risk-map button").count(), 20);
    await p.locator(".horizons button").last().click();
    await p.locator(".risk-map button").first().click();
    assert.equal(await p.locator(".risk-list button").count(), 100);
    await p.locator(".risk-list button").first().click();
    await p.waitForSelector(".word-recall");
    await p.click("[data-a=close]");
    await p.click("[data-a=p1]");
    if (width > 900) await snap("bank");
    assert.deepEqual(errors, []);
    await p.close();
  }
  console.log(
    "Offline worker, forecast, interactive memory map and desktop layout passed",
  );
} finally {
  await browser.close();
  await server.close();
}

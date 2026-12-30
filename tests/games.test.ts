import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";
import { makeBackup, parseBackup } from "../src/backup.ts";
import { totals } from "../src/activity.ts";
import type { Progress } from "../src/model.ts";
import deck from "../data/deck.json" with { type: "json" };
const server = await preview({ preview: { port: 4297, strictPort: true } });
const browser = await launchBrowser();
try {
  for (const zh of [false, true]) {
    const p = await browser.newPage({
      viewport: zh ? { width: 320, height: 568 } : { width: 390, height: 844 },
      locale: zh ? "zh-CN" : "en-GB",
      colorScheme: zh ? "dark" : "light",
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(4000);
    const ids = ["koffie", "water", "melk", "huis"]
      .map((w) => deck.findIndex((row) => row[0] === w))
      .sort((a, b) => a - b);
    assert(ids[0] >= 0);
    const words = Object.fromEntries(
      ids.map((i) => [i, { level: 1, count: 1, right: 1, due: 123 }]),
    );
    const seed = { words, days: {}, stars: [], known: [ids[3]] };
    await p.addInitScript((record) => {
      localStorage.setItem("woord-v1", JSON.stringify(record));
      // Keep Fisher-Yates order so the first listening choice is correct.
      Math.random = () => 0.99999;
    }, seed);
    await p.goto("http://localhost:4297/");
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.context().setOffline(true);
    await p.reload();
    const tap = (s: string) => p.locator(s).first().tap();
    const read = (): Promise<Progress> =>
      p.evaluate(() => JSON.parse(localStorage.getItem("woord-v1")!));
    await tap('[data-a="tiles"]');
    const fits = async () =>
      assert(
        await p
          .locator(".voyage")
          .evaluate(
            (el) =>
              el.getBoundingClientRect().bottom <= innerHeight + 1 &&
              el.scrollWidth <= el.clientWidth + 1,
          ),
      );
    await fits();
    await p.screenshot({ path: "test-results/tiles-" + zh + ".png" });
    for (const i of ids.slice(0, 3)) {
      for (const c of String(deck[i][0]))
        await p
          .locator(".letters button:enabled")
          .filter({ hasText: c })
          .first()
          .tap();
      await p.waitForSelector(".won");
      await fits();
      await tap(".voyage .primary");
    }
    await tap('[data-a="canal"]');
    await fits();
    await p.screenshot({ path: "test-results/canal-" + zh + ".png" });
    await tap(".echo");
    await tap(".meaning");
    await tap(".voyage [aria-pressed]");
    await tap(".voyage .primary");
    await tap(".pass");
    await tap(".voyage .primary");
    for (let i = 0; i < 3; i++) {
      await tap(".meaning");
      await p.waitForSelector(".won");
      await tap(".voyage .primary");
    }
    await p.waitForSelector(".finish");
    await fits();
    const saved = await read();
    assert.deepEqual(saved.words, words);
    assert.deepEqual(saved.days, {});
    assert.equal(saved.activity?.[ids[3]], undefined);
    assert.deepEqual(totals(saved), {
      attempts: 12,
      correct: 10,
      guesses: 1,
      replays: 1,
      exposures: 0,
    });
    assert.deepEqual(
      parseBackup(makeBackup(saved, 2000), 2000).activity,
      saved.activity,
    );
    assert.throws(() =>
      parseBackup(
        makeBackup(
          {
            ...saved,
            activity: { 0: { canal: { attempts: 1, correct: 1, guesses: 1 } } },
          },
          2000,
        ),
        2000,
      ),
    );
    await tap('.finish [data-a="exit"]');
    assert.match(
      await p.innerText(".arcade .row b"),
      zh ? /1 枚印章/ : /1 stamp$/,
    );
    await tap('[data-a="stamps"]');
    await p.waitForSelector(".entry");
    assert.equal(await p.locator(".entry").count(), 1);
    await p.close();
  }
  console.log(
    "Offline games, scoring, retries, stamps, mobile layout and backup passed.",
  );
} finally {
  await browser.close();
  await server.close();
}

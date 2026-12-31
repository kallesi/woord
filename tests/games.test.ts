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
    await p.addInitScript((silent) => {
      localStorage.setItem("woord-started", "1");
      if (silent) localStorage.setItem("woord-autoplay", "off");
      localStorage.setItem(
        "woord-v1",
        JSON.stringify({
          words: {},
          stars: [],
          days: {},
          activity: { 2: { canal: { attempts: 1, correct: 1, guesses: 0 } } },
        }),
      );
    }, zh);
    await p.goto("http://localhost:4297/");
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.context().setOffline(true);
    await p.reload();
    const tap = (s: string) => p.locator(s).first().tap();
    const read = (): Promise<Progress> =>
      p.evaluate(() => JSON.parse(localStorage.getItem("woord-v1")!));
    await p.waitForSelector(".hero");
    assert.equal(await p.locator(".arcade, [data-a=stamps]").count(), 0);
    await tap("[data-a=daily]");
    // Complete just the first pass, without taking any shortcuts in scoring.
    await p.evaluate(() => {
      const click = (s: string) =>
        document.querySelector<HTMLButtonElement>(s)!.click();
      let done = 0;
      for (let j = 0; j < 20 && done < 10; j++) {
        if (document.querySelector(".opts")) {
          const i =
            parseInt(
              document
                .querySelector(".prompt small")!
                .textContent.trim()
                .slice(1),
            ) - 1;
          click('[data-a="answer' + i + '"]');
          done++;
        }
        click("[data-a=next]");
      }
    });
    const first = await read();
    assert.equal(Object.keys(first.words).length, 10);
    const id = async () =>
      parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
    const fits = async () => {
      await p.waitForTimeout(120);
      assert(
        await p
          .locator("#actions")
          .evaluate(
            (el) =>
              el.getBoundingClientRect().bottom <= innerHeight + 1 &&
              el.scrollWidth <= el.clientWidth + 1,
          ),
      );
    };
    assert.equal(await p.locator(".waterway").count(), zh ? 0 : 1);
    await fits();
    if (!zh) {
      await tap(".prompt .sound");
      await p.screenshot({ path: "test-results/listen-inline.png" });
    }
    await tap('[data-a="answer' + (await id()) + '"]');
    await tap("[data-a=next]");
    await p.waitForSelector(".letters");
    await fits();
    await p.screenshot({ path: "test-results/tiles-inline-" + zh + ".png" });
    const word = String(deck[await id()][0]);
    assert.equal(await p.locator(".letters button").count(), word.length + 2);
    await tap(".letters button");
    await tap(".undo-tile");
    if (!zh) {
      await p.emulateMedia({ reducedMotion: "no-preference" });
      assert(
        await p.evaluate((key) => {
          document.dispatchEvent(new KeyboardEvent("keydown", { key }));
          return (
            document.querySelector(".slots span")!.getAnimations().length === 1
          );
        }, word[0]),
      );
      await p.keyboard.press("Backspace");
      assert.equal(await p.locator(".letters button:disabled").count(), 0);
      await p.keyboard.type(word);
    } else
      for (const c of word)
        await p
          .locator(".letters button:enabled")
          .filter({ hasText: c })
          .first()
          .tap();
    await p.waitForSelector("#feedback [data-result=hit]");
    await tap("[data-a=adjust]");
    await tap("[data-a=guessed]");
    const saved = await read();
    assert.deepEqual(saved.words, first.words);
    assert.deepEqual(saved.days, first.days);
    assert.deepEqual(totals(saved), {
      attempts: 13,
      correct: 12,
      guesses: 1,
      exposures: 10,
      replays: zh ? 0 : 1,
    });
    assert.deepEqual(
      parseBackup(makeBackup(saved, 2000), 2000).activity,
      saved.activity,
    );
    await tap("[data-a=next]");
    await p.waitForSelector(".opts");
    await tap("[data-a=exit]");
    await p.waitForSelector(".hero");
    await p.close();
  }
  console.log(
    "Offline integrated games, scoring, mute, small screens and existing counters passed.",
  );
} finally {
  await browser.close();
  await server.close();
}

import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const deck = JSON.parse(readFileSync("data/deck.json", "utf8"));
const server = await preview({ preview: { port: 4282, strictPort: true } });
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 740 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(7500);
  const tap = (id: string) => page.tap(`[data-a="${id}"]`);
  const read = () => page.evaluate(() => JSON.parse(localStorage["woord-v1"]));
  const id = async () =>
    parseInt((await page.innerText(".prompt small")).slice(1)) - 1;
  await page.goto("http://localhost:4282");
  await tap("offline");
  await tap("daily");
  for (let i = 0; i < 4; i++) await tap("next");
  const original = await read(),
    first = await id();
  await page.tap(`.opts button:not([data-a="answer${first}"])`);
  await tap("adjust");
  await tap("misclick");
  assert.deepEqual(await read(), original);
  for (let k = 0; k < 3; k++) {
    const current = await id();
    assert.notEqual(current, first);
    await tap("answer" + current);
    if (k === 0) {
      await tap("adjust");
      await tap("hard");
      const partial = await read();
      assert.equal(partial.words[current].level, 1);
      assert.match(await page.innerText(".confidence-row"), /0.5\/1/);
      await page.screenshot({ path: "test-results/uncertain.png" });
      await tap("adjust");
      await tap("guessed");
      assert.equal((await read()).words[current].level, 0);
      await tap("adjust");
      await tap("hard");
      assert.deepEqual(await read(), partial);
    }
    await tap("next");
  }
  assert.equal(await id(), first);
  await tap("answer" + first);
  await tap("exit");
  await tap("mode2");
  const typed = await id(),
    prior = await read();
  await page
    .locator("#actions input")
    .pressSequentially(deck[typed][0], { delay: 80 });
  assert.equal(await page.locator(".adjustments button:visible").count(), 0);
  assert.ok((await read()).activity[typed].entry.spelling.spanMs > 0);
  assert.equal(await page.locator("[data-a=guessed]").count(), 0);
  await tap("adjust");
  await tap("hard");
  assert.match(await page.innerText(".confidence-row"), /0.75\/1/);
  assert.equal((await read()).words[typed].typing, true);
  await tap("adjust");
  await tap("misclick");
  assert.deepEqual(await read(), prior);
  const following = await id();
  await page
    .locator("#actions input")
    .pressSequentially(deck[following][0], { delay: 80 });
  await tap("exit");
  await tap("p2");
  await page.waitForSelector(".adaptive");
  assert.match(await page.innerText(".adaptive"), /ms\/letter/);
  console.log("Misclick, retest, confidence correction and typing passed");
} finally {
  await browser.close();
  server.httpServer.close();
}

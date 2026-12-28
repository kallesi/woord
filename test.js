import { preview } from "vite";
const server = await preview({ preview: { port: 4191, strictPort: true } });
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const p = await browser.newPage();
p.on("pageerror", console.error);
p.setDefaultTimeout(2500);
await p.goto("http://localhost:4191/");
await p.waitForSelector(".hero");
await p.evaluate(() => document.fonts.ready);
for (let width of [1280, 390]) {
  await p.setViewportSize({ width, height: 900 });
  await p.screenshot({ path: "/tmp/" + width + ".png" });
}
const click = (a) => p.click('[data-a="' + a + '"]');
const state = () => p.evaluate(() => JSON.parse(localStorage["woord-v1"]));
await p.evaluate(() => navigator.serviceWorker.ready);
await p.context().setOffline(true);
await p.reload();
await click("daily");
let attempts = 0;
while (await p.locator(".prompt").count()) {
  if (await p.locator(".opts").count()) {
    const id = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
    if (attempts++ === 0)
      await p.click('.opts button:not([data-a="answer' + id + '"])');
    else await click("answer" + id);
  }
  await click("next");
}
assert.equal(attempts, 11);
assert.equal(Object.keys((await state()).words).length, 10);
await click("exit");
await click("p1");
await p.fill("input", "fiets");
await p.fill("input", "water");
await p.locator(".entry button:last-child").first().click();
assert.equal((await state()).stars.length, 1);
await click("settings");
let dl = p.waitForEvent("download");
await click("export");
let file = await (await dl).path();
await click("close");
await click("p0");
await click("goal");
await click("set5");
assert.equal((await state()).goal, 5);
await click("settings");
p.on("dialog", (d) => d.accept());
await p.setInputFiles("dialog input", file);
await p.waitForSelector("dialog", { state: "hidden" });
assert.equal((await state()).goal, 10);
await click("mode2");
await p.fill("input", "wrong");
await click("submit");
await click("exit");
await click("mode0");
await click("flip");
await click("hit");
await click("exit");
await click("mode1");
await p.click(".opts button");
await click("exit");
await p.reload();
assert.equal((await state()).stars.length, 1);
await browser.close();
await server.close();
console.log("Offline practice, retries, persistence and restore passed");

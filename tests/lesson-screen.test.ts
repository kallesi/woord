import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";

const server = await preview({ preview: { port: 4254, strictPort: true } });
const b = await launchBrowser();
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 540 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(5000);
  const cdp = await p.context().newCDPSession(p);
  const tap = (id: string) => p.tap('[data-a="' + id + '"]');
  async function check(selector: string) {
    await p.waitForTimeout(380);
    const rect = await p.locator(selector).boundingBox();
    assert.ok(
      rect &&
        rect.y >= 0 &&
        rect.y + rect.height <= p.viewportSize()!.height + 1,
      selector + " " + JSON.stringify(rect),
    );
    await p.mouse.wheel(0, 600);
    await p.evaluate(() => scrollTo(0, 500));
    for (const [type, y] of [
      ["touchStart", 310],
      ["touchMove", 210],
      ["touchMove", 120],
    ] as const) {
      await cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: [{ x: 128, y }],
      });
    }
    await p.waitForTimeout(50);
    assert.equal(await p.evaluate(() => scrollY), 0);
    assert.deepEqual(await p.locator(selector).boundingBox(), rect);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  await p.goto("http://localhost:4254/");
  await tap("offline");
  await tap("daily");
  await check("[data-a=next]");
  const record = () => p.evaluate(() => localStorage["woord-v1"]);
  const before = await record();
  await p.tap(".prompt .sound");
  assert.equal(await record(), before);
  for (let i = 0; i < 4; i++) await tap("next");
  await check(".opts");
  const id = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
  await p.tap('.opts button:not([data-a="answer' + id + '"])');
  await p.waitForSelector('#feedback [data-result="miss"]');
  await tap("guessed");
  await check("#feedback .primary");
  await p.screenshot({ path: "test-results/locked.png" });
  const answered = await record();
  await p.tap("#feedback .sound");
  assert.equal(await record(), answered);
  await tap("next");
  await tap("exit");
  await tap("match");
  await check(".verdict");
  await tap("exit");
  await p.evaluate(() => scrollTo(0, 500));
  assert.ok(await p.evaluate(() => scrollY > 0));
  assert.equal(await p.locator(".map .tile").count(), 20);
  assert.equal(
    await p
      .locator(".tile path")
      .evaluateAll((paths) =>
        paths.reduce(
          (sum, path) => sum + path.getAttribute("d")!.split("M").length - 1,
          0,
        ),
      ),
    2000,
  );
  console.log(
    "Lesson, feedback and matching stayed fixed. Home scrolling restored.",
  );
} finally {
  await b.close();
  await server.close();
}

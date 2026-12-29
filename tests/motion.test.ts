import assert from "node:assert/strict";
import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";

const server = await preview({ preview: { port: 4283, strictPort: true } });
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  const tap = (action: string) => page.tap('[data-a="' + action + '"]');
  await page.goto("http://localhost:4283");
  await tap("offline");
  const header = page.locator("header");
  const before = await header.boundingBox();
  await tap("p1");
  await tap("p2");
  await tap("p0");
  assert.deepEqual(await header.boundingBox(), before);
  await page.waitForSelector("nav .active[data-a=p0]");
  await page.waitForTimeout(350);
  await page.screenshot({ path: "test-results/motion.png" });
  await tap("settings");
  const sheet = page.locator("dialog");
  await page.waitForTimeout(350);
  const title = (await page.locator(".sheet-title").boundingBox())!;
  const y = title.y + 10;
  for (const distance of [20, 142]) {
    await page.mouse.move(160, y);
    await page.mouse.down();
    await page.mouse.move(160, y + distance, { steps: 5 });
    assert.ok(
      Math.abs((await sheet.boundingBox())!.y - title.y - distance) < 2,
    );
    await page.mouse.up();
    await page.waitForTimeout(350);
    assert.equal(await sheet.isVisible(), distance === 20);
  }
  const cdp = await page.context().newCDPSession(page);
  async function pull(y: number, distance: number) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 170, y }],
    });
    for (let i = 1; i <= 5; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 170, y: y + (distance * i) / 5 }],
      });
    await page.waitForTimeout(35);
  }
  async function release() {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    // Slow renderers can still be painting the outgoing tab at 450 ms.
    await page
      .locator("main.tab-layer")
      .waitFor({ state: "detached", timeout: 2000 });
    await page.waitForTimeout(450);
  }
  async function swipe(dx: number, y = 425) {
    const x = dx > 0 ? 65 : 320;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 8; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + (dx * i) / 8, y }],
      });
    await page.waitForTimeout(35);
  }
  const main = page.locator("main");
  await swipe(-32);
  await release();
  assert.ok(await page.locator("nav [data-a=p0].active").count());
  await swipe(-186);
  const preview = page.locator("main.tab-layer");
  assert.equal(await preview.count(), 1);
  assert.ok((await preview.boundingBox())!.x < 250);
  await page.screenshot({ path: "test-results/swipe.png" });
  await release();
  assert.ok(await page.locator("nav [data-a=p1].active").count());
  assert.equal(await main.count(), 1);
  const chips = await page.locator(".filters").boundingBox();
  await swipe(-180, chips!.y + 15);
  await release();
  assert.ok(await page.locator("nav [data-a=p1].active").count());
  await swipe(182);
  await release();
  assert.ok(await page.locator("nav [data-a=p0].active").count());
  assert.equal(await sheet.isVisible(), false);
  for (const direction of [1, -1]) {
    await page.evaluate(
      (d) => scrollTo(0, d === 1 ? 0 : document.documentElement.scrollHeight),
      direction,
    );
    const origin = (await main.boundingBox())!.y;
    await pull(400, 110 * direction);
    const movement = ((await main.boundingBox())!.y - origin) * direction;
    assert.ok(movement > 10 && movement < 60, "elastic pull " + movement);
    await release();
    assert.ok(Math.abs((await main.boundingBox())!.y - origin) < 1);
    assert.deepEqual(await header.boundingBox(), before);
  }
  await tap("settings");
  await page.waitForTimeout(350);
  const position = (await sheet.boundingBox())!.y;
  await pull(position + 130, 125);
  assert.ok((await sheet.boundingBox())!.y > position + 95, "body pull");
  await release();
  assert.equal(await sheet.isVisible(), false);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await tap("p1");
  await tap("settings");
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await tap("close");
  assert.equal(await sheet.isVisible(), false);
  console.log(
    "Tab navigation, sheet drag, snap back, dismissal and reduced motion passed",
  );
} finally {
  await browser.close();
  await server.close();
}

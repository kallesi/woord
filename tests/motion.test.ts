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

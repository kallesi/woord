import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";
import assert from "node:assert/strict";

const server = await preview({ preview: { port: 4281, strictPort: true } });
const browser = await launchBrowser();
try {
  const portrait = { width: 390, height: 844 };
  const landscape = { width: 844, height: 390 };
  const page = await browser.newPage({
    viewport: landscape,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: "block",
  });
  page.setDefaultTimeout(7500);
  await page.addInitScript(() => {
    Object.defineProperty(screen.orientation, "lock", {
      value: async (mode: string) => {
        document.body.dataset.lock = mode;
        throw new Error("Lock unavailable");
      },
    });
  });
  await page.goto("http://localhost:4281");
  const guard = page.locator("#portrait-only");
  await guard.waitFor();
  assert.equal(await page.getAttribute("body", "data-lock"), "portrait");
  await page.keyboard.press("Escape");
  assert.ok(await guard.isVisible());
  assert.deepEqual(await guard.boundingBox(), { x: 0, y: 0, ...landscape });
  await page.screenshot({ path: "test-results/portrait.png" });
  const upright = async () => {
    await page.setViewportSize(portrait);
    await guard.waitFor({ state: "detached" });
  };
  await upright();
  await page.tap('[data-a="offline"]');
  await page.tap('[data-a="settings"]');
  await page.setViewportSize(landscape);
  await guard.waitFor();
  await upright();
  await page.tap('dialog [data-a="close"]');
  await page.tap('[data-a="daily"]');
  const prompt = await page.innerText(".prompt");
  await page.setViewportSize(landscape);
  await guard.waitFor();
  await upright();
  assert.equal(await page.innerText(".prompt"), prompt);
  await page.setViewportSize({ width: 1024, height: 768 });
  await guard.waitFor({ state: "detached" });
  const desktop = await browser.newPage({ viewport: landscape });
  await desktop.goto("http://localhost:4281");
  await desktop.waitForSelector(".start-page");
  assert.equal(await desktop.locator("#portrait-only").count(), 0);
  console.log(
    "Phone orientation, settings, lesson continuity, tablet and desktop passed",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}

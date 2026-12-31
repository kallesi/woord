import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { preview } from "vite";
import { launchBrowser } from "../scripts/browser.ts";

const server = await preview({ preview: { port: 4297, strictPort: true } });
const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
  });
  page.setDefaultTimeout(5000);
  await page.goto("http://localhost:4297/");
  await page.click('[data-a="offline"]');
  await page.click('[data-a="p2"]');
  await page.click('[data-a="gapBand2"]');
  await page.evaluate(() => document.fonts.ready);
  const blank = page.locator(".sentence .word-blank").first();
  assert.equal(
    await blank.evaluate((el) => getComputedStyle(el).borderBottomStyle),
    "solid",
  );
  assert.doesNotMatch(await page.innerText(".sentence"), /___/);
  const input = page.locator("#actions input");
  assert.equal(await page.locator("#actions form button").count(), 0);
  const id = parseInt((await page.innerText(".prompt small")).slice(1)) - 1;
  const word: string = JSON.parse(readFileSync("data/deck.json", "utf8"))[
    id
  ][0];
  await input.fill(word.slice(0, -1));
  // Reproduce a keyboard resize followed by Safari panning the visual viewport.
  async function keyboard(height: number, offsetTop: number) {
    await page.evaluate(
      ({ height, offsetTop }) => {
        const v = window.visualViewport!;
        Object.defineProperty(v, "height", {
          configurable: true,
          value: height,
        });
        v.dispatchEvent(new Event("resize"));
        Object.defineProperty(v, "offsetTop", {
          configurable: true,
          value: offsetTop,
        });
        v.dispatchEvent(new Event("scroll"));
      },
      { height, offsetTop },
    );
  }
  async function visible(height: number, top: number, safe = 10) {
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
        ),
    );
    const box = async (selector: string) =>
      (await page.locator(selector).boundingBox())!;
    const bar = await box("main.lesson > .row");
    const prompt = await box(".prompt");
    const skip = await box("#actions .unsure");
    const field = await box("#actions input");
    const width = page.viewportSize()!.width;
    assert.ok(bar.y >= top + safe, JSON.stringify(bar));
    assert.ok(
      Math.abs(prompt.width - width * 0.92) < 1,
      JSON.stringify(prompt),
    );
    assert.ok(Math.abs(field.width - prompt.width) < 1);
    assert.ok(Math.abs(skip.x + skip.width / 2 - width / 2) < 1);
    assert.ok(skip.y + skip.height <= top + height + 1, JSON.stringify(skip));
    for (const selector of [".prompt h1", ".prompt p", "#actions input"]) {
      const rect = await page.locator(selector).boundingBox();
      assert.ok(
        rect && rect.y >= top && rect.y + rect.height <= top + height,
        selector + " " + JSON.stringify(rect),
      );
    }
    assert.equal(await input.inputValue(), word.slice(0, -1));
  }
  const normal = (await page.locator(".prompt").boundingBox())!;
  // Simulate the notch plus the app's status-bar clearance.
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--bar-top", "69px"),
  );
  await keyboard(490, 130);
  await visible(490, 130, 69);
  assert.equal(
    (await page.locator(".prompt").boundingBox())!.width,
    normal.width,
  );
  await page.evaluate(() =>
    document.documentElement.style.removeProperty("--bar-top"),
  );
  await visible(490, 130);
  await page.screenshot({
    path: "test-results/keyboard.png",
    clip: { x: 0, y: 130, width: 390, height: 490 },
  });
  await page.setViewportSize({ width: 320, height: 680 });
  await page
    .locator(".sentence")
    .evaluate(
      (el) =>
        (el.textContent = "Dankzij de extra hulp kon het concert toch ___."),
    );
  await page
    .locator(".prompt p")
    .evaluate(
      (el) =>
        (el.textContent =
          "Thanks to the extra help the concert could go ahead after all."),
    );
  await keyboard(335, 95);
  await page.screenshot({
    path: "test-results/keyboard-small.png",
    clip: { x: 0, y: 95, width: 320, height: 335 },
  });
  await visible(335, 95);
  await page.evaluate(() =>
    document.documentElement.style.setProperty("--bar-top", "54px"),
  );
  await keyboard(336, 95);
  await visible(336, 95, 54);
  await page.evaluate(() =>
    document.documentElement.style.removeProperty("--bar-top"),
  );
  await keyboard(680, 0);
  assert.equal(
    await page.locator("main").evaluate((el) => getComputedStyle(el).position),
    "static",
  );
  await keyboard(350, 0);
  await input.fill("x".repeat(word.length));
  await input.fill(word.slice(0, -1));
  await input.dispatchEvent("compositionstart");
  await input.fill(word.toUpperCase());
  assert.equal(await input.count(), 1);
  await input.dispatchEvent("compositionend");
  assert.match(await page.innerText("#feedback"), /Correct!/);
  await page.waitForSelector("#feedback .primary");
  assert.equal(
    await page.locator("main").evaluate((el) => getComputedStyle(el).position),
    "static",
  );
  console.log("Keyboard resize, pan, dismissal and submission passed");
} finally {
  await browser.close();
  await server.close();
}

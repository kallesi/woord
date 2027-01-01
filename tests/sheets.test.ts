import { preview } from "vite";
import assert from "node:assert/strict";
import { launchBrowser } from "../scripts/browser.ts";
const server = await preview({ preview: { port: 4282, strictPort: true } });
const browser = await launchBrowser();
try {
  const p = await browser.newPage({
    viewport: { width: 393, height: 854 },
    isMobile: true,
    hasTouch: true,
    colorScheme: "dark",
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(5000);
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "standalone", { value: true }),
  );
  await p.goto("http://localhost:4282");
  await p.addStyleTag({
    content:
      ".sheet-body{padding-bottom:44px}dialog{max-height:calc(100dvh - 69px)}",
  });
  const tap = (id: string) => p.tap('[data-a="' + id + '"]');
  const settle = () => p.waitForTimeout(360);
  const cdp = await p.context().newCDPSession(p);
  async function drag(y: number, dy: number) {
    for (let i = 0; i < 9; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: i ? "touchMove" : "touchStart",
        touchPoints: [{ x: 165, y: y + (dy * i) / 8 }],
      });
    await p.waitForTimeout(50);
  }
  async function release() {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await settle();
    // A tap during inertial scrolling can just stop the fling. Wait for
    // the sheet body to settle before testing the close button.
    await p.locator(".sheet-body").evaluate(async (el) => {
      let last = el.scrollTop,
        stable = 0;
      while (stable < 4) {
        await new Promise(requestAnimationFrame);
        stable = el.scrollTop === last ? stable + 1 : 0;
        last = el.scrollTop;
      }
    });
  }
  const layout = () =>
    p.evaluate(() => {
      const dialog = document.querySelector("dialog")!;
      const body = dialog.querySelector(".sheet-body")!;
      const title = dialog.querySelector(".sheet-title")!;
      return {
        bottom: dialog.getBoundingClientRect().bottom,
        top: dialog.getBoundingClientRect().top,
        handle: title.getBoundingClientRect().top,
        overflow: body.scrollHeight - body.clientHeight,
        scroll: body.scrollTop,
        page: scrollY,
      };
    });
  await tap("offline");
  await settle();
  for (const name of ["settings", "forecast"]) {
    if (name === "forecast") await tap("expandGoals");
    await tap(name);
    await settle();
    const initial = await layout();
    console.log(name, initial);
    await p.screenshot({ path: "test-results/sheet-" + name + ".png" });
    assert.equal(initial.overflow, 0);
    assert.equal(initial.bottom, 854);
    assert.equal(initial.handle, initial.top);
    await drag(670, -165);
    assert.deepEqual(await layout(), initial);
    await release();
    assert.deepEqual(await layout(), initial);
    if (name === "forecast") {
      await p.tap(".estimate-help summary");
      await settle();
      const expanded = await layout();
      assert.ok(expanded.overflow > 0);
      await drag(605, -165);
      await release();
      const after = await layout();
      assert.ok(after.scroll > 0);
      assert.equal(after.handle, expanded.handle);
      assert.equal(after.page, initial.page);
      assert.equal(after.bottom, 854);
    }
    await tap("close");
    await p.locator("dialog").waitFor({ state: "hidden" });
    await settle();
  }
  await p.setViewportSize({ width: 320, height: 540 });
  await tap("settings");
  await settle();
  const small = await layout();
  assert.ok(small.overflow > 0);
  await drag(416, -158);
  await release();
  const after = await layout();
  assert.equal(after.handle, small.handle);
  assert.equal(after.bottom, 540);
  assert.ok(after.scroll > 0);
  await tap("close");
  console.log("Anchored settings, timeline and small-screen scrolling passed");
} finally {
  await browser.close();
  await server.close();
}

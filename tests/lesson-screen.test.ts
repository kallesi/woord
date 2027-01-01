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
  // Preparation must not expose the solution or move the answer grid
  // when the guess control is removed. Compare layout coordinates, as
  // the entire lesson can scale on short screens during feedback.
  assert.equal(
    await p.locator("#feedback :is(button,[data-result])").count(),
    0,
  );
  const gridTop = () =>
    p
      .locator(".opts")
      .evaluate(
        (el) =>
          (el as HTMLElement).offsetTop -
          document.querySelector<HTMLElement>(".prompt")!.offsetTop,
      );
  const top = await gridTop();
  const id = parseInt((await p.innerText(".prompt small")).slice(1)) - 1;
  // Both choices must acknowledge contact before grading. Cancelling even
  // a correct touch should leave the question and saved progress untouched.
  const ungraded = await record();
  const colors = [];
  for (const selector of [
    '.opts button[data-a="answer' + id + '"]',
    '.opts button:not([data-a="answer' + id + '"])',
  ]) {
    const button = p.locator(selector).first();
    const rect = (await button.boundingBox())!;
    const background = () =>
      button.evaluate((el) => getComputedStyle(el).backgroundColor);
    const idle = await background();
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
      ],
    });
    colors.push(await background());
    assert.notEqual(colors.at(-1), idle);
    assert.equal(await p.locator("#feedback [data-result]").count(), 0);
    assert.equal(await record(), ungraded);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchCancel",
      touchPoints: [],
    });
    assert.equal(await p.locator(".pressing").count(), 0);
    assert.equal(await record(), ungraded);
  }
  assert.equal(colors[0], colors[1]);
  // Observe the real tap as it bubbles past the app's document handler.
  // Neither a timer nor a frame should stand between click and result.
  await p.evaluate(() => {
    const before = localStorage["woord-v1"];
    window.addEventListener(
      "click",
      () => {
        const shown = document.querySelector('#feedback [data-result="miss"]');
        const pending = localStorage["woord-v1"] === before;
        const blue = document.querySelector(".pressing");
        window.dispatchEvent(new Event("pagehide"));
        const flushed = localStorage["woord-v1"] !== before;
        document.body.dataset.immediate = String(
          !!shown && !blue && pending && flushed,
        );
      },
      { once: true },
    );
  });
  await p.tap('.opts button:not([data-a="answer' + id + '"])');
  await p.waitForSelector('#feedback [data-result="miss"]');
  assert.equal(await p.getAttribute("body", "data-immediate"), "true");
  assert.equal(await gridTop(), top);
  assert.equal(
    await p
      .locator(".opts")
      .evaluate(
        (el) =>
          el
            .getAnimations({ subtree: true })
            .filter(
              (a) =>
                a instanceof CSSTransition &&
                /color|filter/.test(a.transitionProperty),
            ).length,
      ),
    0,
  );
  await tap("adjust");
  await tap("guessed");
  await check("#feedback .primary");
  await p.screenshot({ path: "test-results/locked.png" });
  const answered = await record();
  await p.tap("#feedback .sound");
  assert.equal(await record(), answered);
  // Continue reuses the visible prompt but must discard previous choices,
  // guess state and feedback. Immediately answer again before idle preparation.
  const prompt = await p.locator(".prompt").elementHandle();
  await tap("next");
  assert(
    await prompt!.evaluate((el) => el === document.querySelector(".prompt")),
  );
  assert.equal(await p.locator(".opts button:enabled").count(), 4);
  assert.equal(await p.locator("#feedback [data-result]").count(), 0);
  assert.equal(await p.getAttribute(".guess", "aria-pressed"), "false");
  await p.evaluate(() => {
    for (let i = 0; i < 2; i++) {
      const id =
        parseInt(
          document.querySelector(".prompt small")!.textContent.trim().slice(1),
        ) - 1;
      document
        .querySelector<HTMLButtonElement>('[data-a="answer' + id + '"]')!
        .click();
      if (!document.querySelector('#feedback [data-result="hit"]'))
        throw Error("Stale controls");
      document
        .querySelector<HTMLButtonElement>('#feedback [data-a="next"]')!
        .click();
    }
  });
  await tap("exit");
  await tap("match");
  await check(".verdict");
  // Let Chromium finish the synthetic swipe before sending a separate tap.
  await p.waitForTimeout(380);
  await tap("exit");
  // The touch event may return before the exit handler unlocks the page.
  await p.waitForSelector(".hero");
  await p.evaluate(() => scrollTo(0, 500));
  await p.waitForFunction(() => scrollY > 0);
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

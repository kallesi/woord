import { launchBrowser } from "./browser.ts";
import { preview } from "vite";
import type { Page } from "playwright";
import type { Activity, Word } from "../src/model.ts";

// Alternate builds between lessons so slow host periods affect both versions.
// Measure synchronous tap work and the worst frame interval during feedback.
// RAF gaps are a proxy for main-thread stalls, not GPU frame presentation.
const builds = process.argv.slice(2);
if (!builds.length) throw Error("Supply build directories");
const browser = await launchBrowser();
const servers: Awaited<ReturnType<typeof preview>>[] = [],
  pages: Page[] = [],
  errors: string[] = [];
type Sample = {
  hit: boolean;
  handler: number;
  layout: number;
  stall: number;
  paintTransitions: number;
};
const scores: Sample[][] = builds.map(() => []);
try {
  for (const [i, outDir] of builds.entries()) {
    const port = 4490 + i;
    servers.push(
      await preview({ build: { outDir }, preview: { port, strictPort: true } }),
    );
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    pages.push(p);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      const words: Record<number, Word> = {},
        activity: Record<number, Activity> = {};
      for (let i = 0; i < 2000; i++) {
        words[i] = {
          level: 2,
          count: 6,
          right: 4,
          due: 123,
          last: Date.now() - 86400000,
          fsrs: { stability: 4, difficulty: 6 },
          selection: { mode: "reading", ms: 900 + i },
        };
        activity[i] = {
          intro: 1,
          repeat: { attempts: 1, correct: 1, guesses: 0 },
        };
      }
      localStorage.setItem(
        "woord-v1",
        JSON.stringify({ words, activity, stars: [], days: {} }),
      );
    });
    await p.goto("http://localhost:" + port);
    await p.waitForSelector(".hero");
    await p.evaluate(() => document.fonts.ready);
  }

  for (let n = 0; n < 3; n++)
    for (const i of n % 2 ? [...builds.keys()].reverse() : builds.keys()) {
      const results = await pages[i].evaluate(async () => {
        const frame = () =>
          new Promise<number>((resolve) => requestAnimationFrame(resolve));
        const tap = (q: string) =>
          document.querySelector<HTMLButtonElement>(q)!.click();
        tap("[data-a=daily]");
        const samples: Sample[] = [];
        for (let j = 0; j < 10; j++) {
          await new Promise((resolve) => setTimeout(resolve, 150));
          const id =
            parseInt(
              document
                .querySelector(".prompt small")!
                .textContent.trim()
                .slice(1),
            ) - 1;
          const hit = j % 2 === 0;
          const selector = '[data-a="answer' + id + '"]';
          let then = await frame();
          const t = performance.now();
          tap(hit ? selector : ".opts button:not(" + selector + ")");
          const handler = performance.now() - t;
          void document.body.offsetHeight;
          const layout = performance.now() - t;
          if (
            !document.querySelector(
              "#feedback [data-result=" + (hit ? "hit" : "miss") + "]",
            )
          )
            throw Error("Wrong feedback");
          const paintTransitions = document
            .getAnimations()
            .filter(
              (a) =>
                a instanceof CSSTransition &&
                /color|filter|width/.test(a.transitionProperty),
            ).length;
          let stall = 0;
          do {
            const time = await frame();
            stall = Math.max(stall, time - then);
            then = time;
          } while (then - t < 400);
          samples.push({ hit, handler, layout, stall, paintTransitions });
          tap("#feedback [data-a=next]");
        }
        if (document.querySelector("#storage-warning"))
          throw Error("Save failed");
        tap("[data-a=exit]");
        return samples;
      });
      scores[i].push(...results);
    }
  if (errors.length) throw Error(errors.join("\n"));
  for (const [i, samples] of scores.entries())
    for (const hit of [true, false]) {
      const rows = samples.filter((r) => r.hit === hit);
      console.log(builds[i], hit ? "correct" : "incorrect", rows.length);
      for (const k of [
        "handler",
        "layout",
        "stall",
        "paintTransitions",
      ] as const) {
        const data = rows.map((r) => r[k]).sort((a, b) => a - b);
        console.log(
          k,
          "median",
          data[Math.floor(data.length / 2)].toFixed(2),
          "p90",
          data[Math.ceil(data.length * 0.9) - 1].toFixed(2),
        );
      }
    }
} finally {
  await browser.close();
  for (const server of servers) await server.close();
}

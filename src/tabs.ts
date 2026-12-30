// Render one adjacent page when horizontal intent is clear. The live page is
// unchanged until release, so cancelling preserves scroll, focus and filters.
const mobile = matchMedia("(max-width: 760px)");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const move = (x: number) => `translate3d(${x}px,0,0)`;

export function tabNavigation(
  current: () => number,
  renderPage: (target: HTMLElement, index: number) => void,
  activate: (target: HTMLElement, index: number) => void,
) {
  // Keep at most one detached Lit tree per inactive tab. Always render fresh
  // state into it before showing it, including after a cancelled swipe.
  const inactive = new Map<number, HTMLElement>();
  function take(index: number) {
    const node = inactive.get(index) ?? document.createElement("main");
    inactive.delete(index);
    return node;
  }
  let cleanup: (() => void) | undefined;
  function start(next: number) {
    cleanup?.();
    const from = document.querySelector("main")!;
    const sign = Math.sign(next - current());
    const width = innerWidth;
    const incoming = take(next);
    const nav = document.querySelector("nav")!;
    const offset = from.getBoundingClientRect().top;
    incoming.className = "tab-layer";
    incoming.inert = true;
    document.body.append(incoming);
    renderPage(incoming, next);
    const origin = current();
    let x = 0,
      frame = 0;
    const animations: Animation[] = [];
    let discard = incoming;
    function clear() {
      if (cleanup !== clear) return;
      cancelAnimationFrame(frame);
      for (const animation of animations) animation.cancel();
      discard.remove();
      discard.style.removeProperty("top");
      discard.className = "";
      discard.inert = false;
      inactive.set(discard === from ? origin : next, discard);
      from.style.removeProperty("transform");
      incoming.style.removeProperty("transform");
      nav.style.removeProperty("--tab-position");
      nav.classList.remove("scrubbing");
      if (cleanup === clear) cleanup = undefined;
    }
    cleanup = clear;
    function drag(distance: number) {
      x = -sign * Math.max(0, Math.min(width, -sign * distance));
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function paint() {
      frame = 0;
      from.style.transform = move(x);
      incoming.style.transform = move(x + width * sign);
      nav.classList.add("scrubbing");
      nav.style.setProperty("--tab-position", (origin - x / width) * 100 + "%");
    }
    function finish(commit: boolean) {
      if (cleanup !== clear) return;
      cancelAnimationFrame(frame);
      if (commit) {
        discard = from;
        from.inert = true;
        from.className = "tab-layer";
        from.style.top = offset + "px";
        from.replaceWith(incoming);
        document.body.append(from);
        incoming.className = "";
        incoming.inert = false;
        activate(incoming, next);
        scrollTo(0, 0);
      }
      nav.classList.remove("scrubbing");
      nav.style.removeProperty("--tab-position");
      const end = commit ? -width * sign : 0;
      const duration = 95 + (125 * Math.abs(end - x)) / width;
      for (const [element, shift] of [
        [from, 0],
        [incoming, width * sign],
      ] as const) {
        element.style.removeProperty("transform");
        animations.push(
          element.animate(
            [{ transform: move(x + shift) }, { transform: move(end + shift) }],
            { duration, easing: "cubic-bezier(.22,.74,.18,1)", fill: "both" },
          ),
        );
      }
      animations[0].onfinish = clear;
    }
    return { drag, finish };
  }
  let gesture:
    | {
        id: number;
        x: number;
        y: number;
        at: number;
        direction?: number;
        transition?: ReturnType<typeof start>;
      }
    | undefined;
  document.addEventListener("pointerdown", (e) => {
    cleanup?.();
    gesture = undefined;
    const el = e.target as Element;
    if (
      !mobile.matches ||
      e.pointerType !== "touch" ||
      !e.isPrimary ||
      current() < 0 ||
      e.clientX < 22 ||
      e.clientX > innerWidth - 22 ||
      !el.closest("main") ||
      el.closest(".filters,.bank-search,input,select,textarea,a") ||
      document.activeElement?.matches("input,textarea")
    )
      return;
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp };
  });
  document.addEventListener(
    "pointermove",
    (e) => {
      const g = gesture;
      if (!g || g.id !== e.pointerId) return;
      const dx = e.clientX - g.x,
        dy = e.clientY - g.y;
      if (!g.direction) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
        const next = current() - Math.sign(dx);
        if (Math.abs(dx) < 1.5 * Math.abs(dy) || next < 0 || next > 2) {
          gesture = undefined;
          return;
        }
        g.direction = -Math.sign(dx);
        document.querySelector("main")!.setPointerCapture(e.pointerId);
        if (!reduced.matches) g.transition = start(next);
      }
      g.transition?.drag(dx);
    },
    { passive: true },
  );
  function release(e: PointerEvent) {
    const g = gesture;
    if (!g || g.id !== e.pointerId) return;
    gesture = undefined;
    if (!g.direction) return;
    const distance = (g.x - e.clientX) * g.direction;
    const speed = distance / Math.max(1, e.timeStamp - g.at);
    const commit =
      e.type === "pointerup" &&
      (distance > innerWidth * 0.3 || (distance > 42 && speed > 0.48));
    if (g.transition) g.transition.finish(commit);
    else if (commit) navigate(current() + g.direction);
  }
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      gesture = undefined;
      cleanup?.();
    }
  });
  window.addEventListener("resize", () => {
    gesture = undefined;
    cleanup?.();
  });
  function navigate(next: number) {
    cleanup?.();
    if (next !== current() && mobile.matches && !reduced.matches) {
      start(next).finish(true);
    } else {
      const origin = current();
      const from = document.querySelector("main")!;
      const main = next === origin ? from : take(next);
      if (main !== from) {
        from.replaceWith(main);
        inactive.set(origin, from);
      }
      renderPage(main, next);
      activate(main, next);
      scrollTo(0, 0);
    }
  }
  return navigate;
}

import "./motion.css";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 760px)");
let slide: Animation | undefined;

// Keep the live DOM interactive, even during rapid tab changes.
export function reveal(element: HTMLElement, direction = 0) {
  slide?.cancel();
  if (reduced.matches) return;
  slide = element.animate(
    [
      {
        opacity: 0.45,
        transform: direction
          ? `translateX(${Math.sign(direction) * Math.min(innerWidth * 0.035, 22)}px)`
          : "none",
      },
      { opacity: 1, transform: "none" },
    ],
    { duration: 245, easing: "cubic-bezier(.2,.8,.2,1)" },
  );
}

type Pull = {
  y: number;
  time: number;
  height: number;
  sampleY: number;
  sampleTime: number;
  speed: number;
};
function begin(y: number, time: number, height: number): Pull {
  return { y, time, height, sampleY: y, sampleTime: time, speed: 0 };
}
function follow(sheet: HTMLDialogElement, pull: Pull, y: number, time: number) {
  const elapsed = time - pull.sampleTime;
  const distance = Math.max(0, y - pull.y);
  if (elapsed > 0) {
    pull.speed = (y - pull.sampleY) / elapsed;
    if (elapsed >= 45) {
      pull.sampleY = y;
      pull.sampleTime = time;
    }
  }
  if (reduced.matches) return;
  sheet.classList.add("dragging");
  sheet.style.setProperty("--pull", distance + "px");
  sheet.style.setProperty(
    "--shade",
    String(Math.max(0, 1 - distance / pull.height)),
  );
}
function release(
  sheet: HTMLDialogElement,
  pull: Pull,
  y: number,
  time: number,
) {
  const distance = y - pull.y;
  const speed =
    time - pull.sampleTime < 120
      ? Math.max(pull.speed, distance / Math.max(1, time - pull.time))
      : 0;
  if (
    distance > Math.min(86, pull.height * 0.23) ||
    (distance > 26 && speed > 0.48)
  )
    sheet.close();
}
// Keep the bottom edge anchored while the new content sets the natural height.
let resize: Animation | undefined;
export function changeSheet(sheet: HTMLDialogElement, change: () => void) {
  const animate = sheet.open && mobile.matches && !reduced.matches;
  const before = animate ? sheet.getBoundingClientRect().height : 0;
  resize?.cancel();
  change();
  if (!animate) return;
  const after = sheet.getBoundingClientRect().height;
  if (Math.abs(after - before) < 2) return;
  resize = sheet.animate(
    [{ height: before + "px" }, { height: after + "px" }],
    { duration: 230, easing: "cubic-bezier(.22,.8,.24,1)" },
  );
}
export function draggableSheet(sheet: HTMLDialogElement) {
  let drag: (Pull & { id: number }) | undefined;
  function reset() {
    drag = undefined;
    sheet.classList.remove("dragging");
    sheet.style.removeProperty("--pull");
    sheet.style.removeProperty("--shade");
  }
  sheet.addEventListener("pointerdown", (e) => {
    const target = e.target as Element;
    if (
      !mobile.matches ||
      !e.isPrimary ||
      e.button !== 0 ||
      !target.closest(".sheet-title") ||
      target.closest("button")
    )
      return;
    sheet.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      ...begin(e.clientY, e.timeStamp, sheet.offsetHeight),
    };
  });
  sheet.addEventListener("pointermove", (e) => {
    if (drag?.id === e.pointerId) follow(sheet, drag, e.clientY, e.timeStamp);
  });
  sheet.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    release(sheet, drag, e.clientY, e.timeStamp);
    reset();
  });
  sheet.addEventListener("lostpointercapture", (e) => {
    if (drag?.id === e.pointerId) reset();
  });
  sheet.addEventListener("close", () => {
    resize?.cancel();
    reset();
  });
  sheet.addEventListener("click", (event) => {
    const details = (event.target as Element).closest("summary")?.parentElement;
    if (
      !(details instanceof HTMLDetailsElement) ||
      !mobile.matches ||
      reduced.matches
    )
      return;
    event.preventDefault();
    changeSheet(sheet, () => {
      details.open = !details.open;
    });
  });

  // Observe only gestures starting at a scroll boundary. Leave momentum scrolling
  // and horizontal swipes to the browser, including the word bank filters.

  document.addEventListener(
    "touchstart",
    (e) => {
      const target = e.target as Element;
      if (
        !mobile.matches ||
        e.touches.length !== 1 ||
        target.closest(
          ".sheet-title,input,textarea,select,.filters,form,.sketch",
        )
      )
        return;
      const main = document.querySelector("main")!;
      const panel = sheet.open;
      if (
        panel
          ? !sheet.contains(target) || target === sheet
          : main.classList.contains("lesson") || !main.contains(target)
      )
        return;
      const scroller = panel
        ? sheet.querySelector<HTMLElement>(".sheet-body")!
        : document.documentElement;
      const top = scroller.scrollTop <= 0;
      const bottom =
        scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;
      if (panel ? !top : !top && !bottom) return;
      const first = e.touches[0];
      const pull = begin(
        first.clientY,
        e.timeStamp,
        panel ? sheet.offsetHeight : scroller.clientHeight,
      );
      let mode: "sheet" | "bounce" | undefined;

      function move(event: TouchEvent) {
        if (
          event.touches.length !== 1 ||
          !event.cancelable ||
          panel !== sheet.open
        )
          return end();
        const finger = event.touches[0];
        const dy = finger.clientY - pull.y;
        if (!mode) {
          if (Math.abs(dy) < 4) return;
          if (
            Math.abs(finger.clientX - first.clientX) > Math.abs(dy) ||
            (dy > 0 ? !top : panel || !bottom)
          )
            return end();
          mode = panel ? "sheet" : "bounce";
          if (mode === "bounce" && reduced.matches) return end();
        }
        event.preventDefault();
        if (mode === "sheet")
          follow(sheet, pull, finger.clientY, event.timeStamp);
        else {
          const amount = 60 * Math.tanh(dy / 135);
          main.classList.add("stretching");
          main.style.translate = "0 " + amount + "px";
        }
      }
      function end(event?: TouchEvent) {
        document.removeEventListener("touchmove", move);
        document.removeEventListener("touchend", end);
        document.removeEventListener("touchcancel", end);
        if (mode === "sheet") {
          if (event?.type === "touchend")
            release(
              sheet,
              pull,
              event.changedTouches[0].clientY,
              event.timeStamp,
            );
          reset();
        } else if (mode === "bounce") {
          main.classList.remove("stretching");
          main.style.removeProperty("translate");
        }
      }
      document.addEventListener("touchmove", move, { passive: false });
      document.addEventListener("touchend", end, { passive: true });
      document.addEventListener("touchcancel", end, { passive: true });
    },
    { passive: true },
  );
}

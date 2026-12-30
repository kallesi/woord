// Keep native editing shortcuts in search and answer fields.
(() => {
  const editing = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.matches("input, textarea") || target.isContentEditable);
  for (const type of ["copy", "selectstart"]) {
    document.addEventListener(type, (event) => {
      if (!editing(event.target)) event.preventDefault();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "a" &&
      !editing(event.target)
    )
      event.preventDefault();
  });
})();

// Keep one-finger scrolling on the compositor. Safari's zoom fallback
// needs a blocking touchmove listener only while two fingers are down.
function blockPinch(event: TouchEvent) {
  if (event.touches.length > 1 && event.cancelable) event.preventDefault();
}
function watchPinch(event: TouchEvent) {
  if (event.touches.length > 1)
    document.addEventListener("touchmove", blockPinch, {
      capture: true,
      passive: false,
    });
  else document.removeEventListener("touchmove", blockPinch, true);
}
for (const type of ["touchstart", "touchend", "touchcancel"] as const)
  document.addEventListener(type, watchPinch, { capture: true, passive: true });
for (const type of ["gesturestart", "gesturechange", "wheel"]) {
  document.addEventListener(
    type,
    (event) => {
      if (event instanceof WheelEvent && !event.ctrlKey) return;
      if (event.cancelable) event.preventDefault();
    },
    { passive: false, capture: true },
  );
}

// iOS pans the visual viewport to the focused field without resizing the page.
// Keep the typing layout anchored to the part of the screen above the keyboard.
const viewport = window.visualViewport;
// Observe the unscaled content, including feedback and font changes. Scaling
// only affects paint, so it cannot feed back into the measured layout.
let lesson: HTMLElement | undefined,
  naturalHeight = 0;
function fitLesson() {
  if (!lesson || !naturalHeight) return;
  if (!lesson.classList.contains("lesson") || !lesson.isConnected) {
    layout.disconnect();
    lesson.style.removeProperty("--lesson-fit");
    lesson = undefined;
    return;
  }
  const available = viewport?.height ?? innerHeight;
  const factor = Math.min(1, available / naturalHeight);
  lesson.style.setProperty("--lesson-fit", String(factor));
}
const layout = new ResizeObserver(([entry]) => {
  if (entry.target !== lesson) return;
  naturalHeight = entry.borderBoxSize?.[0]?.blockSize ?? lesson.offsetHeight;
  fitLesson();
});
export function lockLesson(main: HTMLElement, match = false) {
  layout.disconnect();
  naturalHeight = 0;
  lesson = main;
  window.scrollTo(0, 0);
  main.className = match ? "lesson match" : "lesson";
  layout.observe(main, { box: "border-box" });
}
function fitAnswerScreen() {
  const height = viewport?.height ?? window.innerHeight;
  const root = document.documentElement;
  const compact = height <= 620 || window.innerHeight - height > 120;
  root.classList.toggle("compact-answer", compact);
  root.classList.toggle("short-answer", height < 400);
  fitLesson();
  if (compact) {
    root.style.setProperty("--answer-top", (viewport?.offsetTop ?? 0) + "px");
  }
}
viewport?.addEventListener("resize", fitAnswerScreen);
viewport?.addEventListener("scroll", fitAnswerScreen);
window.addEventListener("resize", fitAnswerScreen);
window.addEventListener("pageshow", fitAnswerScreen);
fitAnswerScreen();

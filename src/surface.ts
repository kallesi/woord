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
// Observe the lesson including feedback and late font changes.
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
  if (
    document.documentElement.classList.contains("compact-answer") &&
    lesson.querySelector("#actions form")
  ) {
    // Preserve the safe area, width and input size. For an unusually long
    // sentence, reclaim the heading first, then fit just the prompt. Only
    // tighten on overflow, resetting when the viewport or question changes.
    if (naturalHeight > available + 1 && !fitFrame)
      fitFrame = requestAnimationFrame(fitTypingPrompt);
    return;
  }
  document.documentElement.classList.remove("tight-answer");
  lesson.style.removeProperty("--prompt-fit");
  const factor = Math.min(1, available / naturalHeight);
  lesson.style.setProperty("--lesson-fit", String(factor));
}
let fitFrame = 0;
function fitTypingPrompt() {
  fitFrame = 0;
  const root = document.documentElement;
  if (
    !lesson?.matches(".lesson:has(#actions form)") ||
    !root.classList.contains("compact-answer")
  )
    return;
  const height = Math.floor(viewport?.height ?? innerHeight);
  if (lesson.offsetHeight <= height) return;
  root.classList.add("tight-answer");
  const excess = lesson.offsetHeight - height;
  if (excess <= 0) return;
  const card = lesson.querySelector<HTMLElement>(".prompt")!;
  const zoom = Number(lesson.style.getPropertyValue("--prompt-fit") || 1);
  const factor = 1 - (excess + 1) / card.getBoundingClientRect().height;
  lesson.style.setProperty(
    "--prompt-fit",
    String(Math.max(0.65, zoom * factor)),
  );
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
let lastHeight = 0;
function fitAnswerScreen() {
  const height = viewport?.height ?? window.innerHeight;
  const root = document.documentElement;
  const compact = height <= 620 || window.innerHeight - height > 120;
  if (height !== lastHeight || !lesson?.querySelector("#actions form")) {
    root.classList.remove("tight-answer");
    lesson?.style.removeProperty("--prompt-fit");
    lastHeight = height;
  }
  root.classList.toggle("compact-answer", compact);
  root.classList.toggle("short-answer", height < 400);
  fitLesson();
  if (compact) {
    root.style.setProperty("--answer-height", Math.floor(height) + "px");
    root.style.setProperty(
      "--answer-top",
      Math.round(viewport?.offsetTop ?? 0) + "px",
    );
  }
}
viewport?.addEventListener("resize", fitAnswerScreen);
viewport?.addEventListener("scroll", fitAnswerScreen);
window.addEventListener("resize", fitAnswerScreen);
window.addEventListener("pageshow", fitAnswerScreen);
fitAnswerScreen();

// A manifest orientation would also lock installed tablets. Request the lock
// only on phones. Safari and ordinary browser tabs can reject it, so cover
// the running app with a modal until the phone returns to portrait.
export function portraitOnPhones(pause: () => void, message: () => string) {
  const phone = () =>
    navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 600;
  const orientation = screen.orientation as
    | (ScreenOrientation & { lock?: (mode: "portrait") => Promise<void> })
    | undefined;

  function requestPortrait() {
    if (phone()) void orientation?.lock?.("portrait").catch(() => {});
  }

  let notice: HTMLDialogElement | undefined;
  function sync() {
    // The soft keyboard can make a portrait viewport wider than it is tall.
    // Prefer physical orientation, including older Safari's rotation angle.
    const landscape = orientation?.type
      ? orientation.type.startsWith("landscape")
      : typeof window.orientation === "number"
        ? Math.abs(window.orientation) === 90
        : screen.width > screen.height;
    if (!phone() || !landscape) {
      notice?.close();
      notice?.remove();
      notice = undefined;
      return;
    }
    if (notice) return;
    pause();
    notice = document.createElement("dialog");
    notice.id = "portrait-only";
    notice.setAttribute("aria-label", message());
    notice.addEventListener("cancel", (event) => event.preventDefault());
    notice.innerHTML = '<img src="./logo.svg" alt="" width="50" height="50">';
    notice.append(message());
    document.body.append(notice);
    notice.showModal();
  }
  orientation?.addEventListener("change", sync);
  window.addEventListener("orientationchange", sync);
  window.addEventListener("resize", sync);
  window.addEventListener("pageshow", () => {
    requestPortrait();
    sync();
  });
  sync();
}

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

// Safari can ignore viewport zoom limits. Suppress multi-touch zoom only,
// leaving scrolling, taps and keyboard zoom intact.
for (const type of ["gesturestart", "gesturechange", "touchmove", "wheel"]) {
  document.addEventListener(
    type,
    (event) => {
      if (
        type === "touchmove" &&
        "touches" in event &&
        (event as TouchEvent).touches.length < 2
      )
        return;
      if (event instanceof WheelEvent && !event.ctrlKey) return;
      if (event.cancelable) event.preventDefault();
    },
    { passive: false, capture: true },
  );
}

// iOS pans the visual viewport to the focused field without resizing the page.
// Keep the typing layout anchored to the part of the screen above the keyboard.
const viewport = window.visualViewport;
function fitAnswerScreen() {
  const height = viewport?.height ?? window.innerHeight;
  const root = document.documentElement;
  const compact = height <= 620 || window.innerHeight - height > 120;
  root.classList.toggle("compact-answer", compact);
  if (compact) {
    root.style.setProperty("--answer-height", height + "px");
    root.style.setProperty("--answer-top", (viewport?.offsetTop ?? 0) + "px");
  }
}
viewport?.addEventListener("resize", fitAnswerScreen);
viewport?.addEventListener("scroll", fitAnswerScreen);
window.addEventListener("resize", fitAnswerScreen);
window.addEventListener("pageshow", fitAnswerScreen);
fitAnswerScreen();

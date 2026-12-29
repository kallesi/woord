// Keep native editing shortcuts in search and answer fields.
(() => {
  const editing = (target) =>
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
      if (type === "touchmove" && event.touches.length < 2) return;
      if (type === "wheel" && !event.ctrlKey) return;
      if (event.cancelable) event.preventDefault();
    },
    { passive: false, capture: true },
  );
}

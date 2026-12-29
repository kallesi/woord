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

// Only the handle owns the gesture. The rest of the sheet scrolls normally.
export function draggableSheet(sheet: HTMLDialogElement) {
  let drag: { id: number; y: number; time: number; height: number } | undefined;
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
      y: e.clientY,
      time: e.timeStamp,
      height: sheet.offsetHeight,
    };
  });
  sheet.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId || reduced.matches) return;
    const distance = Math.max(0, e.clientY - drag.y);
    sheet.classList.add("dragging");
    sheet.style.setProperty("--pull", distance + "px");
    sheet.style.setProperty(
      "--shade",
      String(Math.max(0, 1 - distance / drag.height)),
    );
  });
  function reset() {
    drag = undefined;
    sheet.classList.remove("dragging");
    sheet.style.removeProperty("--pull");
    sheet.style.removeProperty("--shade");
  }
  sheet.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const distance = e.clientY - drag.y;
    const speed = distance / Math.max(1, e.timeStamp - drag.time);
    if (
      distance > Math.min(110, drag.height * 0.28) ||
      (distance > 34 && speed > 0.55)
    )
      sheet.close();
    reset();
  });
  sheet.addEventListener("lostpointercapture", (e) => {
    if (drag?.id === e.pointerId) reset();
  });
  sheet.addEventListener("close", reset);
}

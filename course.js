let code = "nl";
try {
  if (localStorage.getItem("woord-course") === "es") code = "es";
} catch {}
export const course = code;
export const language = course === "es" ? "Spanish" : "Dutch";
document.documentElement.dataset.course = course;
document.title = "Woord · Learn " + language;

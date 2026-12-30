// Run before first paint, including when opening an installed app offline.
(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "woord-appearance";
  const options = ["System", "Light", "Dark"];
  let preference = "System";
  function apply(value: string | null) {
    value ??= "System";
    preference = options.includes(value) ? value : "System";
    const dark =
      preference === "Dark" || (preference === "System" && system.matches);
    const root = document.documentElement;
    root.dataset.theme = dark ? "dark" : "light";
    root.style.colorScheme = root.dataset.theme;
    root.style.backgroundColor = dark ? "#111e24" : "#fffbf6";
    document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )!.content = root.style.backgroundColor;
  }
  try {
    apply(localStorage.getItem(key));
  } catch {
    apply("System");
  }
  system.addEventListener("change", () => apply(preference));
  window.addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) apply(e.newValue);
  });
  window.woordTheme = {
    options,
    get preference() {
      return preference;
    },
    choose(value) {
      apply(value);
      localStorage.setItem(key, preference);
    },
  };
})();

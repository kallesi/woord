// Run before first paint, including when opening an installed app offline.
(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "woord-appearance";
  const styleKey = "woord-style";
  const styles = ["classic", "playful"];
  const options = ["System", "Light", "Dark"];
  let preference = "System";
  let style = "classic";
  function apply(value: string | null, design: string | null = style) {
    style = design && styles.includes(design) ? design : "classic";
    value ??= "System";
    preference = options.includes(value) ? value : "System";
    const dark =
      preference === "Dark" || (preference === "System" && system.matches);
    const root = document.documentElement;
    root.dataset.style = style;
    root.dataset.theme = dark ? "dark" : "light";
    root.style.colorScheme = root.dataset.theme;
    root.style.backgroundColor =
      style === "classic"
        ? dark
          ? "#212731"
          : "#dce3eb"
        : dark
          ? "#14242f"
          : "#ffffff";
    document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )!.content = root.style.backgroundColor;
  }
  try {
    apply(localStorage.getItem(key), localStorage.getItem(styleKey));
  } catch {
    apply("System");
  }
  system.addEventListener("change", () => apply(preference));
  window.addEventListener("storage", (e) => {
    if (e.key === null) apply(null, null);
    else if (e.key === key) apply(e.newValue);
    else if (e.key === styleKey) apply(preference, e.newValue);
  });
  window.woordTheme = {
    options,
    styles,
    get style() {
      return style;
    },
    chooseStyle(value) {
      apply(preference, value);
      localStorage.setItem(styleKey, style);
    },
    get preference() {
      return preference;
    },
    choose(value) {
      apply(value);
      localStorage.setItem(key, preference);
    },
  };
})();

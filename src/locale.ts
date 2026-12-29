import messages from "../data/zh-ui.json" with { type: "json" };
const key = "woord-language";
function preferred() {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return saved === "zh-CN";
  } catch {}
  return /^zh(?:-|$)/i.test(globalThis.navigator?.language ?? "");
}
export let zh = preferred();
export const text = (english: string, chinese: string) =>
  zh ? chinese : english;
export const locale = () => text("en-GB", "zh-CN");
export function applyLanguage(chinese: boolean) {
  zh = chinese;
  document.documentElement.lang = text("en", "zh-CN");
  document.title = text("Woord · Learn Dutch", "Woord · 学荷兰语");
}
export function chooseLanguage(chinese: boolean) {
  applyLanguage(chinese);
  try {
    localStorage.setItem(key, locale());
    return true;
  } catch {
    return false;
  }
}
export function t(label: string) {
  return zh && Object.hasOwn(messages, label)
    ? messages[label as keyof typeof messages]
    : label;
}

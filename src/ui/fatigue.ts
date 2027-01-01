import { text, zh } from "../locale.ts";
import type { fatigue, Load } from "../fatigue.ts";
const title = (load: Load) =>
  !load.count && !load.level
    ? text("Fresh start", "轻松开始")
    : load.level === 2
      ? text("Time for a break", "建议休息")
      : load.level === 1
        ? text("Take it easy", "放慢节奏")
        : text("Steady pace", "节奏平稳");
export function energy(load: Load) {
  return `<span aria-hidden="true" class="energy e${load.level}"><i></i><i></i><i></i></span>`;
}
export function rhythm(load: Load) {
  return (
    energy(load) +
    "<span><b>" +
    title(load) +
    "</b><small>" +
    (load.level === 2
      ? text("Rest for 10 minutes", "建议休息 10 分钟")
      : load.level === 1
        ? text("A shorter round next", "下一轮少学几个词")
        : load.count
          ? zh
            ? "本次已答 " + load.count + " 题"
            : load.count +
              (load.count === 1 ? " answer" : " answers") +
              " this session"
          : text("One round at a time", "一次一小步")) +
    "</small></span>"
  );
}
export function loadDetails(
  data: ReturnType<typeof fatigue>,
  inLesson: boolean,
) {
  const row = (name: string, load: Load) => {
    const minutes = Math.floor(load.active / 60000);
    const reason = !load.count
      ? text("No answers yet", "尚未答题")
      : load.slipping && load.slowing
        ? text("Slower, more misses", "用时增加，错误增多")
        : load.slipping
          ? text("More misses", "错误增多")
          : load.slowing
            ? text("Slower answers", "用时增加")
            : minutes
              ? zh
                ? minutes + " 分钟答题"
                : minutes + " min answering"
              : text("Under a minute", "答题不足一分钟");
    return `<div>${energy(load)}<span>${name}<small>${reason}</small></span><b>${!load.count ? "—" : load.level === 2 ? text("High", "高") : load.level === 1 ? text("Moderate", "中") : text("Light", "低")}</b></div>`;
  };
  return `<p><b>${title(data.combined)}</b> · ${zh ? "下一轮最多 " + data.limit + " 个词" : "Up to " + data.limit + " words next round"}</p><div class="load-details">${inLesson || data.lesson.count ? row(inLesson ? text("This lesson", "本课") : text("Last lesson", "上一课"), data.lesson) : ""}${row(text("This session", "本次学习"), data.session)}${row(text("Today", "今天"), data.today)}${row(text("This week", "本周"), data.week)}</div><p>${text("Estimates use active answer time, changes in accuracy and speed on similar questions. Typing and sentence gaps count 50% more toward fatigue. Tired rounds favor multiple choice. A 10-minute pause resets your session.", "根据答题时长、同类题型的准确率和速度变化估算。拼写和语境填空的疲劳权重高 50%。疲劳时会增加选择题。休息 10 分钟后重新计算本次学习。")}</p><p>${text("Based on up to 2,048 first answers. Weeks start Monday. All four estimates adjust the next round, keeping daily goals intact.", "基于最近最多 2,048 次首次作答。每周从周一开始。四项估算共同调整下一轮的长度，保留每日目标。")}</p>`;
}

import { course, active } from "./course.ts";
const { offsets, voice } = active;
const player = new Audio();
let deviceSpeech = false;
interface Pack {
  data?: Blob;
  pending?: Promise<void | boolean>;
}
let objectUrl: string | null,
  token = 0;
const packs = new Map<number, Pack>();
export function preload(i: number) {
  const part = Math.floor(i / 100);
  if (!packs.has(part)) {
    const entry: Pack = {};
    packs.set(part, entry);
    entry.pending = fetch("./voices/" + course + "-v3-" + part + ".bin")
      .then((response) => {
        if (!response.ok) throw Error();
        return response.blob();
      })
      .then((blob) => {
        if (blob.size !== offsets[part].at(-1)) throw Error();
        entry.data = blob;
      })
      .catch(() => packs.delete(part));
  }
  return packs.get(part)!;
}
// Keep the two brief result clips ready so an answer doesn't unload
// the pronunciation decoder and open another WAV during the animation.
const cues = new Map<string, HTMLAudioElement>();
let activeCue: HTMLAudioElement | undefined;
export function warmCues() {
  if (!effects.enabled || cues.size) return;
  for (const name of ["correct", "incorrect"]) {
    const clip = new Audio();
    clip.preload = "auto";
    clip.src = "./effects/" + name + ".wav";
    cues.set(name, clip);
  }
}
export function stop() {
  if (activeCue) {
    if (!activeCue.paused) activeCue.pause();
    activeCue = undefined;
  }
  token++;
  player.removeEventListener("ended", finishCue);
  player.removeEventListener("error", finishCue);
  afterCue = undefined;
  if (!player.paused) player.pause();
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
  // Avoid crossing the system speech boundary for prerecorded clips.
  if (deviceSpeech) {
    deviceSpeech = false;
    window.speechSynthesis?.cancel();
  }
}
export function deviceVoice() {
  const voices =
    window.speechSynthesis?.getVoices().filter((v) => v.localService) ?? [];
  return (
    voices.find((v) => v.lang.replace("_", "-") === voice) ??
    voices.find((v) => v.lang.split(/[-_]/)[0] === course)
  );
}
function mediaSession() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch {}
}

function preference(key: string) {
  let enabled = true;
  try {
    enabled = localStorage.getItem(key) !== "off";
  } catch {}
  return {
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      try {
        localStorage.setItem(key, enabled ? "on" : "off");
        return true;
      } catch {
        return false;
      }
    },
  };
}
export const effects = preference("woord-sound-effects");
export const autoplay = preference("woord-autoplay");

let afterCue: (() => void) | undefined;
function finishCue() {
  const callback = afterCue;
  afterCue = undefined;
  callback?.();
}

// Use the gesture for locked audio and yield to paint once unlocked. Some iOS
// versions only unlock one element. Fall back to the original shared
// player in that case, and always use it for chained pronunciation.
export function answerCue(ok: boolean, after?: () => void) {
  const name = ok ? "correct" : "incorrect";
  if (!effects.enabled) return after?.();
  afterPrompt(() => playAnswerCue(name, after));
}
function playAnswerCue(name: "correct" | "incorrect", after?: () => void) {
  const clip = cues.get(name);
  if (!after && clip && clip.readyState >= 2) {
    stop();
    const id = token;
    mediaSession();
    activeCue = clip;
    if (clip.currentTime) clip.currentTime = 0;
    void clip.play().catch(() => {
      if (id !== token) return;
      cues.delete(name);
      effect(name);
    });
    return;
  }
  effect(name, after);
}

// Share the media element unlocked by the user's tap. A new question or a
// manual replay cancels any queued pronunciation via stop().
export function effect(
  name: "correct" | "incorrect" | "complete",
  after?: () => void,
) {
  if (!effects.enabled) return after?.();
  stop();
  mediaSession();
  const id = token;
  player.src = "./effects/" + name + ".wav";
  if (after) {
    afterCue = after;
    player.addEventListener("ended", finishCue, { once: true });
    player.addEventListener("error", finishCue, { once: true });
  }
  void player.play().catch(() => {
    if (id === token) finishCue();
  });
}
// iOS needs the first play directly on a gesture. Once this same player
// has actually played a clip, let the next visual prompt paint before
// switching sources. Exit, skip, feedback and manual replay invalidate it.
let unlocked = false;
export function afterPrompt(action: () => void) {
  if (!unlocked) return action();
  const id = token;
  requestAnimationFrame(() =>
    setTimeout(() => {
      if (token === id && !document.hidden) action();
    }, 0),
  );
}
export async function play(
  i: number,
  word: string,
  notify: (message: string) => void,
  useDevice = false,
) {
  stop();
  const id = token;
  mediaSession();
  const pack: Pack = useDevice && deviceVoice() ? {} : preload(i);
  if (!pack.data) await pack.pending;
  if (id !== token) return;
  if (!pack.data) {
    const selected = deviceVoice();
    if (!selected)
      return notify("Audio missing. Reopen online to download the voice.");
    if (!useDevice) notify("Using device voice. Open online to refresh audio.");
    const u = new SpeechSynthesisUtterance(word);
    u.voice = selected;
    u.lang = selected.lang;
    u.onerror = (event) => {
      if (id === token && !["canceled", "interrupted"].includes(event.error))
        notify("Voice unavailable. Select offline audio in Settings.");
    };
    u.rate = 0.88;
    deviceSpeech = true;
    speechSynthesis.speak(u);
    return;
  }
  const pos = offsets[Math.floor(i / 100)],
    j = i % 100;
  objectUrl = URL.createObjectURL(
    pack.data.slice(pos[j], pos[j + 1], "audio/mpeg"),
  );
  player.src = objectUrl;
  try {
    await player.play();
    unlocked = true;
  } catch {
    if (id === token) unlocked = false;
    if (id === token)
      notify("Tap the speaker again and check your media volume.");
  }
}

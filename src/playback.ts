import { course, active } from "./course.ts";
const { offsets, voice } = active;
const player = new Audio();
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
    entry.pending = fetch("./voices/" + course + "-v2-" + part + ".bin")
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
export function stop() {
  token++;
  player.pause();
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
  window.speechSynthesis?.cancel();
}
export function deviceVoice() {
  const voices =
    window.speechSynthesis?.getVoices().filter((v) => v.localService) ?? [];
  return (
    voices.find((v) => v.lang.replace("_", "-") === voice) ??
    voices.find((v) => v.lang.split(/[-_]/)[0] === course)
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
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch {}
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
  } catch {
    if (id === token)
      notify("Tap the speaker again and check your media volume.");
  }
}

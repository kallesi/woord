import { course } from "./course.js";
import esOffsets from "./es-offsets.json";
import nlOffsets from "./offsets.json";
const offsets = course === "es" ? esOffsets : nlOffsets;
const player = new Audio();
let objectUrl,
  token = 0;
const packs = new Map();
export function preload(i) {
  const part = Math.floor(i / 100);
  if (!packs.has(part)) {
    const entry = {};
    packs.set(part, entry);
    entry.pending = fetch("./voices/" + course + "-v1-" + part + ".bin")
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
  return packs.get(part);
}
export function stop() {
  token++;
  player.pause();
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = null;
  window.speechSynthesis?.cancel();
}
export async function play(i, word, notify) {
  stop();
  const id = token;
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch {}
  const pack = preload(i);
  if (!pack.data) await pack.pending;
  if (id !== token) return;
  if (!pack.data) {
    if (!window.speechSynthesis)
      return notify("Audio missing. Reopen online to download the voice.");
    notify("Using device voice. Open online to refresh audio.");
    const u = new SpeechSynthesisUtterance(word);
    u.lang = course === "es" ? "es-ES" : "nl-NL";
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

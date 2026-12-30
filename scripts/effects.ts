// Render short, original interface sounds as mono PCM. Run with node scripts/effects.ts.
import { mkdirSync, writeFileSync } from "node:fs";
const rate = 24000;
const tau = Math.PI * 2;
mkdirSync("public/effects", { recursive: true });
function render(
  name: string,
  duration: number,
  sample: (time: number) => number,
) {
  const n = Math.round(duration * rate);
  const bytes = Buffer.alloc(44 + 2 * n);
  bytes.write("RIFF");
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(rate, 24);
  bytes.writeUInt32LE(2 * rate, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(2 * n, 40);
  for (let i = 0; i < n; i++) {
    const fade = Math.min(1, (n - i) / (rate * 0.018));
    bytes.writeInt16LE(
      Math.round(24000 * fade * Math.tanh(sample(i / rate))),
      44 + i * 2,
    );
  }
  writeFileSync("public/effects/" + name + ".wav", bytes);
}
// A rounded tap, a short pitch glide, and a quieter, inharmonic glass resonance.
function tap(t: number, hz: number, decay: number, glide: number) {
  if (t <= 0) return 0;
  const phase = tau * (hz * t + glide * 0.023 * (1 - Math.exp(-t / 0.023)));
  const body =
    Math.sin(phase) + 0.17 * Math.sin(2.03 * phase) * Math.exp(-t * 24);
  const edge = 0.12 * Math.sin(3.47 * phase) * Math.exp(-t * 44);
  return (body + edge) * (1 - Math.exp(-t * 580)) * Math.exp(-t / decay);
}
// Keep the tail short so the queued Dutch pronunciation starts promptly.
render(
  "correct",
  0.38,
  (t) =>
    0.78 * tap(t, 715, 0.072, -190) +
    0.84 * tap(t - 0.096, 1140, 0.105, -150) +
    0.18 * tap(t - 0.098, 2280, 0.07, -220),
);
render(
  "incorrect",
  0.32,
  (t) =>
    0.82 * tap(t, 380, 0.075, 115) +
    0.91 * tap(t - 0.11, 243, 0.09, 92) +
    0.26 * tap(t - 0.11, 486, 0.08, 184),
);
render(
  "complete",
  0.87,
  (t) =>
    0.38 * tap(t, 518, 0.113, -138) +
    0.32 * tap(t - 0.064, 774, 0.108, -120) +
    0.34 * tap(t - 0.143, 1036, 0.146, -74) +
    0.27 * tap(t - 0.235, 1299, 0.131, -62) +
    0.14 * tap(t - 0.34, 2070, 0.109, 22) +
    0.09 * tap(t - 0.413, 1549, 0.112, 17),
);

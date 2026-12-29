"""Rebuild Woord's offline Dutch audio from local Supertonic 3 weights.

Run from the repository root. Model files and the Python runtime are only
needed for refreshing speech, never for building or using the app.
"""
import argparse
import io
import json
from pathlib import Path

import numpy as np
import soundfile as sf

DECK = json.loads(Path("data/deck.json").read_text())
INDEX = Path("data/offsets.json")
PACKS = Path("public/voices")
HUMAN = {"ik", "je", "het", "de", "dat", "is", "niet", "wat", "huis", "brengen"}
# Use the unstressed Dutch contraction for the article. Keep the numeral één.
SPOKEN = {"een": "'n", "engels": "Engels", "dna": "DNA", "tv": "TV", "sms": "SMS"}


def generate(model, folder):
    import lameenc
    from scipy.signal import resample_poly
    from supertonic import TTS

    tts = TTS(model_dir=model, auto_download=False, intra_op_num_threads=1,
              inter_op_num_threads=1)
    style = tts.get_voice_style("F1")
    if tts.sample_rate != 44100:
        raise ValueError("Expected Supertonic 3 at 44.1 kHz")
    folder.mkdir(parents=True, exist_ok=True)
    for i, (word, *_) in enumerate(DECK):
        if word in HUMAN:
            continue
        for attempt in range(3):
            np.random.seed(12340 + i + attempt * len(DECK))
            audio, _ = tts.synthesize(SPOKEN.get(word, word), voice_style=style,
                                      lang="nl", speed=0.98, total_steps=10)
            samples = resample_poly(audio.flatten(), 1, 2)
            peak = np.max(np.abs(samples))
            if not np.isfinite(peak) or peak < 0.005:
                continue
            active = np.flatnonzero(abs(samples) > peak * 0.004)
            # Retain short lead-in and tail for quiet consonants.
            samples = samples[max(0, active[0] - 1323):active[-1] + 2646]
            if not 3600 < len(samples) < 55000:
                continue
            rms = np.sqrt(np.mean(samples * samples))
            samples *= min(0.131 / rms, 0.94 / peak)
            encoder = lameenc.Encoder()
            encoder.set_bit_rate(64)
            encoder.set_in_sample_rate(22050)
            encoder.set_channels(1)
            encoder.set_quality(2)
            clip = encoder.encode((samples * 32767).astype("<i2").tobytes())
            (folder / f"{i}.mp3").write_bytes(clip + encoder.flush())
            break
        else:
            raise ValueError(f"No usable speech for {word}")


def check(word, clip):
    samples, rate = sf.read(io.BytesIO(clip), dtype="float32")
    if (samples.ndim != 1 or not 0.15 < len(samples) / rate < 3
            or not np.isfinite(samples).all() or np.max(abs(samples)) < 0.01):
        raise ValueError(f"Invalid clip for {word}")


def package(folder=None):
    """Validate all slices before replacing any pack. Never re-encode human voices."""
    offsets = json.loads(INDEX.read_text())
    output, index = {}, []
    if len(DECK) != 2000 or len(offsets) != 20:
        raise ValueError("Unexpected Dutch deck size")
    for part, positions in enumerate(offsets):
        path = PACKS / f"nl-v3-{part}.bin"
        pack = path.read_bytes()
        if len(positions) != 101 or positions[0] or positions[-1] != len(pack):
            raise ValueError(f"Invalid offsets for {path}")
        new, starts = bytearray(), [0]
        for j in range(100):
            i = part * 100 + j
            word = DECK[i][0]
            clip = pack[positions[j]:positions[j + 1]]
            if folder and word not in HUMAN:
                clip = (folder / f"{i}.mp3").read_bytes()
            check(word, clip)
            new.extend(clip)
            starts.append(len(new))
        output[path] = new
        index.append(starts)
    if folder:
        for path, data in output.items():
            path.write_bytes(data)
        INDEX.write_text(json.dumps(index))
    print(f"Verified {len(DECK)} MP3 clips across {len(output)} offline packs")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, help="Local Supertonic 3 directory")
    parser.add_argument("--clips", type=Path, help="Pack generated MP3s from this folder")
    args = parser.parse_args()
    if args.model:
        if not args.clips:
            parser.error("--model requires --clips for output")
        generate(args.model, args.clips)
    package(args.clips)

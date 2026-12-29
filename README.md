# Woord

Use Node 22.13+ and run `npm ci`, then `npm run build` and `npm run preview`. Deploy the contents of dist to a stable HTTPS origin for production. Development mode uses `npm run dev` without offline caching. Run `npm test` after building with Chromium installed at /usr/bin/chromium. Regenerate art with `node art.mjs`.

On iPhone, use Safari → Share → Add to Home Screen. Open the installed app online before using offline. The initial download includes about 20 MB of Dutch audio. Open Settings → Update app while online to check for releases. Export a JSON backup from Settings before changing sites, moving between Safari and the installed app, or clearing data. Progress uses localStorage with a best-effort persistent storage request. No server sync. Each learner should use one tab at a time.

## Data

deck.json contains Dutch word form, short English gloss, original rank (one-based), and corpus count. Adapted from [Hermit Dave, FrequencyWords, OpenSubtitles 2018 Dutch](https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/nl/nl_50k.txt), filtered to remove selected names, noise and foreign tokens, with English glosses added. The adapted deck remains under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The source is dialogue from subtitles and includes adult language. Inflections count separately. Glosses are illustrative and have not undergone native-speaker review. Preserve row order for existing progress IDs.

## Study design

Spaced retrieval with introductory cards in batches of four. Each daily session prioritizes due words and fills remaining slots in frequency order. One retry follows a miss. Mastery requires five successful scheduled recalls. The exact schedule is heuristic. See [Cepeda et al. 2006](https://doi.org/10.1037/0033-2909.132.3.354) and [Roediger & Karpicke 2006](https://doi.org/10.1111/j.1467-9280.2006.01693.x).

## Audio, placement and personalization

The bundled MP3 clips use the [Piper nl_NL-mls-medium model](https://huggingface.co/rhasspy/piper-voices/tree/main/nl/nl_NL/mls/medium), speaker 0, trained on [Multilingual LibriSpeech](https://openslr.org/94/) by Pratap et al. ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The voice is synthetic. Each pack in public/voices contains 100 concatenated clips in deck order. offsets.json gives byte boundaries. Media playback requests the playback audio session on supported iOS versions. The device voice is a fallback if a pack cannot load.

Placement samples 10 eligible words per frequency block, testing recognition and spelling. Both must pass to retire a word automatically. A score of 9 or 10 unlocks an optional skip for untested words in that block. The map counts tested-out words separately from mastery, including optional skips in the tested-out total. Tap a block to restore words.

Smart review fits a logistic regression online from first attempts separated by at least 10 minutes, using elapsed time, review level, prior misses, word length and lapse status. After 20 qualifying reviews the model ranks due words alongside an overdue bonus. It does not change the intervals. Weights and answer counts stay local and transfer with a backup. This is a learning heuristic with no validated accuracy claim.

Settings → Back up on this device creates one replaceable local JSON snapshot. Restore device backup reads that snapshot. Save JSON to Files creates a separate copy that survives browser data deletion if saved externally. Both methods include every course in a single version 2 snapshot. Restoration replaces each included course after validation and confirmation. Neither method sends progress to a server.

## Spanish

Tap the flag above Daily lesson to change courses. The installed app caches both courses and about 31 MB of audio. Each course has its own progress and model. The registry in course.js connects each learning language to its audio and localized decks. Add meanings and examples under the app display locale, keeping the same word IDs across locales. The document language selects the prompt language. Each new target needs a stable code, unique storage key, and matching pronunciation assets.

spanish.json is adapted from [Hermit Dave, FrequencyWords, OpenSubtitles 2018 Spanish](https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/es/es_50k.txt) with the same filtering approach and CC BY-SA 4.0 terms described above. Spanish audio uses [Piper es_ES-sharvard-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_ES/sharvard/medium), speaker 1, trained on [Sharvard](https://datashare.ed.ac.uk/handle/10283/574), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). See [Sharvard corpus paper](https://doi.org/10.3109/14992027.2014.907507). Spanish byte boundaries are in es-offsets.json.

## Study plans and badges

The default is Steady (12 months). Plans run from 2 to 36 calendar months, anchored on selection or the first practice answer. Each day, the remaining new words are divided across the available introduction days, reserving 25 days for the four scheduled reviews after a correct first answer. Due reviews are additional. Sessions contain at most 10 distinct words, with retries as needed. The target date assumes daily study and can slip after missed sessions or incorrect answers.

Badges count each distinct word once after a successful first attempt in a practice round. Immediate retries and placement skips do not earn badges. Current mastery is tracked separately.

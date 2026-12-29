# Woord

Use Node 22.13+ and run `npm ci`, then `npm run build` and `npm run preview`. Deploy the contents of dist to a stable HTTPS origin for production. Development mode uses `npm run dev` without offline caching. Run `npm test` after building with Chromium installed at /usr/bin/chromium. Regenerate art with `node art.mjs`.

On iPhone, use Safari → Share → Add to Home Screen. Open the installed app online before using offline. The initial download includes about 16 MB of Dutch audio. Open Settings → Update app while online to check for releases. Export a JSON backup from Settings before changing sites, moving between Safari and the installed app, or clearing data. Progress uses localStorage with a best-effort persistent storage request. No server sync. Each learner should use one tab at a time.

## Data

deck.json contains Dutch word form, short English gloss, original rank (one-based), and corpus count. Adapted from [Hermit Dave, FrequencyWords, OpenSubtitles 2018 Dutch](https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/nl/nl_50k.txt), filtered to remove selected names, noise and foreign tokens, with English glosses added. The adapted deck remains under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The source is dialogue from subtitles and includes adult language. Inflections count separately. Glosses are illustrative and have not undergone native-speaker review. Preserve row order for existing progress IDs.

## Study design

Daily sessions prioritize due words. The first 100 introductions use short everyday situations in dutch-lessons.txt. The other 1,900 follow filtered subtitle frequency. The word bank, placement bands, recordings and stored progress use the unchanged deck order. Tap the Dutch badge to revisit any starter set.

After an introduction, learners choose the meaning. At review levels 1, 3, 5 and 7, daily lessons ask for typed Dutch using a sentence gap for starter words or the English gloss elsewhere. If the gloss, first letter and length together identify multiple entries, gloss-based daily reviews stay multiple choice. Misses receive feedback and one retry without extra credit. Five successful scheduled answers mark mastery. This threshold, the intervals, the balance of question types, the lesson sequence and forecast are design choices. They have not been independently validated for Woord.

### Evidence and limits

- [Karpicke & Roediger, 2008](https://doi.org/10.1126/science.1152408) found a large delayed vocabulary benefit from continuing retrieval after one success. [Rawson & Dunlosky, 2011](https://doi.org/10.1037/a0023956) found that relearning across sessions improved retention of conceptual material for months.
- [Kim & Webb, 2022](https://doi.org/10.1111/lang.12479) found benefits of spaced second-language practice, with no clear overall advantage of expanding over equal intervals.
- [De Groot & Keijzer, 2000](https://doi.org/10.1111/0023-8333.00110) found a recall advantage for cognate-like pairs in artificial vocabulary. English links are optional memory cues. Similarity never earns mastery or a skip.
- [Keuleers et al., 2010](https://doi.org/10.3758/BRM.42.3.643) studied Dutch lexical decisions using SUBTLEX-NL. This supports subtitle-based frequency as a proxy for familiarity. Woord uses a different subtitle corpus and does not infer a guaranteed conversation level.

## Audio, placement and personalization

Dutch clips use the [Piper Pim voice](https://huggingface.co/rhasspy/piper-voices/tree/main/nl/nl_NL/pim/medium) and ten human recordings from Wikimedia Commons. [Clip credits and licenses](public/credits.html). Each pack in public/voices contains 100 concatenated clips in deck order. offsets.json gives byte boundaries. Media playback requests the playback audio session on supported iOS versions. The device voice is a fallback if a pack cannot load.

Placement samples 10 eligible words per frequency block, testing recognition and spelling. Both must pass to retire a word automatically. A score of 9 or 10 unlocks an optional skip for untested words in that block. The map counts tested-out words separately from mastery, including optional skips in the tested-out total. Tap a block to restore words.

Smart review fits a logistic regression online from first attempts separated by at least 10 minutes, using elapsed time, review level, prior misses, word length and lapse status. After 20 qualifying reviews the model ranks due words alongside an overdue bonus. It does not change the intervals. Weights and answer counts stay local and transfer with a backup. This is a learning heuristic with no validated accuracy claim.

Settings → Save JSON to Files exports the Dutch plan, practice history, placement, bookmarks, voice preference, review schedule and model. Keep this manual backup outside Woord, for example in iCloud Drive. Settings → Restore from JSON validates the Dutch data before offering to replace local progress.

## Study plans and badges

The default is Steady (12 months). Plans run from 2 to 36 calendar months, anchored on selection or the first practice answer. Each day, the remaining new words are divided across the available introduction days, reserving 25 days for the four scheduled reviews after a correct first answer. Due reviews are additional. Sessions contain at most 10 distinct words, with retries as needed. The target date assumes daily study and can slip after missed sessions or incorrect answers.

Badges count each distinct word once after a successful first attempt in a practice round. Immediate retries and placement skips do not earn badges. Current mastery is tracked separately.

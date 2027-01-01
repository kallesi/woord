# Woord · Development and study design

[Product overview](README.md) · [Release and ownership handoff](HANDOFF.md)

## Quick start

Use Node 24 or newer. From the repository root, run `npm ci` and `npm run dev`. Development mode skips the service worker.

| Command | Purpose |
| --- | --- |
| `npm run check` | Type-check the app, scripts, tests and config |
| `npm run build` | Build the offline PWA in `dist/` |
| `npm run preview` | Serve the built PWA locally |
| `npm run test:unit` | Check learning, planning, persistence and backup logic |
| `npm test` | Run unit and browser tests after building |
| `npm run build:native` | Prepare assets for Capacitor in `dist-native/` |
| `npm run screenshots` | Refresh the four product images from a production build using synthetic data |
| `node scripts/recall-screenshots.ts` | Capture the two offline recall views after `npm run build` using synthetic attempts scored by the Rust engine |
| `npm run art` | Regenerate the illustration, logo and installation icons |

Browser tests use `CHROMIUM_PATH`, then `/usr/bin/chromium`, then Playwright’s browser. Run `npx playwright install chromium` if needed. Test screenshots go to the ignored `test-results/` directory.

## Rust memory scoring

The PWA and Capacitor builds embed the same WebAssembly bytes in the JavaScript bundle. Ordinary builds use the checked-in `src/recall-wasm.ts` and only need Node. The module has zero host imports, runs on device and needs no server, worker pool or cross-origin isolation.

To rebuild the engine, install rustup and run `npm run build:recall` followed by `npm run build` and `npm run test:unit`. Commit the generated module with any changes to `rust/`. The Rust toolchain, WebAssembly target, FSRS crate and dependencies are pinned. The build script checks the exported functions and rejects host imports. Scoring uses FSRS’s default weights, with no optimizer or random sampling.

Woord reads the previous stability and difficulty directly. Rust returns two 32-bit floats packed into a single 64-bit value. The stored JSON uses the existing numeric fields. On devices where WebAssembly is disabled, lessons and backups remain available, the estimate is hidden and the optional `fsrs.at` timestamp preserves the last scored observation until scoring resumes.

## Answer corrections and timing

The Adjust menu edits the active answer until Continue. Misclick or Typo rolls back its counters, model, daily credit and history row, then queues a replacement before the next appearance of the same word. A learner with no other questions gets an immediate retest.

For spelling, sentence gaps and letter tiles, Woord keeps the latest valid correct timing per word and task in the local activity record. The first letter includes recall time. Each additional letter contributes one interval, so a six-letter word has five intervals. The Progress screen shows separate medians. Composition, bulk text insertion, interruptions, long pauses, retries and placement do not contribute. The record contains durations only. Typing speed does not reduce a grade.

## Mobile interactions

Lessons keep the header and prompt in place across turns. After the prompt paints, Woord can prepare the next item's controls in a detached fragment and cache its audio pack. Continue mounts those controls or creates fresh ones on demand if the learner advances before preparation. Only visible cards receive timers, focus and scoring. Manual audio, listening tasks and the first playback keep their user gesture. Later optional pronunciation waits for the prompt to paint and is cancelled by a newer turn or playback.

For large saves, `src/progress.ts` reuses serialized groups of 64 word IDs across interactions. Each interaction must change at most one word and its activity counters. Call the full save path for bulk changes. Each save still writes and checks the whole record synchronously. The unit test compares the result byte for byte with standard JSON serialization across block boundaries and after a restore.

Woord’s tab implementation in `src/tabs.ts` renders a single adjacent screen after the gesture has a clear horizontal direction. Both panels translate together. The destination stays inert until release. Cancelling leaves the current page and its scroll position intact. Horizontal word filters, text fields, lessons and system edge gestures have their own controls. Reduced Motion keeps swipe navigation available without the slide.

Implementation references from Telegram Web A at commit `5ccf8da` include [direction detection](https://github.com/Ajaxy/telegram-tt/blob/5ccf8da8192c3013ef64609d4624dc94b33a3c6a/src/util/captureEvents.ts), [interactive swipe handling](https://github.com/Ajaxy/telegram-tt/blob/5ccf8da8192c3013ef64609d4624dc94b33a3c6a/src/util/swipeController.ts) and [paired screen transitions](https://github.com/Ajaxy/telegram-tt/blob/5ccf8da8192c3013ef64609d4624dc94b33a3c6a/src/components/ui/Transition.tsx).

## Installation

On Android, use Settings → Install Woord or Chrome → Add to Home screen → Install. On iPhone, use Safari → Share → Add to Home Screen. Open the installed app online before using offline. The initial download includes about 13.4 MB of Dutch audio. Open Settings → Update app while online to check for releases. Export a JSON backup from Settings before changing sites, moving between Safari and the installed app, or clearing data. Progress uses localStorage with a best-effort persistent storage request. Each learner should use one tab at a time.

The original canal illustration and seal are generated by `scripts/art.ts`. Font and icon license notices are in public/notices.txt.

## Data

`data/deck.json` contains Dutch word form, short English gloss, original rank (one-based), and corpus count. Adapted from [Hermit Dave, FrequencyWords, OpenSubtitles 2018 Dutch](https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/nl/nl_50k.txt), filtered to remove selected names, noise and foreign tokens, with English glosses added. The adapted deck remains under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The source is dialogue from subtitles and includes adult language. Inflections count separately. Glosses are illustrative and have not undergone native-speaker review. Preserve row order for existing progress IDs.

The Simplified Chinese glosses in `data/zh-words.json` use the Dutch spelling as the key. `data/zh-sentences.json` maps each Dutch sentence to its translation. Both are bundled offline with the deck under the same CC BY-SA 4.0 terms. `data/zh-ui.json` contains reusable interface labels. Language selection persists separately in `woord-language`. The two interfaces share one Dutch record and one backup format, including audio indexes, scheduling and skill results. Run `node tests/chinese.test.ts` after building to verify content coverage, switching and offline use.

## Study design

Daily sessions prioritize due words. The first 100 introductions use short everyday situations in `data/dutch-lessons.txt`. The other 1,900 follow filtered subtitle frequency. The word bank, placement bands, recordings and stored progress use the unchanged deck order. Tap the Dutch badge to revisit any starter set.

After an introduction, learners choose the meaning. At review levels 1, 3, 5, 6 and 7 and after a marked correct guess, daily lessons ask for typed Dutch using a sentence gap for the 140 words with prompts or the selected language’s gloss elsewhere. If the gloss, first letter and length together identify multiple entries, gloss-based daily reviews stay multiple choice. Typed answers submit on an exact match. A full-length mismatch allows 1.2 seconds for correction. Enter checks a shorter response immediately. Each new word receives a second shuffled meaning question after the first pass. Misses receive feedback and one retry. Five successful scheduled answers mark mastery. This threshold, the intervals, the balance of question types, the lesson sequence and forecast are design choices. They have not been independently validated for Woord.

### Personal drawings

The vocabulary cards show only sketches created by the learner. Only numeric pen strokes in a restricted path format are saved, with a 2,048-character limit per word. Backups include sketches keyed by the original word IDs. Drawing does not change a word’s score.

### Skill stats

The 100 starter sentences and 40 additional prompts in `data/context.txt` cover familiar expressions, routine situations and reasons or opinions. The [Council of Europe global scale](https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale) informs the A1, A2 and B1 practice themes. The items and thresholds are Woord’s design. They have not been calibrated against an external exam.

The vocabulary benchmark shows the highest band with at least ten distinct words in each of listening and contextual completion, scoring at least 80% in both. Each word stores its latest first-attempt result per skill. A guess counts as a miss. An immediate retry does not replace the first attempt. Placement skips do not earn credit. Listening tests individual words with a choice of meanings. The sentence task includes a translation, initial letter and length cue. Typing from a meaning in English or Chinese is tracked separately. The benchmark cannot establish overall proficiency in conversation, independent writing, extended reading or connected speech.

### Evidence and limits

- [Hulstijn & Laufer, 2001](https://doi.org/10.1111/0023-8333.00164) compared reading, reading with gap-fills and writing. Retention was highest after composition, followed by gap-fills and then reading alone. Time on task also varied. This motivates the In context mode.

- [Karpicke & Roediger, 2008](https://doi.org/10.1126/science.1152408) found a large delayed vocabulary benefit from continuing retrieval after one success. [Rawson & Dunlosky, 2011](https://doi.org/10.1037/a0023956) found that relearning across sessions improved retention of conceptual material for months.
- [Kim & Webb, 2022](https://doi.org/10.1111/lang.12479) found benefits of spaced second-language practice, with no clear overall advantage of expanding over equal intervals.
- [De Groot & Keijzer, 2000](https://doi.org/10.1111/0023-8333.00110) found a recall advantage for cognate-like pairs in artificial vocabulary. English links are optional memory cues. Similarity never earns mastery or a skip.
- [Keuleers et al., 2010](https://doi.org/10.3758/BRM.42.3.643) studied Dutch lexical decisions using SUBTLEX-NL. This supports subtitle-based frequency as a proxy for familiarity. Woord uses a different subtitle corpus and does not infer a guaranteed conversation level.

- [Butler et al., 2008](https://doi.org/10.1037/0278-7393.34.4.918) found that feedback helped low-confidence correct responses in general knowledge tests. A correct marked guess counts toward accuracy and is treated as uncertain for scheduling and model training. It holds the level and brings the word back within a day.
- [Webb, 2005](https://doi.org/10.1017/S0272263105050023) compared reading and writing under different time constraints. Woord uses both recognition and production, without assuming that typing a word replicates sentence writing.

- [Chun & Plass, 1996](https://doi.org/10.1111/j.1540-4781.1996.tb01159.x) studied vocabulary annotations with pictures during reading.
- [Wammes, Meade & Fernandes, 2016](https://doi.org/10.1080/17470218.2015.1094494) compared drawing and writing in free recall.

The Research & method sheet includes all ten references offline. Progress reports the last qualifying typed check for each word at level 5 or above after at least 30 days since its last logged attempt, when due. It does not infer retention for other words. A correct guess fails the check. Word-level results and uncertainty are included in JSON exports.

## Audio, placement and personalization

Woord bundles 1,990 AI-generated pronunciations made with [Supertonic 3](https://huggingface.co/Supertone/supertonic-3) and ten human recordings from Wikimedia Commons. Keep the AI disclosure and [clip credits](public/credits.html) with the app. Each versioned pack in `public/voices` contains 100 concatenated clips in deck order. `data/offsets.json` gives byte boundaries. Media playback requests the playback audio session on supported iOS versions. The device voice is a fallback if a pack cannot load.

Run `python3 scripts/voices.py` with NumPy and SoundFile (MP3 support required) to decode and check every packed clip. For a full rebuild, install `supertonic==1.3.1`, SciPy and `lameenc==1.9.3` in a separate Python environment. Download the model’s `onnx/` and `voice_styles/F1.json` files to a local directory outside the web root, review the [model license](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE), then run `python3 scripts/voices.py --model /path/to/supertonic-3 --clips /tmp/woord-clips`. The generator keeps the original human clips. It uses Dutch mode, F1, speed 0.98 and ten synthesis steps. The release batch used ONNX Runtime with OpenVINO acceleration for most of the vector estimation. Rendering may vary slightly by backend. Only MP3 packs and the offset index are shipped. Release them together.

Autoplay and feedback sounds default to on. Settings → Pronunciation controls automatic word playback. Spelling and sentence prompts wait until the learner answers, and listening prompts always play. Settings → Sound effects controls only the short feedback cues. Both preferences are local to the device. Run `node scripts/effects.ts` to regenerate the three original PCM clips under `public/effects`. The service worker caches them along with the course.

Placement samples 10 eligible words per frequency block, testing recognition and spelling. Both must pass to retire a word automatically. A score of 9 or 10 unlocks an optional skip for untested words in that block. The map counts tested-out words separately from mastery, including optional skips in the tested-out total. Tap a block to restore words.

The offline [FSRS-6 model](https://github.com/open-spaced-repetition/fsrs-rs/tree/v6.6.2) adds a separate seven-day recall estimate. It uses default weights, the elapsed time in whole days between graded first attempts, and three ratings. Confident recall maps to Good, uncertain recall to Hard, and a miss or lucky guess to Again. Hard keeps the scheduled step and halves the interval. The local logistic model weights a Hard success by 0.75 for typing or context and 0.5 otherwise, matching the practice points. These are product heuristics. Misclicks restore the pre-answer record and requeue the question. Corrections to confidence recompute the same observation. Retries, repeats, placement, games and passive views do not train this score.

The Word bank shows stability (days to 90% recall), difficulty (1–10), and predicted recall seven days from the time of viewing. Progress averages these probabilities across scored words that have not been set aside. This estimate is distinct from observed 30-day recall. Backups preserve the optional per-word memory state and last attempt time. Words without a state start on the next graded first attempt. No lesson or scheduling code reads FSRS estimates.

Smart review fits a logistic regression online from first attempts separated by at least 10 minutes, using elapsed time, review level, prior misses, word length and lapse status. After 20 qualifying reviews the model ranks due words alongside an overdue bonus. It does not change the intervals. Weights and answer counts stay local and transfer with a backup. This is a learning heuristic with no validated accuracy claim.

Settings → Save a backup exports the Dutch plan, practice history, placement, bookmarks, voice preference, review schedule and model. Keep this manual backup outside Woord, for example in iCloud Drive. Settings → Restore a backup validates the Dutch data before offering to replace local progress.

## Study plans and milestones

The default is Focused (6 months). Existing plans retain their selected pace. Plans run from 2 to 36 calendar months, anchored on selection or the first practice answer. Each day, the remaining new words are weighted by length and divided across the available introduction days, reserving 25 days for the four scheduled reviews after a correct first answer. The effort estimate starts at 1× through five letters and increases by 5% per additional letter up to 1.5×. This is a planning heuristic. It gives longer words a larger share of each day’s budget without changing the order, review intervals or mastery credit. Reviews due by local midnight have priority over new words. Daily sessions offer due cards first, then cards scheduled for later today. Completing a scheduled daily review early earns normal credit while the memory model uses actual elapsed time. Sessions contain at most 10 distinct words, with retries as needed. The calendar target stays fixed. The estimated mastery day projects adaptive daily quotas and each active word’s remaining review schedule, assuming daily study and correct answers when due. Placement skips are excluded.

Study intensity defaults to Adaptive. Use the date-based plan until three completed study days are available within the preceding 14 local calendar days. Estimate capacity from the median planned workload on active days in that window. Count each distinct review once and each introduced word twice. Ignore repeated extras, retries and the unfinished day. A floor of two leaves room for a single new word on a review-free day. Subtract the entire day’s review roster, including earlier completions, then divide what remains by two for the two new-word passes. Apply this ceiling to the date-based quota, preserving completed work. All reviews, retries and optional practice remain available. Locked pace bypasses this ceiling and retains the original date-based quota. Both modes use the same review intervals. Changing modes preserves the target date and updates both the plan projection and on-device simulations. The optional paceLocked preference travels with the progress backup.

The mastery timeline divides the sum of current review levels (capped at five per word) by five times the number of active words. The bar shows completed words in gold and levels one through four in teal. A level-zero card still appears in the in-progress count. Set-aside words contribute to neither the numerator nor the denominator. The projected finish date uses the actual remaining review intervals, which differ in length, so the percentage measures recall steps rather than time elapsed.

Milestones count each distinct word once after a successful first attempt in a practice round. Marked guesses, immediate retries and placement skips do not earn milestones. Current mastery is tracked separately.

## Progress and updates

The new-word track counts distinct attempted words. The recall track counts distinct words with at least one successful first try without a marked guess. Repeat successes appear in the milestone details. The tracks use existing records and require no migration.

The Dutch record remains in localStorage under woord-v1. The app checks its last read before saving and pauses writes on unreadable or conflicting records. During an explicit update it temporarily carries the validated record through the reload in sessionStorage. This cannot survive clearing site data or removing the installation. Settings → Find missing progress checks for existing saved records in this storage context. Safari and Home Screen installations can use different stores.

Save a backup in Settings or after a lesson opens the system save picker where available, then falls back to native file sharing or a JSON download. Numeric word IDs are accompanied by a Dutch word index. Files remain under learner control. Use Save to Files on iPhone and choose iCloud Drive for an external copy.

## Development map

Run `npm run check` for strict TypeScript checks. Both production builds run this check. Tests use Node 24’s TypeScript support. The planner in `src/effort.ts` shares a daily budget rule with the mastery forecast. Vite compiles `src/theme.ts` into the document head so the chosen appearance applies before the first paint.

- Edit Lit templates in `src/ui/home.ts`, `src/ui/bank.ts`, `src/ui/forecast.ts` and `src/ui/lesson.ts`. The app uses light DOM with the existing stylesheets. Keep untrusted values in Lit bindings. The remaining HTML fragments in `src/app.ts` are for trusted app markup only.
- `src/app.ts` coordinates navigation, sessions and device APIs. `src/model.ts` and `src/session.ts` define the shared types. Scheduling, recall prediction and mastery estimates live in `src/review.ts`, `src/memory.ts` and `src/forecast.ts`.
- Preserve the storage key, deck order and JSON format. Run `node tests/update.test.ts path/to/previous/dist` before publishing.
- Run `node scripts/feedback-benchmark.ts path/to/previous/dist dist` for correct and incorrect answers with audio and animations. It reports tap-handler time, time through layout and the largest animation-frame interval in the 400 ms after each answer. Frame intervals reflect main-thread scheduling and host load. Only a physical device can verify how the result actually looks on that device.
- Run `node scripts/lesson-benchmark.ts path/to/previous/dist dist` for 54 Continue transitions per build with autoplay and animations enabled. It reports answer handling through layout, Continue JavaScript and Continue through layout in milliseconds.
- Run `node scripts/interaction-benchmark.ts path/to/previous/dist dist` to compare tab navigation and lesson interactions on a simulated phone with all 2,000 words due. It times synchronous click handling through layout with reduced motion and audio off. Continue excludes lesson completion. Use a quiet machine and repeat with the build order reversed.
- Run `npm run benchmark -- path/to/previous/dist dist` to compare word-bank search in Chromium. It measures typing “water” one letter at a time and clearing the field, including synchronous layout. The median covers ten runs after two warm-ups. It excludes network and frame presentation time.

## iOS and Android

Capacitor packages the same UI in a native WebView. Run `npm run build:native` to create the bundled assets in `dist-native`. This build omits the PWA installer, service worker and web update button. Choose a unique application ID in `capacitor.config.ts` before release. The current ID is provisional.

Generate the desired projects once with `npx cap add ios` or `npx cap add android`. After each native build run `npx cap sync`. Open the project with `npx cap open ios` on macOS with Xcode or `npx cap open android` with Android Studio. Signing, device QA and store distribution are separate steps. Test audio, file sharing, backups and persistence on devices before release. A native installation has its own storage. Transfer PWA progress via JSON export and restore.

## Build dependencies

The package override selects glob 15 for workbox-build to avoid advisories in its older dependency chain. Revisit it on Workbox upgrades. Check the generated precache list and run the offline upgrade tests when changing this dependency.

### Answer timing and confidence

Woord keeps one valid first-choice time per word in the local progress record and file backup. It measures from display to selection, including playback for listening. Only correct, unassisted choices from 200 ms to 30 seconds qualify. Leaving the app, replaying audio or bookmarking cancels the timer. A miss or guess clears that word’s sample.

Reading and listening each need five distinct words to calculate a personal median. A correct choice taking twice the median gets the same priority boost as one extra day overdue, capped there. These are scheduling heuristics. Speed never changes credit or due dates.

While feedback is visible, confidence changes replay the grade from the original card and model. A correct guess earns no recall credit and returns within a day. An incorrect guess remains a miss. Immediate retries earn practice points without overriding scheduled recall.

Practice score includes first answers, second rounds, retries, placement and games. Each submitted pair counts once against the first card selected. Each correct answer earns one point unless marked as a guess. Per-word counters also record introductions, flashcard reveals, lookups and manual listening replays before answering. Autoplay and pronunciation taps outside listening questions are excluded. The optional activity record is separate from scheduled cards so looking up a word never moves it out of the new-word queue.


## Word games

The second pass through newly introduced words cycles through listening, spelling with two spare tiles and written recognition. With autoplay off, written recognition replaces listening. These exercises reuse the lesson’s repeat and retry counters. They leave scheduled reviews, FSRS and skill checks unchanged. Old game counters remain readable in backups and contribute to lifetime practice totals.

[Sailer & Homner (2020)](https://doi.org/10.1007/s10648-019-09498-w) report small average learning benefits from gamification. [Karpicke & Roediger (2008)](https://doi.org/10.1126/science.1152408) found a delayed vocabulary benefit from repeated retrieval. [Butler et al. (2008)](https://doi.org/10.1037/0278-7393.34.4.918) studied feedback after low-confidence answers. The boat, tiles and question sequence are Woord design choices. These studies did not evaluate Woord.

## Local learning analytics

The scheduler and FSRS scoring stay on the lesson path. The app captures the FSRS probability before grading, then writes the outcome with the word in the same local record. See `src/history.ts` for the tuple schema. A confidence edit replaces that row. The last 2,048 first answers travel in backups. A restore without history starts collecting it on the next answer. Typed text and microphone data are never captured.

`src/analytics.worker.ts` reads a snapshot and returns one report. A generation counter rejects stale replies after a grade, placement change or restore. Learn waits for sufficient delayed observations before starting a worker. Progress can always request one. The app caches the report until the next invalidation or local day change.

- The chart sums FSRS recall probabilities at four horizons without further study. Unscored and set-aside words stay blank. Each of the 20 map buttons groups 100 deck indices. Paths group cells by color to limit DOM work.
- `src/insights.ts` learns a regularized logistic correction to FSRS log odds from the intercept and scaled word length. It uses first answers with an existing score and at least 24 hours since the previous grade. Flashcards are self-rated and excluded. Starting after 20 observations, both models predict each answer before the update. A lower mean squared probability error (Brier score) over at least 30 checks enables the correction for projections. This comparison measures recall prediction, not the accuracy of completion dates.
- The projection resamples daily counts of distinct graded words, including rest days, from up to 28 complete local days. It needs seven days of history, four active days and 20 delayed answers. The 80 seeded runs approximate review capacity and lapse risk using current levels, due dates, difficulty, length and accuracy. Each run retires cards at mastery. The median and middle 80% describe simulated outcomes under those assumptions. If the upper estimate exceeds ten years the ordinary pace calculation remains in use.
- Group accuracy requires ten answers. Mastery averages require five first masteries. Study time joins consecutive answers up to 90 seconds apart. Efficiency requires 30 estimated minutes, ten new words and ten delayed answers. The numerator counts distinct new words later recalled successfully. Comparisons are descriptive and depend on which tasks were practiced. The bounded history can truncate busy weeks.

Run `node tests/insights.test.ts` for numerical checks and `node tests/insights-browser.test.ts` after a build for offline phone and desktop coverage.

### Extra practice after daily goals

Scheduled reviews and planned introductions keep their existing priority. After both goals are met, optional practice uses the last 24 hours of first answers in the existing rolling history. A missed or uncertain word rests for 10 intervening answers. A confident success rests for 30–60 depending on past accuracy. Each additional appearance adds 20, capped at 120. These are adjustable product heuristics. The recall model ranks eligible cards and a shuffle breaks ties. If the pool is too small, fill from the cards closest to eligibility while keeping the last ten answers out whenever possible. Where a unique cue or sentence is available, returning cards alternate between recognition and production. This selection rule changes neither grading nor scheduled review intervals.

### Fatigue and round length

Woord estimates study load on device from the existing 2,048 first-answer observations. No additional study records are created. A gap of at least ten minutes between scored answers starts a new session. The current lesson boundary is in memory only. Days use local midnight and weeks start on Monday. Very active weeks can exceed the history window.

Each window combines active answering time (up to 30 seconds per prompt) with changes in speed and accuracy within comparable exercise types. Typing and sentence completion contribute 1.5 times the active duration toward strain. The displayed answering time remains literal. Speed comparisons use actual time normalized for word length. The longer windows require more observations before a performance change counts. Full time budgets are 6, 15, 45 and 240 minutes for the lesson, session, day and week. A median slowdown of at least 50% or an accuracy decline of at least 25 percentage points and two additional misses each contribute half a window's budget. Each window is capped at one.

The combined estimate weights the lesson 25%, session 40%, day 20% and week 15%. Daily lesson batches start at up to 10 words, drop to 6 at 0.25 and 4 at 0.55. The highest band also suggests a break. These weights and thresholds are product heuristics. The estimate never removes a due review, changes grading or moves the target date. Placement, starter topics and manual practice keep their own batch sizes.


Daily questions use the higher of the starting fatigue band and the current estimate. With light load, two consecutive written answers trigger a search for a multiple-choice card already in the queue. At moderate load, leave one recognition turn after writing. At high load, aim for three. If no suitable card remains, moderate and high loads can switch an eligible prompt to recognition. The result is scored in the format actually shown. Preserve same-format retries, delayed retention checks and the level-three production opportunity for words without a successful typed or context answer. Manual practice and placement stay in their selected formats. These spacing choices are tuning heuristics.

# Woord

**A Dutch vocabulary course with a finish line.** Woord helps English and Chinese speakers learn 2,000 frequent Dutch word forms. It shows when they’re likely to finish and which words they can still recall a month later. Its Rust memory engine runs entirely on the learner’s device, even offline.

[Try Woord](https://kallesi.github.io/woord/) · [Study design and engineering](DEVELOPMENT.md) · [Ownership and release checklist](HANDOFF.md)

## From a café order to everyday Dutch

| Hear the choice | Complete the order | Recognize it in a video |
| --- | --- | --- |
| <img src="docs/images/start.png" width="240" alt="Noor hears Koffie of thee at the café"> | <img src="docs/images/strip1.png" width="240" alt="Noor imagines sailing in a giant coffee cup"> | <img src="docs/images/strip2.png" width="240" alt="Noor recognizes koffie in a Dutch coffee tutorial"> |

The opening comic lets learners try a Dutch café order with immediate feedback. This first practice is unscored. The final panel shows how to follow familiar words in a short Dutch video. Replay it in **Research & method**.

Learners can sketch a personal cue for any of the 2,000 words and take their drawings with them in a backup.

## A learner can see where to spend the next ten minutes

| A plan that adjusts | A profile that guides practice |
| --- | --- |
| <img src="docs/images/plan.png" width="300" alt="Woord home screen showing 732 of 2,000 words mastered, a projected finish date and practice modes"> | <img src="docs/images/skills.png" width="300" alt="A2 vocabulary benchmark with separate listening and sentence completion scores across A1, A2 and B1 practice"> |
| The learner has mastered **732 words** and is working on **346 more**. The bar shows **46.6%** of all mastery steps complete. [The word map](docs/images/chart.png) uses gold for mastery. Violet, blue, turquoise and green show the four steps leading up to it. | The same learner recognizes **70%** of spoken words in B1 practice but completes **55%** of the sentences. Tapping the weaker score starts a targeted lesson. |

*Mobile screenshots from the working app. The learner record is synthetic. These figures illustrate the product experience.*

Choose **System**, **Light**, or [**Dark**](docs/images/night.png) in **Settings → Appearance**. Woord remembers the choice offline.

## How the memory engine estimates recall

Woord uses [fsrs-rs](https://github.com/open-spaced-repetition/fsrs-rs/tree/v6.6.2), the Rust library behind Anki’s FSRS scoring. Woord compiles it to WebAssembly and bundles it with the app. Each word’s memory history stays on the device and travels with the learner’s backup.

| Progress across the course | Inside one word |
| --- | --- |
| <img src="docs/images/recall.png" width="300" alt="Progress showing 93% estimated recall in seven days across 600 words and 26 of 29 words passed after 30 days"> | <img src="docs/images/word-memory.png" width="300" alt="Word bank entry for koffie showing 93% estimated recall, 24.7 days of stability and difficulty of 8.7 out of 10"> |
| **93%** is the average predicted chance of recalling 600 scored words in a week without more practice. The 30-day check shows what the learner actually typed correctly after at least a month away from each word, **26 of 29**. | For *koffie*, the engine estimates that recall will fall to 90% **24.7 days** after the last attempt. That interval is called stability. The word’s difficulty score of **8.7/10** reflects this learner’s answers. |

*Both screenshots were captured offline using a synthetic review history.*

On a graded first attempt, FSRS-6 counts a confident correct answer as **Good**, uncertain recall as **Hard**, and a miss or lucky guess as **Again**. Immediate retries don’t inflate the estimate. Woord’s own rules still determine lesson order, review dates and mastery. [See how the Rust engine is built](DEVELOPMENT.md#rust-memory-scoring).

## Learn Dutch in English or Simplified Chinese

<img src="docs/images/zh.png" align="right" width="180" alt="Simplified Chinese home screen with the same learner’s Dutch mastery forecast">

A learner can search for **咖啡** or **koffie**, listen to the Dutch pronunciation and complete a sentence using a Chinese cue. Changing the interface language also changes the course explanations and exercises. The same saved words, review schedule and mastery history follow the learner across languages.

Choose **English** or **简体中文** on the welcome screen or in **Settings → Language**. Both editions work offline after installation.

<br clear="right">

## How a word becomes usable

A learner might recognize *minuut* when they hear it. Can they supply the word in *Wacht je nog een ___ op mij?* Woord records those two results separately. A correct guess earns another review sooner. An immediate retry gives the learner practice without inflating the score.

| Practice in context | Evidence inside the product |
| --- | --- |
| <img src="docs/images/sentence.png" width="300" alt="A learner completing a Dutch sentence with an English meaning cue"> | <img src="docs/images/research.png" width="300" alt="Woord’s research sheet linking a sentence exercise to the Hulstijn and Laufer study"> |
| **140 sentence prompts** cover familiar expressions, routine situations and more complex ideas. The learner types a missing word and sees the complete sentence. | **Eleven studies** are summarized offline. Learners can inspect the finding, its application in Woord and a link to the original paper. |

## Variety inside each lesson

The second pass mixes listening, letter tiles and meaning choices. Learners can put a Dutch word together without opening the keyboard. Every answer contributes to one practice score. [Lesson design and research](DEVELOPMENT.md#word-games)

## What a buyer can build on

**A course with measurable follow-through.** A two-way placement test lets experienced learners set familiar words aside. Five successful scheduled answers earn mastery. A separate 30-day check records whether the learner can still type the word after a long gap. The [scoring guide](DEVELOPMENT.md#skill-stats) explains the A1–B1 vocabulary benchmarks.

**A view of what sticks.** Progress shows a weekly summary, a memory map covering all 2,000 words and expected recall after 7, 30 and 90 days without further practice. A background worker compares personal predictions against FSRS on later answers and simulates a mastery window from study history. [How the estimates work](DEVELOPMENT.md#local-learning-analytics).

**Personalization without a learner backend.** After 20 qualifying reviews, an on-device model uses the learner’s own results to prioritize words at risk of being forgotten. Audio and study materials work offline after installation. Learners can export their progress and model in one file. Woord keeps study records on the device and runs from static hosting.

**A working distribution channel.** The installable web app runs on iPhone and Android. The same TypeScript and Lit codebase produces assets for Capacitor. The repository includes reproducible builds, upgrade tests, course data, pronunciation packs and artwork generation tools. Native signing, device testing and store distribution remain open.

## Commercial diligence

The Simplified Chinese edition includes all 2,000 meanings, the sentence exercises, pronunciation tips and the study guide. Before a commercial launch, budget for independent bilingual review and pilot testing with learners in the target market.

The [handoff checklist](HANDOFF.md) covers hosting continuity, content licenses and transfer of project assets. Learners keep their records on their devices. Commercial metrics such as active users, revenue and retention require separate verification.

// Bundle the summaries and references with the PWA so they remain readable offline.
const studies = [
  [
    "Retrieval after success",
    "Karpicke & Roediger · 2008",
    "After one week, students who kept retrieving Swahili vocabulary recalled about 80% of the translations. Groups that stopped testing each pair after its first correct answer recalled 33–36%.",
    "Daily reviews continue after a correct answer. The percentages describe this experiment, not an expected score in Woord.",
    "The Critical Importance of Retrieval for Learning",
    "Science",
    "10.1126/science.1152408",
  ],
  [
    "Spacing across days",
    "Kim & Webb · 2022",
    "A meta-analysis of 48 experiments with 3,411 participants found a medium-to-large benefit of spacing in second-language learning. Longer gaps helped on delayed tests. Equal and expanding schedules performed similarly overall.",
    "Woord spaces reviews across days. The exact gaps are a design choice.",
    "The Effects of Spaced Practice on Second Language Learning: A Meta-Analysis",
    "Language Learning",
    "10.1111/lang.12479",
  ],
  [
    "Feedback after a guess",
    "Butler, Karpicke & Roediger · 2008",
    "In two general-knowledge experiments, feedback roughly doubled later recall of answers that were initially correct with low confidence, compared with withholding feedback.",
    "Tap “I’m guessing” before answering. You’ll see the answer and any available example. A correct guess earns accuracy credit but holds your level and returns within a day. That timing is an app rule.",
    "Correcting a Metacognitive Error: Feedback Increases Retention of Low-Confidence Correct Responses",
    "Journal of Experimental Psychology: Learning, Memory, and Cognition",
    "10.1037/0278-7393.34.4.918",
  ],
  [
    "Remembering over time",
    "Rawson & Dunlosky · 2011",
    "In three experiments with 533 students, returning to relearn concepts across sessions improved retention measured one to four months later. Additional repetitions in the initial session mattered less as relearning increased.",
    "Progress reports delayed typed recall separately from mastery. Our 30-day threshold is a practical checkpoint. This research concerned conceptual material.",
    "Optimizing Schedules of Retrieval Practice for Durable and Efficient Learning: How Much Is Enough?",
    "Journal of Experimental Psychology: General",
    "10.1037/a0023956",
  ],
  [
    "Recognizing and producing",
    "Webb · 2005",
    "Japanese learners of English benefited more from reading when time was held equal. Writing sentences took longer and was more effective when learners had the time to finish.",
    "Daily lessons mix meaning choices with typed Dutch where the cue distinguishes the answer. Typing one word differs from writing full sentences.",
    "Receptive and Productive Vocabulary Learning: The Effects of Reading and Writing on Word Knowledge",
    "Studies in Second Language Acquisition",
    "10.1017/S0272263105050023",
  ],
  [
    "Links with English",
    "De Groot & Keijzer · 2000",
    "Learners studied invented foreign words paired with familiar words. Cognate-like pairs and concrete meanings were easier to learn and less likely to be forgotten a week later.",
    "English links offer memory cues. False friends flag misleading similarities. Resemblance alone never earns credit.",
    "What Is Hard to Learn Is Easy to Forget: The Roles of Word Concreteness, Cognate Status, and Word Frequency in Foreign-Language Vocabulary Learning and Forgetting",
    "Language Learning",
    "10.1111/0023-8333.00110",
  ],
  [
    "Choosing Dutch words",
    "Keuleers, Brysbaert & New · 2010",
    "In a Dutch word recognition study covering 14,000 words, subtitle frequencies predicted performance better than older text-based norms. The diversity of contexts predicted performance better than raw counts.",
    "Woord uses a different subtitle corpus. The first 100 words follow everyday situations, then filtered frequency guides introductions. Our data lack per-film counts for ranking by contextual diversity. The study did not test a teaching sequence.",
    "SUBTLEX-NL: A New Measure for Dutch Word Frequency Based on Film Subtitles",
    "Behavior Research Methods",
    "10.3758/BRM.42.3.643",
  ],
];
export const research = `<article class="research">
<section class="research-intro"><h3>How you learn 2,000 Dutch word forms</h3>
<p>Try to retrieve the word, check your answer, then return to it after a delay. Inflections such as <i>ben</i> and <i>zijn</i> count separately.</p>
<p>The studies below inform the design. Woord itself has not been evaluated in a controlled trial. Its scores measure practice within the app and cannot certify fluency.</p></section>
<details><summary>How scoring and reviews work</summary>
<p><b>Mastery.</b> Five successful scheduled answers, including the first, earn mastery. Correct guesses hold your level. A miss resets it and schedules a review after ten minutes. Immediate retries give no extra credit. Flashcard scores are self-reported.</p>
<p><b>Schedule.</b> The usual gaps are 1, 3, 7, 14, 30, 60 and 120 days. After 20 qualifying attempts at least ten minutes apart on the same word, an on-device model uses past answers to order due reviews. Its predictions and completion estimates are approximate.</p>
<p><b>30-day recall.</b> The latest due typed answer per mastered word after a gap of at least 30 days since its last recorded attempt counts. Correct guesses and misses fail the check. Prompts can include a first letter or sentence. Other exposure outside recorded practice is unknown.</p>
<p><b>Placement.</b> Words passed in both directions and optional untested skips are set aside. Neither counts as mastery. Badges count distinct first-try successes without a marked guess.</p></details>
<h4>Seven studies · Tap to read</h4>
${studies
  .map(
    ([
      topic,
      authors,
      finding,
      application,
      title,
      journal,
      doi,
    ]) => `<details class="study"><summary>${topic}<span>${authors}</span></summary>
<p><b>Finding</b><br>${finding}</p><p><b>In Woord</b><br>${application}</p>
<footer><cite>${title}</cite><br>${journal}<br><a href="https://doi.org/${doi}" target="_blank" rel="noopener noreferrer">doi.org/${doi}</a></footer></details>`,
  )
  .join("")}
<h4>Materials & licensing</h4>
<p>The filtered deck and English glosses adapt <a href="https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/nl/nl_50k.txt">Hermit Dave’s FrequencyWords</a> from OpenSubtitles 2018 under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Meanings depend on context. The deck includes slang and adult language.</p>
<p><a href="./credits.html">Pronunciation sources and credits</a></p></article>`;

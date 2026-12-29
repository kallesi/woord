// Bundle the summaries and references with the PWA so they remain readable offline.
const studies = [
  [
    "Bring words back from memory",
    "Karpicke & Roediger · 2008",
    "After one week, students who kept retrieving Swahili vocabulary recalled about 80% of the translations. Groups that stopped testing each pair after its first correct answer recalled 33–36%.",
    "You meet <i>boek</i> and learn that it means book. Later, Woord gives you the English cue and asks you to type the Dutch word. Each return is another chance to pull it from memory.",
    "The Critical Importance of Retrieval for Learning",
    "Science",
    "10.1126/science.1152408",
  ],
  [
    "Make short sessions add up",
    "Kim & Webb · 2022",
    "A meta-analysis of 48 experiments with 3,411 participants found a medium-to-large benefit of spacing in second-language learning. Longer gaps helped on delayed tests. Equal and expanding schedules performed similarly overall.",
    "Open a daily lesson and the words due for review come first. As you get them right, Woord gives you longer breaks between encounters, making room for new Dutch each day.",
    "The Effects of Spaced Practice on Second Language Learning: A Meta-Analysis",
    "Language Learning",
    "10.1111/lang.12479",
  ],
  [
    "Turn a lucky guess into learning",
    "Butler, Karpicke & Roediger · 2008",
    "In two general-knowledge experiments, feedback roughly doubled later recall of answers that were initially correct with low confidence, compared with withholding feedback.",
    "Tap “I’m guessing” before answering. Woord shows the meaning, adds an example when available and brings a correct guess back within a day. You can check whether it stuck.",
    "Correcting a Metacognitive Error: Feedback Increases Retention of Low-Confidence Correct Responses",
    "Journal of Experimental Psychology: Learning, Memory, and Cognition",
    "10.1037/0278-7393.34.4.918",
  ],
  [
    "See what you remember a month later",
    "Rawson & Dunlosky · 2011",
    "In three experiments with 533 students, returning to relearn concepts across sessions improved retention measured one to four months later. Additional repetitions in the initial session mattered less as relearning increased.",
    "Your 30-day recall score tracks how often you can type a mastered word after a gap of at least a month between recorded attempts. Open Progress to see the words you got right and the ones to revisit.",
    "Optimizing Schedules of Retrieval Practice for Durable and Efficient Learning: How Much Is Enough?",
    "Journal of Experimental Psychology: General",
    "10.1037/a0023956",
  ],
  [
    "Complete a sentence",
    "Hulstijn & Laufer · 2001",
    "In two experiments with learners of English, vocabulary retention was highest after writing a composition, followed by reading with gap-fills, then reading alone. The tasks took different amounts of time.",
    "In context asks you to retrieve a word that fits a Dutch sentence. Type it, then read the complete sentence and check the meaning.",
    "Some Empirical Evidence for the Involvement Load Hypothesis in Vocabulary Acquisition",
    "Language Learning",
    "10.1111/0023-8333.00164",
  ],
  [
    "Go from reading to writing",
    "Webb · 2005",
    "Japanese learners of English benefited more from reading when time was held equal. Writing sentences took longer and was more effective when learners had the time to finish.",
    "Recognize <i>station</i> in a quick choice, then supply it yourself in <i>Ik ga naar het ___.</i> Woord mixes short recognition questions with typed answers.",
    "Receptive and Productive Vocabulary Learning: The Effects of Reading and Writing on Word Knowledge",
    "Studies in Second Language Acquisition",
    "10.1017/S0272263105050023",
  ],
  [
    "Use the Dutch you almost know",
    "De Groot & Keijzer · 2000",
    "Learners studied invented foreign words paired with familiar words. Cognate-like pairs and concrete meanings were easier to learn and less likely to be forgotten a week later.",
    "Link <i>nacht</i> with <i>night</i> and <i>licht</i> with <i>light</i>. Woord also flags misleading lookalikes. A <i>kind</i> in Dutch is a child.",
    "What Is Hard to Learn Is Easy to Forget: The Roles of Word Concreteness, Cognate Status, and Word Frequency in Foreign-Language Vocabulary Learning and Forgetting",
    "Language Learning",
    "10.1111/0023-8333.00110",
  ],
  [
    "Start with everyday Dutch",
    "Keuleers, Brysbaert & New · 2010",
    "In a Dutch word recognition study covering 14,000 words, subtitle frequencies predicted performance better than older text-based norms. The diversity of contexts predicted performance better than raw counts.",
    "Begin with 100 words for everyday situations, from introducing yourself to ordering coffee. Then follow the frequency of Dutch words in film and television subtitles from OpenSubtitles 2018.",
    "SUBTLEX-NL: A New Measure for Dutch Word Frequency Based on Film Subtitles",
    "Behavior Research Methods",
    "10.3758/BRM.42.3.643",
  ],
];
export const research = `<article class="research">
<section class="research-intro"><span>The science of Woord</span><h3>From “I know this” to “I can say it.”</h3>
<p>Woord combines retrieval practice, spaced reviews and immediate feedback to help you remember 2,000 Dutch word forms.</p></section>
<div class="evidence"><strong>80%</strong><p>of translations recalled a week later with repeated testing, compared with <b>33–36%</b> when testing stopped after one success.</p>
<small>Swahili vocabulary experiment · Karpicke & Roediger, 2008</small></div>
<h4>${studies.length} studies behind your lessons</h4>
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
<p>${application}</p><p><b>What the researchers found</b><br>${finding}</p>
<footer><cite>${title}</cite><br>${journal}<br><a href="https://doi.org/${doi}" target="_blank" rel="noopener noreferrer">doi.org/${doi}</a></footer></details>`,
  )
  .join("")}
<h4>Your study plan</h4>
<details><summary>Vocabulary and the CEFR</summary><p>The <a href="https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale" target="_blank" rel="noopener noreferrer">Council of Europe’s CEFR scale</a> describes communication skills. Woord uses familiar phrases, routine situations and reasons or opinions to organize A1, A2 and B1 practice. See Skill stats in Progress for your listening and sentence results.</p></details>
<details><summary>How scoring and reviews work</summary>
<p><b>Mastery.</b> Five successful scheduled answers, including the first, earn mastery. Correct guesses hold your level. A miss resets it and schedules a review after ten minutes. Immediate retries give no extra credit. You score your own flashcards.</p>
<p><b>Study effort.</b> Woord budgets 5% more time per letter beyond five, up to 1.5×. For example, <i>water</i> counts as 1× and <i>bedankt</i> as 1.1×. This rule estimates the work of introducing each word. Your answers determine mastery.</p>
<p><b>Smart reviews.</b> The usual gaps are 1, 3, 7, 14, 30, 60 and 120 days. After 20 answers spaced at least ten minutes from the previous attempt on each word, your device uses your answer history to prioritize words you’re likely to forget.</p>
<p><b>30-day recall.</b> Each word contributes its latest due typed answer after mastery and a gap of 30 days or more. Marked guesses and misses count as unsuccessful. Prompts can include a first letter or a sentence.</p>
<p><b>Progress.</b> Inflections such as <i>ben</i> and <i>zijn</i> count separately. Placement skips stay separate from mastery. Recall milestones count each word once, on a first-try success without a marked guess.</p></details>
<details><summary>Materials & licensing</summary>
<p>The filtered deck and English glosses adapt <a href="https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/nl/nl_50k.txt">Hermit Dave’s FrequencyWords</a> from OpenSubtitles 2018 under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Meanings depend on context. The deck includes slang and adult language.</p>
<p><a href="./credits.html">Pronunciation sources and credits</a></p></details></article>`;

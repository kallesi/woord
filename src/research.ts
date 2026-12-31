import { zh } from "./locale.ts";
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
    "Choose “I was unsure” if you recalled the answer with effort. Choose “Lucky guess” if you picked the right option by chance. Woord shows the meaning and brings a lucky guess back within a day.",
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
    "Recognize <i>station</i> in a quick choice, then supply it yourself in <i>Ik ga naar het <span class=\"word-blank\" role=\"img\" aria-label=\"missing word\"></span>.</i> Woord mixes short recognition questions with typed answers.",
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
  [
    "Picture the meaning",
    "Chun & Plass · 1996",
    "In three studies of students reading German, words with text and picture annotations were recalled better than words with text alone or text and video annotations.",
    "When learning <i>koffie</i>, picture your morning cup. Try recalling the Dutch word later without looking at your notes.",
    "Effects of Multimedia Annotations on Vocabulary Acquisition",
    "The Modern Language Journal",
    "10.1111/j.1540-4781.1996.tb01159.x",
  ],
  [
    "Draw a reminder of your own",
    "Wammes, Meade & Fernandes · 2016",
    "In free-recall experiments, participants remembered more words they had drawn than words they had written. Even quick sketches helped.",
    "Open a word in the Word bank and draw something that reminds you of it. For <i>boek</i>, try an open book with wings.",
    "The drawing effect: Evidence for reliable and robust memory benefits in free recall",
    "Quarterly Journal of Experimental Psychology",
    "10.1080/17470218.2015.1094494",
  ],
  [
    "Play as you review",
    "Sailer & Homner · 2020",
    "Across 19 comparisons, gamified learning showed a small positive effect on learning outcomes. Results for motivation varied more in the most rigorous studies.",
    "Your second round mixes short games into the lesson. Listen and pick a meaning, or build a Dutch word from shuffled letters. Each confident correct answer earns one practice point.",
    "The Gamification of Learning: a Meta-analysis",
    "Educational Psychology Review",
    "10.1007/s10648-019-09498-w",
  ],
];
const chineseStudies = [
  [
    "主动回忆，让词义留得更久",
    "一周后，持续进行回忆测试的学生记住了约 80% 的斯瓦希里语词义。首次答对后就停止测试的组记住了 33% 至 36%。",
    "先学 boek（书），随后根据中文提示拼出荷兰语单词。每次主动回忆都能巩固记忆。",
  ],
  [
    "把练习分散到每天",
    "一项涵盖 48 项实验、3,411 名参与者的荟萃分析发现，间隔学习对二语习得有中等至较大的帮助。较长间隔有利于延迟测试，等距和逐渐拉长间隔的总体效果相近。",
    "每日课程优先复习到期单词。答对后复习间隔逐渐拉长，为新词腾出时间。",
  ],
  [
    "猜对也值得复习",
    "两项常识实验发现，对信心不足但答对的题目提供反馈，后续回忆率约为没有反馈时的两倍。",
    "费力想起答案时，选择“不太确定”。如果是碰巧选对，选择“碰巧猜对”。Woord 会展示释义，并在一天内安排复习。",
  ],
  [
    "一个月后还记得吗？",
    "三项涉及 533 名学生的实验发现，跨多次学习重新掌握概念有助于一到四个月后的记忆。重新学习的次数越多，首次学习中额外重复的作用越小。",
    "掌握单词后，间隔至少 30 天再进行拼写检测。在进度页查看能回忆和需要再练的词。",
  ],
  [
    "把词放进句子里",
    "两项英语学习实验中，写作文的词汇保持效果最好，其次是阅读加填空，最后是单独阅读。各任务耗时不同。",
    "在荷兰语句子中填入缺少的单词，再对照完整例句和中文翻译。",
  ],
  [
    "从认读到拼写",
    "学习时间相同时，日本英语学习者从阅读中获益更多。造句耗时较长，但在有足够时间完成时效果更好。",
    "先在选择题里认出 station，再补全 Ik ga naar het <span class=\"word-blank\" role=\"img\" aria-label=\"空格\"></span>。课程交替安排辨认和拼写。",
  ],
  [
    "用熟悉的词帮助记忆",
    "学习虚构外语词与熟悉词的配对时，形似同源词的词对及具体词义更容易学会，一周后也更不容易忘记。",
    "如果你熟悉英语，可以对比 nacht 和 night。记忆提示也会提醒你留意易混词，例如 kind 在荷兰语中指孩子。",
  ],
  [
    "优先学习日常高频词",
    "一项涵盖 14,000 个荷兰语单词的研究发现，字幕词频比传统书面语词频更能预测辨认表现。语境多样性比单纯的出现次数预测得更好。",
    "先学 100 个日常场景词，再按 OpenSubtitles 2018 影视字幕中的词频学习。",
  ],
  [
    "把词义变成画面",
    "三项德语阅读研究发现，与仅有文字或文字搭配视频的注释相比，文字配图更有助于学生回忆单词。",
    "学习 koffie（咖啡）时，想象早晨喝咖啡的杯子。稍后试着不看笔记回忆这个荷兰语单词。",
  ],
  [
    "亲手画出记忆线索",
    "在自由回忆实验中，参与者记住的手绘单词多于抄写的单词。简单速写也有帮助。",
    "在词库里打开单词，画一幅能让你想起它的图。比如为 boek（书）画一本长着翅膀的书。",
  ],
  [
    "让游戏目标看得见",
    "一项荟萃分析汇总了 19 组比较，发现游戏化对学习成绩有小幅积极作用。在更严格的研究中，对动机的影响较不稳定。",
    "第二轮练习穿插听音选义和字母拼词游戏。答对且未猜测，即可获得一个练习分。",
  ],
];
export const research = () => `<article class="research">
${
  zh
    ? `<section class="research-intro"><span>Woord 的科学依据</span><h3>从“我认识”到“我会用”</h3><p>通过主动回忆、间隔复习和即时反馈，记住 2,000 个荷兰语词形。</p></section>
<div class="evidence"><strong>80%</strong><p>反复测试组一周后能回忆约八成词义，答对一次就停止测试的组为 <b>33–36%</b>。</p><small>斯瓦希里语词汇实验 · Karpicke & Roediger, 2008</small></div>
<h4>课程背后的 ${studies.length} 项研究</h4>`
    : `<section class="research-intro"><span>The science of Woord</span><h3>From “I know this” to “I can say it.”</h3>
<p>Woord combines retrieval practice, spaced reviews and immediate feedback to help you remember 2,000 Dutch word forms.</p></section>
<div class="evidence"><strong>80%</strong><p>of translations recalled a week later with repeated testing, compared with <b>33–36%</b> when testing stopped after one success.</p>
<small>Swahili vocabulary experiment · Karpicke & Roediger, 2008</small></div>
<h4>${studies.length} studies behind your lessons</h4>
`
}
${studies
  .map(([topic, authors, finding, application, title, journal, doi], i) => {
    const [heading, result, practice] = zh
      ? chineseStudies[i]
      : [topic, finding, application];
    return `<details class="study"><summary>${heading}<span>${authors}</span></summary>
<p>${practice}</p><p><b>${zh ? "研究发现" : "What the researchers found"}</b><br>${result}</p>
<footer><cite>${title}</cite><br>${journal}<br><a href="https://doi.org/${doi}" target="_blank" rel="noopener noreferrer">doi.org/${doi}</a></footer></details>`;
  })
  .join("")}
${
  zh
    ? `<h4>学习计划</h4>
<details><summary>词汇与 CEFR</summary><p>依据欧洲语言共同参考框架的日常表达、常见场景和观点表达，课程分为 A1、A2 和 B1 三组练习。在进度页查看听力和填空成绩。</p></details>
<details><summary>评分与复习机制</summary><p>按计划答对五次（含首次）即算掌握。猜对不升级，答错则重置等级，十分钟后复习。闪卡自行评分。</p><p><b>练习得分。</b> 每个新词有两轮练习。所有答题均计入练习成绩，包括重试、测试和游戏。确定答对得一分。不太确定但答对时，拼写得 0.75 分，其他题得 0.5 分，按计划升级，复习间隔减半。答错或猜对得零分。选择“点错了”或“打错了”会撤销本次作答并重新出题。只有按计划首次答对才能提升掌握等级。仅在听力题作答期间记录手动重播次数。</p>
<p>超过五个字母后，每个字母增加 5% 的预计学习时间，最高为 1.5 倍。掌握程度由答题结果决定。</p>
<p><b>记忆估算。</b>本机使用 <a href="https://github.com/open-spaced-repetition/fsrs-rs/tree/v6.6.2">FSRS-6</a> 的默认权重估算回忆率、稳定性和难度。首次答对计为 Good，不太确定但答对计为 Hard，答错或猜测计为 Again。即时重复、词汇测试和游戏不计入估算。估算不影响练习得分、掌握进度或复习日期。</p>
<p>通常间隔 1、3、7、14、30、60 和 120 天复习。累计 20 次间隔至少十分钟的答题后，设备会优先安排容易忘记的词。</p>
<p>30 天回忆仅计掌握后间隔至少 30 天的最近一次到期拼写成绩。猜测与错误不算通过。</p>
<p>ben 和 zijn 等不同词形分开统计。测试跳过的词不计入掌握数。回忆里程碑仅统计首次尝试答对且未标记猜测的词，每个词只计一次。</p></details>
<details><summary>学习分析原理</summary>
<p>本机会保留最近 2,048 次首次答题的时间、题型、结果与预测，备份也包含这些记录。每周比较和学习规律根据这些记录计算。某个时段的正确率较高也可能与词汇难度或题型有关。</p>
<p>记忆地图使用 FSRS。预测掌握日期时，系统根据延迟回忆成绩和词长学习个人校准参数，每次先验证预测再学习。日期范围表示延续当前学习习惯时，模拟结果中间的 80%。</p>
<p>相关研究见 <a href="https://aclanthology.org/P16-1174/" target="_blank" rel="noopener noreferrer">Settles &amp; Meeder (2016), A Trainable Spaced Repetition Model for Language Learning</a>。</p></details>
<details><summary>材料与许可</summary><p>词表根据 OpenSubtitles 2018 和 <a href="https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/nl/nl_50k.txt">Hermit Dave 的 FrequencyWords</a> 改编，采用 <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> 许可。释义随语境变化，词表包含俚语和成人用语。</p><p><a href="./credits.html">录音来源及致谢</a></p></details>`
    : `<h4>Your study plan</h4>
<details><summary>Vocabulary and the CEFR</summary><p>The <a href="https://www.coe.int/en/web/common-european-framework-reference-languages/table-1-cefr-3.3-common-reference-levels-global-scale" target="_blank" rel="noopener noreferrer">Council of Europe’s CEFR scale</a> describes communication skills. Woord uses familiar phrases, routine situations and reasons or opinions to organize A1, A2 and B1 practice. See Skill stats in Progress for your listening and sentence results.</p></details>
<details><summary>How scoring and reviews work</summary>
<p><b>Mastery.</b> Five successful scheduled answers, including the first, earn mastery. Correct guesses hold your level. A miss resets it and schedules a review after ten minutes. You score your own flashcards.</p>
<p><b>Practice score.</b> Each new word gets a second round. Every answer counts, including retries, placement and games. A confident correct answer earns one point. Woord awards ¾ point for uncertain typing and ½ point for other uncertain correct answers. Uncertain recall still earns a scheduled step, with half the usual interval. Misses and lucky guesses earn zero. Misclick or Typo removes the attempt and returns the word to the lesson. Only the first scheduled attempt can advance mastery. Listening replays are counted only while answering an audio question.</p>
<p><b>Study effort.</b> Woord budgets 5% more time per letter beyond five, up to 1.5×. For example, <i>water</i> counts as 1× and <i>bedankt</i> as 1.1×. This rule estimates the work of introducing each word. Your answers determine mastery.</p>
<p><b>Memory estimates.</b> <a href="https://github.com/open-spaced-repetition/fsrs-rs/tree/v6.6.2">FSRS-6</a> uses default weights to estimate recall, stability and difficulty on this device. Confident recall is Good, uncertain recall is Hard and a miss or lucky guess is Again. Immediate repeats, placement and games are excluded. The estimates are separate from practice points, mastery and review dates.</p>
<p><b>Smart reviews.</b> The usual gaps are 1, 3, 7, 14, 30, 60 and 120 days. After 20 answers spaced at least ten minutes from the previous attempt on each word, your device uses your answer history to prioritize words you’re likely to forget.</p>
<p><b>30-day recall.</b> Each word contributes its latest due typed answer after mastery and a gap of 30 days or more. Marked guesses and misses count as unsuccessful. Prompts can include a first letter or a sentence.</p>
<p><b>Progress.</b> Inflections such as <i>ben</i> and <i>zijn</i> count separately. Placement skips stay separate from mastery. Recall milestones count each word once, on a first-try success without a marked guess.</p></details>
<details><summary>How learning insights work</summary>
<p>Woord saves up to 2,048 recent first answers on this device. Your backup includes their times, task types, results and predictions. Weekly comparisons and study patterns use this history. A stronger result at a particular hour may reflect easier words or a different mix of exercises.</p>
<p>The memory map uses FSRS. For the mastery timeline, Woord learns a personal adjustment from your delayed recall and word length. It tests each prediction before learning from the answer. The date range shows the middle 80% of simulated outcomes if your study habits continue.</p>
<p>Related research on review history includes <a href="https://aclanthology.org/P16-1174/" target="_blank" rel="noopener noreferrer">Settles &amp; Meeder (2016), A Trainable Spaced Repetition Model for Language Learning</a>.</p></details>
<details><summary>Materials & licensing</summary>
<p>The filtered deck and English glosses adapt <a href="https://github.com/hermitdave/FrequencyWords/blob/master/content/2018/nl/nl_50k.txt">Hermit Dave’s FrequencyWords</a> from OpenSubtitles 2018 under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Meanings depend on context. The deck includes slang and adult language.</p>
<p><a href="./credits.html">Pronunciation sources and credits</a></p></details>`
}<button class="secondary" data-a="story">${zh ? "重看咖啡馆故事" : "Replay the café story"}</button></article>`;

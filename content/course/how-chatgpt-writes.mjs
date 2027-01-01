// Lesson 4: How does ChatGPT write?
import { flow, mindmap, codeBox } from './parts.mjs';

export const META = {
  title: 'How Does ChatGPT Write? One Guess at a Time',
  description: 'ChatGPT writes by guessing the next word, again and again. Watch a tiny AI write, turn up its creativity, and learn what temperature means in plain words.',
  h1: 'How does ChatGPT write?', lead: 'It doesn\'t plan a whole answer and then type it. It picks one small piece, then the next, then the next. Today you watch a tiny AI do it, and you turn up its madness.',
  about: 'how ChatGPT writes', teaches: 'Next-token prediction, sampling and temperature in language models', games: 'Three small games',
  perfect: 'Perfect. You could explain ChatGPT at any dinner table now.',
};

export const CODE = {
  file: 'writer',
  js: `const text = "the cat sat on the mat . the cat ate the pizza . the dog ate the pizza . the dog saw the cat .";
const words = text.split(" ");

// Learn: which words came after each word?
const after = {};
for (let i = 0; i < words.length - 1; i++) {
  const word = words[i];
  after[word] = after[word] || [];
  after[word].push(words[i + 1]);
}
console.log("after 'the':", after["the"].join(", "));

// Pick the word that came next most often
function mostLikely(list) {
  const count = {};
  for (const w of list) count[w] = (count[w] || 0) + 1;
  return Object.keys(count).sort((a, b) => count[b] - count[a])[0];
}

// Write: pick a word, add it, repeat
let word = "the";
const story = [word];
for (let i = 0; i < 9; i++) {
  word = mostLikely(after[word]);
  story.push(word);
}
console.log(story.join(" "));`,
  py: `text = "the cat sat on the mat . the cat ate the pizza . the dog ate the pizza . the dog saw the cat ."
words = text.split()

# Learn: which words came after each word?
after = {}
for i in range(len(words) - 1):
    after.setdefault(words[i], []).append(words[i + 1])
print("after 'the':", ", ".join(after["the"]))

# Pick the word that came next most often
def most_likely(options):
    return max(options, key=options.count)

# Write: pick a word, add it, repeat
word = "the"
story = [word]
for i in range(9):
    word = most_likely(after[word])
    story.append(word)
print(" ".join(story))`,
  out: "after 'the': cat, mat, cat, pizza, dog, pizza, dog, cat\nthe cat sat on the cat sat on the cat",
  lines: {
    js: [['after', 'is the memory. For every word, it keeps a list of the words that came next.'], ['words[i + 1]', 'is the word right after the current one.'], ['mostLikely(list)', 'counts the list and returns the winner.'], ['story.push(word)', 'adds the new word to the end. The next guess starts from there.']],
    py: [['after', 'is the memory. For every word, it keeps a list of the words that came next.'], ['setdefault(words[i], [])', 'makes an empty list the first time we see a word.'], ['max(options, key=options.count)', 'returns the word that is in the list most often.'], ['story.append(word)', 'adds the new word to the end. The next guess starts from there.']],
  },
  intro: '<p>You will build a tiny writer. It reads four sentences, and then it writes its own text, one word at a time.</p>',
  after: '<p>Ha, it is stuck in a loop! Always taking the most likely word is boring and can go in circles. That is why chatbots add a little luck.</p>',
  extra: 'Add the luck. In JavaScript, replace <code>mostLikely(after[word])</code> with <code>after[word][Math.floor(Math.random() * after[word].length)]</code>. In Python, write <code>import random</code> at the top and use <code>random.choice(after[word])</code>. Run it five times. You get a different story almost every time. If it ends with a dot and stops with an error, give it one more sentence to read.',
};

export const QUIZ = [
  { q: 'How does ChatGPT write a long answer?', a: ['It copies it from a website', 'It writes the whole text at once', 'One token at a time', 'It picks from a list of ready answers'], ok: 2, why: 'It picks one token, adds it to the text, reads everything again, and picks the next one. Until it is done.' },
  { q: 'You ask the same question twice and get two different answers. Why?', a: ['It is broken', 'There is a little luck in every pick', 'It is tired', 'It learned something in between'], ok: 1, why: 'It doesn\'t always take the most likely word. One different word early on can change the whole answer.' },
  { q: 'You want a list of facts from a text, with no surprises. Which temperature?', a: ['Low', 'High', 'It makes no difference', 'As high as possible'], ok: 0, why: 'Low temperature means safe, likely words. High is for when you want wild ideas.' },
  { q: 'Why does "think step by step first" often help with a hard question?', a: ['It makes the AI feel calm', 'It makes the AI faster', 'Each step it writes helps the next guess', 'It turns on the internet'], ok: 2, why: 'The AI reads its own text before every new word. Good steps on the page make the final answer easier to guess.' },
];

export const INTERVIEW = [
  { level: 'Beginner', q: 'How does a large language model generate text?', say: 'It predicts the next token. It looks at all the text so far, gives every possible token a probability, picks one, adds it to the end, and starts again. It repeats this until it picks a special token that means "stop".', bonus: 'Use the word "autoregressive": each step uses the model\'s own earlier output as input.' },
  { level: 'Beginner', q: 'What is temperature?', say: 'Temperature controls how much luck goes into picking the next token. Low means it nearly always takes the most likely one, so answers are steady. High gives unlikely tokens a better chance, so answers are more varied, and more often wrong.', bonus: 'Give examples: low for pulling data out of an invoice, higher for brainstorming names.' },
  { level: 'Middle', q: 'Is the output always the same at temperature 0?', say: 'Mostly, but I would not promise it. Temperature 0 means picking the most likely token. In practice, small differences in how servers run the calculation can still change the result sometimes. So I don\'t build a system that needs exactly the same text every time.', bonus: 'Add that some newer models don\'t let you set the temperature at all, so check the documentation.' },
  { level: 'Middle', q: 'What is the difference between top-k and top-p?', say: 'Both cut off the unlikely tokens before picking. Top-k keeps a fixed number, for example the best 40. Top-p keeps the smallest group whose probabilities add up to, for example, 90 percent. So top-p keeps few options when the model is sure, and more when it is not.', bonus: 'Say you usually change temperature or top-p, not both at once.' },
  { level: 'Senior', q: 'Your chatbot feels slow. What can you do?', say: 'I separate two things: the time until the first word, and the speed after that. For the first, I shorten the prompt and cache the part that never changes. For the second, I ask for shorter answers or use a smaller model. And I stream the answer, so people can read while it is being written.', bonus: 'Explain why streaming works so naturally: the model makes one token at a time anyway.' },
];

export const FAQ = [
  ['Does ChatGPT know what it will say at the end?', 'It doesn\'t have a finished text that it copies. It makes the answer token by token. Researchers have found signs that models can prepare some words ahead, like a rhyme, but the text itself still comes out one piece at a time.'],
  ['What is temperature in ChatGPT?', 'A setting for how much luck goes into each word. Low is steady and safe, high is surprising. In the normal ChatGPT app you can\'t set it. Developers can for some models.'],
  ['Why does ChatGPT type word by word?', 'Because that is how the answer is made. The app shows you each piece as soon as it is ready.'],
  ['Is ChatGPT just autocomplete?', 'It uses the same basic idea, guessing what comes next, but it learned from far more text and can look at thousands of words before each guess. To guess well, it had to pick up grammar, facts and ways of solving problems.'],
];

export const BUGSY = [
  ['How does it write, simply?', 'How does ChatGPT write, in simple words?', 'Like the word suggestions on your phone keyboard, but much, much better. It reads everything so far, guesses a good next piece, adds it, and reads it all again. Hundreds of small guesses make one answer.', 'write writes writing next word guess simple how'],
  ['What is temperature?', 'What does temperature mean?', 'It is the "how crazy?" button. Low: it takes the safest word, so you get steady, boring answers. High: it dares to take unusual words, so you get creative answers, and sometimes nonsense. Think of ordering your usual pizza, or asking the cook to surprise you.', 'temperature creativity random low high crazy slider'],
  ['Why different answers?', 'Why do I get a different answer every time?', 'Because there is a little luck in every word it picks. And one different word at the start pushes all the next words in a new direction. Like taking another street: you end up somewhere else.', 'different same answer again luck random'],
  ['Does it plan ahead?', 'Does ChatGPT plan its answer?', 'It writes piece by piece, without a finished text in its head. You can help: ask it to write a short plan first. Then the plan is on the page, and it can follow it.', 'plan ahead think outline step'],
  ['How is the tiny AI different?', 'How is the tiny writer different from ChatGPT?', 'The tiny one read 40 short sentences and looks only at the last two words. ChatGPT learned from a mountain of text and looks at thousands of words at once. The loop is the same: guess, add, repeat.', 'tiny small mini writer compare difference'],
  ['My code does not run', 'My code from this lesson does not work. What should I check?', 'Check these three: 1) You are in the same folder as your file. 2) The name ends in .mjs for JavaScript or .py for Python. 3) If it stops with "undefined" or a KeyError, it reached a word that nothing ever followed, so add one more sentence to the text. Still stuck? Tell me the exact error.', 'error node python run terminal broken code undefined keyerror module file'],
];
export const ASK = { writer: 0, loop: 0, heat: 1, plan: 3, code: 5 };

export const lesson = ({ hl, AI_CITY }) => ({
  hero: `<div class="machine hero-type" aria-hidden="true" data-words='["Dear","boss,","I","am","late","because","my","cat","sat","on","my","keyboard."]'><p class="mc-l">One piece at a time</p><p class="mc-text">Dear boss, I am late because my cat sat on my keyboard.</p></div>`,
  steps: [
    { id: 'surprise', kicker: 'The surprise', h: 'You are the chatbot now', body: `<p>Finish this sentence. Type the first word that comes to your mind.</p>
<div class="cz-box" data-once><p class="once-q"><span>Once upon a</span> <input aria-label="Next word" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false"> <button type="button" class="flip">Done</button></p><p class="once-a" aria-live="polite"></p></div>
<div class="reveal" data-after="once" hidden><p>Nobody gave you the answer. You have heard many stories, so your head had a strong guess.</p><p><b class="cz-key">That is all ChatGPT does: guess what comes next.</b> Then it does it again, and again, until there is a whole answer.</p></div>` },
    { id: 'writer', kicker: 'Play with it', h: 'Watch a tiny AI write', body: `<p>This little AI really works, right here on the page. It has read only 40 short sentences about cats, pizza and an angry boss.</p><p>It shows its guesses for the next word. Tap one yourself, or let the AI choose.</p>
<div class="cz-box" data-writer><div class="wr-text" aria-live="polite"></div><p class="bx-h">What comes next?</p><div class="wr-bars"></div><div class="chips-row wr-do"><button type="button" class="flip" data-do="step">Let the AI choose</button><button type="button" data-do="all">⏩ Write to the end</button><button type="button" data-do="new">🗑 Start again</button></div></div>
<p>Do you see how the bars change after every word? It reads the text again each time, and makes new guesses.</p>` },
    { id: 'loop', kicker: 'The idea', h: 'The loop behind every answer', body: `${flow([['box', '📄', 'Read', 'all the text so far'], ['hex', '📊', 'Guess', 'a chance for every next piece'], ['diamond', '🎲', 'Pick', 'one of the good ones'], ['round', '➕', 'Add', 'put it at the end']], { loop: 'Then read everything again, and guess the next one' })}
<p>The pieces are tokens, the bricks from the last lesson. So a long answer means hundreds of trips around this loop.</p>
<p>ChatGPT does the same as our tiny AI, with two big differences:</p>
<div class="two"><div class="pane"><h3>🐜 Our tiny AI</h3><p>Read <b>40 sentences</b>.</p><p>Looks at the <b>last two words</b>.</p></div><div class="pane p-good"><h3>🐘 ChatGPT</h3><p>Learned from a <b>mountain of text</b>.</p><p>Looks at <b>thousands of words</b> before every guess.</p></div></div>
<div class="remember"><p class="rm-h">Remember this</p><p>AI writes one piece at a time. Each new piece is a guess, based on everything before it.</p></div>` },
    { id: 'heat', kicker: 'The fun part', h: 'Turn up the madness', body: `<p>Should the AI always take the safest word? Or take a risk?</p><p>This setting has a name: <b class="cz-term">temperature</b>. Move the slider and let it write.</p>
<div class="cz-box" data-heat><label class="heat-l">Temperature <b>0.7</b><input type="range" min="0" max="20" value="7" aria-label="Temperature"></label><div class="heat-ends" aria-hidden="true"><span>🧊 safe</span><span>🔥 wild</span></div><button type="button" class="flip">Write five sentences</button><ol class="heat-out" aria-live="polite"></ol></div>
<p>All the way left, all five are the same. All the way right, it gets silly. <b class="cz-key">Cold for facts. Warm for ideas.</b></p>` },
    { id: 'plan', kicker: 'Why it matters', h: 'It can\'t go back and fix it', body: `<p>When you write, you plan, delete and rewrite. The AI can't delete. A word is out, and it has to continue from there.</p>
<div class="two"><div class="pane p-bad"><h3>❌ Answer first</h3><p>"The answer is 42, because…"</p><p>If 42 was a bad guess, it now has to explain a wrong number.</p></div><div class="pane p-good"><h3>✅ Steps first</h3><p>"First we add… then we divide… so the answer is 36."</p><p>Every step helps the next guess.</p></div></div>
<p>So the order matters. Ask for the thinking first, and the answer last. Newer "reasoning" models do this by themselves: they write hidden notes before they answer.</p>` },
    { id: 'tips', kicker: 'Use it today', h: 'What to do differently from now on', body: `<div class="dos"><div class="do"><h3>Do this</h3><ul><li><b>Ask for a plan first.</b> "Write a short outline. Wait for my OK. Then write the text."</li><li><b>Start it off.</b> Give the first line, and it will continue in that style.</li><li><b>Ask for five versions.</b> There is luck inside, so use it. Pick the best one.</li><li><b>Hard question? Steps first.</b> "Work it out step by step, then give the answer."</li></ul></div>
<div class="dont"><h3>Avoid this</h3><ul><li><b>Don't stop at the first answer.</b> Press "try again" and you may get a better one.</li><li><b>Don't expect the same text twice.</b> Save the good ones.</li><li><b>Don't argue with a bad chat.</b> Its own wrong words are now part of what it reads. Start a new one.</li></ul></div></div>` },
    { id: 'code', kicker: 'Optional', h: 'For coders: build a tiny writer', body: codeBox(CODE, hl) },
  ],
  map: mindmap('How ChatGPT writes', [
    ['💬', 'Guess what comes next', ['Like "Once upon a…"', 'Learned from lots of text'], 'surprise'],
    ['📊', 'Many guesses', ['Each word gets a chance', 'New guesses every time'], 'writer'],
    ['🔁', 'The loop', ['Read → guess → pick → add', 'One token at a time'], 'loop'],
    ['🔥', 'Temperature', ['Cold: safe, for facts', 'Warm: wild, for ideas'], 'heat'],
    ['🧱', 'No delete key', ['Steps first, answer last', 'Plans help'], 'plan'],
    ['✅', 'Use it well', ['Ask for versions', 'Bad chat? Start a new one'], 'tips'],
  ]),
  recap: ['ChatGPT writes one token at a time: read, guess, pick, add, repeat.', 'A little luck is built in. Temperature decides how much.', 'It can\'t go back, so ask for the steps first and the answer last.'],
  next: { d: 'If it always guesses the next word, what happens when it doesn\'t know the answer? It guesses anyway. Next: why AI makes things up.', play: ['Play it: "How does a chatbot write?" in AI City', AI_CITY + '#lesson-3'] },
});

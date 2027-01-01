// Lesson 1: What is AI?
import { flow, mindmap, sorter, codeBox } from './parts.mjs';

export const META = {
  title: 'What Is AI? A Simple Explanation You Can Play With',
  description: 'AI explained in plain words: what it is, how it differs from normal software, and where ChatGPT fits in. Try it yourself with small games. No coding needed.',
  h1: 'What is AI?', lead: 'Not a robot. Not magic. Not a brain in a box. In ten minutes you will know what it really is, and you will spot it all around you.',
  about: 'AI', teaches: 'What AI is, how it differs from normal software, and how AI, machine learning and generative AI fit together', games: 'Three small games',
  perfect: 'Perfect. You can now explain AI better than most news articles do.',
};

export const CODE = {
  file: 'spam', first: true,
  js: `const examples = [
  ["win a free prize now", "spam"],
  ["claim your free money", "spam"],
  ["you won a cash prize", "spam"],
  ["lunch at noon today", "ok"],
  ["notes from the meeting", "ok"],
  ["can you call me today", "ok"],
];

// Learn: count how often each word is in spam and in ok messages
const seen = { spam: {}, ok: {} };
for (const [text, label] of examples) {
  for (const word of text.split(" ")) {
    seen[label][word] = (seen[label][word] || 0) + 1;
  }
}

// Guess: does this message look more like spam, or more like ok?
function guess(text) {
  let score = 0;
  for (const word of text.split(" ")) {
    score += (seen.spam[word] || 0) - (seen.ok[word] || 0);
  }
  return score > 0 ? "spam" : "ok";
}

console.log(guess("claim your cash prize"));
console.log(guess("call me at noon"));
console.log(guess("free pizza today"));`,
  py: `examples = [
    ("win a free prize now", "spam"),
    ("claim your free money", "spam"),
    ("you won a cash prize", "spam"),
    ("lunch at noon today", "ok"),
    ("notes from the meeting", "ok"),
    ("can you call me today", "ok"),
]

# Learn: count how often each word is in spam and in ok messages
seen = {"spam": {}, "ok": {}}
for text, label in examples:
    for word in text.split():
        seen[label][word] = seen[label].get(word, 0) + 1

# Guess: does this message look more like spam, or more like ok?
def guess(text):
    score = 0
    for word in text.split():
        score += seen["spam"].get(word, 0) - seen["ok"].get(word, 0)
    return "spam" if score > 0 else "ok"

print(guess("claim your cash prize"))
print(guess("call me at noon"))
print(guess("free pizza today"))`,
  out: 'spam\nok\nok',
  lines: {
    js: [
      ['const examples = [...]', 'is a list. Each item has a message and the right answer. That is all the AI gets.'],
      ['seen', 'is an empty notebook with two pages: one for spam words, one for ok words.'],
      ['for (const word of text.split(" "))', 'cuts a message into words and looks at them one by one.'],
      ['(seen[label][word] || 0) + 1', 'adds one to the count. If the word is new, it starts from 0.'],
      ['score > 0 ? "spam" : "ok"', 'is a short way to say: if the score is above 0, answer spam. Otherwise, answer ok.'],
    ],
    py: [
      ['examples = [...]', 'is a list. Each item has a message and the right answer. That is all the AI gets.'],
      ['seen', 'is an empty notebook with two pages: one for spam words, one for ok words.'],
      ['for word in text.split()', 'cuts a message into words and looks at them one by one.'],
      ['.get(word, 0) + 1', 'adds one to the count. If the word is new, it starts from 0.'],
      ['"spam" if score > 0 else "ok"', 'says it like English: spam if the score is above 0, otherwise ok.'],
    ],
  },
  intro: '<p>You will build a tiny AI that catches spam. You never tell it what spam looks like. You only show it six examples.</p>',
  after: '<p>None of these three messages were in the examples. It <b>guessed</b>, from patterns. That is AI, in about 25 lines.</p>',
  extra: 'Test the message "free meeting notes". Then change one example, run it again and see if the answer changes. Can you make your AI fail? Finding where it fails is a real job in AI.',
};

export const QUIZ = [
  { q: 'What makes AI different from a normal program?', a: ['It runs on a bigger computer', 'It learns from examples, so nobody writes every rule', 'It has feelings', 'It is always connected to the internet'], ok: 1, why: 'In a normal program, a person writes the rules. In today\'s AI, the computer finds the patterns in examples.' },
  { q: 'Which of these uses AI?', a: ['A light on a timer', 'A pocket calculator', 'Your phone recognising your face', 'A kitchen scale'], ok: 2, why: 'Nobody could write rules for every face in every light. The phone uses a pattern learned from many faces.' },
  { q: 'How do these fit together?', a: ['AI is a small part of ChatGPT', 'Machine learning is a part of AI', 'They all mean the same', 'AI is a part of machine learning'], ok: 1, why: 'AI is the biggest circle. Machine learning is inside it, and generative AI like ChatGPT is further inside.' },
  { q: 'An AI gives you an answer. What is it, really?', a: ['A fact it looked up', 'A very good guess', 'An opinion', 'A copy of a web page'], ok: 1, why: 'It is a guess, based on patterns it learned. Often a great one, but still a guess. So check what matters.' },
];

export const INTERVIEW = [
  { level: 'Beginner', q: 'Explain AI to someone who is not technical.', say: 'AI is software that can do things we normally need a person for, like understanding text or recognising a face. Most AI today learns from examples. You show it many pictures of cats, and it learns what a cat looks like, even though nobody wrote down the rules.', bonus: 'Use one example from the company you are talking to. It shows you thought about their work.' },
  { level: 'Beginner', q: 'What is the difference between AI, machine learning and deep learning?', say: 'AI is the big idea: machines doing smart things. Machine learning is one way to get there: learning from examples. Deep learning is one kind of machine learning that uses large neural networks. Each one is inside the one before.', bonus: 'Add where generative AI fits: today\'s chatbots are built with deep learning.' },
  { level: 'Middle', q: 'When would you not use AI?', say: 'When simple rules do the job. Tax, for example, has exact rules, so normal code is cheaper, faster and always gives the same answer. I would use AI when the rules are too messy to write down, like understanding an angry customer email.', bonus: 'Saying "no AI needed here" in an interview makes you look experienced, not negative.' },
  { level: 'Middle', q: 'What is the difference between training and using a model?', say: 'Training is the learning phase. The model sees many examples and its numbers are adjusted. It is slow and expensive and happens rarely. Using it is called inference: the finished model gets new input and gives a guess. That happens every time someone sends a message.', bonus: 'Mention that a normal chat does not change the model\'s numbers while you talk.' },
  { level: 'Senior', q: 'Your boss says "we need AI". What do you ask first?', say: 'I ask which problem we want to solve and how we will measure that it is solved. Then I check if a simple rule would do it, what data we have, and what happens when the answer is wrong. If a mistake is cheap, we can test quickly. If it is expensive, a person has to check the answers.', bonus: 'Suggest a small two-week test with one clear number to improve.' },
];

export const FAQ = [
  ['What is AI in one sentence?', 'AI is software that does things we normally need human thinking for, and most AI today learns how to do them from examples.'],
  ['Is ChatGPT the same as AI?', 'No. ChatGPT is one product that uses AI. Face unlock, spam filters and film suggestions use AI too, and they can\'t chat at all.'],
  ['Does AI think like a human?', 'Nobody has shown that it thinks or feels the way people do. It finds patterns and makes predictions. The results can look like thinking, and researchers still discuss how close it is.'],
  ['Do I need maths to learn AI?', 'Not to understand it and use it well. If you want to build new AI models yourself, maths helps later.'],
];

export const BUGSY = [
  ['What is AI, simply?', 'What is AI, in simple words?', 'AI is software that learned to guess well. You show it many examples, it finds the pattern, and then it guesses about new things. Like a child who has seen many dogs and can point at a new one and say "dog!"', 'ai artificial intelligence meaning define simple'],
  ['Why are rules not enough?', 'Why can\'t we just write rules for a cat?', 'Because real life breaks every rule. "Has four legs"? Some cats have three. "Has fur"? Some have none. "Says meow"? So does a toy. People know a cat when they see one, but can\'t write down how. So we show the computer examples instead.', 'rules cat cats examples program normal'],
  ['AI vs machine learning?', 'What is the difference between AI, machine learning and generative AI?', 'Think of boxes inside boxes. The biggest box is AI: any smart software. Inside is machine learning: it learns from examples. Inside that is deep learning: big networks. And inside that is generative AI: it makes new text and pictures, like ChatGPT.', 'machine learning deep generative difference box boxes dolls'],
  ['Is AI alive?', 'Is AI alive or does it think?', 'No one has shown that it is alive or has feelings. It finds patterns and guesses what fits. When a chatbot says "I am happy to help", it has learned that those words fit there.', 'alive think feel feelings conscious robot brain human'],
  ['Will AI take my job?', 'Will AI take my job?', 'Nobody knows exactly. What we can see is that AI changes tasks inside jobs. People who can use it well, and check its work, have an advantage. That is a good reason to do this course!', 'job jobs work replace career'],
  ['My code does not run', 'My code from this lesson does not work. What should I check?', 'Check these three: 1) Close the terminal and open a new one after installing. 2) You are in the same folder as your file. 3) The name ends in .mjs for JavaScript or .py for Python. Then look at "Stuck? The usual reasons" in the [code part](#code), or tell me the exact error.', 'error install node python run terminal broken code recognized module file'],
];
export const ASK = { rules: 1, dolls: 2, idea: 0, code: 5 };

export const ANIMALS = [ // [name, emoji, is it a cat, 4 legs, fur, whiskers, tail, meow]
  ['Milo', '🐈', 1, 1, 1, 1, 1, 1], ['Hairless cat', '🐈', 1, 1, 0, 1, 1, 1], ['Three-legged cat', '🐈', 1, 0, 1, 1, 1, 1], ['Silent cat', '🐈', 1, 1, 1, 1, 1, 0],
  ['Rabbit', '🐇', 0, 1, 1, 1, 1, 0], ['Dog', '🐕', 0, 1, 1, 1, 1, 0], ['Toy cat', '🧸', 0, 1, 1, 1, 1, 1], ['Snake', '🐍', 0, 0, 0, 0, 1, 0],
];

export const lesson = ({ hl, AI_CITY }) => ({
  hero: `<div class="machine hero-ex" aria-hidden="true"><p class="mc-l">You show it examples</p><div class="hx-row"><span>🐈</span><span>🐈</span><span>🐈</span><span>🐕</span><span>🐕</span></div><p class="mc-l">You show it something new</p><div class="hx-row hx-new"><span>🐈‍⬛</span><b>"That looks like a cat!"</b></div></div>`,
  steps: [
    { id: 'surprise', kicker: 'The surprise', h: 'You used AI today. Can you spot it?', body: `<p>Most people think AI means ChatGPT. But AI was in your pocket long before that.</p><p>Look at each thing and decide: <b>is there AI inside?</b></p>
${sorter(['No AI', 'AI inside'], [
    ['Your email moves a message to the spam folder', 1, 'Spammers change their tricks every day, so spam filters learn from millions of messages.'],
    ['A calculator works out 15 × 12', 0, 'It follows exact rules. No learning, no guessing.'],
    ['Your phone opens when it sees your face', 1, 'Nobody can write rules for every face, with glasses, in the dark. This had to be learned.'],
    ['The street light turns on at 7 PM', 0, 'That is a clock. Very useful, not AI.'],
    ['YouTube picks the next video for you', 1, 'It learned from what people like you watched next.'],
    ['A lift goes to floor 3 when you press 3', 0, 'One button, one simple rule.'],
  ], 'Did you see the difference? Things with <b>exact rules</b> don\'t need AI. Things that are <b>messy</b>, like faces and language, do.')}` },
    { id: 'rules', kicker: 'Play with it', h: 'Write the rules for a cat', body: `<p>A normal program follows rules that a person wrote. So let's try that.</p><p>Your job: pick rules that say yes to every cat, and no to everything else. Tap the rules to turn them on.</p>
<div class="cz-box" data-rules="${JSON.stringify(ANIMALS).replace(/"/g, '&quot;')}"><p class="bx-h">It is a cat if it has…</p><div class="chips-row" role="group" aria-label="Rules"><button type="button" aria-pressed="true">4 legs</button><button type="button" aria-pressed="false">fur</button><button type="button" aria-pressed="false">whiskers</button><button type="button" aria-pressed="false">a tail</button><button type="button" aria-pressed="false">a meow</button></div><div class="zoo"></div><p class="zoo-s" aria-live="polite"></p></div>
<div class="reveal" data-after="rules" hidden><p>Give up? You should. <b class="cz-key">No mix of these rules gets all eight right.</b></p><p>There is always a hairless cat, or a toy that says meow. You could write a thousand rules and still miss some.</p><p>But you know a cat when you see one. How? You have <b>seen many cats</b>. That is the idea behind AI.</p></div>` },
    { id: 'idea', kicker: 'The idea', h: 'Flip it: give examples, not rules', body: `<p>Here is the old way. A person writes the rules:</p>
${flow([['round', '🧑‍💻', 'Person', 'writes rules'], ['box', '📜', 'Rules', '"if it has 4 legs…"'], ['hex', '💻', 'Computer', 'follows them'], ['round', '✅', 'Answer', 'works if the rules are good']])}
<p>And here is the AI way. Nobody writes the rules:</p>
${flow([['round', '🖼️', 'Examples', 'many cats, many dogs'], ['hex', '🔍', 'Learning', 'finds the patterns'], ['box', '💡', 'Model', 'what it learned'], ['round', '🎯', 'Guess', '"probably a cat"']])}
<p>The thing it learned is called a <b class="cz-term">model</b>. Learning is called <b class="cz-term">training</b>.</p>
<div class="remember"><p class="rm-h">Remember this</p><p>AI learns patterns from examples. Then it uses them to guess about new things.</p></div>` },
    { id: 'dolls', kicker: 'The big picture', h: 'AI, machine learning, ChatGPT: who is who?', body: `<p>People mix these words up all the time. It's easier as a picture. They are <b class="cz-key">circles inside circles</b>.</p><p>Tap each circle.</p>
<div class="cz-box dolls-box"><div class="dolls" role="group" aria-label="Circles inside circles"><button type="button" class="dl d0" data-i="0" aria-pressed="true"><span>AI</span></button><button type="button" class="dl d1" data-i="1" aria-pressed="false"><span>Machine learning</span></button><button type="button" class="dl d2" data-i="2" aria-pressed="false"><span>Deep learning</span></button><button type="button" class="dl d3" data-i="3" aria-pressed="false"><span>Generative<br>AI</span></button></div>
<div class="dl-say" aria-live="polite"><div><h3>AI</h3><p>Any software that does something we call smart. Even old chess computers that only followed rules count.</p><p><b>Example:</b> a chess computer</p></div><div hidden><h3>Machine learning</h3><p>AI that learns from examples. This is what most people mean by AI today.</p><p><b>Example:</b> your spam filter</p></div><div hidden><h3>Deep learning</h3><p>Machine learning with very big networks of small maths units. It is great at pictures, sound and language.</p><p><b>Example:</b> face unlock</p></div><div hidden><h3>Generative AI</h3><p>AI that makes new things: text, pictures, music, code.</p><p><b>Example:</b> ChatGPT, Claude, Gemini</p></div></div></div>` },
    { id: 'not', kicker: 'Clear up the myths', h: 'Three things AI is not', body: `<div class="facts">
<div class="fact f1"><h3>🧍 It is not a person</h3><p>It can write "I'm happy to help". That doesn't mean it is happy. It learned that these words fit there.</p></div>
<div class="fact f2"><h3>🔎 It is not a search engine</h3><p>A chatbot answers from patterns it learned. Some apps can also search the web, but the AI itself doesn't look things up.</p></div>
<div class="fact f3"><h3>💯 It is not always right</h3><p>It makes guesses. Most are good, some are wrong, and both sound equally sure. Lesson 5 is all about that.</p></div></div>` },
    { id: 'tips', kicker: 'Use it today', h: 'What to do differently from now on', body: `<div class="dos"><div class="do"><h3>Do this</h3><ul><li><b>Use AI for messy things.</b> Ideas, first drafts, summaries, explaining a hard text.</li><li><b>Give examples.</b> "Write it like this one" works better than five rules.</li><li><b>Check what matters.</b> Names, numbers, dates, medicine, law, money.</li></ul></div>
<div class="dont"><h3>Avoid this</h3><ul><li><b>Don't use AI where a rule is enough.</b> For adding numbers, a spreadsheet is better.</li><li><b>Don't trust it because it sounds sure.</b> It always sounds sure.</li><li><b>Don't believe every "AI" label.</b> Some products only have simple rules inside. Ask: what did it learn from?</li></ul></div></div>` },
    { id: 'code', kicker: 'Optional', h: 'For coders: build your first AI', body: codeBox(CODE, hl) },
  ],
  map: mindmap('What is AI?', [
    ['🔍', 'Spot it', ['Spam filter, face unlock', 'Not: timer, calculator'], 'surprise'],
    ['📜', 'Rules are not enough', ['Real life is messy', 'There is always an exception'], 'rules'],
    ['⚙️', 'How it works', ['Examples → patterns', 'Patterns → guess'], 'idea'],
    ['⭕', 'The family', ['Circles inside circles', 'AI is the biggest one'], 'dolls'],
    ['🚫', 'What it is not', ['Not a person', 'Not always right'], 'not'],
    ['✅', 'Use it well', ['Good for messy tasks', 'Check what matters'], 'tips'],
  ]),
  recap: ['AI is software that learns patterns from examples, then guesses about new things.', 'AI is the biggest circle. Machine learning is inside it, and ChatGPT is further inside.', 'Every answer is a guess. Often a great one. Check the ones that matter.'],
  next: { d: 'You know that AI learns from examples. But how? Next, you turn the knobs yourself and watch a machine get smarter.', play: ['Play it: "What is AI?" in AI City', AI_CITY + '#lesson-1'] },
});

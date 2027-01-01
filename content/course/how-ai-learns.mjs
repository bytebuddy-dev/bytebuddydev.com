// Lesson 2: How does AI learn?
import { flow, mindmap, codeBox } from './parts.mjs';

export const META = {
  title: 'How Does AI Learn? Turn the Knobs and See for Yourself',
  description: 'AI learns by guessing, checking its mistake and changing a little. Train a small AI with your own hands, see how bad data fools it, and learn what training means.',
  h1: 'How does AI learn?', lead: 'Nobody types knowledge into an AI. It guesses, sees how wrong it was, and changes a little. Today you do the same, and then you watch a machine beat you at it.',
  about: 'how AI learns', teaches: 'How AI models learn: guess, measure the mistake, adjust, repeat; training data, bias and overfitting', games: 'Three small games',
  perfect: 'Perfect. Guess, check, nudge, repeat: you have it.',
};
export const PIZZA = [[2, 5], [4, 9], [6, 12], [8, 16], [10, 19]];

export const CODE = {
  file: 'learn',
  js: `// [slices, price]
const pizzas = [[2, 5], [4, 9], [6, 12], [8, 16], [10, 19]];

// the two knobs, both start at 0: the AI knows nothing
let perSlice = 0;
let start = 0;

for (let round = 1; round <= 5000; round++) {
  let pushSlice = 0;
  let pushStart = 0;
  for (const [slices, price] of pizzas) {
    const guess = start + perSlice * slices;
    const mistake = guess - price;
    pushSlice += mistake * slices;
    pushStart += mistake;
  }
  // nudge both knobs a little, against the mistake
  perSlice -= 0.01 * pushSlice / pizzas.length;
  start -= 0.01 * pushStart / pizzas.length;
}

console.log("per slice:", perSlice.toFixed(2));
console.log("start price:", start.toFixed(2));
console.log("12 slices:", (start + perSlice * 12).toFixed(2));`,
  py: `# (slices, price)
pizzas = [(2, 5), (4, 9), (6, 12), (8, 16), (10, 19)]

# the two knobs, both start at 0: the AI knows nothing
per_slice = 0
start = 0

for round in range(5000):
    push_slice = 0
    push_start = 0
    for slices, price in pizzas:
        guess = start + per_slice * slices
        mistake = guess - price
        push_slice += mistake * slices
        push_start += mistake
    # nudge both knobs a little, against the mistake
    per_slice -= 0.01 * push_slice / len(pizzas)
    start -= 0.01 * push_start / len(pizzas)

print("per slice:", f"{per_slice:.2f}")
print("start price:", f"{start:.2f}")
print("12 slices:", f"{start + per_slice * 12:.2f}")`,
  out: 'per slice: 1.75\nstart price: 1.70\n12 slices: 22.70',
  lines: {
    js: [['let perSlice = 0', 'and <code>start</code> are the two knobs from the game.'], ['const guess = start + perSlice * slices', 'is the whole "brain" of this AI: one line of maths.'], ['mistake = guess - price', 'is above 0 if the guess was too high, and below 0 if it was too low.'], ['perSlice -= 0.01 * ...', 'is the nudge. The minus means: move against the mistake. 0.01 keeps the step small.'], ['toFixed(2)', 'shows two numbers after the dot, like a price.']],
    py: [['per_slice = 0', 'and <code>start</code> are the two knobs from the game.'], ['guess = start + per_slice * slices', 'is the whole "brain" of this AI: one line of maths.'], ['mistake = guess - price', 'is above 0 if the guess was too high, and below 0 if it was too low.'], ['per_slice -= 0.01 * ...', 'is the nudge. The minus means: move against the mistake. 0.01 keeps the step small.'], ['f"{start:.2f}"', 'shows two numbers after the dot, like a price.']],
  },
  intro: '<p>This is the pizza game as a real program. Two knobs, 5,000 rounds of guess, check, nudge. It is the same basic idea that trains ChatGPT.</p>',
  after: '<p>Nobody told it the prices per slice. It found 1.75 by being wrong, again and again. And it can guess a pizza with 12 slices, which it never saw.</p>',
  extra: 'Change <code>0.01</code> to <code>0.1</code>. The steps are now too big: it jumps over the answer, further and further, until the numbers explode. This number is called the <b>learning rate</b>, and choosing it well is real work in AI teams.',
};

export const QUIZ = [
  { q: 'What does an AI do right after a wrong guess in training?', a: ['It deletes the example', 'It asks a person for the rule', 'It changes its numbers a little', 'It starts again from zero'], ok: 2, why: 'It measures how wrong it was, then nudges its numbers so the next guess is a bit better. Then it repeats.' },
  { q: 'What is inside a trained model?', a: ['A list of all the examples', 'Lots of numbers', 'Rules in English', 'A search engine'], ok: 1, why: 'The knobs, and where they ended up. Our pizza AI had two. Big chatbots have billions.' },
  { q: 'An AI calls every dog in the snow a wolf. What went wrong?', a: ['The computer was too slow', 'Its training pictures taught it the wrong clue', 'Dogs are too hard for AI', 'It needs an update'], ok: 1, why: 'If all wolf photos have snow, snow is the easiest clue. AI learns what is in the examples, including the accidents.' },
  { q: 'A student learns last year\'s exam answers by heart and fails the new exam. What is this called in AI?', a: ['Overfitting', 'Prompting', 'Streaming', 'Hallucination'], ok: 0, why: 'The model remembers its examples but did not learn the idea behind them. So we test it on examples it has never seen.' },
];

export const INTERVIEW = [
  { level: 'Beginner', q: 'How does a machine learning model learn?', say: 'It makes a guess on an example, compares it with the right answer, and changes its numbers a little so the mistake gets smaller. It repeats this many times over many examples. In the end, the numbers work well on new examples too.', bonus: 'Name the two terms: the size of the mistake is the "loss", and the nudging method is "gradient descent".' },
  { level: 'Beginner', q: 'What is the difference between training data and test data?', say: 'Training data is what the model learns from. Test data is kept away until the end, like a sealed exam. If the model is good on training data but bad on test data, it memorised instead of learning.', bonus: 'Mention a third set, validation data, used to compare versions before the final test.' },
  { level: 'Middle', q: 'What is overfitting, and how do you fix it?', say: 'Overfitting means the model learned its examples by heart, including the noise, and does badly on new ones. I would get more and more varied data, use a simpler model, stop training earlier, or use techniques like regularisation and dropout.', bonus: 'Say how you notice it: training loss keeps going down while validation loss starts going up.' },
  { level: 'Middle', q: 'What happens if the learning rate is too high or too low?', say: 'Too high, and the model jumps over the good answer and may never settle. Too low, and it learns very slowly and may stop before it is good. In practice you often start higher and lower it during training.', bonus: 'Draw a valley on paper: a ball taking huge jumps, and one taking tiny steps.' },
  { level: 'Senior', q: 'Your model works in testing but fails with real users. What do you check?', say: 'First I compare the real inputs with the training data, because real users are often different from the test set. Then I look for shortcuts in the data and for information that leaked from test into training. I read real failures by hand, sort them into groups, and add examples for the biggest group.', bonus: 'Say you would keep watching after launch, because the world changes and the data gets old.' },
];

export const FAQ = [
  ['Does ChatGPT learn from my chat while I talk to it?', 'Not in the moment. Its numbers don\'t change during your chat. Companies may use chats to train later versions, and most have a setting to turn that off, so check the privacy settings.'],
  ['How long does it take to train an AI?', 'Our pizza example takes less than a second. A big chatbot takes weeks or months on thousands of special chips.'],
  ['What is training data?', 'The examples an AI learns from: pictures, text, sound or numbers. If the examples are wrong or one-sided, the AI will be too.'],
  ['Can AI learn without right answers?', 'Yes. A chatbot first learns by guessing the next word in normal text, where the text itself contains the answer. Other AI learns by trying things and getting points, like in a game.'],
];

export const BUGSY = [
  ['How does AI learn, simply?', 'How does AI learn, in simple words?', 'Like learning to throw a ball into a basket. You throw, you see that you missed to the left, you aim a little more to the right. Again and again. AI does the same with numbers: guess, see the mistake, change a little, repeat.', 'learn learning training train simple loop guess'],
  ['What are the knobs?', 'What are the knobs in an AI?', 'They are numbers inside the AI that decide its answer. In the pizza game there were two: price per slice and start price. Learning means turning the knobs until the guesses are good. The real name is "parameters" or "weights", and big chatbots have billions of them.', 'knob knobs parameter parameters weight weights numbers'],
  ['Why did it say wolf?', 'Why did the AI confuse the husky with a wolf?', 'All its wolf photos had snow. All its dog photos had grass. So it learned an easy trick: snow means wolf. It never learned to look at the animal. Good examples need variety: wolves without snow, and dogs in snow.', 'wolf husky snow dog bias data wrong'],
  ['What is overfitting?', 'What is overfitting?', 'It is learning by heart instead of understanding. Think of a student who memorises the answers of last year\'s exam. Same questions: 100%. New questions: zero. We catch this by testing AI on examples it has never seen.', 'overfitting memorise heart exam test'],
  ['Does it learn from my chats?', 'Does AI learn from my chat while I talk to it?', 'Not while you talk. It reads your chat again each time, but its knobs stay the same. The company may use chats to train a later version, so look at your privacy settings if you don\'t want that.', 'chat chats privacy remember data mine'],
  ['My code does not run', 'My code from this lesson does not work. What should I check?', 'Check these three: 1) You are in the same folder as your file. 2) The name ends in .mjs for JavaScript or .py for Python. 3) In Python, the spaces at the start of each line must be exactly like in the example. Still stuck? Tell me the exact error.', 'error install node python run terminal broken code indentation module file'],
];
export const ASK = { knobs: 1, loop: 0, data: 2, heart: 3, code: 5 };

export const lesson = ({ hl, AI_CITY }) => ({
  hero: `<div class="machine hero-aim" aria-hidden="true"><p class="mc-l">Guess, check, nudge, repeat</p><svg viewBox="0 0 360 200"><circle cx="250" cy="100" r="78" fill="#2a2140"/><circle cx="250" cy="100" r="52" fill="#4b3a78"/><circle cx="250" cy="100" r="26" fill="#ffd400"/><g class="shots"><circle cx="60" cy="40" r="9"/><circle cx="128" cy="160" r="9"/><circle cx="172" cy="62" r="9"/><circle cx="214" cy="128" r="9"/><circle cx="250" cy="100" r="9"/></g></svg></div>`,
  steps: [
    { id: 'surprise', kicker: 'The surprise', h: 'You will learn like a machine', body: `<p>I have a secret number between 1 and 100. Find it.</p><p>I will only tell you one thing: <b>how wrong you are</b>. Not if you are too high or too low.</p>
<div class="cz-box" data-hot><label for="hot-in">Your guess</label><div class="hot-row"><input id="hot-in" type="number" min="1" max="100" inputmode="numeric" autocomplete="off"><button type="button" class="flip">Guess</button></div><ol class="hot-log" aria-live="polite"></ol></div>
<div class="reveal" data-after="hot" hidden><p>How did you do that? Nobody told you which way to go.</p><p>You made a guess, looked at the mistake, moved a bit, and checked if the mistake got smaller. <b class="cz-key">That is the heart of how AI learns.</b></p></div>` },
    { id: 'knobs', kicker: 'Play with it', h: 'Turn the knobs yourself', body: `<p>A pizza shop has strange prices. The dots are real pizzas: how many slices, and what they cost.</p><p>The line is the AI's guess. The red bars show how wrong it is. Move the two knobs and make the <b>mistake</b> as small as you can.</p>
<div class="cz-box" data-knobs='${JSON.stringify(PIZZA)}'><svg class="fit" viewBox="0 0 640 330" role="img" aria-label="Pizza prices and the AI's line"></svg><div class="knobs"><label>Price per slice <b data-v="a">0.50</b><input type="range" data-k="a" min="0" max="3" step="0.05" value="0.5"></label><label>Start price <b data-v="b">12.0</b><input type="range" data-k="b" min="0" max="15" step="0.1" value="12"></label></div><div class="lab-foot"><p>Mistake: <b class="fit-m">0</b></p><button type="button" class="flip">🤖 Let the AI do it</button></div><p class="fit-s" aria-live="polite">The mistake is the average distance between the line and the dots, in dollars.</p></div>
<p>The knobs have a real name: <b class="cz-term">parameters</b>. Your pizza AI has two. Big chatbots have billions, and nobody turns them by hand.</p>` },
    { id: 'loop', kicker: 'The idea', h: 'One small loop, millions of times', body: `<p>Every time you pressed "Let the AI do it", the machine ran this loop:</p>
${flow([['round', '🤔', 'Guess', 'use the knobs as they are'], ['diamond', '📏', 'Check', 'how big is the mistake?'], ['hex', '🔧', 'Nudge', 'turn each knob a tiny bit'], ['round', '🔁', 'Repeat', 'with the next example']], { loop: 'Then back to the start, until the mistake stops getting smaller' })}
<p>That's it. That is what people mean by <b class="cz-term">training</b>.</p><p>ChatGPT was first trained with the same loop. Its guessing game: <b>what is the next word?</b> It played that game with a mountain of text.</p>
<div class="remember"><p class="rm-h">Remember this</p><p>AI learns by being wrong. Guess, check, nudge, repeat.</p></div>` },
    { id: 'data', kicker: 'The trap', h: 'Bad examples make a bad AI', body: `<p>You want an AI that can tell wolves from dogs. You show it photos. Which box of photos do you give it?</p>
<div class="cz-box" data-wolf><div class="chips-row" role="group" aria-label="Training photos"><button type="button" data-s="bad" aria-pressed="false">📦 Box 1</button><button type="button" data-s="good" aria-pressed="false">📦 Box 2</button></div><div class="wolf-set"></div><p class="wolf-clue" aria-live="polite">Pick a box to train the AI.</p><div class="wolf-test" hidden><p><b>Now the test:</b> a dog in the snow.</p><div class="photo snow"><span>🐕</span></div><p class="wolf-ans"></p></div></div>
<div class="reveal" data-after="wolf" hidden><p>This really happened. In 2016, researchers trained an AI on purpose with photos like box 1. It learned to <b>look for snow</b>, not for the animal. (<a href="https://arxiv.org/abs/1602.04938" rel="noopener">Read the study</a>)</p><p><b class="cz-key">AI learns what is in the examples, not what you meant.</b> If the examples are one-sided, the AI will be unfair or wrong. This is called <b class="cz-term">bias</b>.</p></div>` },
    { id: 'heart', kicker: 'One more trap', h: 'Learning by heart is not learning', body: `<p>Two students prepare for an exam:</p>
<div class="two"><div class="pane p-bad"><h3>😴 Student A</h3><p>Learns last year's answers by heart.</p><p>Old exam: <b>100%</b><br>New exam: <b>20%</b></p></div><div class="pane p-good"><h3>🙂 Student B</h3><p>Learns the idea behind the questions.</p><p>Old exam: <b>90%</b><br>New exam: <b>88%</b></p></div></div>
<p>AI can be student A. It can remember every example and still fail on new ones. That is called <b class="cz-term">overfitting</b>.</p><p>So teams always keep some examples secret, and test the AI with those at the end.</p>` },
    { id: 'tips', kicker: 'Use it today', h: 'What to do differently from now on', body: `<div class="dos"><div class="do"><h3>Do this</h3><ul><li><b>Ask what it learned from.</b> An AI trained on old data doesn't know what is new.</li><li><b>Test with your own cases.</b> Try ten real examples from your work before you trust a tool.</li><li><b>Try the strange cases.</b> Unusual names, other languages, bad photos. That is where it breaks.</li></ul></div>
<div class="dont"><h3>Avoid this</h3><ul><li><b>Don't expect it to learn from one correction.</b> It may fix it in this chat, but a new chat usually starts fresh.</li><li><b>Don't think more data is always better.</b> A thousand good examples can beat a million messy ones.</li><li><b>Don't let it decide about people alone.</b> Jobs, loans, school: bias hurts most there.</li></ul></div></div>` },
    { id: 'code', kicker: 'Optional', h: 'For coders: write the learning loop', body: codeBox(CODE, hl) },
  ],
  map: mindmap('How AI learns', [
    ['🎯', 'Be wrong first', ['Guess', 'See how wrong it was'], 'surprise'],
    ['🎛️', 'The knobs', ['Numbers inside the AI', 'Real name: parameters'], 'knobs'],
    ['🔁', 'The loop', ['Guess → check → nudge', 'Real name: training'], 'loop'],
    ['🐺', 'Trap: bad examples', ['Learns the easy clue', 'Real name: bias'], 'data'],
    ['😴', 'Trap: by heart', ['Great on old, bad on new', 'Real name: overfitting'], 'heart'],
    ['✅', 'Use it well', ['Test with your own cases', 'Ask what it learned from'], 'tips'],
  ]),
  recap: ['AI learns with one loop: guess, check the mistake, nudge the numbers, repeat.', 'It learns what is in the examples, not what you meant. Bad examples make a bad AI.', 'Learning by heart is not enough. Good AI is tested on examples it has never seen.'],
  next: { d: 'AI learns from text. But it never sees a single letter of it. Next: the strange little bricks it reads instead.', play: ['Play it: "How does AI learn?" in AI City', AI_CITY + '#lesson-2'] },
});

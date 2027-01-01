// Lesson 5: Why does AI make things up?
import { flow, mindmap, sorter, codeBox } from './parts.mjs';

export const META = {
  title: 'Why Does AI Make Things Up? AI Hallucinations Explained',
  description: 'AI can invent facts, quotes and sources and sound completely sure. See why it happens, play with a machine that can\'t say "I don\'t know", and learn to catch it.',
  h1: 'Why does AI make things up?', lead: 'It invents books, quotes and court cases, in perfect English and with total confidence. It isn\'t lying. Once you see why it happens, you will catch it much more often.',
  about: 'AI hallucinations', teaches: 'Why language models hallucinate and how to reduce and catch it', games: 'Three small games',
  perfect: 'Perfect. AI will have a hard time fooling you now.',
};
export const KNOWN = [['France', 'Paris'], ['Japan', 'Tokyo'], ['Pakistan', 'Islamabad'], ['Ireland', 'Dublin'], ['Austria', 'Vienna'], ['Niger', 'Niamey'], ['Iran', 'Tehran'], ['Slovakia', 'Bratislava'], ['Mali', 'Bamako'], ['Canada', 'Ottawa']];
export const ASKED = [['France', 'Paris'], ['Japan', 'Tokyo'], ['Pakstan', 'Islamabad'], ['Irelnd', 'Dublin'], ['Austria', 'Vienna'], ['Australia', 'Canberra'], ['Nigeria', 'Abuja'], ['Iraq', 'Baghdad'], ['Slovenia', 'Ljubljana'], ['Malawi', 'Lilongwe'], ['Wakanda', ''], ['Narnia', '']];

export const CODE = {
  file: 'quotes',
  js: `const source = \`Our shop is open from 9 to 6, Monday to Saturday.
You can return any item within 30 days.
Shipping is free for orders over 50 dollars.\`;

const answer = \`The shop says "You can return any item within 30 days."
It also says "Returns are always free of charge."\`;

// small differences in spaces and capital letters should not matter
const clean = (text) => text.toLowerCase().replace(/\\s+/g, " ").trim();

// find everything between quotation marks
const quotes = [...answer.matchAll(/"([^"]+)"/g)].map((m) => m[1]);

for (const quote of quotes) {
  const real = clean(source).includes(clean(quote));
  console.log(real ? "REAL    " : "MADE UP ", quote);
}`,
  py: `import re

source = """Our shop is open from 9 to 6, Monday to Saturday.
You can return any item within 30 days.
Shipping is free for orders over 50 dollars."""

answer = """The shop says "You can return any item within 30 days."
It also says "Returns are always free of charge." """

# small differences in spaces and capital letters should not matter
def clean(text):
    return re.sub(r"\\s+", " ", text.lower()).strip()

# find everything between quotation marks
quotes = re.findall(r'"([^"]+)"', answer)

for quote in quotes:
    real = clean(quote) in clean(source)
    print("REAL    " if real else "MADE UP ", quote)`,
  out: 'REAL     You can return any item within 30 days.\nMADE UP  Returns are always free of charge.',
  lines: {
    js: [['source', 'is the real text. <code>answer</code> is what an AI wrote about it.'], ['clean', 'makes everything lowercase and turns long gaps into one space, so the comparison is fair.'], ['/"([^"]+)"/g', 'is a search pattern. It means: find a quotation mark, take everything until the next one.'], ['.includes(...)', 'asks: is this quote really inside the source?']],
    py: [['source', 'is the real text. <code>answer</code> is what an AI wrote about it.'], ['clean', 'makes everything lowercase and turns long gaps into one space, so the comparison is fair.'], [`r'"([^"]+)"'`, 'is a search pattern. It means: find a quotation mark, take everything until the next one.'], ['clean(quote) in clean(source)', 'asks: is this quote really inside the source?']],
  },
  intro: '<p>You will build a small lie detector. It checks if the quotes in an AI\'s answer are really in the source text. Real products use this trick.</p>',
  after: '<p>It caught the fake one. And notice: the detector has no AI in it. For checking, simple rules are often better.</p>',
  extra: 'Paste a real article into <code>source</code>. Ask any chatbot: "Answer only from this text, and put the exact sentences you used in quotation marks." Paste its reply into <code>answer</code>, and see if it told the truth.',
};

export const QUIZ = [
  { q: 'Why does AI make things up?', a: ['It wants to trick you', 'It writes what sounds likely, not what it checked', 'Its internet is slow', 'Someone typed in wrong facts'], ok: 1, why: 'It guesses the next piece of text. A made-up fact can sound just as likely as a true one.' },
  { q: 'Which question is the riskiest to ask without checking?', a: ['"Write a funny birthday poem"', '"Make this email friendlier"', '"Give me three studies about sleep, with links"', '"Explain what a loop is"'], ok: 2, why: 'Exact names, numbers, quotes and links are where it invents most easily. Open every link.' },
  { q: 'What reduces made-up answers the most?', a: ['Writing in capital letters', 'Giving it the text and asking it to use only that', 'Saying "please"', 'Asking faster'], ok: 1, why: 'Then it can read the answer instead of guessing it. It can still slip, so spot-check.' },
  { q: 'The AI sounds very sure. What does that tell you?', a: ['The answer is right', 'The answer is wrong', 'Almost nothing', 'It searched the web'], ok: 2, why: 'It learned from text that sounds sure. The tone is the same for true and false answers.' },
];

export const INTERVIEW = [
  { level: 'Beginner', q: 'What is an AI hallucination?', say: 'It is when a model gives an answer that sounds right but is false or made up, like a book that doesn\'t exist. It happens because the model produces likely text. It has no built-in step that checks facts.', bonus: 'Say it is not the same as lying: the model has no intention to trick anyone.' },
  { level: 'Beginner', q: 'How can a user reduce hallucinations?', say: 'Give the model the source text and ask it to answer only from that. Allow it to say "I don\'t know". Ask for exact quotes, and check names, numbers and links by hand.', bonus: 'Add: use a tool with web search for recent things, and open the sources.' },
  { level: 'Middle', q: 'Does RAG solve hallucinations?', say: 'It helps a lot, but it doesn\'t solve them. RAG finds relevant documents and gives them to the model, so it can read instead of guess. But it can still find the wrong document, or misread the right one. So I would also show sources and test both parts.', bonus: 'Separate the two failures clearly: bad search, and bad use of a good document.' },
  { level: 'Middle', q: 'Why do models guess instead of saying "I don\'t know"?', say: 'Partly because of how they are trained and tested. Many tests give a point for a right answer and nothing for "I don\'t know", so guessing pays off, like in a multiple-choice exam. And there are many questions for which the training text has no reliable pattern.', bonus: 'Mention that researchers suggest tests where a wrong answer costs more than saying "I don\'t know".' },
  { level: 'Senior', q: 'You build a support chatbot. How do you keep it from inventing policies?', say: 'I limit it to our own documents and make it quote the part it used. I check in code that the quote exists. If nothing fits, it says so and hands over to a person. Before launch, I test it with real questions, including ones we have no answer for, and I track how often it answers when it should not.', bonus: 'Mention the risk: in 2024, a Canadian tribunal made Air Canada pay after its chatbot gave a customer wrong information.' },
];

export const FAQ = [
  ['What does AI hallucination mean?', 'It means the AI gives you something false or invented as if it were a fact: a wrong date, a quote nobody said, or a link that doesn\'t work.'],
  ['Do newer AI models still make things up?', 'Yes. It has become less common, and tools with web search help, but no chatbot is free of it. Always check what matters.'],
  ['How do I know if AI made something up?', 'You can\'t tell from the tone. Open the links, search for the exact quote, and look up names and numbers in a second source.'],
  ['Does asking "are you sure?" help?', 'Sometimes it finds its mistake. But it can also give up a correct answer to please you. Checking with another source is better.'],
];

export const BUGSY = [
  ['Why does it invent things?', 'Why does AI make things up, in simple words?', 'Imagine a student who never leaves an exam question empty. If he knows it, he writes it. If not, he writes something that sounds good. AI is like that student: its job is to continue the text, not to check if it is true.', 'hallucination hallucinate invent lie lying make up wrong why simple'],
  ['What does the slider show?', 'What does the "how sure" slider show?', 'It decides how sure the machine must be before it answers. Low: it answers everything, and many answers are wrong. High: it makes fewer mistakes, but says "I don\'t know" more often, even when it was right. There is no perfect spot.', 'slider sure threshold machine capital country game'],
  ['Is it lying to me?', 'Is the AI lying?', 'Lying means you know the truth and hide it. The AI usually has no step where it checks "is this true?" It writes what fits. So it is more like a very confident friend who is sometimes wrong.', 'lie lying honest trust'],
  ['When must I check?', 'When do I need to check an AI answer?', 'Ask yourself: what happens if this is wrong? A bad joke: nothing. A wrong medicine dose, law, price or quote: a lot. Always check names, numbers, dates, quotes and links.', 'check risk dangerous verify trust important'],
  ['Give me a good prompt', 'What can I write in my prompt to get fewer invented answers?', 'Try this: "Use only the text below. If the answer is not in it, write: not in the text. Quote the sentence you used." Then paste your text. It reads instead of guessing, and you can check the quote quickly.', 'prompt write ask source quote text'],
  ['My code does not run', 'My code from this lesson does not work. What should I check?', 'Check these three: 1) You are in the same folder as your file. 2) The name ends in .mjs for JavaScript or .py for Python. 3) Use straight quotation marks ("), not curly ones. Text copied from Word often has curly ones. Still stuck? Tell me the exact error.', 'error node python run terminal broken code quotes curly module file'],
];
export const ASK = { machine: 1, why: 0, risk: 3, tips: 4, code: 5 };

export const lesson = ({ hl, AI_CITY }) => ({
  hero: `<div class="machine hero-lie" aria-hidden="true"><p class="mc-l">You ask</p><p class="mc-text">Who wrote "The Lonely Toaster"?</p><p class="mc-l">AI answers</p><p class="lie-a">It was written by <u>Margaret Ellison</u> in <u>1987</u>.</p><p class="lie-t">This book does not exist</p></div>`,
  steps: [
    { id: 'surprise', kicker: 'The surprise', h: 'One of these is made up. Which one?', body: `<p>Four facts. All short, all sure of themselves. I invented one of them.</p>
<div class="cz-box" data-fake="2"><div class="qz-a"><button type="button">Octopuses have three hearts.</button><button type="button">The national animal of Scotland is the unicorn.</button><button type="button">The Eiffel Tower was built for the 1900 Olympic Games in Paris.</button><button type="button">For a botanist, a banana is a berry.</button></div><p class="fake-a" aria-live="polite"></p></div>
<div class="reveal" data-after="fake" hidden><p>The Eiffel Tower was built for a world fair, in 1889. The other three are true, even the unicorn.</p><p>Look at the fake one again. It has a real place, a real event and an exact year. <b class="cz-key">A made-up fact looks exactly like a real one.</b></p><p>When AI does this, we call it a <b class="cz-term">hallucination</b>.</p></div>` },
    { id: 'machine', kicker: 'Play with it', h: 'The machine that can\'t say "I don\'t know"', body: `<p>This small machine learned the capitals of ten countries. Now we ask it twelve questions. Some have typos. Some are countries it never learned. Two don't even exist.</p><p>It always gives the answer that <b>looks closest</b> to something it knows. Move the slider to decide how sure it must be before it may answer.</p>
<div class="cz-box" data-sure='${JSON.stringify({ k: KNOWN, a: ASKED })}'><label class="heat-l">It must be at least <b>0%</b> sure<input type="range" min="0" max="100" step="5" value="0" aria-label="How sure it must be"></label><div class="sure-sum"></div><div class="sure-grid" aria-live="polite"></div></div>
<p>Slider left: it answers everything, even Narnia. Slider right: fewer mistakes, but it also stays silent when it was right.</p><p>And look at Australia. It is <b>quite sure</b>, and wrong, because the name looks like Austria. Real chatbots are far more complex, but they have the same problem: <b class="cz-key">feeling sure is not the same as being right.</b></p>` },
    { id: 'why', kicker: 'The idea', h: 'Why it happens', body: `<p>Remember the last lesson? AI guesses the next piece of text. Look what is missing:</p>
${flow([['round', '❓', 'Question', '"Who wrote this book?"'], ['hex', '📊', 'Guess', 'what sounds likely?'], ['box', '✍️', 'Write', 'in perfect English'], ['diamond gone', '❌', 'Check', 'this step is missing']])}
<p>There are three reasons:</p>
<div class="facts"><div class="fact f1"><h3>✍️ It is built to continue</h3><p>Its job is to write likely text. "I don't know" is rarely the most likely next sentence.</p></div><div class="fact f2"><h3>📝 It was trained to guess</h3><p>Think of a multiple-choice exam. An empty answer gives 0 points. A guess might give 1. Many AI tests work like that, so <a href="https://openai.com/index/why-language-models-hallucinate/" rel="noopener">guessing was rewarded</a>.</p></div><div class="fact f3"><h3>🔍 Rare facts leave few traces</h3><p>It has seen "Paris is the capital of France" countless times. It has seen your village's history once, or never.</p></div></div>
<div class="remember"><p class="rm-h">Remember this</p><p>AI doesn't know what it doesn't know. It writes what sounds right.</p></div>` },
    { id: 'real', kicker: 'A true story', h: 'The lawyers and the fake court cases', body: `<p>In 2023, two lawyers in New York used ChatGPT to prepare for court. It gave them perfect examples of older cases, with names, dates and quotes.</p><p>The judge tried to find them. <b>The cases did not exist.</b></p><p>One lawyer had even asked ChatGPT if the cases were real. It said yes. The lawyers and their firm had to pay 5,000 dollars, and the story went around the world. (<a href="https://en.wikipedia.org/wiki/Mata_v._Avianca,_Inc." rel="noopener">Read about the case</a>)</p>
<div class="remember"><p class="rm-h">The lesson</p><p>Never ask the AI to check itself. Open the source.</p></div>` },
    { id: 'risk', kicker: 'Train your eye', h: 'Safe, or check it first?', body: `<p>You don't have to check everything. Ask one question: <b>what happens if this is wrong?</b></p>
${sorter(['Fine to use', 'Check first'], [
    ['"Give me ten names for my coffee shop"', 0, 'There is no wrong answer. Just make sure nobody else uses the name.'],
    ['"How much of this medicine can my child take?"', 1, 'Never trust an AI alone with this. Ask a doctor or pharmacist.'],
    ['"Make this email sound friendlier"', 0, 'You can see the result yourself before you send it.'],
    ['"Find a quote by Einstein about school"', 1, 'Invented quotes are a classic. Search for the exact words.'],
    ['"Explain this contract. May I cancel it in March?"', 1, 'Dates and rules matter. Read that part of the contract yourself.'],
    ['"Turn my notes into a to-do list"', 0, 'You gave it the facts, and you can compare. Low risk.'],
  ], 'A simple rule: if it contains a <b>name, number, date, quote or link</b>, check it.')}` },
    { id: 'tips', kicker: 'Use it today', h: 'How to get fewer invented answers', body: `<p>Copy this. It works in any chatbot:</p><pre><code>Use only the text below to answer.
If the answer is not in the text, write "Not in the text".
Quote the sentence you used.

My question: ...

Text: ...</code></pre>
<div class="dos"><div class="do"><h3>Do this</h3><ul><li><b>Give it the source.</b> Reading is easier than guessing.</li><li><b>Allow "I don't know".</b> Write that it is a good answer.</li><li><b>Open every link.</b> A link can look real and lead nowhere.</li><li><b>Use web search for new things.</b> Then read the page it found.</li></ul></div>
<div class="dont"><h3>Avoid this</h3><ul><li><b>Don't ask "are you sure?" and trust the reply.</b> It may defend a mistake, or drop a right answer.</li><li><b>Don't ask for an exact number of sources.</b> Ask for five, and it may invent two to reach five.</li><li><b>Don't trust the tone.</b> True or false, it sounds the same.</li></ul></div></div>` },
    { id: 'code', kicker: 'Optional', h: 'For coders: build a lie detector', body: codeBox(CODE, hl) },
  ],
  map: mindmap('Why AI makes things up', [
    ['🎭', 'It looks real', ['Exact names, exact years', 'Real name: hallucination'], 'surprise'],
    ['🎚️', 'Sure is not right', ['Careful: more "I don\'t know"', 'Brave: more mistakes'], 'machine'],
    ['🕳️', 'Why it happens', ['Writes what sounds likely', 'No step that checks'], 'why'],
    ['⚖️', 'It can cost you', ['Fake court cases', 'Don\'t let it check itself'], 'real'],
    ['🚦', 'What to check', ['Names, numbers, dates', 'Quotes and links'], 'risk'],
    ['✅', 'Use it well', ['Give it the source', 'Allow "I don\'t know"'], 'tips'],
  ]),
  recap: ['AI writes what sounds right. It has no built-in step that checks if it is true.', 'A made-up fact looks exactly like a real one. The tone tells you nothing.', 'Give it the source, allow "I don\'t know", and check names, numbers, quotes and links.'],
  next: { d: 'You finished "Start here"! You know what AI is, how it learns, what it reads, how it writes and when it fails. Next part: using it well.', play: ['Play it: "Why does AI make things up?" in AI City', AI_CITY + '#lesson-5'] },
});

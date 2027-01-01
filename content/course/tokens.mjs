// Lesson 3: What are tokens? All token splits and IDs on the page come from the real o200k_base tokenizer:
// `tok(text)` runs at build time, the playground runs the same word list in the browser.
import { flow, mindmap } from './parts.mjs';
export const META = {
  title: 'What Are Tokens in AI? See What ChatGPT Really Reads',
  description: 'AI never sees your words. It sees tokens. Break your own text into pieces, find out why ChatGPT miscounts letters, and learn how tokens work in plain words.',
  h1: 'What are tokens in AI?', lead: 'ChatGPT has never read a single word you typed. Here is what it really sees, and why that makes it smart at poems and bad at spelling.',
  about: 'tokens', teaches: 'What tokens are and how AI reads text', games: 'Three small games',
  perfect: 'Perfect. You understand tokens better than most people who use AI every day.',
};
export const ASK = { 'try-it': 0, 'why-pieces': 1, 'glue-game': 2, 'so-what': 4, code: 6 };
export const TOKENIZER_JS = `// A tiny tokenizer that teaches itself its own word pieces.
// Run it: node my-tokenizer.mjs

// Step 1: cut the text into words, then letters
const text = "playing played player singing singer jumping jumped jumper";
const words = text.split(" ").map((word) => word.split(""));

// Step 2: count every pair of neighbours
function countPairs(words) {
  const counts = {};
  for (const letters of words) {
    for (let i = 0; i < letters.length - 1; i++) {
      const pair = letters[i] + " " + letters[i + 1];
      counts[pair] = (counts[pair] || 0) + 1;
    }
  }
  return counts;
}

// Step 3: find the most common pair
function topPair(counts) {
  let best = null;
  for (const pair in counts) {
    if (best === null || counts[pair] > counts[best]) best = pair;
  }
  return best;
}

// Step 4: glue that pair into one piece
function glue(letters, a, b) {
  const out = [];
  let i = 0;
  while (i < letters.length) {
    if (letters[i] === a && letters[i + 1] === b) {
      out.push(a + b);
      i += 2;
    } else {
      out.push(letters[i]);
      i += 1;
    }
  }
  return out;
}

// Step 5: count, pick, glue. Nine times.
const rules = [];
for (let round = 1; round <= 9; round++) {
  const [a, b] = topPair(countPairs(words)).split(" ");
  rules.push([a, b]);
  for (let w = 0; w < words.length; w++) words[w] = glue(words[w], a, b);
  console.log("round " + round + ": " + a + " + " + b);
}

// Step 6: cut up a word it has never seen, with the same rules
function tokenize(word) {
  let pieces = word.split("");
  for (const [a, b] of rules) pieces = glue(pieces, a, b);
  return pieces;
}
console.log(tokenize("replaying"));
`;

const JS = `import { getEncoding } from 'js-tiktoken';

const enc = getEncoding('o200k_base');
const text = 'I love strawberry cake';

const ids = enc.encode(text);
console.log(ids);

for (const id of ids) {
  console.log(id, JSON.stringify(enc.decode([id])));
}

console.log(ids.length, 'tokens');`;

const PY = `import tiktoken

enc = tiktoken.get_encoding("o200k_base")
text = "I love strawberry cake"

ids = enc.encode(text)
print(ids)

for i in ids:
    print(i, repr(enc.decode([i])))

print(len(ids), "tokens")`;

export const QUIZ = [
  {
    q: 'You send ChatGPT a message. What does the AI actually receive?',
    a: ['Your letters, one by one', 'Your words, like a dictionary', 'A list of numbers', 'A picture of the text'],
    ok: 2,
    why: 'Your text is cut into tokens, and each token is swapped for its number. Those numbers are all the AI gets.',
  },
  {
    q: 'Why was "How many r\'s are in strawberry?" so hard for AI?',
    a: ['It never learned to count', 'The letters are hidden inside one token', 'Strawberry is a rare word', 'It was being lazy'],
    ok: 1,
    why: 'In the middle of a sentence, strawberry is a single token. The AI gets one number, not ten letters it could count.',
  },
  {
    q: 'You invent the word "zoomification". What does the AI do?',
    a: ['Shows an error', 'Skips the word', 'Asks you to spell it', 'Cuts it into pieces it already knows'],
    ok: 3,
    why: 'Any word can be built from smaller pieces. In the worst case it goes down to tiny pieces, so it never gets stuck.',
  },
  {
    q: 'You have a 1,500-word English essay. About how many tokens is that?',
    a: ['About 375', 'About 1,500', 'About 2,000', 'About 15,000'],
    ok: 2,
    why: 'One token is about three quarters of an English word. So 1,500 words ÷ 0.75 is about 2,000 tokens.',
  },
];

export const INTERVIEW = [
  {
    level: 'Beginner', q: 'What is a token?',
    say: 'A token is the smallest piece of text a language model reads and writes. It can be a whole word, part of a word, or punctuation. The tokenizer cuts the text into tokens and gives each one a number, and the model only works with those numbers.',
    bonus: 'Mention that in English one token is about three quarters of a word.',
  },
  {
    level: 'Beginner', q: 'Why not use whole words, or single letters?',
    say: 'Whole words would need an endless list, and any new name or typo would be unknown. Single letters always work, but every text becomes several times longer, which is slower and costs more. Pieces of words are the middle ground: a fixed list that can still spell anything.',
    bonus: 'Use the words "vocabulary size" and "sequence length". It is a trade-off between the two.',
  },
  {
    level: 'Middle', q: 'How does byte pair encoding (BPE) work?',
    say: 'You start with the smallest pieces. You count which two neighbours appear together most often, join them into one new piece, and save that as a rule. You repeat this until the list is as big as you want. To cut up new text, you apply the saved rules in the same order.',
    bonus: 'Point out that the joins are learned once, before the model is trained, and then stay fixed.',
  },
  {
    level: 'Middle', q: 'Why do language models struggle to count letters?',
    say: 'Because the model gets token numbers, not letters. A word like "strawberry" can be one token, so its spelling is not visible in the input. The model can learn spellings from its training text, but it has to remember them, not look at them.',
    bonus: 'Give the fix: let the model write the letters out one by one, or let it run code.',
  },
  {
    level: 'Senior', q: 'Your AI feature costs too much. How do tokens help you fix it?',
    say: 'I would measure first: log the input and output tokens of every request. Then I would cut what is not needed, like long chat history, repeated instructions and whole documents when one section is enough. I would limit the answer length, because output tokens usually cost more than input tokens. Then I would use prompt caching for the parts that never change, and try a smaller model for the easy requests.',
    bonus: 'Say you would check answer quality after every change, so the saving does not make the product worse.',
  },
  {
    level: 'Senior', q: 'Can you use one model\'s token count for another model?',
    say: 'Not exactly. Each model family has its own tokenizer, so the same text gives different counts. For a rough plan an estimate is fine. For limits and bills I would use that provider\'s own counting tool, or the usage numbers that come back with each response.',
    bonus: 'Mention that other languages and code can change the count a lot, so test with your real text.',
  },
];

// Bugsy's prepared answers on this page (instant, no AI needed). Also part of the notes the AI version gets.
// [button text, question, answer, extra words that should match]
export const BUGSY = [
  ['What is a token?', 'What is a token?', 'A token is a small piece of text, like a toy brick. "I love strawberry cake" is 4 bricks: I, love, strawberry, cake. Each brick has a number, and the AI only gets the numbers.', 'token tokens brick bricks meaning define'],
  ['Why not letters?', 'Why not use letters or whole words?', 'Letters always work, but there are so many that everything gets slow. Whole words need an endless list, and a new name or typo would break it. Tokens are in the middle: common words stay whole, and rare words are built from pieces.', 'letters words whole characters split'],
  ['Explain the glue game', 'How does the glue game (BPE) work?', 'Imagine reading a huge book and noticing that "i" and "n" are always next to each other. You glue them into "in". Then "in" and "g" are always together, so you get "ing". Do that thousands of times and you have a box of useful bricks. That is byte pair encoding, or BPE.', 'glue bpe byte pair encoding merge neighbours game'],
  ['Why is AI bad at spelling?', 'Why can\'t AI count the r\'s in strawberry?', 'Because it gets one number for the whole word, not ten letters. It is like counting the letters of a word you have only heard, never seen written. Fix: ask it to write the word one letter per line first, then count.', 'strawberry count spell spelling letters wrong'],
  ['What is a context window?', 'What is a context window?', 'It is the AI\'s desk. Your messages, your files and its answers all have to fit on it. When it is full, old things fall off. The size is measured in tokens: GPT-4o has room for 128,000, about one whole novel.', 'context window desk limit memory forget full long'],
  ['Words to tokens?', 'How many tokens are in my text?', 'For English, divide the words by 0.75. So 750 words is about 1,000 tokens. For the exact number, paste your text into the [token counter](/tools/ai-token-counter/).', 'many count words convert number cost price pay'],
  ['My code does not run', 'My code from this lesson does not work. What should I check?', 'Check these three: 1) Close the terminal and open a new one after installing. 2) The JavaScript file must end in .mjs. 3) Run the command in the same folder as your file. Still stuck? Open "Stuck? The usual reasons" in the [code part](#code), or tell me the exact error.', 'error install node python run npm pip terminal broken code certificate recognized module'],
];

export const FAQ = [
  ['What is a token in AI, in simple words?', 'A token is a small piece of text: a short word, a part of a longer word, or a punctuation mark. AI models like ChatGPT read and write in tokens, and each token is stored as a number.'],
  ['How many words is 1,000 tokens?', 'About 750 words of normal English text. Other languages, code and long numbers usually need more tokens for the same length.'],
  ['Does a space count as a token?', 'Usually not on its own. On GPT models the space is normally glued to the front of the next word, so " cake" with its space is one token.'],
  ['Do ChatGPT, Claude and Gemini use the same tokens?', 'No. Each company makes its own tokenizer, so the same sentence can have a different count on each. The idea is the same everywhere.'],
];

export function lesson({ esc, tok, hl, AI_CITY }) {
  const brick = (p, i, ids = false) => `<span class="brick k${i % 6}"><span class="bt">${esc(p.t).replace(/^ /, '<i>·</i>')}</span>${ids ? `<small>${p.id}</small>` : ''}</span>`;
  const bricks = (s, ids) => tok(s).map((p, i) => brick(p, i, ids)).join('');
  const one = tok(' strawberry')[0];
  if (tok(' strawberry').length !== 1 || tok('strawberry').length !== 3) throw new Error('Course: strawberry tokens changed');
  const SENT = 'The cat sat on my keyboard again.';

  return {
    hero: `<div class="machine" aria-hidden="true" data-text="Hello, how are you?" data-toks="${esc(JSON.stringify(tok('Hello, how are you?')))}"><p class="mc-l">You type</p><p class="mc-text">Hello, how are you?</p><p class="mc-l">AI gets</p><div class="mc-out">${bricks('Hello, how are you?', true)}</div></div>`,
    steps: [
      {
        id: 'surprise', kicker: 'The surprise', h: 'A question that broke the smartest AI',
        body: `<p class="big">Count the letter <b>r</b> in this word. Tap each one.</p>
<div class="straw" data-straw>${[...'strawberry'].map((c) => `<button type="button" data-c="${c}">${c}</button>`).join('')}</div>
<p class="straw-say" aria-live="polite">You found <b>0</b> so far.</p>
<div class="reveal" data-after="straw" hidden>
<p>Three. Easy!</p>
<p>But for a long time, AI chatbots kept answering <b>two</b>. They could write poems and pass exams, but they could not count this.</p>
<p>Were they stupid? No. <b class="cz-key">They never saw the letters.</b></p>
<p>When this word is inside a sentence, here is everything the AI gets for it:</p>
<div class="onebrick">${brick(one, 2)}<span class="arrow" aria-hidden="true">→</span><span class="idbig">${one.id}</span></div>
<p class="big">One number. Now try to count the r's in <b>${one.id}</b>.</p>
</div>`,
      },
      {
        id: 'try-it', kicker: 'Play with it', h: 'Type something and watch it break',
        body: `<p>Before AI reads your text, the text is cut into small pieces. Each piece is called a <b class="cz-term">token</b>.</p>
<p>Think of toy bricks. <b class="cz-key">AI reads and builds every sentence from a box of ready-made bricks.</b></p>
<p>This is the real brick box of GPT-4o. Change the text and watch.</p>
<div class="lab" data-lab>
<label for="lab-in">Your text</label>
<textarea id="lab-in" rows="2" maxlength="300" spellcheck="false">${SENT}</textarea>
<div class="lab-chips" role="group" aria-label="Try an example"><button type="button" data-t="I love strawberry cake">🍓 Strawberry</button><button type="button" data-t="Unbelievable! Zoomification is happening.">🤪 Made-up word</button><button type="button" data-t="In 2027 I will save 1234567 dollars">🔢 Numbers</button><button type="button" data-t="Happy birthday 🎂🎉">🎂 Emoji</button></div>
<div class="lab-out" aria-live="polite">${bricks(SENT)}</div>
<div class="lab-foot"><p class="lab-count"><b>${tok(SENT).length}</b> tokens</p><button type="button" class="flip" aria-pressed="false">👁 See it like the AI</button></div>
</div>
<div class="goals" data-goals><p><b>Three small challenges</b></p><ul><li data-g="long">Find one single word that breaks into 4 or more bricks</li><li data-g="name">Type your first name. Is it one brick or more?</li><li data-g="ai">Press "See it like the AI" and try to read your sentence</li></ul></div>
<p>Did you see the small dot <span class="dot-demo">·</span>? That is a space. It sticks to the next word, and together they make one brick.</p>`,
      },
      {
        id: 'why-pieces', kicker: 'The idea', h: 'Why not just use letters? Or words?',
        body: `<p>First, the whole trip of your message in one picture:</p>
${flow([['box', '💬', 'Your text', '"I love cake"'], ['diamond', '✂️', 'Cut', 'into tokens'], ['hex', '🔢', 'Numbers', 'one for each token'], ['round', '🧠', 'AI', 'only sees numbers']])}
<p>But why cut it like that? Press each button and see what goes wrong.</p>
<div class="three" data-three>
<div class="three-tabs" role="group" aria-label="Ways to cut the text"><button type="button" data-k="letters" aria-pressed="true">Letters</button><button type="button" data-k="words" aria-pressed="false">Whole words</button><button type="button" data-k="tokens" aria-pressed="false">Tokens</button></div>
<div class="three-out" aria-live="polite">
<div data-k="letters"><div class="mini">${[...'My cat is unfluffable'].map((c, i) => `<span class="brick k${i % 6}"><span class="bt">${c === ' ' ? '<i>·</i>' : c}</span></span>`).join('')}</div><p><b>${'My cat is unfluffable'.length} pieces.</b> It works for every word, but it is slow. Like building a house from sand.</p></div>
<div data-k="words" hidden><div class="mini"><span class="brick k0"><span class="bt">My</span></span><span class="brick k1"><span class="bt">cat</span></span><span class="brick k2"><span class="bt">is</span></span><span class="brick bad"><span class="bt">???</span></span></div><p><b>4 pieces, but one is broken.</b> "Unfluffable" is not on the list. Every new name or typo would be a hole in the wall.</p></div>
<div data-k="tokens" hidden><div class="mini">${bricks('My cat is unfluffable')}</div><p><b>${tok('My cat is unfluffable').length} pieces, nothing broken.</b> Common words stay whole. Strange words are built from smaller bricks. Best of both.</p></div>
</div></div>
<div class="remember"><p class="rm-h">Remember this</p><p>A token is a ready-made piece of text. Common words are one piece. Rare words are a few pieces.</p></div>`,
      },
      {
        id: 'glue-game', kicker: 'The clever part', h: 'Nobody chose the bricks. Watch them appear',
        body: `<p>No person made the list. The computer found the bricks by itself, with one simple trick:</p>
<p><b class="cz-key">Find the two neighbours that appear together most often. Glue them. Repeat.</b></p>
<p>Here are eight words, cut into letters. Press the yellow button and watch.</p>
<div class="glue" data-glue>
<div class="glue-words"></div>
<div class="glue-side"><p class="glue-h">Most common neighbours</p><div class="glue-bars"></div>
<button type="button" class="glue-go">Glue the top pair</button><p class="glue-msg" aria-live="polite">Round 0 of 9</p></div>
</div>
<div class="reveal" data-after="glue" hidden>
<p class="big">Look what it found: <b>play</b>, <b>jump</b>, <b>ing</b> and <b>er</b>. Nobody told it that those are parts of words.</p>
<p>Now give it a word it has never seen, like <b>replaying</b>:</p>
<div class="glue-try"><label for="glue-in">New word</label><input id="glue-in" value="replaying" maxlength="24" autocomplete="off" spellcheck="false"><div class="glue-res" aria-live="polite"></div></div>
<p>The real thing does the same, with a mountain of text. GPT-4o ended up with about 200,000 bricks.</p>
<p>The trick has a name: <b class="cz-term">byte pair encoding</b>, or BPE.</p>
</div>`,
      },
      {
        id: 'so-what', kicker: 'Why you should care', h: 'Three strange things that now make sense',
        body: `<div class="facts">
<div class="fact f1"><h3>It is bad at spelling games</h3><div class="mini">${bricks('strawberry')}</div><p>On its own, strawberry is three bricks. Inside a sentence, it is one. Either way, the AI doesn't see the letters.</p></div>
<div class="fact f2"><h3>It can slip on long numbers</h3><div class="mini">${bricks('1234567')}</div><p>Big numbers are cut into groups, so the AI works with groups, not single digits. If a sum matters, ask it to use code.</p></div>
<div class="fact f3"><h3>You pay by the brick</h3><div class="mini">${bricks('Hi') + bricks(' there')}</div><p>Prices and limits are counted in tokens. What you send counts. What the AI writes back counts too.</p></div>
</div>
<div class="desk" data-desk><p class="desk-q">How much text is that? Move the slider.</p>
<input type="range" min="0" max="100" value="30" aria-label="Number of words"><p class="desk-n"><b data-w>750</b> words ≈ <b data-t>1,000</b> tokens</p>
<div class="desk-bar"><span></span></div><p class="desk-s" data-s></p></div>
<p>That bar is the AI's desk. <b class="cz-key">Everything in your chat has to fit on it:</b> your messages, your files and the AI's answers.</p>
<p>When the desk is full, old things fall off, or you have to start a new chat. The desk is called the <b class="cz-term">context window</b>.</p>`,
      },
      {
        id: 'tips', kicker: 'Use it today', h: 'What to do differently from now on',
        body: `<div class="dos"><div class="do"><h3>Do this</h3><ul>
<li><b>For letters, ask it to spell first.</b> "Write strawberry one letter per line, then count the r's."</li>
<li><b>For big sums, ask for code.</b> "Use code to add these numbers."</li>
<li><b>New topic, new chat.</b> A long old chat fills the desk with things you don't need.</li>
<li><b>Send the part that matters.</b> Two useful pages beat a whole book.</li></ul></div>
<div class="dont"><h3>Avoid this</h3><ul>
<li><b>Don't trust its word count.</b> Check it in Word or Google Docs.</li>
<li><b>Don't cut "please" to save money.</b> It is about one token. Long pasted files are what cost you.</li>
<li><b>Don't use one tool's count for another AI.</b> Each company cuts text in its own way.</li></ul></div></div>
<p>Want to check your own text? Our free <a href="/tools/ai-token-counter/">token counter</a> shows every brick and what it costs.</p>`,
      },
      {
        id: 'code', kicker: 'Optional', h: 'For coders: count tokens yourself',
        body: `<details class="coder"><summary><span><b>Open the code part</b><small>About 10 minutes. Not a coder? Skip it, you miss nothing for the next lesson.</small></span></summary><div class="coder-in">
<p>You will write a small program that does what the playground does. Pick one language.</p>
<div class="lang-tabs" role="group" aria-label="Language"><button type="button" data-l="js" aria-pressed="true">JavaScript</button><button type="button" data-l="py" aria-pressed="false">Python</button></div>
<div data-l="js">
<ol class="doit">
<li><h3>Install Node.js</h3><p>Node runs JavaScript on your computer. Download the version marked <b>LTS</b> from <a href="https://nodejs.org/" rel="noopener">nodejs.org</a> and click through the installer. Then open a terminal (on Windows: press Start and type "PowerShell") and check it:</p>${hl('node --version', 'bash')}<p>You should see a version number, like v24.</p></li>
<li><h3>Make a folder and get the library</h3><p>Run these one at a time:</p>${hl('mkdir my-tokens\ncd my-tokens\nnpm init -y\nnpm install js-tiktoken', 'bash')}<p><b>js-tiktoken</b> is the brick box: it has the same word list that GPT-4o uses.</p></li>
<li><h3>Create the file</h3><p>In that folder, make a file called <code>tokens.mjs</code> and paste this:</p>${hl(JS, 'javascript')}
<ul class="lines"><li><code>getEncoding('o200k_base')</code> opens the brick box. That strange name is GPT-4o's list, with about 200,000 pieces.</li><li><code>enc.encode(text)</code> cuts the text and gives you the numbers.</li><li><code>for (const id of ids)</code> means "do this for every number in the list".</li><li><code>enc.decode([id])</code> goes the other way: from number back to text.</li><li><code>ids.length</code> is how many there are.</li></ul></li>
<li><h3>Run it</h3>${hl('node tokens.mjs', 'bash')}<p>You should see:</p>${hl('[ 40, 3047, 101830, 22162 ]\n40 "I"\n3047 " love"\n101830 " strawberry"\n22162 " cake"\n4 tokens', 'text')}<p>Look at the spaces inside the quotes. They stick to the front of the words, like in the playground.</p></li>
</ol></div>
<div data-l="py" hidden>
<ol class="doit">
<li><h3>Install Python</h3><p>Download it from <a href="https://www.python.org/downloads/" rel="noopener">python.org</a>. On Windows, tick <b>"Add python.exe to PATH"</b> in the installer. Then open a terminal and check it:</p>${hl('python --version', 'bash')}<p>On a Mac, type <code>python3</code> instead of <code>python</code>.</p></li>
<li><h3>Make a folder and get the library</h3><p>A "virtual environment" (venv) keeps this project's libraries in their own box, so they can't break other projects.</p><p>Windows:</p>${hl('mkdir my-tokens\ncd my-tokens\npython -m venv .venv\n.venv\\Scripts\\python -m pip install tiktoken', 'bash')}<p>Mac or Linux:</p>${hl('mkdir my-tokens\ncd my-tokens\npython3 -m venv .venv\n.venv/bin/python -m pip install tiktoken', 'bash')}<p><b>tiktoken</b> is made by OpenAI. It is the real thing.</p></li>
<li><h3>Create the file</h3><p>In that folder, make a file called <code>tokens.py</code> and paste this:</p>${hl(PY, 'python')}
<ul class="lines"><li><code>get_encoding("o200k_base")</code> opens the brick box. That strange name is GPT-4o's list.</li><li><code>enc.encode(text)</code> cuts the text and gives you the numbers.</li><li><code>for i in ids:</code> means "do this for every number in the list".</li><li><code>enc.decode([i])</code> goes from number back to text. <code>repr</code> adds quotes, so you can see the spaces.</li><li><code>len(ids)</code> is how many there are.</li></ul></li>
<li><h3>Run it</h3><p>Windows:</p>${hl('.venv\\Scripts\\python tokens.py', 'bash')}<p>Mac or Linux:</p>${hl('.venv/bin/python tokens.py', 'bash')}<p>You should see:</p>${hl("[40, 3047, 101830, 22162]\n40 'I'\n3047 ' love'\n101830 ' strawberry'\n22162 ' cake'\n4 tokens", 'text')}</li>
</ol></div>
<h3 class="stuck-h">Stuck? The usual reasons</h3>
<div class="stuck">
<details><summary>"node" or "python" is not recognized</summary><p>Close the terminal and open a new one. It only notices new programs when it starts. Still nothing? Run the installer again, and for Python tick "Add python.exe to PATH".</p></details>
<details><summary>Cannot use import statement outside a module</summary><p>Your file must end in <code>.mjs</code>, not <code>.js</code>. Rename it and run it again.</p></details>
<details><summary>CERTIFICATE_VERIFY_FAILED (Python, often on an office network or VPN)</summary><p>The first run downloads the word list, and some offices and VPNs check all traffic with their own certificate, which Python does not know. If it is your own VPN, switch it off and run the file again. Otherwise, let Python use your computer's own list of trusted certificates. Run <code>pip install truststore</code> the same way you installed tiktoken, then add these two lines at the very top of your file:</p>${hl('import truststore\ntruststore.inject_into_ssl()', 'python')}<p>Don't "fix" it by turning the security check off, even if a website tells you to.</p></details>
</div>
<div class="extra"><h3>Go further: build your own</h3><p>The glue game above is a real program of about 60 lines, with a comment for every step. It needs no library. <a href="/ai-course/files/my-tokenizer.mjs" download>Download my-tokenizer.mjs</a> and run <code>node my-tokenizer.mjs</code>. Then change the <code>text</code> line to your own words and see which bricks it finds.</p></div>
</div></details>`,
      },
    ],
    map: mindmap('Tokens', [
      ['🍓', 'The surprise', ['AI never sees letters', 'So it miscounts the r\'s'], 'surprise'],
      ['🧱', 'What they are', ['Small pieces of text', 'Each one is a number'], 'try-it'],
      ['⚖️', 'Why pieces', ['Letters: too many', 'Words: list never ends'], 'why-pieces'],
      ['🧲', 'How they are made', ['Glue common neighbours', 'Real name: BPE'], 'glue-game'],
      ['💰', 'Why you care', ['Prices count tokens', 'The desk has a limit'], 'so-what'],
      ['✅', 'Use it well', ['Spell first, then count', 'New topic, new chat'], 'tips'],
    ]),
    next: { d: 'You know the bricks. Next: how the AI picks the next one, and the next, until it has written a whole answer.', play: ['Play it: "How does a chatbot write?"', AI_CITY + '#lesson-3'] },
    recap: ['AI doesn\'t read letters or words. It reads tokens, and each token is a number.', 'The pieces were found by gluing common neighbours together, again and again.', 'Prices and limits are counted in tokens. 1,000 tokens is about 750 English words.'],
  };
}

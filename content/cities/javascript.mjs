// The written version of JavaScript City: one entry per lesson, in the order of the game.
// Every "// →" line is the real output. private/check-examples.mjs runs them all.
export const JS_MORE = [
  { text: 'In the game, the robot shouts "Pizza for customer!" because the word customer sits between quotes. Quotes mean: say exactly this. Without quotes, JavaScript looks for a box with that name and says what is inside.',
    code: `const customer = 'Dave';
console.log('Pizza for ' + 'customer');  // → Pizza for customer
console.log('Pizza for ' + customer);    // → Pizza for Dave` },
  { text: 'Dave wants two pizzas and one for his dog. The form gives the robot the text "2", so "2" + 1 becomes "21". This happens in real shops too, because an input field always hands you text.',
    code: `const typed = '2';               // what a form gives you
console.log(typed + 1);          // → 21
console.log(Number(typed) + 1);  // → 3` },
  { text: 'With one equals sign, the robot does not ask if the customer likes it hot. It writes "hot" into the box, for every customer. The if then sees a text that is not empty, and treats that as yes. So Dave gets chili.',
    code: `let taste = 'mild';
if (taste === 'hot') console.log('chili');
else console.log('cheese');      // → cheese

if (taste = 'hot') console.log('chili for everybody');  // → chili for everybody` },
  { text: 'A loop has three parts: where it starts, how long it goes on, and what changes each time. Leave out the last part, and the question never becomes false. In the game, you then lose Sal\'s shop under a mountain of pizza.',
    code: `for (let baked = 0; baked < 5; baked++) {
  console.log('pizza', baked + 1);
}
// → pizza 1
// → pizza 2
// → pizza 3
// → pizza 4
// → pizza 5` },
  { text: 'A function can do its work perfectly and still give you nothing. If there is no return, the pizza stays inside the machine, and the caller gets undefined.',
    code: `function forget(top) { top + ' pizza'; }
function make(top) { return top + ' pizza'; }

console.log(forget('cheese'));  // → undefined
console.log(make('cheese'));    // → cheese pizza` },
  { text: 'With three people in line, the places are 0, 1 and 2. So line[3] is nobody. This is called an off-by-one error, and everybody makes it. The newer at(-1) gives you the last one without counting.',
    code: `const line = ['Dave', 'Nina', 'Omar'];
console.log(line[0]);                // → Dave
console.log(line[line.length - 1]);  // → Omar
console.log(line.at(-1));            // → Omar
console.log(line[3]);                // → undefined` },
  { text: 'The robot can deliver only if the order has an address. Omar picks his pizza up himself, so there is none. Asking for the street of nothing stops the whole program. With ?. you get undefined, and with ?? you say what to use then.',
    code: `const omar = { name: 'Omar' };
console.log(omar.address?.street);               // → undefined
console.log(omar.address?.street ?? 'pick up');  // → pick up

try { omar.address.street; }
catch (error) { console.log(error.name); }       // → TypeError` },
  { text: 'Without await, the robot does not hand over a pizza. It hands over a promise of a pizza, and Dave can\'t eat that. await is allowed inside an async function, and at the top level of a module.',
    code: `const bake = () => new Promise((done) => setTimeout(() => done('pizza'), 100));

const promise = bake();
console.log(promise instanceof Promise);  // → true
console.log(await promise);               // → pizza` },
  { text: 'With var, there is one single i for the whole loop. The timers run later, when the loop is already over and i is 3. In the game, number 4 gets called three times, and nobody has number 4. With let, every turn gets a new i, and each function keeps its own.',
    code: `for (var i = 0; i < 3; i++) setTimeout(() => console.log('var', i));
for (let j = 0; j < 3; j++) setTimeout(() => console.log('let', j));
// → var 3
// → var 3
// → var 3
// → let 0
// → let 1
// → let 2` },
  { text: 'A normal function gets its this when you call it. An arrow function has no this of its own and uses the one from outside. That is why an arrow is wrong as the method here, but right around the call.',
    code: `const robot = {
  nick: 'Bolt',
  hello() { return 'I am ' + this?.nick; },
};
console.log(robot.hello());  // → I am Bolt

const alone = robot.hello;   // nothing in front of the dot anymore
console.log(alone());        // → I am undefined

const safe = () => robot.hello();
console.log(safe());         // → I am Bolt` },
  { text: 'Promise.race takes whoever is first, good or bad. Promise.all waits for all, but one failure throws away the rest. You can put a catch on each job, as in the game, or use Promise.allSettled, which tells you how each one ended.',
    code: `const bake = async (kind) => {
  if (kind === 'chili') throw new Error('fire');
  return kind;
};
const jobs = ['cheese', 'chili', 'mushroom'].map((kind) => bake(kind).catch(() => 'bread'));
console.log((await Promise.all(jobs)).join(', '));  // → cheese, bread, mushroom` },
  { text: 'JavaScript does one thing at a time. When the normal code is finished, it takes everything from the promise line (the microtasks), and only then the next timer. So the order in the file is not the order on the screen.',
    code: `setTimeout(() => console.log('3. timer'), 0);
Promise.resolve().then(() => console.log('2. promise'));
console.log('1. normal code');
// → 1. normal code
// → 2. promise
// → 3. timer` },
  { text: 'In the last lesson, Maya asks you ten output questions out of eighteen. You see some code and say what it prints. All eighteen are written out below, with the reason for each answer.' },
];
export const JS_FAQ = [
  ['Is JavaScript City free?', 'Yes. You play it in your browser, with no sign-up and no ads in the game. Your progress stays in your browser.'],
  ['Can I start without any coding experience?', 'Yes. The first lesson is about what a variable is. You tap between ready pieces of code, press Run, and watch the robot do exactly what the code says.'],
  ['Do I write real code?', 'If you want to. Every coding lesson has a "Write it myself" button that opens an editor. Your code really runs in your browser, and the robot acts it out, mistakes included.'],
  ['Does it help with JavaScript interviews?', 'It covers questions that come up often: closures, this, promises, the event loop, hoisting and type conversion. The 18 output questions are good practice, but a real interview also asks about your own projects and about solving bigger problems.'],
  ['What do I get at the end?', 'A small pizza shop program with the name you chose. It runs in your terminal with Node.js and uses almost everything from the lessons.'],
  ['Does it work on a phone?', 'Yes, with touch controls. Writing your own code is easier with a keyboard. If the game feels slow, open the menu and choose lower graphics.'],
];

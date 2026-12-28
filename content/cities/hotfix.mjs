// The written version of Hotfix: one entry per mission, in the order of the game.
export const FIX_MORE = [
  { text: 'Speed is a number, and gravity takes a little away from it in every moment. If gravity itself is negative, taking it away adds speed, and everything flies up. There are two ways to repair it: change the sign of the number, or change the minus into a plus. If you do both, you are back at the start.',
    code: `const gravity = -9.8;
let speed = 0;
speed -= gravity;    // 0 - (-9.8)
console.log(speed);  // → 9.8` },
  { text: 'The city makes one person and pushes the same one into the list, again and again. The list then has many entries, but there is only one person behind them. Paint one shirt orange, and everybody wears orange. Make the object inside the loop, and each entry is a new one.',
    code: `const dave = { shirt: 'blue' };
const crowd = [dave, dave];
crowd[0].shirt = 'orange';
console.log(crowd[1].shirt);  // → orange

const people = [{ ...dave }, { ...dave }];
people[0].shirt = 'green';
console.log(people[1].shirt);  // → orange` },
  { text: 'One lamp of sixteen is broken, and every lamp behind it is dark. You could test them one by one. But a test in the middle tells you which half has the problem, so you can forget the other half. Sixteen lamps need four tests, and a million would need only twenty. Git can search your old commits in the same way. The command is called git bisect.',
    code: `const broken = 9;
const test = (lamp) => (lamp < broken ? 40 : NaN);   // watts, or no real number
let good = 0, bad = 16, tests = 0;

while (bad - good > 1) {
  const middle = Math.floor((good + bad) / 2);
  tests++;
  if (Number.isNaN(test(middle))) bad = middle;
  else good = middle;
}
console.log(bad);     // → 9
console.log(tests);   // → 4` },
  { text: 'The loop sends three taxis at a time and stops at exactly ten. It counts 3, 6, 9, 12, and never meets ten. A question like "less than ten" is safer than "not ten", because it also stops when you jump over the number.',
    code: `let sent = 0;
while (sent < 10) sent += 3;
console.log(sent);  // → 12

sent = 0;
while (sent < 10) sent += 1;
console.log(sent);  // → 10` },
  { text: 'The police compare the distance to the thief, but the sign points the wrong way. So they run off when he is far away. Somebody did test this code, but only on a quiet day without a thief. A test helps only if it would fail when the thing is broken.',
    code: `const police = (meters) => meters > 2 ? 'run to him' : 'arrest him';
console.log(police(50));  // → run to him
console.log(police(1));   // → arrest him` },
  { text: 'Everything is red, and it is tempting to repair whatever is loudest. The log shows which error came first, and what was deployed just before it. Go back to the version that worked, and the other errors disappear with it. Then add a check that runs before every deploy, so the same mistake can\'t come back quietly.' },
];
export const FIX_FAQ = [
  ['Is Hotfix free?', 'Yes. It runs in your browser, with no sign-up and no ads in the game. Your progress stays in your browser.'],
  ['Do I need to know JavaScript?', 'A little helps, because you read short pieces of real code. If it is all new to you, start with JavaScript City and come back later.'],
  ['What happens if I choose the wrong fix?', 'The city runs it. Taxis keep piling up, or the police run even faster in the wrong direction. Then you get a short explanation and try again.'],
  ['Does it work on a phone?', 'Yes, with touch controls. If it feels slow, open the menu and choose lower graphics.'],
];

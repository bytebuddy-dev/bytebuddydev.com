// Your pizza shop. Start it with:  node pizza-shop.mjs
// Made in JavaScript City: https://bytebuddydev.com/javascript-city/
import { createInterface } from 'node:readline/promises';

const SHOP = 'Pizza Bolt';
const ROBOT = 'Bolt';

// A list of objects. Prices are in cents, so the sums are always exact.
const MENU = [
  { name: 'Cheese', price: 800, minutes: 2 },
  { name: 'Chili', price: 950, minutes: 3 },
  { name: 'Mushroom', price: 900, minutes: 4 },
];

const money = (cents) => '$' + (cents / 100).toFixed(2);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// An async function: it gives back a promise. One oven has a bad day sometimes.
async function bake(pizza) {
  await wait(pizza.minutes * 500); // half a second for every minute
  if (Math.random() < 0.1) throw new Error('the oven is on fire');
  return pizza.name + ' pizza';
}

// A closure: only the inner function can reach count.
function ticketMachine() {
  let count = 0;
  return () => ++count;
}
const nextTicket = ticketMachine();

// this: the robot in front of the dot when you call robot.say(...)
const robot = {
  name: ROBOT,
  say(text) { console.log('  ' + this.name + ': ' + text); },
};

const input = createInterface({ input: process.stdin, output: process.stdout });
const lines = input[Symbol.asyncIterator](); // works for typing, and for text that comes from a file
async function ask(question) {
  process.stdout.write(question);
  const { value, done } = await lines.next();
  return done ? 'q' : value.trim();
}

console.log('\n  Welcome to ' + SHOP + '!\n');
let total = 0;

while (true) { // this loop has an end: q
  MENU.forEach((pizza, i) => console.log('  ' + (i + 1) + '. ' + pizza.name.padEnd(10) + money(pizza.price)));
  const answer = await ask('\n  Which number? (q to stop) ');
  if (answer.toLowerCase() === 'q') break;

  const pizza = MENU[Number(answer) - 1]; // people count from 1, lists count from 0
  if (!pizza) { robot.say('We do not have that one.\n'); continue; }

  const typed = await ask('  How many? ');
  const amount = Number(typed); // what you type is text
  if (!Number.isInteger(amount) || amount < 1 || amount > 20) { robot.say('A number from 1 to 20, please.\n'); continue; }

  robot.say('Ticket ' + nextTicket() + '. ' + amount + ' × ' + pizza.name + ', coming!');
  const jobs = Array.from({ length: amount }, () => bake(pizza).catch((error) => 'some bread (' + error.message + ')'));
  const food = await Promise.all(jobs); // all of them bake at the same time
  for (const thing of food) robot.say('Here is ' + thing + '.');

  const good = food.filter((thing) => thing.endsWith('pizza')).length; // bread is free
  total += good * pizza.price;
  robot.say('So far: ' + money(total) + '\n');
}

input.close();
console.log('\n  You pay ' + money(total) + '. Thank you for coming to ' + SHOP + '!\n');

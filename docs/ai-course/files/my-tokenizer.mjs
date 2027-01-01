// A tiny tokenizer that teaches itself its own word pieces.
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

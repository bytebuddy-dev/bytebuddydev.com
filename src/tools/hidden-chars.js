// Invisible & special character finder. Pure code (no DOM), runs in the browser and in Node tests.

export const CHECKED = 'December 19, 2026';

// Category of each special character: what it is and why it matters.
export const CATS = {
  invisible: { label: 'Invisible characters', short: 'Invisible', level: 'warn', why: 'Take up no space at all. They break searches, passwords, code and spreadsheets, and scammers use them to slip past filters.' },
  space: { label: 'Unusual spaces', short: 'Odd spaces', level: 'warn', why: 'Look like a normal space but aren\'t. They break code, CSV files, form checks and "find and replace".' },
  line: { label: 'Hidden line breaks', short: 'Line breaks', level: 'warn', why: 'Unicode line separators that some apps show as a break and others ignore. They break JSON and JavaScript.' },
  bidi: { label: 'Text direction controls', short: 'Direction', level: 'danger', why: 'Flip the order text is shown in. Used in "Trojan Source" attacks to make code look different from what it does, and in fake file names like "invoice‮fdp.exe".' },
  tag: { label: 'Hidden tag text', short: 'Tag text', level: 'danger', why: 'Invisible copies of letters (Unicode "tags"). They can hide a whole message, for example instructions for an AI chatbot that a human can\'t see.' },
  vs: { label: 'Variation selectors', short: 'Selectors', level: 'warn', why: 'Normally tweak how an emoji looks. A long run of them can hide data inside one emoji.' },
  control: { label: 'Control characters', short: 'Control', level: 'warn', why: 'Old printer and terminal codes. They don\'t belong in normal text and can break files and forms.' },
  lookalike: { label: 'Lookalike letters', short: 'Lookalikes', level: 'warn', why: 'Letters from other alphabets (like Cyrillic "а") that look English. Used in fake web addresses and to dodge filters.' },
  typo: { label: 'Typographic characters', short: 'Typography', level: 'info', why: 'Curly quotes, long dashes and "…". Fine in documents, but they break code and some forms, and some people see the long dash as an AI tell.' },
  pua: { label: 'Private-use characters', short: 'Private use', level: 'info', why: 'Have no standard meaning. Usually icon fonts, but they show as boxes elsewhere.' },
};

const N = {
  0x00a0: ['NO-BREAK SPACE', 'NBSP', 'space'], 0x202f: ['NARROW NO-BREAK SPACE', 'NNBSP', 'space'], 0x2000: ['EN QUAD', 'ENQ', 'space'], 0x2001: ['EM QUAD', 'EMQ', 'space'],
  0x2002: ['EN SPACE', 'ENSP', 'space'], 0x2003: ['EM SPACE', 'EMSP', 'space'], 0x2004: ['THREE-PER-EM SPACE', '3/MSP', 'space'], 0x2005: ['FOUR-PER-EM SPACE', '4/MSP', 'space'],
  0x2006: ['SIX-PER-EM SPACE', '6/MSP', 'space'], 0x2007: ['FIGURE SPACE', 'FSP', 'space'], 0x2008: ['PUNCTUATION SPACE', 'PSP', 'space'], 0x2009: ['THIN SPACE', 'THSP', 'space'],
  0x200a: ['HAIR SPACE', 'HSP', 'space'], 0x205f: ['MEDIUM MATHEMATICAL SPACE', 'MMSP', 'space'], 0x3000: ['IDEOGRAPHIC SPACE', 'IDSP', 'space'], 0x1680: ['OGHAM SPACE MARK', 'OGSP', 'space'],
  0x200b: ['ZERO WIDTH SPACE', 'ZWSP', 'invisible'], 0x200c: ['ZERO WIDTH NON-JOINER', 'ZWNJ', 'invisible'], 0x200d: ['ZERO WIDTH JOINER', 'ZWJ', 'invisible'],
  0x2060: ['WORD JOINER', 'WJ', 'invisible'], 0xfeff: ['ZERO WIDTH NO-BREAK SPACE (BOM)', 'BOM', 'invisible'], 0x00ad: ['SOFT HYPHEN', 'SHY', 'invisible'],
  0x180e: ['MONGOLIAN VOWEL SEPARATOR', 'MVS', 'invisible'], 0x2061: ['FUNCTION APPLICATION', 'FA', 'invisible'], 0x2062: ['INVISIBLE TIMES', 'IT', 'invisible'],
  0x2063: ['INVISIBLE SEPARATOR', 'IS', 'invisible'], 0x2064: ['INVISIBLE PLUS', 'IP', 'invisible'], 0x034f: ['COMBINING GRAPHEME JOINER', 'CGJ', 'invisible'],
  0x115f: ['HANGUL CHOSEONG FILLER', 'HCF', 'invisible'], 0x1160: ['HANGUL JUNGSEONG FILLER', 'HJF', 'invisible'], 0x3164: ['HANGUL FILLER', 'HF', 'invisible'],
  0xffa0: ['HALFWIDTH HANGUL FILLER', 'HHF', 'invisible'], 0x17b4: ['KHMER VOWEL INHERENT AQ', 'KIV', 'invisible'], 0x17b5: ['KHMER VOWEL INHERENT AA', 'KIV', 'invisible'],
  0x2800: ['BRAILLE PATTERN BLANK', 'BRL', 'invisible'], 0x061c: ['ARABIC LETTER MARK', 'ALM', 'bidi'],
  0x2028: ['LINE SEPARATOR', 'LSEP', 'line'], 0x2029: ['PARAGRAPH SEPARATOR', 'PSEP', 'line'], 0x0085: ['NEXT LINE', 'NEL', 'line'],
  0x200e: ['LEFT-TO-RIGHT MARK', 'LRM', 'bidi'], 0x200f: ['RIGHT-TO-LEFT MARK', 'RLM', 'bidi'], 0x202a: ['LEFT-TO-RIGHT EMBEDDING', 'LRE', 'bidi'],
  0x202b: ['RIGHT-TO-LEFT EMBEDDING', 'RLE', 'bidi'], 0x202c: ['POP DIRECTIONAL FORMATTING', 'PDF', 'bidi'], 0x202d: ['LEFT-TO-RIGHT OVERRIDE', 'LRO', 'bidi'],
  0x202e: ['RIGHT-TO-LEFT OVERRIDE', 'RLO', 'bidi'], 0x2066: ['LEFT-TO-RIGHT ISOLATE', 'LRI', 'bidi'], 0x2067: ['RIGHT-TO-LEFT ISOLATE', 'RLI', 'bidi'],
  0x2068: ['FIRST STRONG ISOLATE', 'FSI', 'bidi'], 0x2069: ['POP DIRECTIONAL ISOLATE', 'PDI', 'bidi'],
  0x201c: ['LEFT DOUBLE QUOTATION MARK', '“', 'typo'], 0x201d: ['RIGHT DOUBLE QUOTATION MARK', '”', 'typo'], 0x201e: ['DOUBLE LOW-9 QUOTATION MARK', '„', 'typo'],
  0x2018: ['LEFT SINGLE QUOTATION MARK', '‘', 'typo'], 0x2019: ['RIGHT SINGLE QUOTATION MARK', '’', 'typo'], 0x201a: ['SINGLE LOW-9 QUOTATION MARK', '‚', 'typo'],
  0x2032: ['PRIME', '′', 'typo'], 0x2033: ['DOUBLE PRIME', '″', 'typo'], 0x2014: ['EM DASH', '—', 'typo'], 0x2013: ['EN DASH', '–', 'typo'], 0x2015: ['HORIZONTAL BAR', '―', 'typo'],
  0x2012: ['FIGURE DASH', '‒', 'typo'], 0x2010: ['HYPHEN', '‐', 'typo'], 0x2011: ['NON-BREAKING HYPHEN', '‑', 'typo'], 0x2212: ['MINUS SIGN', '−', 'typo'],
  0x2026: ['HORIZONTAL ELLIPSIS', '…', 'typo'], 0x00ab: ['LEFT-POINTING DOUBLE ANGLE QUOTATION MARK', '«', 'typo'], 0x00bb: ['RIGHT-POINTING DOUBLE ANGLE QUOTATION MARK', '»', 'typo'],
  0x2039: ['SINGLE LEFT-POINTING ANGLE QUOTATION MARK', '‹', 'typo'], 0x203a: ['SINGLE RIGHT-POINTING ANGLE QUOTATION MARK', '›', 'typo'], 0x2022: ['BULLET', '•', 'typo'],
};
// Plain replacements for typographic characters.
const PLAIN = { 0x201c: '"', 0x201d: '"', 0x201e: '"', 0x2018: "'", 0x2019: "'", 0x201a: "'", 0x2032: "'", 0x2033: '"', 0x2014: '-', 0x2013: '-', 0x2015: '-', 0x2012: '-', 0x2010: '-', 0x2011: '-', 0x2212: '-', 0x2026: '...', 0x00ab: '"', 0x00bb: '"', 0x2039: "'", 0x203a: "'", 0x2022: '-' };

// Cyrillic and Greek letters that look like Latin ones.
const CONFUSABLE = {
  'а': 'a', 'в': 'B', 'е': 'e', 'ё': 'e', 'к': 'k', 'м': 'M', 'н': 'H', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 'T', 'у': 'y', 'х': 'x', 'ѕ': 's', 'і': 'i', 'ї': 'i', 'ј': 'j', 'ԁ': 'd', 'һ': 'h', 'ӏ': 'l', 'ԛ': 'q', 'ԝ': 'w', 'ɡ': 'g',
  'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'У': 'Y', 'Х': 'X', 'Ѕ': 'S', 'І': 'I', 'Ј': 'J', 'Ү': 'Y', 'Ԁ': 'D', 'Һ': 'H',
  'α': 'a', 'ο': 'o', 'ν': 'v', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'ι': 'i', 'κ': 'k', 'χ': 'x', 'ϲ': 'c', 'ϳ': 'j',
  'Α': 'A', 'Β': 'B', 'Ε': 'E', 'Ζ': 'Z', 'Η': 'H', 'Ι': 'I', 'Κ': 'K', 'Μ': 'M', 'Ν': 'N', 'Ο': 'O', 'Ρ': 'P', 'Τ': 'T', 'Υ': 'Y', 'Χ': 'X',
};
const isLatin = (c) => /[A-Za-z]/.test(c);
const isEmojiBase = (cp) => (cp >= 0x1f000 && cp <= 0x1faff) || (cp >= 0x2600 && cp <= 0x27bf) || (cp >= 0x2300 && cp <= 0x23ff) || (cp >= 0x2b00 && cp <= 0x2bff) || cp === 0x00a9 || cp === 0x00ae || (cp >= 0x2190 && cp <= 0x21ff) || (cp >= 0x1f1e6 && cp <= 0x1f1ff) || cp === 0x20e3 || (cp >= 0x30 && cp <= 0x39) || cp === 0x23 || cp === 0x2a;

const hex = (cp) => 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');

/** What kind of special character is this code point (or null for a normal one). */
export function classify(cp) {
  if (N[cp]) return { name: N[cp][0], abbr: N[cp][1], cat: N[cp][2] };
  if (cp >= 0xe0000 && cp <= 0xe007f) return { name: cp === 0xe0001 ? 'LANGUAGE TAG' : cp === 0xe007f ? 'CANCEL TAG' : `TAG ${cp >= 0xe0020 && cp <= 0xe007e ? JSON.stringify(String.fromCharCode(cp - 0xe0000)) : ''}`.trim(), abbr: 'TAG', cat: 'tag' };
  if (cp >= 0xfe00 && cp <= 0xfe0f) return { name: `VARIATION SELECTOR-${cp - 0xfe00 + 1}`, abbr: `VS${cp - 0xfe00 + 1}`, cat: 'vs' };
  if (cp >= 0xe0100 && cp <= 0xe01ef) return { name: `VARIATION SELECTOR-${cp - 0xe0100 + 17}`, abbr: `VS${cp - 0xe0100 + 17}`, cat: 'vs' };
  if ((cp < 0x20 && cp !== 0x09 && cp !== 0x0a && cp !== 0x0d) || cp === 0x7f || (cp >= 0x80 && cp <= 0x9f)) return { name: `CONTROL ${hex(cp)}`, abbr: cp < 0x20 ? `^${String.fromCharCode(cp + 64)}` : 'CTRL', cat: 'control' };
  if ((cp >= 0xe000 && cp <= 0xf8ff) || (cp >= 0xf0000 && cp <= 0x10ffff)) return { name: 'PRIVATE USE CHARACTER', abbr: 'PUA', cat: 'pua' };
  return null;
}

/**
 * Scan text. Returns { chars: [{ i, cp, ch, name, abbr, cat, hex }], counts: {cat: n}, byChar: [{hex, name, cat, count}], hidden: [{kind, text}] }.
 * i is the index in the array of code points.
 */
export function scan(text) {
  const cps = [...String(text || '')];
  const chars = [];
  for (let i = 0; i < cps.length; i++) {
    const ch = cps[i];
    const cp = ch.codePointAt(0);
    let c = classify(cp);
    const prev = i > 0 ? cps[i - 1].codePointAt(0) : 0;
    const next = i + 1 < cps.length ? cps[i + 1].codePointAt(0) : 0;
    // normal emoji building blocks: a joiner between emoji, one selector after an emoji or symbol
    if (c && cp === 0x200d && isEmojiBase(prev) && (isEmojiBase(next) || next === 0x2640 || next === 0x2642)) c = null;
    if (c && (cp === 0xfe0f || cp === 0xfe0e) && isEmojiBase(prev)) c = null;
    if (c && cp === 0x200d && (prev === 0xfe0f) && isEmojiBase(next)) c = null;
    // ZWNJ / ZWJ are real parts of Persian, Arabic and Indic writing
    if (c && (cp === 0x200c || cp === 0x200d) && /[\u0600-\u06ff\u0900-\u0dff]/.test(cps[i - 1] || '') ) c = null;
    if (!c && CONFUSABLE[ch]) {
      // only flag lookalikes inside a word that also has Latin letters ("pаypal")
      let s = i, e = i;
      while (s > 0 && /\p{L}/u.test(cps[s - 1])) s--;
      while (e < cps.length - 1 && /\p{L}/u.test(cps[e + 1])) e++;
      const word = cps.slice(s, e + 1);
      if (word.some(isLatin)) c = { name: `${cp >= 0x370 && cp <= 0x3ff ? 'GREEK' : 'CYRILLIC'} "${ch}" (looks like "${CONFUSABLE[ch]}")`, abbr: ch, cat: 'lookalike' };
    }
    if (c) chars.push({ i, cp, ch, hex: hex(cp), ...c });
  }
  const counts = {};
  const by = new Map();
  for (const c of chars) {
    counts[c.cat] = (counts[c.cat] || 0) + 1;
    const k = c.cp;
    if (!by.has(k)) by.set(k, { hex: c.hex, name: c.name, abbr: c.abbr, cat: c.cat, count: 0 });
    by.get(k).count++;
  }
  return { length: cps.length, chars, counts, byChar: [...by.values()].sort((a, b) => b.count - a.count), hidden: hiddenMessages(cps) };
}

/** Decode messages hidden in tag characters or variation selectors. */
export function hiddenMessages(cps) {
  const out = [];
  // Unicode tags: U+E0020..E007E mirror ASCII
  let run = '';
  const flushTags = () => { if (run.replace(/\s/g, '').length >= 2) out.push({ kind: 'Tag characters', text: run }); run = ''; };
  for (const ch of cps) {
    const cp = ch.codePointAt(0);
    if (cp >= 0xe0020 && cp <= 0xe007e) run += String.fromCharCode(cp - 0xe0000);
    else if (cp === 0xe0001 || cp === 0xe007f) continue;
    else flushTags();
  }
  flushTags();
  // Variation selectors as bytes: VS1-16 = 0-15, VS17-256 = 16-255
  let bytes = [];
  const flushVs = () => {
    if (bytes.length >= 3) {
      try {
        const t = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
        if (/\S/.test(t)) out.push({ kind: 'Variation selectors', text: t });
      } catch { /* not text */ }
    }
    bytes = [];
  };
  for (const ch of cps) {
    const cp = ch.codePointAt(0);
    if (cp >= 0xfe00 && cp <= 0xfe0f) bytes.push(cp - 0xfe00);
    else if (cp >= 0xe0100 && cp <= 0xe01ef) bytes.push(cp - 0xe0100 + 16);
    else flushVs();
  }
  flushVs();
  return out;
}

export const DEFAULT_CLEAN = { invisible: true, space: true, line: true, bidi: true, tag: true, vs: true, control: true, lookalike: false, typo: false };

/** Clean text. opts: which categories to fix (see DEFAULT_CLEAN). Returns { text, changed }. */
export function clean(text, opts = DEFAULT_CLEAN) {
  const { chars } = scan(text);
  const flagged = new Map(chars.map((c) => [c.i, c]));
  const cps = [...String(text || '')];
  let changed = 0;
  const out = cps.map((ch, i) => {
    const c = flagged.get(i);
    if (!c || !opts[c.cat]) return ch;
    changed++;
    if (c.cat === 'space') return ' ';
    if (c.cat === 'line') return '\n';
    if (c.cat === 'lookalike') return CONFUSABLE[ch];
    if (c.cat === 'typo') return PLAIN[c.cp] ?? ch;
    if (c.cat === 'control' && c.cp === 0x0b) return '\n';
    if (c.cat === 'control' && c.cp === 0x0c) return '\n';
    return '';
  });
  return { text: out.join(''), changed };
}

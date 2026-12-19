// AI token counter: stats, estimates and cost (bytebuddydev.com/tools/ai-token-counter/).
// OpenAI counts are exact: o200k_base via js-tiktoken (the encoding GPT-4o, o-series, GPT-4.1 and GPT-5.x use).
// GPT-6: OpenAI hasn't published its tokenizer; third-party tests match o200k_base, so we label it "very close".
// Claude and Gemini have no public tokenizer, so those are estimates:
//   Claude: Opus 4.7 and later use a tokenizer that makes ~1.0–1.35× more tokens than Opus 4.6 (Anthropic),
//           OpenRouter measured +32–45%. We estimate from the exact o200k count with a range.
//   Gemini: Google's docs: "a token is about 4 characters; 100 tokens is about 60–80 English words".
import { MODELS, cost } from './ai-cost.js';

export const CHECKED = 'December 19, 2026';

// [low, mid, high] multipliers on the o200k count. 'new' = the tokenizer from Opus 4.7 on, 'old' = Opus 4.6 and earlier.
export const CLAUDE_X = { new: [1.15, 1.3, 1.5], old: [1.0, 1.1, 1.25] };
const OLD_CLAUDE = new Set(['claude-sonnet-4-6', 'claude-haiku-4-5']);

/** Characters (code points), words, lines. */
export function stats(text) {
  const s = String(text || '');
  const chars = [...s].length;
  const words = (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu) || []).length;
  const lines = s ? s.split(/\r\n|\r|\n/).length : 0;
  return { chars, words, lines };
}

/** Google's rule of thumb: about 4 characters per token. */
export const geminiTokens = (chars) => Math.ceil(chars / 4);

/** Claude estimate from the exact OpenAI (o200k) count. */
export function claudeTokens(gpt, kind = 'new') {
  const [lo, mid, hi] = CLAUDE_X[kind];
  return { lo: Math.round(gpt * lo), mid: Math.round(gpt * mid), hi: Math.round(gpt * hi) };
}

/** Tokens a given model would see, and how sure we are: 'exact' | 'close' | 'estimate'. */
export function tokensFor(m, gpt, chars) {
  if (m.p === 'openai') return { n: gpt, sure: /^gpt-6/.test(m.id) ? 'close' : 'exact' };
  if (m.p === 'anthropic') return { n: claudeTokens(gpt, OLD_CLAUDE.has(m.id) ? 'old' : 'new').mid, sure: 'estimate' };
  return { n: geminiTokens(chars), sure: 'estimate' };
}

/** Cost of this text on every current model, read as input and written as output, times `runs`. */
export function priceTable(gpt, chars, runs = 1, models = MODELS.filter((m) => m.tier !== 'older')) {
  return models.map((m) => {
    const t = tokensFor(m, gpt, chars);
    const base = { perDay: 1, cached: 0, cacheOn: false, hit: 0, ttl: 0, batch: false, days: 1 };
    const input = cost(m, { ...base, input: t.n, output: 0 }).perRequest * runs;
    const output = cost(m, { ...base, input: 0, output: t.n }).perRequest * runs;
    return { m, tokens: t.n, sure: t.sure, input, output };
  });
}

/**
 * Split text into its tokens for display. `enc` is a js-tiktoken Tiktoken.
 * Tokens that end in the middle of a multi-byte character (emoji, CJK) are merged with the next one
 * so every piece is readable. Returns [{ text, ids }].
 */
export function pieces(enc, ids, max = 3000) {
  const out = [];
  let buf = [];
  const n = Math.min(ids.length, max);
  for (let i = 0; i < n; i++) {
    buf.push(ids[i]);
    const t = enc.decode(buf);
    if (t.endsWith('\uFFFD') && buf.length < 6 && i < n - 1) continue;
    out.push({ text: t, ids: buf });
    buf = [];
  }
  return out;
}

/** Encode as plain text: special-token strings like <|endoftext|> count as normal text, as in a chat message. */
export const encode = (enc, text) => enc.encode(String(text || ''), [], []);

export const fmt = (n) => Math.round(n).toLocaleString('en-US');

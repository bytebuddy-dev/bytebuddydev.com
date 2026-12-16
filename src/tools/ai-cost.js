// AI API cost calculator: prices + math (bytebuddydev.com/tools/ai-api-cost-calculator/).
// Prices are USD per 1M tokens, standard tier, text, from each provider's official pricing page.
// Re-check them when CHECKED changes:
//   Claude  https://platform.claude.com/docs/en/about-claude/pricing
//           https://platform.claude.com/docs/en/build-with-claude/prompt-caching (minimums)
//   OpenAI  https://developers.openai.com/api/docs/pricing
//           https://developers.openai.com/api/docs/guides/prompt-caching (write rates, 1,024 minimum)
//   Gemini  https://ai.google.dev/gemini-api/docs/pricing

export const CHECKED = 'December 16, 2026';
export const CHECKED_MONTH = 'December 2026';

export const PROVIDERS = {
  anthropic: { name: 'Anthropic', short: 'Claude', url: 'https://platform.claude.com/docs/en/about-claude/pricing' },
  openai: { name: 'OpenAI', short: 'OpenAI', url: 'https://developers.openai.com/api/docs/pricing' },
  google: { name: 'Google', short: 'Gemini', url: 'https://ai.google.dev/gemini-api/docs/pricing' },
};

// in / out / read = $ per 1M tokens. write = cache-write price as a multiple of `in` for [short, long] cache lifetimes
// (1 = no extra charge). min = shortest prompt prefix that caches. long = higher prices once the prompt is over `over` tokens.
const CLAUDE_WRITE = [1.25, 2]; // 5 minutes, 1 hour
const OPENAI_WRITE = [1.25, 2.5]; // 30 minutes, 12 hours (GPT-5.6 and later)
export const MODELS = [
  { id: 'claude-fable-5-2', name: 'Claude Fable 5.2', p: 'anthropic', tier: 'top', in: 8, out: 40, read: 0.2, write: CLAUDE_WRITE, min: 512 },
  { id: 'claude-opus-5-5', name: 'Claude Opus 5.5', p: 'anthropic', tier: 'top', in: 4, out: 20, read: 0.2, write: CLAUDE_WRITE, min: 512 },
  { id: 'claude-sonnet-5-5', name: 'Claude Sonnet 5.5', p: 'anthropic', tier: 'mid', in: 2, out: 10, read: 0.1, write: CLAUDE_WRITE, min: 512 },
  { id: 'claude-haiku-5-5', name: 'Claude Haiku 5.5', p: 'anthropic', tier: 'small', in: 0.1, out: 0.5, read: 0.01, write: CLAUDE_WRITE, min: 512, long: { over: 100000, in: 0.5, out: 2.5, read: 0.05 } },
  { id: 'claude-opus-4-8', name: 'Claude Opus 4.8', p: 'anthropic', tier: 'older', in: 5, out: 25, read: 0.5, write: CLAUDE_WRITE, min: 1024 },
  { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', p: 'anthropic', tier: 'older', in: 3, out: 15, read: 0.3, write: CLAUDE_WRITE, min: 1024 },
  { id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5', p: 'anthropic', tier: 'older', in: 1, out: 5, read: 0.1, write: CLAUDE_WRITE, min: 4096 },

  { id: 'gpt-6.3-astra', name: 'GPT-6.3 Astra', p: 'openai', tier: 'top', in: 8, out: 40, read: 0.4, write: OPENAI_WRITE, min: 1024, long: { over: 272000, in: 16, out: 60, read: 0.8 } },
  { id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol', p: 'openai', tier: 'mid', in: 2, out: 10, read: 0.1, write: OPENAI_WRITE, min: 1024, long: { over: 272000, in: 4, out: 15, read: 0.2 } },
  { id: 'gpt-6.1-terra', name: 'GPT-6.1 Terra', p: 'openai', tier: 'mid', in: 1, out: 5, read: 0.05, write: OPENAI_WRITE, min: 1024, long: { over: 272000, in: 2, out: 7.5, read: 0.1 } },
  { id: 'gpt-6-luna', name: 'GPT-6 Luna', p: 'openai', tier: 'small', in: 0.1, out: 0.5, read: 0.01, write: OPENAI_WRITE, min: 1024, long: { over: 272000, in: 0.2, out: 0.75, read: 0.02 } },
  { id: 'gpt-5.5', name: 'GPT-5.5', p: 'openai', tier: 'older', in: 5, out: 30, read: 0.5, write: [1, 1], min: 1024, long: { over: 272000, in: 10, out: 45, read: 1 } },
  { id: 'gpt-5.4-mini', name: 'GPT-5.4 mini', p: 'openai', tier: 'older', in: 0.75, out: 4.5, read: 0.075, write: [1, 1], min: 1024 },
  { id: 'gpt-4o-mini', name: 'GPT-4o mini', p: 'openai', tier: 'older', in: 0.15, out: 0.6, read: 0.075, write: [1, 1], min: 1024 },

  { id: 'gemini-4-carbon', name: 'Gemini 4 Carbon', p: 'google', tier: 'top', in: 4, out: 20, read: 0.2, write: [1, 1], note: 'From January 12, 2027, cache writes on Gemini 4 models cost 1.25× input.' },
  { id: 'gemini-4-neon', name: 'Gemini 4 Neon', p: 'google', tier: 'mid', in: 3, out: 15, read: 0.15, write: [1, 1], note: 'From January 12, 2027, cache writes on Gemini 4 models cost 1.25× input.' },
  { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash', p: 'google', tier: 'small', in: 0.75, out: 3.75, read: 0.075, write: [1, 1], note: 'Doubles on January 1, 2027: $1.50 input, $7.50 output. Explicit caching also bills storage per hour.' },
  { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash-Lite', p: 'google', tier: 'small', in: 0.3, out: 2.5, read: 0.03, write: [1, 1], note: 'Explicit caching also bills storage per hour.' },
];

export const TIERS = { top: 'Most capable', mid: 'Balanced', small: 'Fast and cheap', older: 'Previous generation' };

// Ready-made workloads. cached = the part of the prompt that's the same on every request (system prompt, docs, tools).
export const PRESETS = [
  { id: 'chat', name: 'Support chatbot', perDay: 2000, input: 3000, cached: 2000, output: 400 },
  { id: 'rag', name: 'Q&A over docs', perDay: 500, input: 20000, cached: 15000, output: 600 },
  { id: 'agent', name: 'Coding agent', perDay: 300, input: 60000, cached: 50000, output: 2500 },
  { id: 'classify', name: 'Tag 10k items', perDay: 10000, input: 800, cached: 600, output: 20 },
];

export const DEFAULTS = { perDay: 2000, input: 3000, cached: 2000, output: 400, hit: 90, cacheOn: true, ttl: 0, batch: false, days: 30 };

/** Rough token count for pasted text: ~4 characters per token for English and code. */
export const estimateTokens = (text) => Math.ceil(String(text || '').length / 4);

const num = (v, d = 0) => (Number.isFinite(+v) && +v >= 0 ? +v : d);

/**
 * Cost of one workload on one model.
 * w = { perDay, input, cached, output, hit (0-100), cacheOn, ttl (0 short | 1 long), batch, days }
 * → { perRequest, perDay, perMonth, noCache: { perRequest, perMonth }, saved, cacheApplies, why, longTier, parts }
 */
export const cost = (m, w) => {
  const input = num(w.input);
  const output = num(w.output);
  const cached = Math.min(num(w.cached), input);
  const hit = Math.min(100, num(w.hit, 90)) / 100;
  const longTier = !!(m.long && input > m.long.over);
  const r = longTier ? { in: m.long.in, out: m.long.out, read: m.long.read } : { in: m.in, out: m.out, read: m.read };
  const batch = w.batch ? 0.5 : 1;
  let why = '';
  let cacheApplies = !!w.cacheOn && cached > 0;
  if (cacheApplies && m.min && cached < m.min) {
    cacheApplies = false;
    why = `under the ${m.min.toLocaleString('en-US')}-token minimum`;
  }
  const writeX = m.write[w.ttl ? 1 : 0];
  const perM = (tokens, price) => (tokens / 1e6) * price * batch;
  const plain = perM(input, r.in) + perM(output, r.out);
  let parts;
  if (cacheApplies) {
    parts = {
      fresh: perM(input - cached, r.in),
      read: perM(cached * hit, r.read),
      write: perM(cached * (1 - hit), r.in * writeX),
      out: perM(output, r.out),
    };
  } else parts = { fresh: perM(input, r.in), read: 0, write: 0, out: perM(output, r.out) };
  const perRequest = parts.fresh + parts.read + parts.write + parts.out;
  const perDay = perRequest * num(w.perDay);
  const days = num(w.days, 30) || 30;
  return {
    perRequest,
    perDay,
    perMonth: perDay * days,
    noCache: { perRequest: plain, perMonth: plain * num(w.perDay) * days },
    saved: plain * num(w.perDay) * days - perDay * days,
    cacheApplies,
    why,
    longTier,
    parts,
  };
};

/** Every model, cheapest first. */
export const compare = (w, models = MODELS) => models.map((m) => ({ m, c: cost(m, w) })).sort((a, b) => a.c.perMonth - b.c.perMonth);

/** $1,234 · $12.40 · $0.0031: enough digits to be useful at every size. */
export const money = (v) => {
  if (!Number.isFinite(v)) return '–';
  if (v === 0) return '$0';
  if (v >= 100) return '$' + Math.round(v).toLocaleString('en-US');
  if (v >= 0.1) return '$' + v.toFixed(2);
  if (v >= 0.01) return '$' + v.toFixed(3);
  return '$' + v.toPrecision(2);
};

export const tokensLabel = (n) => (n >= 1e6 ? +(n / 1e6).toFixed(2) + 'M' : n >= 1000 ? +(n / 1000).toFixed(1) + 'K' : String(Math.round(n)));

// "Which AI subscription should I buy?" picker: plan data + scoring. Pure functions, no DOM.
// US prices. Re-check every month: plans and prices change often.
export const CHECKED = 'December 19, 2026';

export const PROVIDERS = {
  chatgpt: { name: 'ChatGPT', by: 'OpenAI', url: 'https://chatgpt.com/pricing', color: '16,163,127' },
  claude: { name: 'Claude', by: 'Anthropic', url: 'https://claude.com/pricing', color: '217,119,87' },
  gemini: { name: 'Gemini', by: 'Google', url: 'https://gemini.google/subscriptions/', color: '66,133,244' },
  m365: { name: 'Microsoft 365 + Copilot', by: 'Microsoft', url: 'https://www.microsoft.com/en-us/microsoft-365/buy/compare-all-microsoft-365-products', color: '0,120,212' },
  perplexity: { name: 'Perplexity', by: 'Perplexity', url: 'https://www.perplexity.ai/pro', color: '32,128,141' },
  copilot: { name: 'GitHub Copilot', by: 'GitHub', url: 'https://github.com/features/copilot/plans', color: '130,80,223' },
};

// What people use AI for. Keys are used in the URL, so keep them short and stable.
export const USES = {
  write: { label: 'Writing & everyday questions', emoji: '✍️' },
  study: { label: 'Studying & learning', emoji: '🎓' },
  code: { label: 'Coding', emoji: '💻' },
  research: { label: 'Research with sources', emoji: '🔎' },
  media: { label: 'Images & video', emoji: '🎨' },
  office: { label: 'Email, docs & spreadsheets', emoji: '📊' },
};

export const BUDGETS = { 0: 'Free only', 10: 'Up to $10', 20: 'Up to $20', 100: 'Up to $100', 999: 'Whatever it takes' };
export const HOW_MUCH = { light: 'A few times a week', daily: 'Every day', heavy: 'All day, for work' };
export const ECOS = { none: 'No preference', google: 'Gmail / Google Docs / Android', microsoft: 'Word / Excel / Outlook' };

// s = strength per use, 0–4 (our judgement from what each plan includes).
// usage = rough allowance: 1 free limits, 2 normal paid, 4 ≈ 5× that, 6 ≈ 10–20×.
// storage in GB (cloud storage bundled with the plan). family = can share with a household.
export const PLANS = [
  { id: 'chatgpt-free', p: 'chatgpt', name: 'ChatGPT Free', price: 0, usage: 1,
    s: { write: 2.5, study: 2, code: 1, research: 1, media: 1, office: 0 },
    has: ['Unlimited everyday chats with the main model (fair-use limits)', 'A few images, deep research runs and Codex tasks', 'Chats may be used for training unless you opt out'],
    cons: ['Tight limits on images, research and the best reasoning model'] },
  { id: 'chatgpt-go', p: 'chatgpt', name: 'ChatGPT Go', price: 8, usage: 1.5,
    s: { write: 3, study: 2.5, code: 1, research: 1, media: 2, office: 0 },
    has: ['More messages, uploads and images than Free', 'Longer memory and more voice chat'],
    cons: ['This plan may show ads', 'No advanced reasoning model or full deep research'] },
  { id: 'chatgpt-plus', p: 'chatgpt', name: 'ChatGPT Plus', price: 20, usage: 2,
    s: { write: 3.5, study: 3.5, code: 3, research: 3, media: 3, office: 1 },
    has: ['Advanced reasoning models', 'Expanded deep research', 'Codex coding agent on desktop, web and phone', 'Image creation and voice with live video'],
    cons: ['Usage limits still apply on the top models', 'Monthly only, no yearly discount'] },
  { id: 'chatgpt-pro', p: 'chatgpt', name: 'ChatGPT Pro', price: 100, priceNote: 'from $100 (3 tiers: $100, $200, $500)', usage: 4,
    s: { write: 3.5, study: 3.5, code: 3.5, research: 3.5, media: 3.5, office: 1 },
    has: ['Much more weekly usage than Plus', 'OpenAI\'s most capable Pro model', 'Maximum deep research', 'API credits on the $500 tier'],
    cons: ['Overkill unless you hit Plus limits every week'] },

  { id: 'claude-free', p: 'claude', name: 'Claude Free', price: 0, usage: 1,
    s: { write: 2, study: 2, code: 1, research: 1, media: 0, office: 0 },
    has: ['Sonnet and Haiku models', 'Web search, file creation and Artifacts'],
    cons: ['Limited usage every 5 hours', 'No Claude Code, no Research, no Opus', 'Does not make images or video'] },
  { id: 'claude-pro', p: 'claude', name: 'Claude Pro', price: 20, yearly: 200, usage: 2,
    s: { write: 4, study: 3.5, code: 4, research: 2.5, media: 0, office: 1.5 },
    has: ['Opus, Sonnet and Haiku models', 'Claude Code for coding in your terminal and editor', 'Research mode', 'Claude in Chrome and in Microsoft 365'],
    cons: ['Usage resets every 5 hours and weekly; heavy coding hits the limit', 'Does not make images or video'] },
  { id: 'claude-max', p: 'claude', name: 'Claude Max', price: 100, usage: 4,
    s: { write: 4, study: 3.5, code: 4, research: 2.5, media: 0, office: 1.5 },
    has: ['5× Pro usage', 'Fable model included (up to half your weekly limit)', '$100 a month in API credits', 'Priority access when busy'],
    cons: ['Monthly only', 'Does not make images or video'] },
  { id: 'claude-ultra', p: 'claude', name: 'Claude Ultra', price: 200, usage: 6,
    s: { write: 4, study: 3.5, code: 4, research: 2.5, media: 0, office: 1.5 },
    has: ['10× Pro usage each week', 'No 5-hour limit (verified accounts)', '$200 a month in API credits'],
    cons: ['Only worth it if you code with AI all day'] },

  { id: 'gemini-free', p: 'gemini', name: 'Gemini Free', price: 0, usage: 1, storage: 15,
    s: { write: 2, study: 2.5, code: 1, research: 2, media: 2, office: 0.5 },
    has: ['Image creation and editing', 'Deep Research and Gemini Live', '15 GB Google storage'],
    cons: ['Lower limits on the best models'] },
  { id: 'google-ai-plus', p: 'gemini', name: 'Google AI Plus', price: 4.99, usage: 1.5, storage: 400,
    s: { write: 2.5, study: 2.5, code: 1, research: 2, media: 2.5, office: 2 },
    has: ['2× the free Gemini limits', 'Gemini in Gmail', '400 GB storage', 'More Flow (video) and Notebook access'],
    cons: ['Not the top Gemini model'] },
  { id: 'google-ai-pro', p: 'gemini', name: 'Google AI Pro', price: 19.99, yearly: 199.99, usage: 2, storage: 5000, family: true,
    s: { write: 3, study: 3.5, code: 2.5, research: 3, media: 3.5, office: 3.5 },
    has: ['4× the free limits and Google\'s advanced model', 'Video and image tools (1,000 Flow credits)', 'Gemini in Gmail, Docs and Sheets', '5 TB storage, AI shared with your Google family'],
    cons: ['Best if you already live in Google apps'] },
  { id: 'google-ai-ultra', p: 'gemini', name: 'Google AI Ultra', price: 99.99, priceNote: '$99.99 (5× Pro) or $199.99 (20× Pro)', usage: 4, storage: 20000, family: true,
    s: { write: 3, study: 3.5, code: 3, research: 3.5, media: 4, office: 3 },
    has: ['5× or 20× Pro limits', 'Google\'s most capable models and Ultra-only tools', 'From 20 TB storage', 'YouTube Premium Family'],
    cons: ['Expensive; aimed at creators and power users'] },

  { id: 'm365-personal', p: 'm365', name: 'Microsoft 365 Personal', price: 9.99, yearly: 99.99, usage: 1.5, storage: 1000,
    s: { write: 2.5, study: 2, code: 0.5, research: 1, media: 1.5, office: 3.5 },
    has: ['Word, Excel, PowerPoint and Outlook with Copilot', 'More Copilot chat and images than free', '1 TB OneDrive'],
    cons: ['Lighter AI limits than the $20 plans'] },
  { id: 'm365-premium', p: 'm365', name: 'Microsoft 365 Premium', price: 19.99, yearly: 199.99, usage: 2, storage: 2000, family: true,
    s: { write: 3, study: 3, code: 1, research: 2.5, media: 2, office: 4 },
    has: ['Everything in Family (Office apps for up to 6 people)', 'Extensive Copilot usage in Office', 'Research and analysis agents', '2 TB storage'],
    cons: ['AI is strongest inside Office; weaker for coding'] },

  { id: 'perplexity-free', p: 'perplexity', name: 'Perplexity Free', price: 0, usage: 1,
    s: { write: 1.5, study: 2, code: 0.5, research: 2.5, media: 0, office: 0 },
    has: ['Answers with sources for every claim'],
    cons: ['Few Pro searches per day'] },
  { id: 'perplexity-pro', p: 'perplexity', name: 'Perplexity Pro', price: 20, yearly: 200, usage: 2,
    s: { write: 2.5, study: 3, code: 1, research: 4, media: 1, office: 0.5 },
    has: ['Many more Pro searches with cited sources', 'Pick models from several AI companies', 'Deep research reports'],
    cons: ['Best for finding facts; weaker for long writing or coding'] },
  { id: 'perplexity-max', p: 'perplexity', name: 'Perplexity Max', price: 200, yearly: 2000, usage: 6,
    s: { write: 2.5, study: 3, code: 1, research: 4, media: 1, office: 0.5 },
    has: ['Highest limits and early features'],
    cons: ['Very few people need this'] },

  { id: 'copilot-free', p: 'copilot', name: 'GitHub Copilot Free', price: 0, usage: 1, codeOnly: true,
    s: { write: 0, study: 0.5, code: 2.5, research: 0, media: 0, office: 0 },
    has: ['2,000 code completions a month in your editor', 'Limited chat and agent mode'],
    cons: ['Only for coding'] },
  { id: 'copilot-pro', p: 'copilot', name: 'GitHub Copilot Pro', price: 10, usage: 2, codeOnly: true,
    s: { write: 0, study: 0.5, code: 3.5, research: 0, media: 0, office: 0 },
    has: ['Unlimited completions in VS Code, JetBrains and more', 'Cloud agent and code review', 'Choose between several AI models'],
    cons: ['Only for coding'] },
  { id: 'copilot-pro-plus', p: 'copilot', name: 'GitHub Copilot Pro+', price: 39, usage: 4, codeOnly: true,
    s: { write: 0, study: 0.5, code: 4, research: 0, media: 0, office: 0 },
    has: ['Premium models including Opus', '4× or more the usage of Pro', 'Hand tasks to Claude and Codex agents'],
    cons: ['Only for coding'] },
];

const NEED = { light: 1, daily: 2, heavy: 4 };
const ECO_OF = { google: 'gemini', microsoft: 'm365' };

// a = { uses: ['write', ...], budget: 20, how: 'daily', eco: 'none', storage: false, family: false }
export function scorePlan(plan, a) {
  const uses = a.uses?.length ? a.uses : ['write'];
  if (plan.price > a.budget) return null;
  let fit = 0;
  for (const u of uses) fit += plan.s[u] ?? 0;
  fit = (fit / uses.length) * 3; // average strength, so picking more uses doesn't inflate scores
  // a coding-only tool is a poor pick if coding is only part of what you want
  if (plan.codeOnly && !(uses.length === 1 && uses[0] === 'code')) fit *= 0.35;
  let score = fit;
  const need = NEED[a.how] ?? 2;
  if (plan.usage < need) score -= (need - plan.usage) * 1.6;
  if (plan.usage > need) score -= (plan.usage - need) * 1.1; // paying for usage you won't touch
  score -= plan.price / ({ light: 15, daily: 25, heavy: 50 }[a.how] ?? 25); // heavy users care less about price
  const versatile = Object.values(plan.s).reduce((x, y) => x + y, 0);
  score += versatile * 0.05;
  if (ECO_OF[a.eco] === plan.p) score += 3;
  if (a.storage) score += plan.storage >= 1000 ? 2 : plan.storage >= 400 ? 1 : 0;
  if (a.family) score += plan.family ? 2.5 : 0;
  return Math.round(score * 100) / 100;
}

export function rank(a) {
  return PLANS.map((plan) => ({ plan, score: scorePlan(plan, a) }))
    .filter((r) => r.score !== null)
    .sort((x, y) => y.score - x.score || x.plan.price - y.plan.price);
}

// Plain reasons for a pick, tied to the answers.
export function reasons(plan, a) {
  const out = [];
  const uses = a.uses?.length ? a.uses : ['write'];
  const strong = uses.filter((u) => (plan.s[u] ?? 0) >= 3).map((u) => USES[u].label.toLowerCase());
  const weak = uses.filter((u) => (plan.s[u] ?? 0) < 1.5).map((u) => USES[u].label.toLowerCase());
  if (strong.length) out.push(`Strong for ${list(strong)}.`);
  if (plan.price === 0) out.push('Costs nothing, so try it before paying for anything.');
  if (ECO_OF[a.eco] === plan.p) out.push(plan.p === 'gemini' ? 'Works inside Gmail, Docs and Android, which you already use.' : 'Works inside Word, Excel and Outlook, which you already use.');
  if (a.family && plan.family) out.push('Can be shared with your household.');
  if (a.storage && plan.storage >= 400) out.push(`Includes ${plan.storage >= 1000 ? plan.storage / 1000 + ' TB' : plan.storage + ' GB'} of cloud storage.`);
  const need = NEED[a.how] ?? 2;
  if (plan.usage >= need && plan.price > 0 && plan.usage <= need + 0.5) out.push('Its limits match how much you said you\'ll use it.');
  if (weak.length) out.push(`Weaker for ${list(weak)}.`);
  return out;
}

export function yearlyCost(plan) {
  return plan.yearly ?? Math.round(plan.price * 12 * 100) / 100;
}

export const money = (n) => (n === 0 ? 'Free' : `$${Number.isInteger(n) ? n : n.toFixed(2)}`);

function list(xs) {
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

export const DEFAULT_ANSWERS = { uses: ['write'], budget: 20, how: 'daily', eco: 'none', storage: false, family: false };

// answers <-> URL query (so a result can be shared)
export function toQuery(a) {
  const q = new URLSearchParams({ use: a.uses.join(','), budget: String(a.budget), how: a.how, eco: a.eco });
  if (a.storage) q.set('storage', '1');
  if (a.family) q.set('family', '1');
  return q.toString();
}
export function fromQuery(s) {
  const q = new URLSearchParams(s);
  const a = { ...DEFAULT_ANSWERS };
  const uses = (q.get('use') || '').split(',').filter((u) => USES[u]);
  if (uses.length) a.uses = uses;
  if (q.get('budget') in BUDGETS) a.budget = Number(q.get('budget'));
  if (HOW_MUCH[q.get('how')]) a.how = q.get('how');
  if (ECOS[q.get('eco')]) a.eco = q.get('eco');
  a.storage = q.get('storage') === '1';
  a.family = q.get('family') === '1';
  return a;
}

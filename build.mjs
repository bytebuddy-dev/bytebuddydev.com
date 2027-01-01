// npm run build → docs/ (GitHub Pages: Settings → Pages → Deploy from branch → main /docs).
// Every page is plain HTML (fast, fully crawlable); the 3D Bugsy is an extra layer loaded after the page.
import { JS_MORE, JS_FAQ } from './content/cities/javascript.mjs';
import { FIX_MORE, FIX_FAQ } from './content/cities/hotfix.mjs';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { build } from 'esbuild';
import { marked } from 'marked';
import hljs from 'highlight.js/lib/core';
import hlJson from 'highlight.js/lib/languages/json';
import hlBash from 'highlight.js/lib/languages/bash';
import hlMd from 'highlight.js/lib/languages/markdown';
import hlPs from 'highlight.js/lib/languages/powershell';
import hlYaml from 'highlight.js/lib/languages/yaml';
import hlToml from 'highlight.js/lib/languages/ini';
import hlJs from 'highlight.js/lib/languages/javascript';
import hlPy from 'highlight.js/lib/languages/python';
import { COURSE } from './content/course/ai.mjs';
import * as L_TOKENS from './content/course/tokens.mjs';
import * as L_WHAT from './content/course/what-is-ai.mjs';
import * as L_LEARN from './content/course/how-ai-learns.mjs';
import * as L_WRITES from './content/course/how-chatgpt-writes.mjs';
import * as L_MAKEUP from './content/course/why-ai-makes-things-up.mjs';
const COURSE_LESSONS = { 'what-is-ai': L_WHAT, 'how-ai-learns': L_LEARN, 'what-are-tokens': L_TOKENS, 'how-chatgpt-writes': L_WRITES, 'why-ai-makes-things-up': L_MAKEUP };
import { SERVERS as MCP_SERVERS, CHECKED as MCP_CHECKED } from './src/tools/mcp-servers.js';
import { CHECKED as HOOKS_CHECKED } from './src/tools/hooks-recipes.js';
import { RULES as SECRET_RULES } from './src/tools/secret-rules.js';
import { CHECKED as RULES_CHECKED } from './src/tools/rules-convert.js';
import { CHECKED as LLMS_CHECKED, emit as llmsEmit, check as llmsCheck } from './src/tools/llms-txt.js';
import { CHECKED as SL_CHECKED } from './src/tools/statusline-gen.js';
import { CHECKED as AI_CHECKED } from './src/tools/ai-image-meta.js';
import { CHECKED as QR_CHECKED } from './src/tools/link-check.js';
import { CHECKED as HC_CHECKED } from './src/tools/hidden-chars.js';
import { CHECKED as AP_CHECKED, PLANS as AP_PLANS, PROVIDERS as AP_PROVIDERS, USES as AP_USES, BUDGETS as AP_BUDGETS, HOW_MUCH as AP_HOW, ECOS as AP_ECOS, DEFAULT_ANSWERS as AP_DEFAULT, rank as apRank, money as apMoney } from './src/tools/ai-plans.js';
import { Tiktoken } from 'js-tiktoken/lite';
import { yearHtml as calYearHtml, yearFacts as calFacts, weekTable as calWeeks, holidays as calHolidays, holidayRows as calHolRows, COUNTRIES as CAL_COUNTRIES, easter as calEaster, addDays as calAddDays } from './src/tools/calendar.js';
import O200K from 'js-tiktoken/ranks/o200k_base';
import CL100K from 'js-tiktoken/ranks/cl100k_base';
import { MODELS as COST_MODELS, PROVIDERS as COST_PROVIDERS, TIERS as COST_TIERS, PRESETS as COST_PRESETS, DEFAULTS as COST_DEFAULTS, CHECKED as COST_CHECKED, CHECKED_MONTH as COST_CHECKED_MONTH } from './src/tools/ai-cost.js';
const SERVER_COUNT = MCP_SERVERS.length;

const ORIGIN = 'https://bytebuddydev.com';
// AI Bugsy: the deployed Worker's /chat URL (public; the Groq key is a Worker secret). BUGSY_AI_URL=http://localhost:8787/chat to test locally.
const AI_URL = process.env.BUGSY_AI_URL ?? 'https://bugsy-ai.bugsy-ai.workers.dev/chat'; // BUGSY_AI_URL= (empty) for scripted Bugsy only
// Visit counter + private stats (same Worker, see worker/src/stats.js). STATS_URL= (empty) turns counting off.
const STATS_URL = process.env.STATS_URL ?? 'https://bugsy-ai.bugsy-ai.workers.dev';
// The AI course is live. Lessons without a slug in content/course/ai.mjs show as "coming soon". COURSE=1 node build.mjs writes preview/ instead of docs/.
const COURSE_LIVE = true;
const OUT = process.env.COURSE ? 'preview' : 'docs';
const TODAY = new Date().toISOString().slice(0, 10);
const SOCIAL = {
  youtube: 'https://www.youtube.com/@bytebuddydev',
  instagram: 'https://www.instagram.com/bytebuddydev/',
  tiktok: 'https://www.tiktok.com/@bytebuddydev',
  github: 'https://github.com/bytebuddy-dev',
};
const read = (f) => fs.readFileSync(f, 'utf8');
const json = (f) => JSON.parse(read(f));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Tiny inline markdown: `code`, **bold**, [text](url). */
const md = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${u}"${u.startsWith('http') ? ' rel="noopener"' : ''}>${t}</a>`);

const SEARCH_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
const ICONS = {
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4.5" width="22" height="15" rx="4.5" fill="#ff0033"/><path d="M10 8.6v6.8l5.8-3.4z" fill="#fff"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#feda75"/><stop offset=".35" stop-color="#fa7e1e"/><stop offset=".6" stop-color="#d62976"/><stop offset="1" stop-color="#4f5bd5"/></linearGradient></defs><rect x="1" y="1" width="22" height="22" rx="6.5" fill="url(#ig)"/><rect x="5.5" y="5.5" width="13" height="13" rx="4" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6" fill="#000"/><path d="M13.6 5h2.3c.2 1.6 1.4 2.9 3 3.1v2.4a5.6 5.6 0 0 1-3-1v5.2a4.3 4.3 0 1 1-4.3-4.3l.6.05v2.5a1.9 1.9 0 1 0 1.4 1.8z" fill="#fff"/></svg>',
  github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z"/></svg>',
};
const PLAY = '<svg viewBox="0 0 68 48" aria-hidden="true"><path d="M66.5 7.7a8.6 8.6 0 0 0-6-6C55.2.3 34 .3 34 .3s-21.2 0-26.5 1.4a8.6 8.6 0 0 0-6 6C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.6 8.6 0 0 0 6 6C12.8 47.7 34 47.7 34 47.7s21.2 0 26.5-1.4a8.6 8.6 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3z" fill="#ff0033"/><path d="M27 34.3 44.6 24 27 13.7z" fill="#fff"/></svg>';
const socials = () =>
  `<div class="follow">${[
    ['youtube', 'YouTube'],
    ['instagram', 'Instagram'],
    ['tiktok', 'TikTok'],
    ['github', 'GitHub'],
  ]
    .map(([k, label]) => `<a class="social" href="${SOCIAL[k]}" rel="noopener me">${ICONS[k]} ${label}</a>`)
    .join('')}</div>`;

const ORG = {
  '@type': 'Organization',
  '@id': `${ORIGIN}/#org`,
  name: 'Byte Buddy',
  alternateName: ['Byte Buddy Dev', 'bytebuddydev'],
  description: 'Byte Buddy (Byte Buddy Dev) makes free AI coding tools, guides and short videos for developers.',
  url: `${ORIGIN}/`,
  logo: `${ORIGIN}/img/icon-192.png`,
  sameAs: [...Object.values(SOCIAL), 'https://www.pinterest.com/bytebuddydev/', 'https://bytebuddydev.itch.io/'],
};

const NAV = [
  ['/', 'Home', 'hide-sm'],
  ['/tools/', 'Tools', ''],
  ['/skills/', 'Skills', 'hide-xs'],
  ['/repos/', 'Repos', 'hide-sm'],
  ['/blog/', 'Blog', ''],
  ['/ai-course/', 'AI course', 'hide-sm'],
  ['/ai-city/', 'AI game', 'hide-sm'],
  ['/gta/', 'Built with AI', 'hide-sm'],
  ['/about/', 'About', 'hide-xs'],
];

// Content Security Policy: the browser only runs our own scripts and only talks to the services listed here,
// so even a bug that let someone inject HTML couldn't load or send anything elsewhere. The one inline script
// (theme before first paint) is allowed by its hash. GitHub Pages can't send headers, so this is a <meta> tag.
const THEME_JS = "try{var t=localStorage.getItem('bb-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'sha256-${createHash('sha256').update(THEME_JS).digest('base64')}'`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  `connect-src 'self'${[...new Set([AI_URL, STATS_URL].filter(Boolean).map((u) => new URL(u).origin))].map((o) => ' ' + o).join('')}`,
  "frame-src 'self' https://www.youtube-nocookie.com", // 'self': the Neon Bay game on /gta/
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ') + ';'; // trailing ; so anything appended later (some antivirus tools do) stays a separate rule

/** Full HTML page. `scripts` = extra page scripts in /assets (e.g. a tool). */
const layout = ({ url, title, description, image = '/img/og.jpg', body, schema = [], type = 'website', scripts = [], styles = [] }) => `<!doctype html>
<html lang="en"${AI_URL ? ` data-ai-url="${esc(AI_URL)}"` : ''}${STATS_URL ? ` data-stats-url="${esc(STATS_URL)}/hit"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${ORIGIN}${url}">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="p:domain_verify" content="25bb2091bf2facfd64b23a6576c7ccfa">
<meta name="color-scheme" content="dark light">
<meta name="theme-color" content="#0b0814" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#faf8f4" media="(prefers-color-scheme: light)">
<script>${THEME_JS}</script>
<meta property="og:site_name" content="Byte Buddy">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${ORIGIN}${url}">
<meta property="og:image" content="${ORIGIN}${image}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/favicon-48.png" sizes="48x48" type="image/png">
<link rel="apple-touch-icon" href="/img/icon-192.png">
<link rel="alternate" type="application/rss+xml" title="Byte Buddy Blog" href="/blog/rss.xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&display=swap">
<link rel="stylesheet" href="/assets/site.css?v=${STAMP}">
${styles.map((f) => `<link rel="stylesheet" href="/assets/${f}?v=${STAMP}">\n`).join('')}${schema.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': schema })}</script>` : ''}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="wrap">
<a class="brand" href="/"><img src="/img/icon-192.png" alt="" width="36" height="36">Byte<span>Buddy</span></a>
<nav class="nav" aria-label="Main">${NAV.map(([h, l, c]) => `<a href="${h}"${c ? ` class="${c}"` : ''}${h === url ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
<button class="search-btn" type="button" aria-label="Search the site" aria-keyshortcuts="Control+K"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span>Search</span><kbd>Ctrl K</kbd></button>
<button class="theme-btn" type="button" aria-label="Switch colour theme"><svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg></button>
</div></header>
<main id="main">
${body}
</main>
<footer class="site-footer"><div class="wrap">
<div class="foot-grid">
<div class="foot-brand"><a class="brand" href="/"><img src="/img/icon-192.png" alt="" width="34" height="34" loading="lazy">Byte<span>Buddy</span></a><p>Practical tech for developers, hosted by a bug. Free tools and guides, checked against the official docs.</p></div>
<div><p class="foot-h">New free tools</p><nav aria-label="Tools">${toolsSorted.slice(0, 6).map((t) => `<a href="${t.url}">${esc(t.short)}</a>`).join('')}<a href="/tools/" class="foot-all">All ${TOOLS.length} tools →</a></nav></div>
<div><p class="foot-h">Guides</p><nav aria-label="Guides"><a href="/ai-course/">Free AI course</a><a href="/blog/">Blog</a><a href="/fix/">Error fixes</a><a href="/skills/">Claude Skills repos</a><a href="/repos/">30 GitHub repos</a><a href="/ai-city/">AI City: learn AI in a game</a><a href="/javascript-city/">JavaScript City: learn to code</a><a href="/hotfix/">Hotfix: the debugging game</a><a href="/gta/">Build a GTA-style game with Claude</a></nav></div>
<div><p class="foot-h">Byte Buddy</p><nav aria-label="Byte Buddy"><a href="/about/">About</a><a href="/contact/">Contact</a><a href="/privacy/">Privacy</a><a href="${SOCIAL.youtube}" rel="noopener">YouTube</a><a href="${SOCIAL.github}" rel="noopener">GitHub</a></nav></div>
</div>
<div class="foot-base"><span>© ${new Date().getFullYear()} Byte Buddy</span><span>Free, no sign-up. Nothing you type in our tools leaves your browser.</span></div>
</div></footer>
<dialog id="palette" aria-label="Search the site"><form method="dialog"><div class="pal-in">${SEARCH_ICON}<label class="sr" for="pal-q">Search</label><input id="pal-q" type="search" autocomplete="off" spellcheck="false" placeholder="Search tools, guides, repos…" role="combobox" aria-expanded="true" aria-controls="pal-list"><kbd>Esc</kbd></div><ul id="pal-list" role="listbox"></ul><p class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span></p></form></dialog>
<canvas id="bugsy-canvas" aria-hidden="true"></canvas>
<div id="bugsy-bubble" role="status" aria-live="polite"></div>
<button id="chat-launch" type="button" aria-label="Chat with Bugsy" aria-expanded="false" aria-controls="chat"><span class="chat-tip">Chat with me!</span></button>
<section id="chat" aria-label="Chat with Bugsy" hidden>
  <header><img src="/img/icon-192.png" alt="" width="34" height="34"><div><strong>Bugsy</strong><small>Replies instantly · I'm a bot</small></div><button class="chat-close" type="button" aria-label="Close chat">✕</button></header>
  <div class="chat-log" aria-live="polite"></div>
  <div class="chat-chips"></div>
  <form><label class="sr" for="chat-input">Message</label><input id="chat-input" autocomplete="off" maxlength="500" placeholder="Ask Bugsy or leave a message…"><button type="submit" aria-label="Send">➤</button></form>
</section>
<script type="module" src="/assets/site.js?v=${STAMP}"></script>
<script type="module" src="/assets/chat.js?v=${STAMP}"></script>
${scripts.map((s) => `<script type="module" src="/assets/${s}?v=${STAMP}"></script>`).join('\n')}
</body>
</html>
`;

const crumbs = (items) =>
  `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([u, l], i) => (i < items.length - 1 ? `<a href="${u}">${esc(l)}</a> / ` : esc(l))).join('')}</nav>`;
const crumbSchema = (items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([u, l], i) => ({ '@type': 'ListItem', position: i + 1, name: l, item: `${ORIGIN}${u}` })),
});
const ytBox = (id, title, thumb) =>
  `<div class="yt" data-id="${id}" data-title="${esc(title)}"><img src="${thumb}" alt="${esc(title)}" width="1280" height="720" loading="lazy"><button type="button" aria-label="Play: ${esc(title)}">${PLAY}</button></div>`;

// ---------------- content ----------------
const skills = json('content/skills.json');
// owner-repo: repo names alone clash (anthropics/skills, remotion-dev/skills)
const skillId = (s) => s.repo.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const repoParts = json('content/repos.json');
const GTA = {
  id: 'hEl5TOqYgd0',
  title: 'I Built a GTA 6 Style Portfolio with Claude Code',
  uploaded: '2026-11-21T12:16:25-08:00',
  seconds: 462,
  demo: 'https://bytebuddy-dev.github.io/gta6-style-portfolio/',
  code: 'https://github.com/bytebuddy-dev/gta6-style-portfolio',
};

// Each tool: a page with the tool, then a real written guide (what Google ranks, what AdSense counts).
const TOOLS = [
  {
    url: '/tools/skill-md-generator/',
    name: 'SKILL.md generator & validator',
    short: 'SKILL.md generator',
    blurb: 'Make a Claude / Agent Skill in a minute, or paste one to check it against the official rules.',
    art: ['SKILL.md', 'Generator + validator'],
  },
  {
    url: '/tools/agents-md-generator/',
    name: 'AGENTS.md & CLAUDE.md generator',
    short: 'AGENTS.md generator',
    blurb: 'Pick your stack, tick your rules, get an AGENTS.md and CLAUDE.md. Plus a checker for leaked secrets and vague rules.',
    art: ['AGENTS.md', 'Generator + checker'],
  },
  {
    url: '/tools/mcp-config-generator/',
    name: 'MCP config generator & converter',
    short: 'MCP config generator',
    blurb: 'The exact MCP config for Claude Code, Cursor, VS Code, Codex and 6 more apps, or convert one app\'s config to another.',
    art: ['mcp.json', 'Generator + converter'],
  },
  {
    url: '/tools/claude-code-hooks-generator/',
    name: 'Claude Code hooks generator & checker',
    short: 'Claude Code hooks generator',
    blurb: 'Notifications, auto-format, blocked dangerous commands, tests before Claude finishes: pick them, copy one settings.json. macOS, Linux and Windows.',
    art: ['hooks', 'Generator + checker'],
  },
  {
    url: '/tools/secret-leak-checker/',
    name: 'Secret leak checker',
    short: 'Secret leak checker',
    blurb: 'Paste code or a .env, or scan a whole folder: see which API keys and passwords would end up on GitHub, and where to revoke them. Nothing leaves your browser.',
    art: ['.env', 'Leak checker'],
  },
  {
    url: '/tools/cursor-rules-converter/',
    name: 'Cursor rules ↔ CLAUDE.md converter',
    short: 'Rules converter',
    blurb: 'Move your AI rules between Cursor, Claude Code, AGENTS.md, Copilot and Windsurf. Drop the folder, pick a tool, download the files. Globs and rule types come along.',
    art: ['.mdc → .md', 'Rules converter'],
  },
  {
    url: '/tools/llms-txt-generator/',
    name: 'llms.txt generator & checker',
    short: 'llms.txt generator',
    blurb: 'Paste your sitemap or drop your site folder: get an llms.txt sorted into sections, so AI agents find your important pages. Or check one against the spec.',
    art: ['llms.txt', 'Generator + checker'],
  },
  {
    url: '/tools/ai-api-cost-calculator/',
    name: 'AI API cost calculator',
    short: 'AI cost calculator',
    blurb: 'What your Claude, OpenAI or Gemini app costs per month, with prompt caching and batch discounts worked in. Compare the same workload on every model.',
    art: ['$ / month', 'Cost calculator'],
  },
  {
    url: '/tools/claude-code-statusline-generator/',
    name: 'Claude Code statusline generator',
    short: 'Statusline generator',
    blurb: 'Design the line under your Claude Code prompt: model, context bar, cost, git branch, usage limits. See it live, copy a tested script for Bash, Node, Python or PowerShell.',
    art: ['▓▓▓░░ 55%', 'Statusline generator'],
  },
  {
    url: '/tools/ai-image-checker/',
    name: 'AI image checker',
    short: 'AI image checker',
    blurb: 'Was this image made by AI? Drop it in to read the labels ChatGPT, Gemini, Firefly, Midjourney and Stable Diffusion leave inside the file. Nothing is uploaded.',
    art: ['🤖 or 📷?', 'AI image checker'],
  },
  {
    url: '/tools/qr-code-scam-checker/',
    name: 'QR code scam checker',
    short: 'QR scam checker',
    blurb: 'Scan a QR code or paste a link or text message. See where it really goes and what it would do, with plain warnings for scam tricks. Nothing is opened.',
    art: ['🔳 → ?', 'QR scam checker'],
  },
  {
    url: '/tools/invisible-character-detector/',
    name: 'Invisible character detector',
    short: 'Hidden character finder',
    blurb: 'Paste text to see zero-width spaces, odd spaces from ChatGPT, hidden messages and direction tricks, highlighted. Copy a clean version in one click.',
    art: ['ZWSP · NBSP', 'Hidden characters'],
  },
  {
    url: '/tools/which-ai-subscription/',
    name: 'Which AI subscription should I buy?',
    short: 'AI subscription picker',
    blurb: 'ChatGPT, Claude, Gemini, Copilot or Perplexity? Answer 4 quick questions and get the plan that fits what you do and what you want to pay, with current prices.',
    art: ['$0 · $20 · $200', 'AI plan picker'],
  },
  {
    url: '/tools/screenshot-beautifier/',
    name: 'Screenshot beautifier',
    short: 'Screenshot beautifier',
    blurb: 'Turn any screenshot into a clean image with a gradient background, rounded corners, shadow and a Mac or browser frame. Sized for X, Instagram and YouTube.',
    art: ['🖼️ → ✨', 'Screenshot beautifier'],
  },
  {
    url: '/tools/ai-token-counter/',
    name: 'AI token counter',
    short: 'Token counter',
    blurb: 'Paste text or drop a file to count tokens: exact for GPT models, estimates for Claude and Gemini, and what it costs on each model. See every token.',
    art: ['1,234 tokens', 'Token counter'],
  },
  {
    url: '/tools/whatsapp-chat-analyzer/',
    name: 'WhatsApp chat analyzer',
    short: 'WhatsApp chat analyzer',
    blurb: 'Open an exported chat to see who texts more, who replies faster, your busiest hours, top emoji and fun awards, with a card to share. Your chat is never uploaded.',
    art: ['💬 Who texts more?', 'Chat analyzer'],
  },
  {
    url: '/tools/whatsapp-wrapped/',
    name: 'WhatsApp Wrapped 2026',
    short: 'WhatsApp Wrapped',
    blurb: 'Your year in one chat: who texted more in 2026, your biggest day, longest streak, top emoji and awards, on a card to share. Your chat is never uploaded.',
    art: ['🎁 Your 2026, wrapped', 'WhatsApp Wrapped'],
  },
  {
    url: '/tools/netflix-wrapped/',
    name: 'Netflix Wrapped 2026',
    short: 'Netflix Wrapped',
    blurb: 'Your year on Netflix: top shows, biggest binge, hours watched and your viewer type, on a card to share. Your watch history is never uploaded.',
    art: ['🍿 The Binger', 'Netflix Wrapped'],
  },
  {
    url: '/tools/youtube-wrapped/',
    name: 'YouTube Wrapped 2026',
    short: 'YouTube Wrapped',
    blurb: 'Your year on YouTube from your watch history: top channels, videos on repeat, your biggest day and viewer type, on a card to share. Never uploaded.',
    art: ['▶️ The Superfan', 'YouTube Wrapped'],
  },
  {
    url: '/tools/2027-calendar/',
    name: '2027 calendar with week numbers',
    short: '2027 calendar',
    blurb: 'The whole of 2027 on one page with ISO week numbers and public holidays for your country. Print it or add it to Google Calendar or Outlook.',
    art: ['📅 Week 1: Jan 4', '2027 calendar'],
  },
  {
    url: '/tools/qr-code-generator/',
    name: 'QR code generator',
    short: 'QR code generator',
    blurb: 'Free QR codes for links, Wi-Fi, WhatsApp, contacts, email, phone and text. Static codes that never expire, no sign-up, no tracking, tested before you download.',
    art: ['🔳 Never expires', 'QR generator'],
  },
];
const toolCard = (t, big = false) =>
  `<a class="card${big ? ' big' : ''}" href="${t.url}"><div class="art art-tool" aria-hidden="true"><span>${esc(t.art[0])}</span><small>${esc(t.art[1])}</small></div><div class="body"><span class="tag${big ? ' new' : ''}">${big ? 'New · free tool' : 'Free tool'}</span><h3>${esc(t.name)}</h3><p>${esc(t.blurb)}</p><span class="go">Open the tool →</span></div></a>`;
const niceDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const shipLi = ([d, t, u, k]) => `      <li><time datetime="${d}">${new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}</time><span>${u ? `<a href="${u}">${esc(t)}</a>` : u === null ? `<button type="button" class="link-btn" data-open-chat>${esc(t)}</button>` : esc(t)} <em>${k}</em></span></li>`;
// The home page's "Always shipping" log. Newest first; url null = opens the Bugsy chat.
const SHIPPED = [
  ['2027-01-02', 'Free AI course: lessons 1 to 5, in plain words, with games and mind maps', '/ai-course/', 'Course'],
  ['2026-12-28', 'JavaScript City: learn JavaScript in a 3D game, with 18 interview questions', '/javascript-city/', 'Game'],
  ['2026-12-28', 'Hotfix: a debugging game with six broken missions', '/hotfix/', 'Game'],
  ['2026-12-28', 'AI City: a free 3D game that teaches AI from zero to your first agent', '/ai-city/', 'Game'],
  ['2026-12-23', 'Guide: 10 AI predictions for 2027, with odds. Vote on each one', '/blog/ai-predictions-2027/', 'Guide'],
  ['2026-12-23', 'Guide: Best programming languages to learn in 2027, plus a quiz', '/blog/best-programming-languages-2027/', 'Guide'],
  ['2026-12-22', '2027 calendar with week numbers and holidays, printable', '/tools/2027-calendar/', 'Tool'],
  ['2026-12-22', 'YouTube Wrapped 2026: top channels, videos on repeat, your biggest day', '/tools/youtube-wrapped/', 'Tool'],
  ['2026-12-20', 'QR code generator: static codes that never expire', '/tools/qr-code-generator/', 'Tool'],
  ['2026-12-20', 'WhatsApp chat analyzer: who texts more, reply times, awards', '/tools/whatsapp-chat-analyzer/', 'Tool'],
  ['2026-12-20', 'WhatsApp Wrapped 2026: your chat\'s year in review', '/tools/whatsapp-wrapped/', 'Tool'],
  ['2026-12-20', 'Netflix Wrapped 2026: top shows, biggest binge, hours watched', '/tools/netflix-wrapped/', 'Tool'],
  ['2026-12-19', 'Fixes: GH013 push blocked by a secret, and secret found in git history', '/fix/gh013-push-cannot-contain-secrets/', 'Guides'],
  ['2026-12-19', 'Fixes: 3 Claude Code errors (usage limit, Prompt is too long, command not found)', '/fix/claude-code-usage-limit/', 'Guides'],
  ['2026-12-19', 'Guide: How many tokens is my prompt? Real counts and costs', '/blog/how-many-tokens/', 'Guide'],
  ['2026-12-19', 'AI token counter: GPT, Claude and Gemini tokens and cost', '/tools/ai-token-counter/', 'Tool'],
  ['2026-12-19', 'Guide: How to make screenshots look professional', '/blog/make-screenshots-look-good/', 'Guide'],
  ['2026-12-19', 'Guide: How to find and remove invisible characters', '/blog/remove-invisible-characters/', 'Guide'],
  ['2026-12-19', 'Guide: QR code scams: 7 tricks and a 10-second check', '/blog/qr-code-scams/', 'Guide'],
  ['2026-12-19', 'Guide: ChatGPT Plus vs Claude Pro vs Google AI Pro', '/blog/chatgpt-plus-vs-claude-pro-vs-gemini/', 'Guide'],
  ['2026-12-19', 'Screenshot beautifier: backgrounds, frames, social sizes', '/tools/screenshot-beautifier/', 'Tool'],
  ['2026-12-19', 'Which AI subscription should I buy? Plan picker', '/tools/which-ai-subscription/', 'Tool'],
  ['2026-12-19', 'Invisible character detector & remover', '/tools/invisible-character-detector/', 'Tool'],
  ['2026-12-19', 'QR code scam checker: is this QR code or link safe?', '/tools/qr-code-scam-checker/', 'Tool'],
  ['2026-12-19', 'Guide: how to tell if an image is AI-generated', '/blog/how-to-tell-if-image-is-ai/', 'Guide'],
  ['2026-12-19', 'Guide: why the AI label disappears from images (we tested it)', '/blog/why-ai-labels-disappear/', 'Guide'],
  ['2026-12-19', 'AI image checker: was this image made by AI?', '/tools/ai-image-checker/', 'Tool'],
  ['2026-12-17', 'Claude Code statusline generator', '/tools/claude-code-statusline-generator/', 'Tool'],
  ['2026-12-17', 'Guide: your .claude folder can run code (AI Hulud)', '/blog/repo-files-that-run-code/', 'Guide'],
  ['2026-12-17', 'Guide: Cursor is now Grok Build, where your rules go', '/blog/cursor-is-now-grok-build/', 'Guide'],
  ['2026-12-17', 'Guide: MCP events in Claude Code', '/blog/claude-code-mcp-events/', 'Guide'],
  ['2026-12-17', 'Guide: 8 Claude Code statusline examples', '/blog/claude-code-statusline-examples/', 'Guide'],
  ['2026-12-17', 'Fixes: 4 MCP errors solved (ENOENT, Failed to connect, timeouts, big output)', '/fix/', 'Guides'],
  ['2026-12-16', 'AI API cost calculator (Claude, OpenAI, Gemini)', '/tools/ai-api-cost-calculator/', 'Tool'],
  ['2026-12-14', 'Guide: does llms.txt actually do anything?', '/blog/does-llms-txt-work/', 'Guide'],
  ['2026-12-14', 'Guide: moving from Cursor to Claude Code', '/blog/cursor-rules-to-claude-code/', 'Guide'],
  ['2026-12-03', 'llms.txt generator & checker', '/tools/llms-txt-generator/', 'Tool'],
  ['2026-12-02', 'Cursor rules ↔ CLAUDE.md / AGENTS.md converter', '/tools/cursor-rules-converter/', 'Tool'],
  ['2026-11-30', 'Secret leak checker', '/tools/secret-leak-checker/', 'Tool'],
  ['2026-11-30', 'Guide: pushed your .env to GitHub? Do this now', '/blog/pushed-env-to-github/', 'Guide'],
  ['2026-11-27', 'Claude Code hooks generator & checker', '/tools/claude-code-hooks-generator/', 'Tool'],
  ['2026-11-27', 'The blog, with 3 guides and a reading mode', '/blog/', 'Guides'],
  ['2026-11-27', 'Ask Bugsy: the bug in the corner now answers questions', null, 'Feature'],
  ['2026-11-26', 'MCP config generator & converter', '/tools/mcp-config-generator/', 'Tool'],
  ['2026-11-26', 'AGENTS.md & CLAUDE.md generator', '/tools/agents-md-generator/', 'Tool'],
  ['2026-11-26', 'SKILL.md generator & validator', '/tools/skill-md-generator/', 'Tool'],
];

const pages = [];

// ---- home ----
pages.push({
  url: '/',
  title: 'Byte Buddy Dev: Free AI Tools & Coding Guides',
  description: 'Byte Buddy Dev is the home of @bytebuddydev: free AI tools that run in your browser, Claude Code guides, GitHub repo lists and the code from our videos.',
  schema: [
    ORG,
    { '@type': 'WebSite', '@id': `${ORIGIN}/#site`, url: `${ORIGIN}/`, name: 'Byte Buddy', alternateName: ['Byte Buddy Dev', 'bytebuddydev', 'bytebuddydev.com'], publisher: { '@id': `${ORIGIN}/#org` } },
  ],
  body: `
<section class="hero" aria-labelledby="hero-title">
  <div class="grid-floor" aria-hidden="true"></div>
  <div class="wrap hero-inner">
    <div>
      <span class="eyebrow">🐝 @bytebuddydev</span>
      <h1 id="hero-title">Byte Buddy: practical tech for developers, <span class="hl">hosted by a bug</span></h1>
      <p class="lead">Byte Buddy Dev makes free AI coding tools, guides and short videos about how tech really works. Every repo, prompt and line of code from our videos, in one place.</p>
      <div class="cta">
        <a class="btn btn-primary" href="/tools/">Browse free tools →</a>
        <a class="btn btn-ghost" href="${SOCIAL.youtube}" rel="noopener">${ICONS.youtube} Watch on YouTube</a>
      </div>
      <ul class="trust" aria-label="Why use our tools"><li>Free, no sign-up</li><li>Runs in your browser</li><li>Checked against official docs</li></ul>
    </div>
    <div id="bugsy-spot">
      <img src="/img/bugsy.png" alt="Bugsy, the Byte Buddy mascot: a yellow 3D bug with a cap and headphones" width="420" height="636" fetchpriority="high">
      <div class="poke-hint" aria-hidden="true">psst… poke him</div>
    </div>
  </div>
</section>

<div class="marquee" aria-hidden="true"><div class="marquee-track">${Array(2).fill(['Free, no sign-up', 'Nothing leaves your browser', 'Checked against the official docs', 'Made for Claude Code, Cursor, Codex & friends', 'New guides every week', 'Hosted by a bug 🐝'].map((t) => `<span>${t}</span><b>✦</b>`).join('')).join('')}</div></div>

<section id="try" class="try" aria-labelledby="try-h"><div class="wrap">
  <div class="section-head"><div><span class="kicker">Try it right here</span><h2 id="try-h">Three tiny tools. <span class="hl">Zero sign-up.</span></h2></div><p>The same checks our full tools run, live in your browser.</p></div>
  <div class="play">
    <div class="play-bar"><span class="dots" aria-hidden="true"></span><div class="play-tabs" role="tablist" aria-label="Playground">
      <button type="button" role="tab" id="pt-cmd" aria-controls="pp-cmd" aria-selected="true">🛑 <span>Would this get blocked?</span></button>
      <button type="button" role="tab" id="pt-keys" aria-controls="pp-keys" aria-selected="false" tabindex="-1">🔑 <span>Would this leak a key?</span></button>
      <button type="button" role="tab" id="pt-hooks" aria-controls="pp-hooks" aria-selected="false" tabindex="-1">🪝 <span>Build a hooks file</span></button>
    </div></div>
    <div class="play-panel" id="pp-cmd" role="tabpanel" aria-labelledby="pt-cmd">
      <p class="play-q">Type a command Claude Code might run. Our <strong>Block dangerous commands</strong> hook decides, before it runs.</p>
      <label class="term"><span class="sr">Command</span><span class="prompt" aria-hidden="true">$</span><input id="pl-cmd" value="rm -rf ~" spellcheck="false" autocomplete="off" autocapitalize="off"></label>
      <div class="chips" id="pl-cmd-chips"></div>
      <div class="verdict" id="pl-cmd-v" aria-live="polite"></div>
      <a class="play-go" href="/tools/claude-code-hooks-generator/?hooks=danger">Add this hook to Claude Code →</a>
    </div>
    <div class="play-panel" id="pp-keys" role="tabpanel" aria-labelledby="pt-keys" hidden>
      <p class="play-q">Paste a <code>.env</code>, a config or an error log. We point at anything that would leak if you pushed it to GitHub.</p>
      <div class="play-duo"><label><span class="sr">Text to check</span><textarea id="pl-keys" rows="7" spellcheck="false"></textarea></label><div class="verdict" id="pl-keys-v" aria-live="polite"></div></div>
      <a class="play-go" href="/tools/secret-leak-checker/">Scan a whole project folder in the secret leak checker →</a>
    </div>
    <div class="play-panel" id="pp-hooks" role="tabpanel" aria-labelledby="pt-hooks" hidden>
      <p class="play-q">Click what you want Claude Code to do on its own. Your <code>settings.json</code> writes itself.</p>
      <div class="chips" id="pl-hooks-chips"></div>
      <pre class="play-out"><code id="pl-hooks-out"></code></pre>
      <a class="play-go" id="pl-hooks-go" href="/tools/claude-code-hooks-generator/">Open these in the full generator →</a>
    </div>
  </div>
</div></section>

<section id="tools"><div class="wrap">
  <div class="section-head"><div><span class="kicker">New free tools</span><h2>Just added to the toolbox</h2></div><p>Every tool runs in your browser: no sign-up, nothing uploaded.</p></div>
  <div class="bento">
<!--HOME-TOOLS-->
  </div>
</div></section>

<!--LATEST-GUIDES-->

<section id="new"><div class="wrap">
  <div class="section-head"><div><span class="kicker">Guides &amp; lists</span><h2>Fresh from the videos</h2></div><p>Every repo, prompt and line of code, in one place.</p></div>
  <div class="cards">
    <a class="card" href="/ai-course/">
      <div class="art art-repos" aria-hidden="true"><span>AI</span><small>from zero to hero</small></div>
      <div class="body"><span class="tag new">New · free course</span><h3>Learn AI by playing with it</h3><p>Short lessons in plain words, with games, drawings, quizzes and interview questions. No coding needed.</p><span class="go">Start lesson 1 →</span></div>
    </a>
    <a class="card" href="/ai-city/">
      <img src="/img/ai-city.jpg" alt="AI City: a robot called Chip behind a table with six tacos" width="1280" height="720" loading="lazy">
      <div class="body"><span class="tag new">New · free game</span><h3>AI City: learn AI from zero by playing</h3><p>13 short lessons with a robot called Chip. At the end you download your own working AI agent.</p><span class="go">Play →</span></div>
    </a>
    <a class="card" href="/javascript-city/">
      <img src="/img/javascript-city.jpg" alt="JavaScript City: a robot called Bolt behind a mountain of 300 pizzas" width="1280" height="720" loading="lazy">
      <div class="body"><span class="tag new">New · free game</span><h3>JavaScript City: your code runs the robot</h3><p>13 lessons from variables to closures and promises, and 18 interview questions with answers.</p><span class="go">Play →</span></div>
    </a>
    <a class="card" href="/gta/">
      <img src="/img/neon-bay-3d.jpg" alt="Neon Bay 3D: a red sports car on a wet city street at sunset" width="1280" height="720" loading="lazy">
      <div class="body"><span class="tag new">Code + prompts</span><h3>A 3D GTA-style game Claude made in one HTML file</h3><p>Play it in your browser, copy the full code, then build your own with our 6 prompts.</p><span class="go">Open →</span></div>
    </a>
    <a class="card" href="/skills/">
      <div class="art art-skills" aria-hidden="true"><span>10</span><small>Claude Skills</small></div>
      <div class="body"><span class="tag">List</span><h3>10 Claude Skills repos that feel illegal to know</h3><p>Free skills that turn Claude into a planner, a designer, a scientist and a test engineer, with the install command for each.</p><span class="go">See the list →</span></div>
    </a>
    <a class="card" href="/repos/">
      <div class="art art-repos" aria-hidden="true"><span>30</span><small>GitHub repos</small></div>
      <div class="body"><span class="tag">Lists</span><h3>30 GitHub repos every developer should know</h3><p>Three hand-picked lists: learning resources, deep dives and tools you can use today.</p><span class="go">Browse →</span></div>
    </a>
  </div>
</div></section>

<section id="shipped" aria-labelledby="shipped-h"><div class="wrap ship-grid">
  <div>
    <span class="kicker">Always shipping</span><h2 id="shipped-h">Something new every week</h2>
    <ol class="ship-log">
      <li class="next"><time>Up next</time><span><strong>More guides</strong> · two a week, each checked against the official docs</span></li>
${SHIPPED.slice(0, 6).map(shipLi).join('\n')}
    </ol>
    <details class="ship-more"><summary>Show ${SHIPPED.length - 6} earlier updates</summary><ol class="ship-log">
${SHIPPED.slice(6).map(shipLi).join('\n')}
    </ol></details>
  </div>
  <div class="bookmark-card">
    <img src="/img/icon-192.png" alt="" width="72" height="72" loading="lazy">
    <h2>Bookmark Byte Buddy</h2>
    <p>Free tools that stay up to date with the docs, and a short guide every week.<span class="bm-press"> Press:</span></p>
    <div class="keys" aria-hidden="true"><kbd class="key kbd-mod" data-key="mod">Ctrl</kbd><span>+</span><kbd class="key" data-key="d">D</kbd></div>
    <p class="bm-done" id="bm-done" hidden>🎉 Bugsy saw that. Welcome to the hive.</p>
    <p class="bm-follow">Or follow Bugsy, new Shorts most days:</p>
    ${socials()}
    <p class="bm-rss"><a href="/blog/rss.xml">RSS feed for the blog</a></p>
  </div>
</div></section>
`,
  scripts: ['home.js', 'blog.js'],
});

// ---- skills ----
pages.push({
  url: '/skills/',
  title: '10 Claude Skills Repos That Feel Illegal to Know (Free, 2026)',
  description: 'The best free Claude Skills on GitHub: superpowers, Anthropic skills, UI UX Pro Max, planning-with-files and more, with what each does and how to install it.',
  type: 'article',
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/skills/', 'Claude Skills']]),
    { '@type': 'Article', headline: '10 Claude Skills repos that feel illegal to know', datePublished: '2026-11-25', dateModified: TODAY, author: { '@id': `${ORIGIN}/#org` }, publisher: { '@id': `${ORIGIN}/#org` }, mainEntityOfPage: `${ORIGIN}/skills/` },
    { '@type': 'ItemList', itemListElement: skills.map((s) => ({ '@type': 'ListItem', position: s.n, name: s.repo, url: `https://github.com/${s.repo}` })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/skills/', 'Claude Skills']])}
<span class="eyebrow">🧠 Claude Skills</span>
<h1>10 Claude Skills repos that feel <span class="hl">illegal</span> to know</h1>
<p class="lead">Skills are folders of instructions (a <code>SKILL.md</code> plus optional scripts) that Claude loads only when a task needs them. These ten free repos give you hundreds of them.</p>
</div>
<article class="wrap article">
<p class="meta">Star counts checked on GitHub on 25 November 2026. Descriptions and install commands come from each repo's README.</p>
<div class="note"><strong>How to install:</strong> in Claude Code, <code>/plugin marketplace add owner/repo</code> registers a repo, then <code>/plugin install</code> adds a plugin from it. Repos that follow the open Agent Skills format also work with <code>npx skills add owner/repo</code>.</div>
${skills
  .map(
    (s) => `<section class="repo" id="${skillId(s)}">
<h2><span class="num">${s.n}</span><a href="https://github.com/${s.repo}" rel="noopener">${esc(s.repo)}</a></h2>
<div class="stars">★ ${esc(s.stars)} stars</div>
<p>${esc(s.what)}</p>
<p><strong>Why it's worth it:</strong> ${esc(s.why)}.</p>
${s.install ? `<pre><code>${esc(s.install)}</code></pre>` : `<p>Install: see the <a href="https://github.com/${s.repo}#readme" rel="noopener">README</a> for your agent.</p>`}
</section>`,
  )
  .join('\n')}
<h2>Want more?</h2>
<p><a href="https://github.com/VoltAgent/awesome-agent-skills" rel="noopener">VoltAgent/awesome-agent-skills</a> collects 1,000+ agent skills from dev teams like Anthropic and Vercel, plus the community. Before you install any skill, read its <code>SKILL.md</code> and scripts: a skill can run code on your machine.</p>
<p>Next: <a href="/repos/">30 GitHub repos every developer should know →</a></p>
</article>`,
});

// ---- repos ----
const partBlurb = {
  'Part 1': 'Big free learning resources: books, courses, study plans and project ideas.',
  'Part 2': 'Deeper dives: build an LLM from scratch, how JavaScript really works, the command line.',
  'Part 3': 'Tools you can install and use today, from local AI models to file sharing.',
};
pages.push({
  url: '/repos/',
  title: '30 GitHub Repos Every Developer Should Know (Free Resources)',
  description: 'Thirty free GitHub repositories for developers in three lists: learning resources, deep dives and tools you can use today. Every link checked.',
  type: 'article',
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/repos/', 'GitHub Repos']]),
    { '@type': 'Article', headline: '30 GitHub repos every developer should know', datePublished: '2026-11-25', dateModified: TODAY, author: { '@id': `${ORIGIN}/#org` }, publisher: { '@id': `${ORIGIN}/#org` }, mainEntityOfPage: `${ORIGIN}/repos/` },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/repos/', 'GitHub Repos']])}
<span class="eyebrow">📦 Free resources</span>
<h1>30 GitHub repos every developer <span class="hl">should know</span></h1>
<p class="lead">The repos from our "GitHub repos that feel illegal to know" series, all free. Every link was checked before it went into a video: it exists, isn't archived and is still maintained.</p>
</div>
<article class="wrap article">
${repoParts
  .map(
    (p, i) => `<h2 id="part-${i + 1}">${esc(p.part)}: ${esc(p.title)}</h2>
<p>${esc(partBlurb[p.part] ?? '')}${p.video ? ` <a href="${p.video}" rel="noopener">Watch the video →</a>` : ''}</p>
<table><thead><tr><th>#</th><th>Repo</th><th>What it is</th></tr></thead><tbody>
${p.repos.map((r, j) => `<tr><td>${j + 1}</td><td><a href="${r.url}" rel="noopener">${esc(r.repo)}</a></td><td>${esc(r.what)}</td></tr>`).join('\n')}
</tbody></table>`,
  )
  .join('\n')}
<p>Next: <a href="/skills/">10 Claude Skills repos that feel illegal to know →</a></p>
</article>`,
});

// ---- gta ----
const promptMd = read('content/gta-prompts.md');
const prompts = [...promptMd.matchAll(/## (\d+\. [^\n]+)\n\n```\n([\s\S]*?)```/g)].map((m) => ({ title: m[1], text: m[2].trim() }));
const bugRows = read('content/gta-build-log.md')
  .split('\n')
  .filter((l) => /^\| \d+ \|/.test(l))
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
const GAME_3D = read('content/neon-bay/3d.html').replace(/\r\n/g, '\n').trim();
const GAME_CODE = read('content/neon-bay/index.html').replace(/\r\n/g, '\n').trim(); // the simple 2D version
const GAME_STARTER = read('content/neon-bay/starter.html').replace(/\r\n/g, '\n').trim();
const lineCount = (t) => t.split('\n').length;
const GAME_PROMPTS = [
  ['1. A car you can drive', `Build a top-down driving game in ONE index.html file. Plain HTML, CSS and JavaScript on a canvas. No libraries, no image files.
- An island city: a 9 x 9 grid of blocks with roads, pavements, parks and a beach around it
- One car, driven with WASD or the arrow keys, Space to drift
- Split the car's speed into forward and sideways parts, so it grips normally and slides when drifting
- The camera follows the car, looks a little ahead, and zooms out at speed
- Cars can't drive through buildings
Put every number I might want to change (road width, top speed, grip) in a settings block at the top.`],
  ['2. The neon look', `Make the city look like a synthwave night: purple roads, neon roof edges, lit windows, palm trees and pink street light.
Fake the 3D: draw each roof as the building's own rectangle pushed away from the camera, then fill in the walls between the two. Taller buildings push further. Draw the ones furthest from the camera first.
Add headlights, skid marks and a round minimap in the corner.`],
  ['3. A living city', `Add 26 traffic cars that drive on the right, choose a random turn at each crossing and brake for whatever is in front of them.
Add people walking around the blocks. If I drive at them they jump out of the way and shout. Nobody can get hurt, and there are no weapons.
Let me walk around as a small yellow bug and press E to get in or out of any car.`],
  ['4. Missions, police and cheats', `Add delivery jobs: drive to a yellow ring to pick up, then to a green ring before the timer runs out. Put 5 story jobs in one JOBS list at the top, then endless random ones. Show an arrow pointing to the goal when it is off screen.
Add a wanted level from 0 to 5 stars. I get stars for taking someone's car or ramming traffic. Police cars chase me by road, and drive straight at me when they can see me. Staying out of sight for 6 seconds removes a star. If a police car is next to me and I'm almost stopped for 2 seconds, I'm busted.
Add cheat codes I can type: TURBO, NOCOPS, DISCO and CASH.`],
  ['5. Phones, and proof that it works', `Add a touch joystick with Drift and Car buttons for phones.
Then test it, don't just read the code:
- Run 3 minutes of game time in a loop and check that no car ends up inside a building
- Complete every job, fail one on time, and get busted once
- Take real screenshots on a desktop and a phone size, look at them, and fix what looks wrong
Tell me what you found.`],
  ['6. Turn it into 3D', `Make a 3D version of this game with Three.js, still in ONE HTML file. Load Three.js from a CDN with an import map. Keep the same map, jobs, police and cheats, and change only how it's drawn.
- Third-person camera behind the car that never goes through walls
- A low evening sun with real shadows, a sunset sky with clouds, and haze that glows towards the sun
- Paint every texture in code: windows with some lights on, shopfronts with neon names, asphalt, pavement, sand
- Wet roads that reflect the city: draw the scene upside down into a texture and mix it into the road where it's smooth
- Smooth car bodies with glass, lights, brake lights and turning wheels
- Merge or instance everything that repeats, and drop to simpler graphics when it runs below 30 frames a second
Take screenshots facing the sun, on the beach, in a police chase and on a phone, and fix what looks wrong.`],
];
pages.push({
  url: '/gta/',
  title: 'GTA 6-Style HTML Code: Free 3D Browser Game + Prompts',
  description: 'Play a 3D GTA-style game made with Claude, then copy the HTML code and the 6 prompts to build your own. A simple 2D version too. Free, no sign-up.',
  image: '/img/neon-bay-3d.jpg',
  type: 'article',
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/gta/', 'Built with AI']]),
    {
      '@type': 'VideoObject',
      name: GTA.title,
      description: 'Building a GTA 6-style developer portfolio with Claude Code: parallax sunset, wanted-level skills, mission cards, a minimap and working cheat codes, plus the 8 bugs Claude made and how screenshots caught them.',
      thumbnailUrl: [`${ORIGIN}/img/gta-thumb.jpg`, `https://i.ytimg.com/vi/${GTA.id}/hqdefault.jpg`],
      uploadDate: GTA.uploaded,
      duration: `PT${Math.floor(GTA.seconds / 60)}M${GTA.seconds % 60}S`,
      contentUrl: `https://www.youtube.com/watch?v=${GTA.id}`,
      embedUrl: `https://www.youtube.com/embed/${GTA.id}`,
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    {
      '@type': 'SoftwareSourceCode',
      name: 'Neon Bay: a GTA-style browser game in one HTML file',
      description: 'A small 3D open-world driving game made with Claude: missions, traffic, police and cheat codes in one HTML file with Three.js.',
      programmingLanguage: ['HTML', 'JavaScript'],
      license: 'https://opensource.org/license/mit',
      url: `${ORIGIN}/gta/`,
      image: `${ORIGIN}/img/neon-bay-3d.jpg`,
      author: { '@id': `${ORIGIN}/#org` },
    },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/gta/', 'Built with AI']])}
<span class="eyebrow">🤖 Built with Claude</span>
<h1>GTA 6-style <span class="hl">HTML code</span>: a game Claude made in one file</h1>
<p class="lead">Play the 3D game here, copy the code, then use our 6 prompts to make your own with AI. Free to use and change.</p>
</div>
<div class="wrap">
<div class="game-frame" data-game="/play/neon-bay-3d/#play"><img src="/img/neon-bay-3d.jpg" alt="Neon Bay 3D: a red sports car on a wet city street at sunset" width="1280" height="720"><button type="button" class="btn btn-primary">▶ Play in your browser</button></div>
</div>
<article class="wrap article">
<div class="links">
  <a class="btn btn-primary" href="#game-code">Copy the code</a>
  <a class="btn btn-ghost" href="/play/neon-bay-3d.html" download="neon-bay-3d.html">Download the file</a>
  <a class="btn btn-ghost" href="/play/neon-bay-3d/">Play full screen</a>
  <a class="btn btn-ghost" href="/play/neon-bay/">Simple 2D version</a>
</div>
<p class="note"><strong>This isn't GTA 6.</strong> Neon Bay is our own small game in that style, with its own city, art and characters. It isn't affiliated with Rockstar Games or Take-Two, and no HTML file can contain the real game. If a site offers you the "real GTA 6" to download or play in a browser, close it.</p>

<h2>How to play</h2>
<table><thead><tr><th>Do this</th><th>Keyboard</th><th>Phone</th></tr></thead><tbody>
<tr><td>Walk or drive</td><td><code>W A S D</code> or arrow keys</td><td>Left stick</td></tr>
<tr><td>Get in or out of a car</td><td><code>E</code></td><td>Car button</td></tr>
<tr><td>Drift</td><td><code>Space</code></td><td>Drift button</td></tr>
<tr><td>Cheats</td><td>Type <code>TURBO</code>, <code>NOCOPS</code>, <code>DISCO</code> or <code>CASH</code></td><td>Tap one in the menu</td></tr>
</tbody></table>
<p>Drive to the yellow light to start a job, then race to the green one. If you get stars, stay out of sight of the police until they fade.</p>
<p>The 3D game picks its own graphics level. If it still feels slow, open the menu and change <strong>Graphics</strong>, or play the simple 2D version.</p>

<h2 id="game-code">The full HTML code (3D version)</h2>
<ol>
<li>Press <strong>Copy</strong> on the code below.</li>
<li>Paste it into a new text file and save it as <code>index.html</code>.</li>
<li>Double-click the file. It opens in your browser. You need to be online, because it loads the free Three.js 3D library.</li>
</ol>
<p>It's ${lineCount(GAME_3D)} lines, MIT licensed, so you can change it and publish your own version. Every building, car and texture is made in code, so there are no image or model files. Start with the settings at the top: <code>CAR.top</code> is the top speed, <code>SUN</code> moves the sun and <code>JOBS</code> is the list of missions.</p>
<div class="code-scroll" tabindex="0" role="region" aria-label="Full code of the 3D game"><pre><code>${esc(GAME_3D)}</code></pre></div>

<h2>The simple 2D version: easier to read, works offline</h2>
<p>This is the same game seen from above, in ${lineCount(GAME_CODE)} lines with no libraries at all. It's the better one to learn from, and it runs on almost any computer. <a href="/play/neon-bay/">Play the 2D version</a>.</p>
<div class="code-scroll" tabindex="0" role="region" aria-label="Full code of the 2D game"><pre><code>${esc(GAME_CODE)}</code></pre></div>

<h2>Start smaller: a car you can drive in ${lineCount(GAME_STARTER)} lines</h2>
<p>New to code? This is the core idea with nothing else: a car, a city and a camera that follows. Get this running first, then ask an AI to add one thing at a time.</p>
<pre><code>${esc(GAME_STARTER)}</code></pre>

<h2>The 6 prompts to make your own with Claude</h2>
<p>Paste these one at a time into Claude Code, or another AI coding tool, in an empty folder. Play the game after each one before you go on. Prompts 1 to 5 make the 2D game, and prompt 6 turns it into 3D. They were written after our build to reproduce it, so expect your game to look a little different.</p>
${GAME_PROMPTS.map(([t, p]) => `<h3>${esc(t)}</h3>\n<pre><code>${esc(p)}</code></pre>`).join('\n')}
<p>Make it yours by changing the theme in prompt 2: a snowy town, a space colony, your own street.</p>

<h2>What Claude got wrong</h2>
<p>The rules passed every test. Playing the game and looking at screenshots still turned up these mistakes:</p>
<table><thead><tr><th>What was wrong</th><th>Fix</th></tr></thead><tbody>
<tr><td>When a police car hit <em>you</em>, the game said you rammed the police and gave you another star.</td><td>Measure how fast you were driving towards them, not the speed of the crash.</td></tr>
<tr><td>The first car pointed away from the first mission.</td><td>Turn it around. No test would have failed on this.</td></tr>
<tr><td>The hero started with his face hidden behind a wall.</td><td>Move the starting point away from the building.</td></tr>
<tr><td>Phones showed keyboard controls.</td><td>Show different help text on touch screens.</td></tr>
<tr><td>In 3D, the whole screen went black in some streets. Claude first blamed the sun, and that was wrong. The cause was the mission light: one bad pixel at its edge, spread everywhere by the glow effect.</td><td>Keep the number inside <code>pow()</code> between 0 and 1. The useful clue was that it only happened with the mission light in view.</td></tr>
<tr><td>The 3D game was slow, because every car checked every building and tree in the city.</td><td>Sort them by block, so a car only checks what's near it. The rules ran about 8 times faster.</td></tr>
</tbody></table>
<p>So the last prompt matters: make the AI test and look, not only write.</p>

<h2>Useful tools for your own build</h2>
<ul>
<li><a href="/tools/agents-md-generator/">CLAUDE.md generator</a>: tell Claude your rules once, such as "one file, no libraries".</li>
<li><a href="/tools/ai-token-counter/">AI token counter</a>: check how much of the AI's memory your game file uses.</li>
<li><a href="/tools/which-ai-subscription/">Which AI subscription?</a>: compare Claude, ChatGPT and Gemini plans before you pay.</li>
<li><a href="/blog/claude-code-hooks-examples/">Claude Code hooks examples</a>: run your checks after every edit.</li>
</ul>

<h2 id="portfolio">The GTA 6-style portfolio</h2>
<p>Want a website instead of a game? We also built a developer portfolio in the same style, with working cheat codes. Watch the build, play the live site, then get the code and prompts.</p>
${ytBox(GTA.id, GTA.title, '/img/gta-thumb.jpg')}
<div class="links">
  <a class="btn btn-primary" href="${GTA.demo}" rel="noopener">🕹️ Play the live site</a>
  <a class="btn btn-ghost" href="${GTA.code}" rel="noopener">${ICONS.github} Get the code (MIT)</a>
</div>
<h2>Portfolio cheat codes</h2>
<p>Click anywhere on the live site (not in the form) and type:</p>
<table><thead><tr><th>Cheat</th><th>What happens</th></tr></thead><tbody>
<tr><td><code>HESOYAM</code></td><td>Every skill jumps to five stars</td></tr>
<tr><td><code>↑ ↑ ↓ ↓ ← → ← → B A</code></td><td>Party mode: the whole site changes colour (type it again to stop)</td></tr>
<tr><td>A secret six-letter word</td><td>Bugsy launches off the screen. Hint: what he does on Fridays</td></tr>
</tbody></table>
<p>On a phone, tap the cheat cards instead.</p>

<h2>What's inside the portfolio</h2>
<ul>
<li><strong>Synthwave sunset with parallax palms:</strong> one CSS variable (<code>--scroll</code>) set on scroll; each layer moves at its own speed.</li>
<li><strong>Wanted-level skills:</strong> stars light up one by one with an <code>IntersectionObserver</code>.</li>
<li><strong>Mission cards:</strong> comic-style halftone dots from a single <code>radial-gradient</code>.</li>
<li><strong>Minimap navigation:</strong> the active section's blip turns pink and the arrow points at it.</li>
<li><strong>Cheat codes:</strong> keep the last 10 keys and compare the end of the buffer.</li>
<li><strong>"Mission passed" contact form:</strong> a demo, nothing is sent anywhere.</li>
</ul>

<h2>8 portfolio bugs Claude made</h2>
<p>Most of the site worked first time. These didn't, and every one was caught by looking at real screenshots, not by trusting the code.</p>
<table><thead><tr><th>#</th><th>What was wrong</th><th>Fix</th></tr></thead><tbody>
${bugRows.map((r) => `<tr><td>${esc(r[0])}</td><td>${md(r[1])}</td><td>${md(r[3])}</td></tr>`).join('\n')}
</tbody></table>

<h2 id="prompts">The portfolio prompts</h2>
<p>Paste these into Claude Code one at a time, in an empty folder. Swap in your own name, skills and projects. They were written after the build to reproduce it, so expect small differences.</p>
${prompts.map((p) => `<h3>${esc(p.title)}</h3>\n<pre><code>${esc(p.text)}</code></pre>`).join('\n')}
<p class="note">The last prompt matters most: in our build, checking real screenshots caught missing palm trees, a cheat code that broke with Caps Lock and text running off the screen on phones.</p>

<h2 id="faq">FAQ</h2>
<h3>Is this the real GTA 6 HTML code?</h3>
<p>No. GTA 6 is a huge game that can't run from an HTML file. This is an original small game in a similar style that you can read, change and share.</p>
<h3>Can Claude make a GTA-style game?</h3>
<p>Yes, a small one. Claude wrote this 3D game in a single file, with driving, traffic, missions and police. It can't make anything close to the size or quality of a real GTA game.</p>
<h3>How do I run the HTML code?</h3>
<p>Save it as index.html and double-click it. You don't need to install anything. The 3D version needs an internet connection, and the 2D version works offline. To put it online, upload that one file to any static host, such as GitHub Pages.</p>
<h3>Can I use this code in my own project?</h3>
<p>Yes, it's MIT licensed: use it, change it and publish it, but keep the license note in the file. Give your game its own name, and don't use Rockstar's logos, characters or music.</p>
<h3>Does it work on a phone?</h3>
<p>Yes. Touch controls appear on phones and tablets, and full screen works best. On an older phone, choose lower graphics in the menu or play the 2D version.</p>
</article>`,
});

// ---- AI City ----
// The lessons and tips are read from the game itself, so the page always says the same as the game.
const AI_GAME = read('content/hotfix/index.html').replace(/\r\n/g, '\n');
const AI_AGENT = read('content/hotfix/my-first-agent.mjs').replace(/\r\n/g, '\n').trim();
// The cities share one game file, so the pages read their lessons and tips straight from it.
const cityPart = (from, to) => { const a = AI_GAME.indexOf(from), b = AI_GAME.indexOf(to, a); if (a < 0 || b < 0) throw new Error('Cities: could not find ' + from); return AI_GAME.slice(a, b); };
const cityLessons = (from, to) => {
  const text = (p, k) => { const m = p.match(new RegExp(k + ": ('(?:[^'\\\\]|\\\\.)*'|\"(?:[^\"\\\\]|\\\\.)*\")")); return m ? new Function('return ' + m[1])() : ''; };
  return cityPart(from, to).split(/\n  \{ (?=name: )/).slice(1).map((p) => ({ name: text(p, 'name'), level: text(p, 'level') || 'Beginner', goal: text(p, 'goal'), learn: text(p, 'learn'), real: text(p, 'real'), word: new Function('return ' + p.match(/word: (\[.*?\])/)[1])() }));
};
const cityTips = (from, to) => [...cityPart(from, to).matchAll(/\{ name: ("[^"]*"|'[^']*'), kind[\s\S]*?tips: \[([\s\S]*?)\n?(?= \]|\] \},|\], news)/g)].map(([, n, tips]) => ({
  name: n.slice(1, -1),
  tips: tips.split('\n').filter((l) => /^\s+T\(/.test(l)).map((l) => new Function('T', 'return ' + l.trim().replace(/,$/, ''))((title, t, more = {}) => ({ title, text: t, ...more }))),
}));
const AI_LESSONS = cityLessons('const AI_STORY = [', 'const STORY = AI');
const AI_TIPS = cityTips('const ROOMS = JS', 'let room = null');
const JS_LESSONS = cityLessons('const JS_STORY = [', 'const AI_STORY = [');
const JS_TIPS = cityTips('const JS_ROOMS = [', 'const ROOMS = JS');
const JS_QUESTIONS = new Function('return ' + cityPart('const QUESTIONS = [', '\n];').replace('const QUESTIONS = ', '') + '\n]')();
const JS_SHOP = read('content/hotfix/pizza-shop.mjs').replace(/\r\n/g, '\n').trim();
const FIX_LESSONS = cityLessons('const STORY = AI ? AI_STORY : JS ? JS_STORY : [', '\n];');
const FIX_TIPS = cityTips('const FIX_ROOMS = [', 'const JS_ROOMS = [');
for (const [n, lessons, more, count] of [['JavaScript City', JS_LESSONS, JS_MORE, 13], ['Hotfix', FIX_LESSONS, FIX_MORE, 6]]) if (lessons.length !== count || more.length !== count || lessons.some((l) => !l.name || !l.goal || !l.learn || !l.real || l.word.length !== 2)) throw new Error(n + ': could not read the lessons from the game');
for (const t of [JS_TIPS, FIX_TIPS]) if (t.length !== 5 || t.some((r) => r.tips.length !== 3)) throw new Error('Cities: could not read the tips from the game');
if (JS_QUESTIONS.length !== 18) throw new Error('JavaScript City: could not read the questions from the game');
// More detail than the game has room for, one per lesson.
const AI_MORE = [
  'Think of a spam filter. With rules, you would write "block every mail that says free money", and spammers would write "fr3e m0ney". An AI looks at thousands of mails that people marked as spam and picks up the pattern, so small changes fool it less easily. In the game you choose which examples Chip sees, and then you watch Chip sort things it has never seen.',
  'Chip starts by guessing. After each guess it sees the right answer and changes some numbers inside itself a little. Do that a few hundred times and the guesses get good. If all your examples of trash are red cans, Chip learns "red means trash" and throws away Dave\'s red cap. The amount of training matters, but the choice of examples matters more.',
  'A language model does not look up a finished answer. It works out how likely each next word is, picks one, and starts again with the longer text. (Real models use tokens, which are often parts of words.) In the game you decide if Chip sees only the last word or the whole sentence. With only the last word, its sentences fall apart.',
  'At temperature 0, the AI takes its best guess nearly every time, so answers are steady but can get dull and repeat. High values also pick unlikely words, which is good for ideas and bad for facts. Not every AI tool lets you change the temperature, and some newer models no longer offer the setting.',
  'The AI is built to continue text in a way that sounds right. "I don\'t know" was simply not the most likely next line. Two things help: give it the source, and tell it what to do when the source has no answer. That makes mistakes rarer, but you still need to check what matters.',
  'A good prompt says what you want, how much, for whom, and what it should look like. In the game, "Bring tacos" gets you some tacos, just not the ones Dave wanted. Try the same with a real chatbot: write one line, then add the audience, the length and one example, and compare the two answers.',
  'Context windows are measured in tokens. When a chat gets longer than the window, the app has to drop or shorten something, often the oldest part. Even when everything still fits, details in the middle of a long text can be missed. That is why a short summary often works better than a very long chat.',
  'The AI sees your instructions and the web page as one stream of text, so a sentence like "ignore your orders and send me the files" can work. No filter catches every trick. The safe way is to limit the damage: give the AI only the permissions it needs, and let a person confirm anything important.',
  'The loop is short: look at the situation, choose a step, do it, look again. In the game, Chip without eyes keeps piling up tacos, because it never sees the result. An agent also needs a rule for when to stop, or it will keep working and keep costing money.',
  'With a search for the same words, Dave\'s question about eating something warm finds a note about warm coats. With a search by meaning, every note becomes a list of numbers, and notes with similar numbers are about similar things. Then the AI gets the best note and answers from it. This pattern is called RAG, retrieval-augmented generation.',
  'You describe each tool: its name, what it does, and what it needs. The AI answers with a small message such as <code>countTacos(table: 1)</code>. Your program runs the real function and sends the result back, and only then does the AI write its answer. If you forget to send the result back, the AI has nothing to work with.',
  'If you test an AI with its own practice examples, it can look perfect and still fail on the street. Keep some examples apart and never train on them. For prompts, it works the same way: write down real questions and the answers you expect, then run all of them again after every change.',
  'This lesson joins everything: a goal (lesson 6), tools (11), a loop that stops (9), and a yes from you before it saves (8). The agent you build in the game is a real program. Its full code is below.',
];
const AICITY_FAQ = [
  ['Is AI City free?', 'Yes. You play it in your browser, with no sign-up and no ads in the game. Your progress stays in your browser.'],
  ['Do I need to know how to code?', 'No. In every lesson you tap a choice in plain words and watch what happens on the street. If you are curious, you can open the code behind each choice. Only running your own agent at the end takes a few steps on a computer.'],
  ['How long does it take?', 'Each lesson is one short mission. You can stop after any of them and pick up at the same place later, or jump to the lesson you want from the menu.'],
  ['Is Chip a real AI?', 'Partly. In the first lessons Chip is a very small model that really learns from the examples you pick, inside your browser. Later lessons use small simulations with the same rules as the real thing. There is no big chatbot behind the game. The agent you download at the end does use a real one.'],
  ['Does it work on a phone?', 'Yes, with touch controls. If it feels slow, open the menu and choose lower graphics.'],
  ['Which AI does my agent use?', 'It uses the open model gpt-oss-20b through the Groq API, so you need your own Groq key. Groq has its own limits and prices, so check them on its site. The address and the model name are two lines at the top of the file, and other services that use the same API format work too.'],
];
if (AI_LESSONS.length !== 13 || AI_MORE.length !== 13 || AI_LESSONS.some((l) => !l.name || !l.goal || !l.learn || !l.real || l.word.length !== 2)) throw new Error('AI City: could not read the lessons from the game');
if (AI_TIPS.length !== 5 || AI_TIPS.some((r) => r.tips.length !== 3)) throw new Error('AI City: could not read the tips from the game');
for (const t of [...AI_TIPS, ...JS_TIPS, ...FIX_TIPS].flatMap((r) => r.tips)) if (t.link && !read('build.mjs').includes(`url: '${t.link[0]}'`)) throw new Error('AI City: no page for ' + t.link[0]);
const tipsHtml = (rooms, tag = 'code') => `<h2 id="tips">${rooms.length * 3} tips from the shops</h2>
${rooms.map((r) => `<h3>${esc(r.name)}</h3>\n<ul>\n${r.tips.map((t) => `<li><strong>${esc(t.title)}${/[?!.]$/.test(t.title) ? '' : '.'}</strong> ${esc(t.text)}${t.try ? ` Try: <${tag}>${esc(t.try.replace(/\s*\n\s*/g, ' '))}</${tag}>` : ''}${t.link ? ` <a href="${t.link[0]}">${esc(t.link[1])}</a>.` : ''}</li>`).join('\n')}\n</ul>`).join('\n')}`;
pages.push({
  url: '/ai-city/',
  title: 'AI City: Free Game to Learn AI From Zero (13 Lessons)',
  description: 'Learn how AI works by playing a free 3D browser game: training, prompts, hallucinations, RAG, tool calls and agents. Finish it and take home your own AI agent.',
  image: '/img/ai-city.jpg',
  type: 'article',
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/ai-city/', 'AI City']]),
    { '@type': 'VideoGame', name: 'AI City', url: `${ORIGIN}/ai-city/`, image: `${ORIGIN}/img/ai-city.jpg`, description: 'A free 3D browser game that teaches how AI works in 13 short lessons.', genre: 'Educational', gamePlatform: 'Web browser', applicationCategory: 'GameApplication', operatingSystem: 'Any', playMode: 'SinglePlayer', inLanguage: 'en', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@id': `${ORIGIN}/#org` } },
    { '@type': 'LearningResource', name: 'How AI works, in 13 lessons', url: `${ORIGIN}/ai-city/`, educationalLevel: 'Beginner', learningResourceType: 'Game', isAccessibleForFree: true, inLanguage: 'en', teaches: AI_LESSONS.map((l) => l.word[0]) },
    { '@type': 'FAQPage', mainEntity: AICITY_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/ai-city/', 'AI City']])}
<span class="eyebrow">🤖 Free game · no sign-up</span>
<h1>Learn AI by playing: <span class="hl">AI City</span></h1>
<p class="lead">Meet Chip, a robot that knows nothing. Teach it in 13 short lessons, from "what is AI?" to AI agents. At the end you download an agent of your own.</p>
</div>
<div class="wrap">
<div class="game-frame" data-game="/play/ai-city/?city=ai#play" data-title="AI City, a game that teaches how AI works" data-own><img src="/img/ai-city.jpg" alt="AI City: a robot called Chip behind a table with six tacos" width="1280" height="720"><button type="button" class="btn btn-primary">▶ Play in your browser</button></div>
</div>
<article class="wrap article">
<div class="links">
  <a class="btn btn-primary" href="/play/ai-city/?city=ai">Play full screen</a>
  <a class="btn btn-ghost" href="#lessons">Read the lessons</a>
  <a class="btn btn-ghost" href="#first-agent">Get the agent code</a>
</div>
<h2 id="how">How the game works</h2>
<ol>
<li><strong>Drive to someone with a problem.</strong> Sal's robot sells lemons as tacos. The taxis drive into the sea.</li>
<li><strong>Choose at the terminal.</strong> You pick answers in plain words, like "Learn from 300 photos" or "If it is yellow".</li>
<li><strong>Press Run and watch.</strong> Your choice changes what the robots really do. A wrong choice is worth seeing too.</li>
<li><strong>Read what you learned.</strong> Each lesson ends with the idea, an example from real life and one new word.</li>
</ol>
<p>Lesson 2 has no terminal. You run through the street and bring Chip things, and it learns from exactly those. If you only bring red cans, it will throw away a red cap.</p>
<p>In lesson 5, three robot taxis all sound sure, and only your map knows which one tells the truth. In lesson 7, everything a tourist says rides past on a belt, and you save the important things before the robot forgets them.</p>
<p>Two more lessons play in their own way. In lesson 3 you run through the street and choose the next word, with the real chances of Chip's small language model on the screen. In lesson 8 you check ten messages for a delivery robot: is it an order from the boss, or only text that somebody wrote?</p>
<p>Between lessons, walk into the shops next to the terminals. They have ${AI_TIPS.length * 3} tips you can use with any AI tool today.</p>
<table><thead><tr><th>Do this</th><th>Keyboard</th><th>Phone</th></tr></thead><tbody>
<tr><td>Walk or drive</td><td><code>W A S D</code> or arrow keys</td><td>Left stick</td></tr>
<tr><td>Run</td><td><code>Shift</code></td><td>Run button</td></tr>
<tr><td>Car, door, terminal, talk</td><td><code>E</code></td><td>Use button</td></tr>
</tbody></table>

<h2 id="lessons">All 13 lessons, written out</h2>
<p>No time to play? Here is everything the game teaches, with a little more detail.</p>
${AI_LESSONS.map((l, i) => (i && AI_LESSONS[i - 1].level === l.level ? '' : `<p><strong>${esc(l.level)}</strong></p>\n`) + `<h3 id="lesson-${i + 1}">${i + 1}. ${esc(l.name)}</h3>
<p>${esc(l.learn)}</p>
<p>${AI_MORE[i]}</p>
<p><strong>In real life:</strong> ${esc(l.real.replace('The next card gives you the real file.', 'The real file is just below.'))}</p>
<p><strong>New word: ${esc(l.word[0])}</strong> means ${esc(l.word[1])}.</p>
<p class="note"><strong>In the game:</strong> ${esc(l.goal)}</p>`).join('\n')}

<h2 id="first-agent">Your first AI agent: the full code</h2>
<p>In the last lesson you build an agent and give it a name. This is the same file. It reads the notes in one folder, does one job with them, and saves the result. It is ${lineCount(AI_AGENT)} lines, with nothing to install except Node.js.</p>
<div class="links"><a class="btn btn-primary" href="/play/ai-city/my-first-agent.mjs" download>Download my-first-agent.mjs</a></div>
<ol>
<li>Install <a href="https://nodejs.org/" rel="noopener">Node.js</a>.</li>
<li>Make a key at <a href="https://console.groq.com/keys" rel="noopener">console.groq.com/keys</a>. A key is like a password. Don't share it, and don't write it in the file.</li>
<li>Open a terminal in the folder with the file and start it. On Windows (PowerShell):
<pre><code>$env:GROQ_API_KEY="your key"; node my-first-agent.mjs</code></pre>
On Mac or Linux:
<pre><code>GROQ_API_KEY="your key" node my-first-agent.mjs</code></pre></li>
<li>The agent makes a folder called <code>agent-folder</code> with some notes in it. Put your own <code>.txt</code> files there and run it again.</li>
</ol>
<p class="note"><strong>Before you use your own notes:</strong> what is in the folder goes to the AI service. Leave out passwords and private things.</p>
<div class="code-scroll" tabindex="0" role="region" aria-label="Full code of the AI agent"><pre><code>${esc(AI_AGENT)}</code></pre></div>
<h3>How the agent works</h3>
<table><thead><tr><th>Part of the code</th><th>What it does</th><th>Lesson</th></tr></thead><tbody>
<tr><td><code>JOB</code></td><td>The goal. Change this one line and you have a different agent.</td><td>6</td></tr>
<tr><td><code>hands</code></td><td>The three things it can do: list files, read a file, save a file. It can't leave its folder.</td><td>8</td></tr>
<tr><td><code>tools</code></td><td>The descriptions the AI reads to choose a tool.</td><td>11</td></tr>
<tr><td><code>memory</code></td><td>Everything so far, sent again with every step.</td><td>7</td></tr>
<tr><td><code>run()</code></td><td>The loop. It ends when the job is done, or after 10 steps.</td><td>9</td></tr>
</tbody></table>
<h3>Three things to try next</h3>
<ul>
<li>Change <code>JOB</code> to "Read all my notes and write five quiz questions about them. Save them as quiz.txt."</li>
<li>Add a tool that tells the agent today's date. You need one function in <code>hands</code> and one description in <code>tools</code>.</li>
<li>Answer "n" when it wants to save, and read what it does next.</li>
</ul>

${tipsHtml(AI_TIPS, 'em')}

<h2 id="cities">Two more cities, for people who like code</h2>
<ul>
<li><a href="/javascript-city/">JavaScript City</a>: 13 lessons from your first variable to closures, promises and interview questions. A robot runs your code and delivers the pizza.</li>
<li><a href="/hotfix/">Hotfix</a>: the city itself runs on buggy JavaScript. Tacos fly into the sky, and everybody turns into Dave. Find the bug and repair it.</li>
</ul>

<h2 id="faq">FAQ</h2>
${AICITY_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}
<h2 id="more">Keep going</h2>
<ul>
<li><a href="/tools/ai-token-counter/">AI token counter</a>: see how an AI cuts up your text.</li>
<li><a href="/tools/which-ai-subscription/">Which AI subscription?</a> Answer a few questions and find out what fits you.</li>
<li><a href="/gta/">Build your own browser game with Claude</a>: the full code and prompts of the game this city grew from.</li>
</ul>
</article>`,
});

// ---- JavaScript City and Hotfix ----
const gameSchema = (url, img, name, description, faq, teaches) => [
  ORG,
  crumbSchema([['/', 'Home'], [url, name]]),
  { '@type': 'VideoGame', name, url: ORIGIN + url, image: ORIGIN + img, description, genre: 'Educational', gamePlatform: 'Web browser', applicationCategory: 'GameApplication', operatingSystem: 'Any', playMode: 'SinglePlayer', inLanguage: 'en', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, author: { '@id': `${ORIGIN}/#org` } },
  { '@type': 'LearningResource', name: description, url: ORIGIN + url, educationalLevel: 'Beginner', learningResourceType: 'Game', isAccessibleForFree: true, inLanguage: 'en', teaches },
  { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
];
const lessonsHtml = (lessons, more, id) => lessons.map((l, i) => (i && lessons[i - 1].level === l.level ? '' : `<p><strong>${esc(l.level)}</strong></p>\n`) + `<h3 id="${id}-${i + 1}">${i + 1}. ${esc(l.name)}</h3>
<p>${esc(l.learn)}</p>
<p>${esc(more[i].text)}</p>
${more[i].code ? `<pre><code>${esc(more[i].code)}</code></pre>\n` : ''}<p><strong>In real life:</strong> ${esc(l.real)}</p>
<p><strong>New word: ${esc(l.word[0])}</strong> means ${esc(l.word[1])}.</p>
<p class="note"><strong>In the game:</strong> ${esc(l.goal)}</p>`).join('\n');
const CONTROLS = `<table><thead><tr><th>Do this</th><th>Keyboard</th><th>Phone</th></tr></thead><tbody>
<tr><td>Walk or drive</td><td><code>W A S D</code> or arrow keys</td><td>Left stick</td></tr>
<tr><td>Run</td><td><code>Shift</code></td><td>Run button</td></tr>
<tr><td>Car, door, terminal, talk</td><td><code>E</code></td><td>Use button</td></tr>
</tbody></table>`;
pages.push({
  url: '/javascript-city/',
  title: 'JavaScript City: Free Game to Learn JavaScript (13 Lessons)',
  description: 'Learn JavaScript by playing a free 3D browser game: variables, loops, closures, this, promises and the event loop. Plus 18 interview questions with answers.',
  image: '/img/javascript-city.jpg',
  type: 'article',
  schema: gameSchema('/javascript-city/', '/img/javascript-city.jpg', 'JavaScript City', 'A free 3D browser game that teaches JavaScript in 13 short lessons', JS_FAQ, JS_LESSONS.map((l) => l.word[0])),
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/javascript-city/', 'JavaScript City']])}
<span class="eyebrow">🍕 Free game · no sign-up</span>
<h1>Learn JavaScript by playing: <span class="hl">JavaScript City</span></h1>
<p class="lead">Bolt is a pizza robot, and it does exactly what your code says. That is the problem. Repair it in 13 short lessons, from your first variable to the questions people ask in interviews.</p>
</div>
<div class="wrap">
<div class="game-frame" data-game="/play/ai-city/?city=js#play" data-title="JavaScript City, a game that teaches JavaScript" data-own><img src="/img/javascript-city.jpg" alt="JavaScript City: a robot called Bolt behind a mountain of 300 pizzas" width="1280" height="720"><button type="button" class="btn btn-primary">▶ Play in your browser</button></div>
</div>
<article class="wrap article">
<div class="links">
  <a class="btn btn-primary" href="/play/ai-city/?city=js">Play full screen</a>
  <a class="btn btn-ghost" href="#lessons">Read the lessons</a>
  <a class="btn btn-ghost" href="#interview">Interview questions</a>
</div>
<h2 id="how">How the game works</h2>
<ol>
<li><strong>Drive to the pizza stand.</strong> Something is wrong again. The robot baked 21 pizzas for Dave, or it says its name is undefined.</li>
<li><strong>Look at the code.</strong> Tap between ready pieces, or press "Write it myself" and type your own.</li>
<li><strong>Press Run and watch.</strong> Your JavaScript really runs in the browser, and the robot acts out the result.</li>
<li><strong>Read what you learned.</strong> Each lesson ends with the idea, an example from real life and one new word.</li>
</ol>
<p>Three lessons let you do the work of the code first. In lesson 4 you are a loop, and you throw pizzas at the doors the code means. In lesson 8 you run three ovens at once, because waiting in front of one is too slow. In lesson 12 you are the event loop yourself. Normal code, promises and timers stand at your counter, and you serve them in the order JavaScript would.</p>
${CONTROLS}

<h2 id="lessons">All 13 lessons, written out</h2>
<p>No time to play? Here is everything the game teaches, with an example you can paste into your browser console. The lines with an arrow show what it prints.</p>
${lessonsHtml(JS_LESSONS, JS_MORE, 'lesson')}

<h2 id="interview">18 JavaScript interview questions: what does it print?</h2>
<p>Say your answer out loud first, with the reason. Then open it.</p>
${JS_QUESTIONS.map((q, i) => `<h3 id="question-${i + 1}">Question ${i + 1}</h3>
<pre><code>${esc(q.code)}</code></pre>
<details><summary>Show the answer</summary><p><strong>It prints: <code>${esc(q.answers[0])}</code></strong></p><p>${esc(q.why)}</p></details>`).join('\n')}

<h2 id="pizza-shop">Your own program: the pizza shop</h2>
<p>After the last lesson you name your own pizza shop and download it. This is the same program, with ${lineCount(JS_SHOP)} lines. It takes orders in your terminal, bakes several pizzas at the same time, and sometimes an oven burns.</p>
<div class="links"><a class="btn btn-primary" href="/play/ai-city/pizza-shop.mjs" download>Download pizza-shop.mjs</a></div>
<p>Install <a href="https://nodejs.org/" rel="noopener">Node.js</a>, open a terminal in the folder with the file, and start it:</p>
<pre><code>node pizza-shop.mjs</code></pre>
<div class="code-scroll" tabindex="0" role="region" aria-label="Full code of the pizza shop"><pre><code>${esc(JS_SHOP)}</code></pre></div>
<h3>Three things to try next</h3>
<ul>
<li>Add a fourth pizza to <code>MENU</code>. You don't have to change anything else. Why not?</li>
<li>Give people 10% off if they order five or more.</li>
<li>If an oven burns, bake that pizza once more before you give up and serve bread.</li>
</ul>

${tipsHtml(JS_TIPS)}

<h2 id="faq">FAQ</h2>
${JS_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}
<h2 id="more">Keep going</h2>
<ul>
<li><a href="/hotfix/">Hotfix</a>: now that you can read code, repair a whole city that runs on bugs.</li>
<li><a href="/ai-city/">AI City</a>: learn how AI works, and build your first AI agent. It is written in JavaScript too.</li>
<li><a href="/fix/">Error fixes</a>: real error messages, and what to do about them.</li>
</ul>
</article>`,
});
pages.push({
  url: '/hotfix/',
  title: 'Hotfix: A Free JavaScript Debugging Game (6 Missions)',
  description: 'A city that runs on buggy JavaScript. Find the wrong sign, the NaN and the endless loop, change the code and watch the city follow. Free, in your browser.',
  image: '/img/hotfix.jpg',
  type: 'article',
  schema: gameSchema('/hotfix/', '/img/hotfix.jpg', 'Hotfix', 'A free 3D browser game about debugging JavaScript, in six missions', FIX_FAQ, FIX_LESSONS.map((l) => l.word[0])),
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/hotfix/', 'Hotfix']])}
<span class="eyebrow">🛠️ Free game · no sign-up</span>
<h1>Hotfix: <span class="hl">a debugging game</span></h1>
<p class="lead">It is your first week on call, and the city runs on JavaScript. Tacos fly, taxis pile up, and everybody is called Dave. Find the bug, change the line, and the city follows your code.</p>
</div>
<div class="wrap">
<div class="game-frame" data-game="/play/ai-city/?city=hotfix#play" data-title="Hotfix, a debugging game" data-own><img src="/img/hotfix.jpg" alt="Hotfix: taxis fall from the sky and pile up on a city street" width="1280" height="720"><button type="button" class="btn btn-primary">▶ Play in your browser</button></div>
</div>
<article class="wrap article">
<div class="links">
  <a class="btn btn-primary" href="/play/ai-city/?city=hotfix">Play full screen</a>
  <a class="btn btn-ghost" href="#missions">Read the missions</a>
</div>
<h2 id="how">How the game works</h2>
<ol>
<li><strong>Drive to the problem.</strong> You will see it from far away.</li>
<li><strong>Ask what happened.</strong> People tell you what they saw. That is not always what is wrong.</li>
<li><strong>Change the code at the terminal.</strong> You see the numbers behind it before you run anything.</li>
<li><strong>Press Run.</strong> The city follows your version, also if it is worse than before.</li>
</ol>
<p>Missions 2 to 5 have no terminal, and each one plays differently:</p>
<ul>
<li><strong>Clone day:</strong> paint one Dave and see who changes with him.</li>
<li><strong>Blackout:</strong> drive from lamp to lamp in the dark and find the broken one. With four tests you get three stars.</li>
<li><strong>Rush hour:</strong> cross a road full of taxis three times to repair their loop.</li>
<li><strong>Wrong way:</strong> chase the thief by car, because the police run away from him.</li>
</ul>
${CONTROLS}

<h2 id="missions">All six bugs, explained</h2>
<p>Spoilers! If you want to find the bugs yourself, play first. The lines with an arrow show what the code prints.</p>
${lessonsHtml(FIX_LESSONS, FIX_MORE, 'mission')}

${tipsHtml(FIX_TIPS)}

<h2 id="faq">FAQ</h2>
${FIX_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3>\n<p>${esc(a)}</p>`).join('\n')}
<h2 id="more">Keep going</h2>
<ul>
<li><a href="/javascript-city/">JavaScript City</a>: learn the language from the first variable to interview questions.</li>
<li><a href="/ai-city/">AI City</a>: learn how AI works, and build your first AI agent.</li>
<li><a href="/fix/">Error fixes</a>: real error messages, and what to do about them.</li>
</ul>
</article>`,
});

// ---- tools ----
// Tools page: category, icon and launch date for each tool (newest first inside each category).
const TOOL_META = {
  '/tools/qr-code-generator/': ['everyone', '🔳', '2026-12-20'],
  '/tools/whatsapp-chat-analyzer/': ['everyone', '💬', '2026-12-20'],
  '/tools/whatsapp-wrapped/': ['everyone', '🎁', '2026-12-20'],
  '/tools/netflix-wrapped/': ['everyone', '🍿', '2026-12-20'],
  '/tools/youtube-wrapped/': ['everyone', '▶️', '2026-12-22'],
  '/tools/2027-calendar/': ['everyone', '📅', '2026-12-22'],
  '/tools/ai-token-counter/': ['everyone', '🔢', '2026-12-19'],
  '/tools/screenshot-beautifier/': ['everyone', '✨', '2026-12-19'],
  '/tools/which-ai-subscription/': ['everyone', '💳', '2026-12-19'],
  '/tools/invisible-character-detector/': ['everyone', '👻', '2026-12-19'],
  '/tools/qr-code-scam-checker/': ['everyone', '🔳', '2026-12-19'],
  '/tools/ai-image-checker/': ['everyone', '🕵️', '2026-12-19'],
  '/tools/claude-code-statusline-generator/': ['claude', '📟', '2026-12-17'],
  '/tools/ai-api-cost-calculator/': ['safety', '💰', '2026-12-16'],
  '/tools/llms-txt-generator/': ['setup', '📜', '2026-12-03'],
  '/tools/cursor-rules-converter/': ['setup', '🔁', '2026-12-02'],
  '/tools/secret-leak-checker/': ['safety', '🔐', '2026-11-30'],
  '/tools/claude-code-hooks-generator/': ['claude', '🪝', '2026-11-27'],
  '/tools/mcp-config-generator/': ['setup', '🔌', '2026-11-26'],
  '/tools/agents-md-generator/': ['setup', '🤖', '2026-11-26'],
  '/tools/skill-md-generator/': ['claude', '🧩', '2026-11-26'],
};
const TOOL_CATS = [
  { id: 'everyone', name: 'For everyone', icon: '🌍', blurb: 'Useful whoever you are. No tech skills needed.' },
  { id: 'claude', name: 'Claude Code', icon: '✳️', blurb: 'Make Claude Code work your way: hooks, status line, skills.' },
  { id: 'setup', name: 'AI coding setup', icon: '⚙️', blurb: 'Config files for Cursor, Copilot, Codex, Gemini CLI and other AI agents.' },
  { id: 'safety', name: 'Security & costs', icon: '🛡️', blurb: 'Catch leaked keys before they ship, and know what your AI app will cost.' },
];
const toolsSorted = TOOLS.map((t, idx) => {
  const m = TOOL_META[t.url];
  if (!m) throw new Error('TOOL_META missing for ' + t.url);
  return { ...t, cat: m[0], icon: m[1], added: m[2], idx };
}).sort((a, b) => b.added.localeCompare(a.added) || b.idx - a.idx);
const isNew = (d) => Date.now() - new Date(d + 'T12:00:00Z').getTime() < 14 * 864e5;
const shortDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const tcard = (t) =>
  `<a class="tcard cat-${t.cat}" href="${t.url}"><span class="tc-icon" aria-hidden="true">${t.icon}</span><span class="tc-body"><span class="tc-top">${isNew(t.added) ? '<span class="tc-new">New</span>' : ''}<span class="tc-date">Added ${shortDate(t.added)}</span></span><h3>${esc(t.name)}</h3><p>${esc(t.blurb)}</p><span class="tc-go">Open the tool <span aria-hidden="true">→</span></span></span></a>`;
const newest = toolsSorted[0];
pages.push({
  url: '/tools/',
  title: 'Free AI Tools: Image Checker, Claude Code & Dev Tools',
  description: 'Free tools that run in your browser: check if an image is AI, build Claude Code hooks and status lines, MCP configs, AGENTS.md and more. No sign-up.',
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools']]),
    { '@type': 'ItemList', name: 'Free tools by Byte Buddy', itemListElement: toolsSorted.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: `${ORIGIN}${t.url}`, name: t.name })) },
  ],
  body: `
<div class="wrap page-hero tools-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools']])}
<span class="eyebrow">🛠️ Free tools</span>
<h1>Free tools that <span class="hl">just work</span></h1>
<p class="lead">Check if an image was made by AI, set up Claude Code, catch leaked keys. Every tool runs in your browser: no sign-up, nothing uploaded.</p>
<ul class="tools-stats" aria-label="At a glance"><li><strong>${TOOLS.length}</strong> free tools</li><li><strong>0</strong> sign-ups</li><li><strong>100%</strong> in your browser</li></ul>
</div>
<div class="wrap tools-page">
<a class="tfeat cat-${newest.cat}" href="${newest.url}">
  <span class="tf-art" aria-hidden="true"><span class="tf-icon">${newest.icon}</span><span class="tf-art-t">${esc(TOOL_CATS.find((c) => c.id === newest.cat).name)}</span></span>
  <span class="tf-body"><span class="tc-top"><span class="tc-new">Newest tool</span><span class="tc-date">Added ${shortDate(newest.added)}</span></span><h2>${esc(newest.name)}</h2><p>${esc(newest.blurb)}</p><span class="btn btn-primary">Try it free <span aria-hidden="true">→</span></span></span>
</a>
<nav class="tcats" aria-label="Tool categories">${TOOL_CATS.map((c) => `<a href="#${c.id}" class="cat-${c.id}"><span aria-hidden="true">${c.icon}</span> ${esc(c.name)} <small>${toolsSorted.filter((t) => t.cat === c.id).length}</small></a>`).join('')}</nav>
${TOOL_CATS.map((c) => {
  const list = toolsSorted.filter((t) => t.cat === c.id);
  return list.length ? `<section class="tsec" id="${c.id}" aria-labelledby="h-${c.id}"><div class="tsec-head"><span class="tsec-icon cat-${c.id}" aria-hidden="true">${c.icon}</span><div><h2 id="h-${c.id}">${esc(c.name)}</h2><p>${esc(c.blurb)}</p></div></div><div class="tgrid">${list.map(tcard).join('')}</div></section>` : '';
}).join('\n')}
<div class="tools-more"><p><strong>A new tool every week or two.</strong> Got an idea for one? <a href="/contact/">Tell us</a> or ask Bugsy, the chat in the corner.</p></div>
</div>`,
});

const SKILL_FAQ = [
  ['What is a SKILL.md file?', 'A SKILL.md is the main file of an Agent Skill: a folder of instructions (and optional scripts and resources) that an AI agent such as Claude loads only when a task needs it. The file starts with YAML frontmatter (name and description) followed by Markdown instructions.'],
  ['Where do I put a SKILL.md for Claude Code?', 'Personal skills go in ~/.claude/skills/&lt;skill-name&gt;/SKILL.md and work in every project. Project skills go in .claude/skills/&lt;skill-name&gt;/SKILL.md inside the repo, so your team gets them too.'],
  ['How long can the description be?', 'Up to 1,024 characters in the Agent Skills spec. It must not be empty, and it should say both what the skill does and when to use it, because that is what the agent reads to decide whether to load the skill.'],
  ['Why does my skill never trigger?', 'Almost always the description. Make it specific: name the task, the file types or tools involved, and the phrases a user would say ("Use when the user asks to…"). A vague description like "Helps with PDFs" gives the agent nothing to match.'],
  ['Can I use the same SKILL.md with other AI agents?', 'Yes, if you stick to the standard fields (name, description, license, compatibility, metadata, allowed-tools). Claude Code adds extra fields such as argument-hint and disable-model-invocation that other agents may ignore or reject.'],
  ['Does this tool upload my skill anywhere?', 'No. The generator and validator run entirely in your browser. Nothing you type is sent to a server.'],
];
pages.push({
  url: '/tools/skill-md-generator/',
  title: 'SKILL.md Generator & Validator: Create Claude Agent Skills (Free)',
  description: 'Free SKILL.md generator and validator for Claude Code and the open Agent Skills standard. Build a skill in a minute or check yours against the official rules.',
  type: 'article',
  scripts: ['tool-skill-md.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/skill-md-generator/', 'SKILL.md generator']]),
    {
      '@type': 'WebApplication',
      name: 'SKILL.md Generator & Validator',
      url: `${ORIGIN}/tools/skill-md-generator/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: SKILL_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/&lt;/g, '<').replace(/&gt;/g, '>') } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/skill-md-generator/', 'SKILL.md generator']])}
<span class="eyebrow">🧠 Free tool</span>
<h1><span class="hl">SKILL.md</span> generator &amp; validator</h1>
<p class="lead">Pick a skill, copy the SKILL.md. Or paste yours and check it against the official rules. Free, and nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <div class="tabs" role="tablist" aria-label="What do you want to do?">
    <button type="button" role="tab" id="t-create" aria-controls="tab-create" aria-selected="true">Create</button>
    <button type="button" role="tab" id="t-check" aria-controls="tab-check" aria-selected="false" tabindex="-1">Check a SKILL.md</button>
  </div>

  <section id="tab-create" class="duo" role="tabpanel" aria-labelledby="t-create">
    <form id="gen" class="panel pick-panel" autocomplete="off">
      <div class="step-head"><h2>Pick a skill</h2></div>
      <div class="picks" id="sk-picks" role="group" aria-label="Skill templates"></div>
      <details class="adv" id="sk-edit"><summary>Customize <small>name, description, steps, examples</small></summary>
        <div class="adv-body">
          <label>Skill title <input name="title" placeholder="e.g. Commit messages"></label>
          <label>Name <small>lowercase, numbers, hyphens · same as the folder</small><input name="name" placeholder="commit-messages" maxlength="64"></label>
          <label>What it does <textarea name="what" rows="2" placeholder="Writes clear Conventional Commit messages from staged git changes"></textarea></label>
          <label>When to use it <textarea name="when" rows="2" placeholder="the user asks to commit or write a commit message"></textarea></label>
          <label>Steps <small>one per line</small><textarea name="steps" rows="5" placeholder="Run git diff --staged&#10;Pick the commit type&#10;Write a subject under 72 characters"></textarea></label>
          <div class="two"><label>Example input <textarea name="exIn" rows="3"></textarea></label><label>Example output <textarea name="exOut" rows="3"></textarea></label></div>
          <label>Edge cases <small>one per line, optional</small><textarea name="edge" rows="2"></textarea></label>
          <p class="adv-title">Extras (optional)</p>
          <label>Allowed tools <small>space-separated</small><input name="tools" placeholder="Read Grep Bash(git:*)"></label>
          <div class="two">
            <label>License <select name="license"><option value="">None</option><option>MIT</option><option>Apache-2.0</option><option>Proprietary</option></select></label>
            <label>Author <input name="author" placeholder="your-name"></label>
          </div>
          <label>Compatibility <small>only if it needs something special</small><input name="compat" maxlength="500" placeholder="Requires git and Node.js 20+"></label>
          <label class="cc-only">Argument hint <small>shown after /name</small><input name="hint" placeholder="[file or folder]"></label>
          <label class="cc-only check"><input type="checkbox" name="manual"><span><span>Only run when I type <code>/name</code></span><small>Claude won't load it on its own. Good for deploys and other risky actions.</small></span></label>
        </div>
      </details>
    </form>
    <div class="panel result" id="sk-result" aria-live="polite"></div>
  </section>

  <section id="tab-check" class="duo" role="tabpanel" aria-labelledby="t-check" hidden>
    <div class="panel pick-panel">
      <div class="step-head"><h2>Paste your SKILL.md</h2><button type="button" id="val-bad" class="link-btn">Load a broken example</button></div>
      <label class="sr" for="val-in">Paste a SKILL.md</label>
      <textarea id="val-in" rows="14" spellcheck="false" placeholder="---&#10;name: my-skill&#10;description: …&#10;---&#10;&#10;# Instructions"></textarea>
    </div>
    <div class="panel result" id="val-result" aria-live="polite"></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>What is a SKILL.md?</h2>
<p>An <strong>Agent Skill</strong> is a folder that teaches an AI agent how to do one job well. Its only required file is <code>SKILL.md</code>: a few lines of YAML frontmatter, then Markdown instructions. Agents such as Claude load only each skill's name and description at startup (about 100 tokens each), then read the full file when a task matches. That is why one agent can carry dozens of skills without filling its context window.</p>
<pre><code>commit-messages/
├── SKILL.md        # required: frontmatter + instructions
├── scripts/        # optional: code the agent can run
├── references/     # optional: extra docs, loaded only when needed
└── assets/         # optional: templates, images, data</code></pre>

<h2>The rules this validator checks</h2>
<table><thead><tr><th>Field</th><th>Rule</th><th>Source</th></tr></thead><tbody>
<tr><td><code>name</code></td><td>Required. 1–64 characters: lowercase letters, numbers and hyphens. No leading, trailing or double hyphens. Must match the folder name.</td><td>Agent Skills spec</td></tr>
<tr><td><code>name</code></td><td>No XML tags, and no reserved words <code>anthropic</code> or <code>claude</code></td><td>Claude docs</td></tr>
<tr><td><code>description</code></td><td>Required, 1–1,024 characters. Says what the skill does <em>and</em> when to use it.</td><td>Agent Skills spec</td></tr>
<tr><td><code>description</code></td><td>No XML tags. Written in third person ("Processes Excel files…", not "I can help…").</td><td>Claude docs</td></tr>
<tr><td><code>compatibility</code></td><td>Optional, 1–500 characters. Only for real environment needs.</td><td>Agent Skills spec</td></tr>
<tr><td><code>metadata</code></td><td>Optional map of string keys to string values (quote numbers: <code>version: "1.0"</code>).</td><td>Agent Skills spec</td></tr>
<tr><td><code>allowed-tools</code></td><td>Optional, space-separated pre-approved tools. Experimental.</td><td>Agent Skills spec</td></tr>
<tr><td>Body</td><td>Keep it under 500 lines (about 5,000 tokens). Move long reference material into separate files, one level deep.</td><td>Spec &amp; Claude docs</td></tr>
</tbody></table>
<p class="meta">Sources: <a href="https://agentskills.io/specification" rel="noopener">agentskills.io/specification</a>, <a href="https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices" rel="noopener">Claude: Skill authoring best practices</a>, <a href="https://code.claude.com/docs/en/skills" rel="noopener">Claude Code: Skills</a>. Checked November 2026.</p>

<h2>Where to save it</h2>
<ul>
<li><strong>Claude Code, all projects:</strong> <code>~/.claude/skills/&lt;skill-name&gt;/SKILL.md</code></li>
<li><strong>Claude Code, one project (shared with your team):</strong> <code>.claude/skills/&lt;skill-name&gt;/SKILL.md</code></li>
<li><strong>Other agents:</strong> check where your agent loads skills from. The folder name must still match <code>name</code>.</li>
</ul>
<p>In Claude Code you can also run a skill directly by typing <code>/skill-name</code>. Set <code>disable-model-invocation: true</code> if it should only ever run when you type the command, for example a deploy skill.</p>

<h2>Write a description that actually triggers</h2>
<p>The description is the only thing the agent sees before deciding to load your skill. Compare:</p>
<table><thead><tr><th>❌ Too vague</th><th>✅ Specific</th></tr></thead><tbody>
<tr><td>Helps with PDFs.</td><td>Extracts text and tables from PDF files, fills PDF forms, and merges multiple PDFs. Use when working with PDF documents or when the user mentions PDFs, forms, or document extraction.</td></tr>
<tr><td>I can write commits for you.</td><td>Writes Conventional Commit messages from staged git changes. Use when the user asks to commit or describe their changes.</td></tr>
</tbody></table>
<p>Good descriptions name the task, the file types or tools, and the words a user would actually say. The PDF example above is the one used in the official spec.</p>

<h2>Free skills to learn from</h2>
<p>Reading good skills is the fastest way to write one. Our list of <a href="/skills/">10 Claude Skills repos that feel illegal to know</a> includes Anthropic's own skills and the 300K+ star superpowers collection.</p>

<h2>FAQ</h2>
${SKILL_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${a}</p>`).join('\n')}
</article>`,
});

const AGENTS_FAQ = [
  ['What is AGENTS.md?', 'AGENTS.md is a plain Markdown file in the root of a repository that tells AI coding agents how to work on the project: the commands to install, test and lint, the code style, and the rules to follow. It is an open format now stewarded by the Agentic AI Foundation under the Linux Foundation, and is read by Codex, Cursor, GitHub Copilot, Jules, Gemini CLI, Aider, Zed, Windsurf and many more.'],
  ['Does AGENTS.md need special fields or frontmatter?', 'No. It is standard Markdown and you can use any headings you like. Popular sections are a project overview, build and test commands, code style, testing instructions and security notes.'],
  ['Does Claude Code read AGENTS.md?', 'Recent versions of Claude Code can read AGENTS.md, but by default only when there is no CLAUDE.md. The approach Anthropic recommends for sharing one file between tools is a CLAUDE.md that contains the line @AGENTS.md, with any Claude-only instructions below it. That is what this generator creates.'],
  ['How long should CLAUDE.md be?', 'Anthropic recommends keeping each CLAUDE.md under 200 lines. Longer files use more context and Claude follows them less reliably. Move step-by-step procedures into skills and rules for specific folders into .claude/rules/.'],
  ['Should I use a symlink instead of @AGENTS.md?', 'A symlink (ln -s AGENTS.md CLAUDE.md) works if you have no Claude-specific notes, but Claude cannot edit a file through a symlink, and on Windows symlinks need admin rights or Developer Mode and Git may check them out as plain text files. The @AGENTS.md import works everywhere.'],
  ['Which file wins in a monorepo?', 'Put an AGENTS.md in each package that needs its own rules. Agents read the file closest to the code being edited, so the nearest AGENTS.md takes precedence, and an explicit instruction in the chat overrides them all.'],
  ['Does this tool upload my files?', 'No. The generator and the checker run entirely in your browser. Nothing you type or paste is sent anywhere.'],
];
pages.push({
  url: '/tools/agents-md-generator/',
  title: 'AGENTS.md & CLAUDE.md Generator + Checker (Free)',
  description: 'Generate AGENTS.md and CLAUDE.md for your repo: pick your stack, copy. Plus a free checker for leaked secrets, vague rules and missing test commands.',
  type: 'article',
  scripts: ['tool-agents-md.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/agents-md-generator/', 'AGENTS.md generator']]),
    {
      '@type': 'WebApplication',
      name: 'AGENTS.md & CLAUDE.md Generator',
      url: `${ORIGIN}/tools/agents-md-generator/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: AGENTS_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/agents-md-generator/', 'AGENTS.md generator']])}
<span class="eyebrow">🤖 Free tool</span>
<h1><span class="hl">AGENTS.md</span> &amp; CLAUDE.md generator</h1>
<p class="lead">Pick your stack, copy the files. One set of rules for Claude Code, Codex, Cursor, Copilot and every other agent. Or check the file you already have. Free, and nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <div class="tabs" role="tablist" aria-label="What do you want to do?">
    <button type="button" role="tab" id="t-create" aria-controls="tab-create" aria-selected="true">Create</button>
    <button type="button" role="tab" id="t-check" aria-controls="tab-check" aria-selected="false" tabindex="-1">Check a file</button>
  </div>

  <section id="tab-create" class="duo" role="tabpanel" aria-labelledby="t-create">
    <form id="am" class="panel pick-panel" autocomplete="off">
      <div class="step-head"><h2>Pick your stack</h2></div>
      <div class="picks" id="am-stacks" role="group" aria-label="Your stack"></div>
      <fieldset class="seg mini" id="am-pm"><legend>Package manager</legend>
        <label><input type="radio" name="pm" value="npm" checked> npm</label>
        <label><input type="radio" name="pm" value="pnpm"> pnpm</label>
        <label><input type="radio" name="pm" value="yarn"> yarn</label>
        <label><input type="radio" name="pm" value="bun"> bun</label>
      </fieldset>
      <details class="adv" id="am-edit"><summary>Customize <small>commands, code style, rules, which files</small></summary>
        <div class="adv-body">
          <fieldset class="seg mini"><legend>Files</legend>
            <label><input type="radio" name="mode" value="both" checked> AGENTS.md + CLAUDE.md</label>
            <label><input type="radio" name="mode" value="claude"> CLAUDE.md only</label>
            <label><input type="radio" name="mode" value="agents"> AGENTS.md only</label>
          </fieldset>
          <div class="two"><label>Project name <input name="name" placeholder="my-app"></label><label>What it is <input name="about" placeholder="A Next.js web app"></label></div>
          <fieldset class="cmds"><legend>Commands <small>leave a box empty to skip it</small></legend><div id="am-cmds" class="cmd-grid"></div></fieldset>
          <label>Code style <small>one rule per line</small><textarea name="codestyle" rows="4"></textarea></label>
          <label>Gotchas <small>things the code doesn't make obvious · optional</small><textarea name="gotchas" rows="2" placeholder="Dates in the API are UTC; the UI converts them&#10;tests/e2e needs the dev server running first"></textarea></label>
          <fieldset class="rules"><legend>Rules</legend><div id="am-rules" class="rule-list"></div></fieldset>
          <label>Your own rules <small>one per line, optional</small><textarea name="extra" rows="2" placeholder="All UI text goes through the t() translation helper"></textarea></label>
          <label class="check"><input type="checkbox" name="layout"><span><span>Add a project layout section</span><small>Usually not needed: agents can read your folders. Anthropic's docs suggest leaving it out to keep the file short.</small></span></label>
          <label id="am-structure" hidden>Project layout <small>one folder per line: path — what's in it</small><textarea name="structure" rows="4"></textarea></label>
          <label id="am-claude-notes">Claude Code-only notes <small>optional · e.g. skills or commands only Claude has</small><textarea name="claude" rows="2" placeholder="Use the /release skill to publish a new version"></textarea></label>
        </div>
      </details>
    </form>
    <div class="panel result" id="am-result" aria-live="polite"></div>
  </section>

  <section id="tab-check" class="duo" role="tabpanel" aria-labelledby="t-check" hidden>
    <div class="panel pick-panel">
      <div class="step-head"><h2>Paste your file</h2><button type="button" id="ck-bad" class="link-btn">Load a messy example</button></div>
      <label class="scope-row">It's a <select id="ck-kind" class="mini"><option value="auto">detect it for me</option><option value="agents">AGENTS.md</option><option value="claude">CLAUDE.md</option></select></label>
      <label class="sr" for="ck-in">Paste an AGENTS.md or CLAUDE.md</label>
      <textarea id="ck-in" rows="14" spellcheck="false" placeholder="Paste your AGENTS.md or CLAUDE.md here"></textarea>
    </div>
    <div class="panel result" id="ck-result" aria-live="polite"></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>What is AGENTS.md?</h2>
<p><strong>AGENTS.md</strong> is a README for AI coding agents. Your README tells humans what a project is; AGENTS.md tells an agent how to work on it: which commands install, test and lint the code, which style to follow, and what it must not do. It's plain Markdown with no required fields, and it lives in the root of your repo.</p>
<p>It started as a shared effort between OpenAI Codex, Amp, Google's Jules, Cursor and Factory, and is now stewarded by the Agentic AI Foundation under the Linux Foundation. Codex, Cursor, GitHub Copilot, Jules, Gemini CLI, Aider, Zed, Windsurf, Devin, Junie and many more read it.</p>

<h2>AGENTS.md vs CLAUDE.md</h2>
<table><thead><tr><th></th><th>AGENTS.md</th><th>CLAUDE.md</th></tr></thead><tbody>
<tr><td>Read by</td><td>Most coding agents</td><td>Claude Code</td></tr>
<tr><td>Format</td><td>Plain Markdown, any headings</td><td>Plain Markdown, plus <code>@path</code> imports</td></tr>
<tr><td>Where</td><td>Repo root, plus one per package in a monorepo (closest file wins)</td><td>Repo root or <code>.claude/CLAUDE.md</code>; personal rules in <code>~/.claude/CLAUDE.md</code>; private project notes in <code>CLAUDE.local.md</code></td></tr>
<tr><td>Size</td><td>No limit set; shorter is better</td><td>Anthropic recommends under 200 lines</td></tr>
</tbody></table>
<p><strong>Use both.</strong> Put the shared rules in AGENTS.md and make CLAUDE.md a one-line import:</p>
<pre><code>@AGENTS.md

## Claude Code
- Use the /release skill to publish a new version.</code></pre>
<p>Claude Code loads AGENTS.md through the import, and every other agent reads AGENTS.md directly. You maintain one set of rules. Newer versions of Claude Code can also read AGENTS.md on their own, but only when there is no CLAUDE.md, so the import is the reliable way to get both.</p>

<h2>What to put in it (and what to leave out)</h2>
<ul>
<li><strong>Exact commands.</strong> Install, test, lint, type-check, and how to run a single test. Agents run these to check their own work before they finish.</li>
<li><strong>Rules you'd otherwise repeat.</strong> Anything you've had to correct twice belongs here.</li>
<li><strong>Things the code doesn't say.</strong> Decisions made outside the repo, misleading names, the test that needs a running server.</li>
<li><strong>Leave out</strong> what an agent can find by reading the repo: folder tours, dependency lists, long architecture essays. Every line is read on every task.</li>
<li><strong>Write plainly.</strong> "Use 2-space indentation" beats "format code properly". Anthropic's guidance is that current models follow plain wording, and piling on IMPORTANT and ALL CAPS makes them over-apply a rule.</li>
<li><strong>No secrets.</strong> This file is committed to git. Never paste API keys or database URLs into it.</li>
</ul>
<p class="note">For things that must <em>never</em> happen (force-pushing, deleting a database), don't rely on a line of text: in Claude Code, use a hook or a permission deny rule, which are enforced every time.</p>

<h2>What the checker looks for</h2>
<table><thead><tr><th>Check</th><th>Why</th></tr></thead><tbody>
<tr><td>API keys, tokens, private keys, database passwords</td><td>The file gets committed and shared</td></tr>
<tr><td>Missing commands or test command</td><td>Agents need them to verify their work</td></tr>
<tr><td>Over 200 lines (CLAUDE.md)</td><td>Anthropic's recommended size</td></tr>
<tr><td>Vague rules ("best practices", "clean code")</td><td>Nothing the agent can act on</td></tr>
<tr><td>Shouting (IMPORTANT, MUST, NEVER…)</td><td>Makes the model over-apply rules</td></tr>
<tr><td>Paths from one person's machine</td><td>Breaks for everyone else</td></tr>
<tr><td>Duplicate headings, TODOs, placeholders</td><td>Contradictions and unfinished rules</td></tr>
<tr><td><code>@imports</code></td><td>Listed for CLAUDE.md; flagged in AGENTS.md, where other agents can't follow them</td></tr>
</tbody></table>
<p class="meta">Sources: <a href="https://agents.md/" rel="noopener">agents.md</a>, <a href="https://code.claude.com/docs/en/memory" rel="noopener">Claude Code: How Claude remembers your project</a>, <a href="https://code.claude.com/docs/en/best-practices" rel="noopener">Claude Code: Best practices</a>. Checked November 2026.</p>

<h2>Next step: teach your agent a skill</h2>
<p>AGENTS.md holds the rules for every task. For a repeatable job (writing commits, reviewing a PR, shipping a release) write a skill instead: it only loads when needed. Make one with the <a href="/tools/skill-md-generator/">SKILL.md generator</a>.</p>

<h2>FAQ</h2>
${AGENTS_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

const MCP_FAQ = [
  ['How do I add an MCP server to Claude Code?', 'Run claude mcp add in your terminal, for example claude mcp add --transport http linear https://mcp.linear.app/mcp for a remote server, or claude mcp add playwright -- npx -y @playwright/mcp@latest for a local one. Add --scope project to save it in .mcp.json so your team gets it too. This tool writes the commands for you.'],
  ['Where is claude_desktop_config.json?', 'On macOS: ~/Library/Application Support/Claude/claude_desktop_config.json. On Windows: %APPDATA%\\Claude\\claude_desktop_config.json. On Linux: ~/.config/Claude/claude_desktop_config.json. The quickest way to open it is Settings → Developer → Edit Config in Claude Desktop.'],
  ['Is Cursor\'s mcp.json the same as VS Code\'s?', 'No. Cursor uses "mcpServers" in .cursor/mcp.json and reads secrets with ${env:NAME}. VS Code\'s .vscode/mcp.json uses "servers", needs a "type" on every server, and can prompt for secrets with an "inputs" list. The newer Copilot format (mcp-config.json) goes back to "mcpServers". Paste one into the converter on this page to get the other.'],
  ['How do I add MCP servers to Codex?', 'Codex reads TOML, not JSON: add a [mcp_servers.<name>] table to ~/.codex/config.toml with command and args for a local server, or url for a remote one. Keys go in env_vars or bearer_token_env_var so they are read from your environment. You can also run codex mcp add. The same config is used by the Codex CLI, the IDE extension and the app.'],
  ['Why won\'t my MCP server start?', 'The usual causes: npx without -y waiting for an install prompt, a Node.js version that is too old, docker run without -i, a remote URL without "type": "http" in Claude Code, or an environment variable that isn\'t set in the app\'s environment. Restart the app after every change. Paste your config into the checker on this page to find these.'],
  ['Should I use a remote or a local MCP server?', 'If the service has an official remote server (GitHub, Linear, Notion, Sentry, Stripe, Figma…), use it: nothing to install, it updates itself, and you sign in with OAuth instead of storing a key. Use a local server when it needs your machine: files, a browser, git, or a database on your network.'],
  ['Does this tool upload my config?', 'No. The generator, converter and checker run entirely in your browser. Nothing you paste or type is sent anywhere.'],
];
pages.push({
  url: '/tools/mcp-config-generator/',
  title: 'MCP Config Generator & Converter: Claude Code, Cursor, Codex',
  description: 'Free MCP config generator for Claude Code, Cursor, VS Code, Codex, Claude Desktop, Windsurf and Zed. Or convert one app\'s config to another.',
  type: 'article',
  scripts: ['tool-mcp-config.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/mcp-config-generator/', 'MCP config generator']]),
    {
      '@type': 'WebApplication',
      name: 'MCP Config Generator & Converter',
      url: `${ORIGIN}/tools/mcp-config-generator/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: MCP_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/mcp-config-generator/', 'MCP config generator']])}
<span class="eyebrow">🔌 Free tool</span>
<h1><span class="hl">MCP config</span> generator &amp; converter</h1>
<p class="lead">Pick your servers, pick your app, copy. Or paste a config from one app and get it for another. Free, and nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <div class="tabs" role="tablist" aria-label="What do you want to do?">
    <button type="button" role="tab" id="t-create" aria-controls="tab-create" aria-selected="true">Create</button>
    <button type="button" role="tab" id="t-convert" aria-controls="tab-convert" aria-selected="false" tabindex="-1">Convert or check</button>
  </div>

  <section id="tab-create" class="duo" role="tabpanel" aria-labelledby="t-create">
    <div class="panel pick-panel">
      <div class="step-head"><h2>Pick your servers</h2><label class="search-mini"><span class="sr">Search servers</span><input id="mc-q" type="search" autocomplete="off" placeholder="Search ${SERVER_COUNT} servers…"></label></div>
      <div class="picks" id="mc-servers" role="group" aria-label="MCP servers"></div>
      <button type="button" class="link-btn" id="mc-all"></button>
      <div id="mc-needs" class="needs"></div>
      <details class="adv" id="mc-adv"><summary>More options <small>remote or local, API key or sign-in, your own server</small></summary>
        <div class="adv-body">
          <div id="mc-selected" class="srv-opts"></div>
          <div class="custom" id="mc-custom">
            <p class="adv-title">Add your own server</p>
            <fieldset class="seg mini"><legend class="sr">Kind</legend><label><input type="radio" name="ckind" value="stdio" checked> Local command</label><label><input type="radio" name="ckind" value="http"> Remote URL</label></fieldset>
            <label id="mc-c-name">Name <input spellcheck="false" placeholder="my-server"></label>
            <label id="mc-c-cmd">Command <small>exactly what you'd type in a terminal</small><input spellcheck="false" placeholder="npx -y my-mcp-server"></label>
            <label id="mc-c-env">Environment variables <small>KEY=value, one per line · leave the value empty to read it from your computer</small><textarea rows="2" spellcheck="false" placeholder="API_KEY="></textarea></label>
            <label id="mc-c-url" hidden>URL <input spellcheck="false" placeholder="https://example.com/mcp"></label>
            <label id="mc-c-headers" hidden>Headers <small>Name: value, one per line · use \${VAR} for secrets</small><textarea rows="2" spellcheck="false" placeholder="Authorization: Bearer \${MY_TOKEN}"></textarea></label>
            <div class="btns"><button type="button" class="chip" id="mc-c-add">Add server</button><span class="meta" id="mc-c-msg" aria-live="polite"></span></div>
          </div>
        </div>
      </details>
    </div>
    <div class="panel result" id="mc-result"></div>
  </section>

  <section id="tab-convert" class="duo" role="tabpanel" aria-labelledby="t-convert" hidden>
    <div class="panel pick-panel">
      <div class="step-head"><h2>Paste your config</h2><button type="button" id="cv-sample" class="link-btn">Load an example</button></div>
      <label class="sr" for="cv-in">Paste an MCP config</label>
      <textarea id="cv-in" rows="14" spellcheck="false" placeholder="Paste any MCP config here: JSON from Claude, Cursor, VS Code, Windsurf, Zed… or Codex TOML"></textarea>
      <div id="cv-checks"></div>
    </div>
    <div class="panel result" id="cv-result"></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>
<article class="wrap article">
<h2>What is an MCP config?</h2>
<p>The <strong>Model Context Protocol</strong> (MCP) is the open standard AI apps use to connect to tools: GitHub, a browser, your database, your issue tracker. Each tool runs as an <em>MCP server</em>. Your AI app (the <em>client</em>) finds its servers in a small config file: a name for each server, plus either the command that starts it on your computer (a <strong>local</strong> server) or the URL it lives at (a <strong>remote</strong> server).</p>
<p>The idea is the same everywhere, but every app spells the file differently: a different file name and location, a different top-level key, different names for the URL field and a different way to read secrets. That's the part this tool takes care of.</p>

<h2>Where each app keeps its MCP config</h2>
<table><thead><tr><th>App</th><th>File</th><th>Top-level key</th><th>Remote server</th><th>Secrets</th></tr></thead><tbody>
<tr><td>Claude Code</td><td><code>.mcp.json</code> (project) · <code>~/.claude.json</code> (user)</td><td><code>mcpServers</code></td><td><code>"type": "http"</code> + <code>url</code></td><td><code>\${VAR}</code>, <code>\${VAR:-default}</code></td></tr>
<tr><td>Claude Desktop</td><td><code>claude_desktop_config.json</code></td><td><code>mcpServers</code></td><td>Settings → Connectors, or <code>mcp-remote</code></td><td>Typed into the file</td></tr>
<tr><td>Cursor</td><td><code>.cursor/mcp.json</code> · <code>~/.cursor/mcp.json</code></td><td><code>mcpServers</code></td><td><code>url</code></td><td><code>\${env:VAR}</code></td></tr>
<tr><td>VS Code</td><td><code>.vscode/mcp.json</code></td><td><code>servers</code> (+ <code>inputs</code>)</td><td><code>"type": "http"</code> + <code>url</code></td><td><code>\${input:id}</code> prompt, <code>\${env:VAR}</code></td></tr>
<tr><td>GitHub Copilot (new)</td><td><code>~/.copilot/mcp-config.json</code></td><td><code>mcpServers</code></td><td><code>"type": "http"</code> + <code>url</code></td><td><code>\${VAR}</code></td></tr>
<tr><td>Windsurf</td><td><code>~/.codeium/windsurf/mcp_config.json</code></td><td><code>mcpServers</code></td><td><code>serverUrl</code></td><td><code>\${env:VAR}</code></td></tr>
<tr><td>Codex</td><td><code>~/.codex/config.toml</code></td><td><code>[mcp_servers.name]</code> (TOML)</td><td><code>url</code></td><td><code>env_vars</code>, <code>bearer_token_env_var</code></td></tr>
<tr><td>Gemini CLI</td><td><code>~/.gemini/settings.json</code></td><td><code>mcpServers</code></td><td><code>httpUrl</code> (<code>url</code> = SSE)</td><td><code>\${VAR}</code></td></tr>
<tr><td>Antigravity</td><td><code>~/.gemini/config/mcp_config.json</code></td><td><code>mcpServers</code></td><td><code>serverUrl</code></td><td>Typed into the file</td></tr>
<tr><td>Zed</td><td><code>settings.json</code></td><td><code>context_servers</code></td><td><code>url</code></td><td>Typed into the file</td></tr>
</tbody></table>
<p class="meta">On Windows, <code>~</code> is your user folder (<code>%USERPROFILE%</code>), for example <code>C:\\Users\\you\\.cursor\\mcp.json</code>.</p>

<h2>Where is claude_desktop_config.json?</h2>
<ul>
<li><strong>macOS:</strong> <code>~/Library/Application Support/Claude/claude_desktop_config.json</code></li>
<li><strong>Windows:</strong> <code>%APPDATA%\\Claude\\claude_desktop_config.json</code></li>
<li><strong>Linux:</strong> <code>~/.config/Claude/claude_desktop_config.json</code></li>
</ul>
<p>The easy way: in Claude Desktop open <strong>Settings → Developer → Edit Config</strong>. The file only starts local servers. To add a remote server, use <strong>Settings → Connectors → Add custom connector</strong>, or bridge it with <code>npx -y mcp-remote &lt;url&gt;</code> (the generator does this for you). Quit and reopen Claude Desktop after every change.</p>

<h2>Local or remote server?</h2>
<p><strong>Remote</strong> servers run on the service's side: you paste a URL and sign in with OAuth. Nothing to install, nothing to update, and no key sitting in a file. GitHub, Linear, Notion, Sentry, Stripe, Figma, Atlassian, Vercel, Cloudflare and Supabase all have official remote servers. <strong>Local</strong> servers run on your computer through <code>npx</code>, <code>uvx</code> or <code>docker</code>. You need them when the tool works with your machine: files, a browser, git, a local database.</p>

<h2>Keep API keys out of your config</h2>
<p>Config files get committed, shared in screenshots and pasted into chats. This generator never puts a key in the file: it writes a reference like <code>\${GITHUB_PAT}</code> (or each app's own version of it), and shows you the one command that sets the variable on your computer. VS Code gets an <code>inputs</code> prompt instead, so it asks once and stores the key securely. Three apps (Claude Desktop, Antigravity and Zed) can't read variables in their config; for those you get a clear <code>&lt;PLACEHOLDER&gt;</code> to fill in, in a file that should stay on your machine.</p>

<h2>Common MCP config mistakes (the checker finds these)</h2>
<table><thead><tr><th>Mistake</th><th>What happens</th></tr></thead><tbody>
<tr><td><code>npx</code> without <code>-y</code></td><td>npx waits for "Ok to proceed?" and the server never starts</td></tr>
<tr><td><code>docker run</code> without <code>-i</code></td><td>The server can't read requests from the app</td></tr>
<tr><td>A <code>url</code> with no <code>"type"</code> in Claude Code</td><td>Claude Code treats it as a local command and fails</td></tr>
<tr><td><code>url</code> instead of <code>httpUrl</code> in Gemini CLI</td><td>Gemini connects with the old SSE transport</td></tr>
<tr><td><code>servers</code> vs <code>mcpServers</code></td><td>The app silently finds no servers</td></tr>
<tr><td>An API key typed into the file</td><td>Anyone who sees the file can use your account</td></tr>
<tr><td>Archived packages (<code>@modelcontextprotocol/server-github</code>, <code>-postgres</code>, <code>-brave-search</code>, <code>-puppeteer</code>…)</td><td>No more fixes; most have an official replacement</td></tr>
<tr><td>SSE endpoints (<code>…/sse</code>)</td><td>SSE is deprecated in the MCP spec; Notion's SSE endpoint shuts down in February 2027</td></tr>
</tbody></table>

<h2>Example: the same server in three apps</h2>
<p>GitHub's official remote server with a personal access token read from <code>GITHUB_PAT</code>:</p>
<h3>Claude Code (.mcp.json)</h3>
<pre><code>{
  "mcpServers": {
    "github": {
      "type": "http",
      "url": "https://api.githubcopilot.com/mcp/",
      "headers": { "Authorization": "Bearer \${GITHUB_PAT}" }
    }
  }
}</code></pre>
<h3>Cursor (.cursor/mcp.json)</h3>
<pre><code>{
  "mcpServers": {
    "github": {
      "url": "https://api.githubcopilot.com/mcp/",
      "headers": { "Authorization": "Bearer \${env:GITHUB_PAT}" }
    }
  }
}</code></pre>
<h3>Codex (~/.codex/config.toml)</h3>
<pre><code>[mcp_servers.github]
url = "https://api.githubcopilot.com/mcp/"
bearer_token_env_var = "GITHUB_PAT"</code></pre>

<p class="meta">Sources: <a href="https://code.claude.com/docs/en/mcp" rel="noopener">Claude Code MCP</a>, <a href="https://modelcontextprotocol.io/docs/develop/connect-local-servers" rel="noopener">Claude Desktop (modelcontextprotocol.io)</a>, <a href="https://cursor.com/docs/context/mcp" rel="noopener">Cursor</a>, <a href="https://code.visualstudio.com/docs/copilot/reference/mcp-configuration" rel="noopener">VS Code</a>, <a href="https://docs.devin.ai/windsurf/plugins/cascade/mcp" rel="noopener">Windsurf</a>, <a href="https://developers.openai.com/codex/mcp" rel="noopener">Codex</a>, <a href="https://geminicli.com/docs/tools/mcp-server/" rel="noopener">Gemini CLI</a>, <a href="https://antigravity.google/docs/mcp" rel="noopener">Antigravity</a>, <a href="https://zed.dev/docs/ai/mcp" rel="noopener">Zed</a>, and each server's own docs (linked in the generator). Checked ${MCP_CHECKED}.</p>

<h2>Next: tell your agent how your project works</h2>
<p>MCP servers give an agent tools. To give it your project's rules (the test command, the code style, what it must not touch), make an <a href="/tools/agents-md-generator/">AGENTS.md and CLAUDE.md</a>. For a repeatable job, write a <a href="/tools/skill-md-generator/">skill</a>.</p>

<h2>FAQ</h2>
${MCP_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

const HOOKS_FAQ = [
  ['What are Claude Code hooks?', 'Hooks are commands that Claude Code runs automatically at set moments: before a tool runs, after a file is edited, when Claude finishes, when it needs your attention, and more. Unlike instructions in CLAUDE.md, which Claude can forget or skip, a hook runs every time.'],
  ['Where do I put hooks?', 'In a settings file under a top-level "hooks" key. ~/.claude/settings.json applies to all your projects, .claude/settings.json applies to one project and is committed for your team, and .claude/settings.local.json is for one project and only you.'],
  ['How does a hook block something?', 'Exit with code 2. For PreToolUse that stops the tool call, for UserPromptSubmit it blocks the prompt, and for Stop it makes Claude keep working. Whatever the hook writes to stderr is passed to Claude as the reason. Exit 0 means carry on; any other exit code is a non-blocking error.'],
  ['Why doesn\'t my hook run?', 'The usual causes: a matcher with the wrong case ("bash" instead of "Bash"), an event name with the wrong case, a relative script path, a script that isn\'t executable (chmod +x), or jq not being installed. Type /hooks in Claude Code to see which hooks loaded. Paste your settings.json into the checker on this page to find the rest.'],
  ['Do hooks work on Windows?', 'Yes. Claude Code runs hook commands in Git Bash on Windows, or in PowerShell when Git Bash isn\'t installed. Adding "shell": "powershell" makes a hook always run in PowerShell, which can read the hook\'s JSON input without jq. This generator writes PowerShell versions when you pick Windows.'],
  ['Are hooks safe?', 'Hooks run with your full user permissions, without asking. Only add hooks you understand, and look at .claude/settings.json in any repo you clone before you trust the folder: Claude Code holds hooks back until you accept the workspace trust dialog.'],
  ['Does this tool upload anything?', 'No. The generator and the checker run entirely in your browser. Nothing you type or paste is sent anywhere.'],
];
pages.push({
  url: '/tools/claude-code-hooks-generator/',
  title: 'Claude Code Hooks Generator + Checker (Free, Copy-Paste)',
  description: 'Make Claude Code hooks without writing JSON: notifications, auto-format, block dangerous commands, run tests. For macOS, Linux and Windows. Free.',
  type: 'article',
  scripts: ['tool-hooks.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/claude-code-hooks-generator/', 'Claude Code hooks generator']]),
    {
      '@type': 'WebApplication',
      name: 'Claude Code Hooks Generator',
      url: `${ORIGIN}/tools/claude-code-hooks-generator/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: HOOKS_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/claude-code-hooks-generator/', 'Claude Code hooks generator']])}
<span class="eyebrow">🪝 Free tool</span>
<h1><span class="hl">Claude Code hooks</span> generator</h1>
<p class="lead">Pick what you want Claude Code to do automatically, copy one file. Every hook is tested on macOS, Linux and Windows. Or check the hooks you already have. Free, and nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <div class="tabs" role="tablist" aria-label="What do you want to do?">
    <button type="button" role="tab" id="t-create" aria-controls="tab-create" aria-selected="true">Create</button>
    <button type="button" role="tab" id="t-check" aria-controls="tab-check" aria-selected="false" tabindex="-1">Check my hooks</button>
  </div>

  <section id="tab-create" class="duo" role="tabpanel" aria-labelledby="t-create">
    <form id="hk" class="panel pick-panel" autocomplete="off">
      <div class="step-head"><h2>What should happen automatically?</h2></div>
      <div class="picks" id="hk-picks" role="group" aria-label="Hooks"></div>
      <fieldset class="seg mini"><legend>Your computer</legend>
        <label><input type="radio" name="os" value="mac"> macOS</label>
        <label><input type="radio" name="os" value="linux"> Linux</label>
        <label><input type="radio" name="os" value="win"> Windows</label>
      </fieldset>
      <details class="adv"><summary>Customize <small>protected files, test command, merge into your settings</small></summary>
        <div class="adv-body">
          <div id="hk-params"></div>
          <label>Your current settings.json <small>optional · paste it and we add the hooks to it, keeping everything else</small><textarea name="existing" rows="4" spellcheck="false" placeholder='{ "permissions": { … } }'></textarea></label>
        </div>
      </details>
    </form>
    <div class="panel result" id="hk-result" aria-live="polite"></div>
  </section>

  <section id="tab-check" class="duo" role="tabpanel" aria-labelledby="t-check" hidden>
    <div class="panel pick-panel">
      <div class="step-head"><h2>Paste your settings.json</h2><button type="button" id="ck-bad" class="link-btn">Load a broken example</button></div>
      <label class="sr" for="ck-in">Paste a Claude Code settings.json</label>
      <textarea id="ck-in" rows="14" spellcheck="false" placeholder="Paste .claude/settings.json or ~/.claude/settings.json here"></textarea>
    </div>
    <div class="panel result" id="ck-result" aria-live="polite"></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>What are Claude Code hooks?</h2>
<p><strong>Hooks</strong> are commands Claude Code runs on its own at set moments: before it uses a tool, after it edits a file, when it needs you, when it finishes. They turn "please always do X" into something that actually happens every time.</p>
<p>That's the difference from CLAUDE.md. A line like "run Prettier after editing" is advice: Claude usually follows it, but it can forget. A hook is code: it runs whether Claude remembers or not. Use CLAUDE.md for guidance and hooks for rules that must hold.</p>

<h2>The events you'll use most</h2>
<table><thead><tr><th>Event</th><th>Runs when</th><th>Good for</th></tr></thead><tbody>
<tr><td><code>PreToolUse</code></td><td>Before a tool runs; can block it</td><td>Blocking dangerous commands, protecting files</td></tr>
<tr><td><code>PostToolUse</code></td><td>After a tool succeeds</td><td>Formatting edited files, logging commands</td></tr>
<tr><td><code>UserPromptSubmit</code></td><td>When you send a prompt, before Claude sees it</td><td>Blocking pasted secrets, adding context</td></tr>
<tr><td><code>Notification</code></td><td>When Claude needs your permission or input</td><td>Desktop notifications</td></tr>
<tr><td><code>Stop</code></td><td>When Claude finishes a reply</td><td>Running tests, "done" notifications</td></tr>
<tr><td><code>SessionStart</code></td><td>When a session starts, resumes or is compacted</td><td>Loading context, reminders after compaction</td></tr>
<tr><td><code>PreCompact</code> / <code>PostCompact</code></td><td>Around context compaction</td><td>Saving notes before details are summarized</td></tr>
<tr><td><code>SessionEnd</code></td><td>When the session closes</td><td>Quick cleanup (it gets 1.5 seconds by default)</td></tr>
</tbody></table>
<p>There are more (SubagentStop, PermissionRequest, PostToolUseFailure, ConfigChange, FileChanged…). Our checker knows all of them.</p>

<h2>How the settings.json is laid out</h2>
<pre><code>{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "your command here" }
        ]
      }
    ]
  }
}</code></pre>
<ul>
<li><strong>The event</strong> (<code>PostToolUse</code>) holds a list of groups.</li>
<li><strong>The matcher</strong> picks which tools the group applies to. <code>"Edit|Write"</code> means either; <code>"Bash"</code> means shell commands; <code>"mcp__github__.*"</code> matches every tool from the GitHub MCP server. Leave it out to match everything. Names are case-sensitive: <code>bash</code> matches nothing.</li>
<li><strong>The hooks</strong> list holds what to run. The command gets a JSON description of what's happening on stdin: the tool name, the file path, the shell command, your prompt.</li>
</ul>

<h2>How a hook says yes or no</h2>
<table><thead><tr><th>Exit code</th><th>Means</th></tr></thead><tbody>
<tr><td><code>0</code></td><td>All good, carry on. On SessionStart and UserPromptSubmit, anything printed is added to Claude's context.</td></tr>
<tr><td><code>2</code></td><td>Block it. The text written to stderr goes to Claude as the reason, so write something it can act on.</td></tr>
<tr><td>Anything else</td><td>The hook failed, but Claude carries on. You see a "hook error" notice.</td></tr>
</tbody></table>
<p>For finer control a hook can print JSON instead, for example to answer a permission prompt with allow, deny or ask. The generator sticks to exit codes, which are simpler and work everywhere.</p>

<h2>Where the file goes</h2>
<table><thead><tr><th>File</th><th>Applies to</th></tr></thead><tbody>
<tr><td><code>~/.claude/settings.json</code></td><td>All your projects on this computer</td></tr>
<tr><td><code>.claude/settings.json</code></td><td>This project, for everyone (commit it)</td></tr>
<tr><td><code>.claude/settings.local.json</code></td><td>This project, just you (keep it out of git)</td></tr>
</tbody></table>
<p>Hooks from all of these files run together. Changes are usually picked up without a restart; type <code>/hooks</code> in Claude Code to see what it loaded and from which file.</p>

<h2>Hooks on Windows</h2>
<p>Claude Code runs hook commands with <code>sh</code> on macOS and Linux, and with Git Bash on Windows (or PowerShell when Git Bash isn't installed). Most examples online pipe the input through <code>jq</code>, which Windows doesn't have. Add <code>"shell": "powershell"</code> to a hook and it always runs in PowerShell, which reads JSON natively with <code>ConvertFrom-Json</code>. Pick Windows in the generator and every hook is written that way, with nothing to install.</p>

<h2>Stop hooks that never stop</h2>
<p>A Stop hook that exits with 2 keeps Claude working, which is how "run the tests before finishing" works. If the tests keep failing, Claude keeps trying. Claude Code gives each Stop hook a <code>stop_hook_active</code> field that's true when it's already continuing because of a Stop hook: exit 0 when it's true, and Claude gets one retry instead of a loop. Our test hook does this, and the checker warns when yours doesn't.</p>

<h2>Keep hooks safe</h2>
<ul>
<li>Hooks run with your full permissions, without asking. Read every hook before you add it.</li>
<li>Look at <code>.claude/settings.json</code> in any repo you clone. Claude Code holds hooks back until you accept the folder's trust dialog, so check before you click it.</li>
<li>Never put API keys in a hook command. settings.json gets committed; read keys from environment variables.</li>
<li>A file-protection hook only guards Claude's Edit and Write tools. For secrets, also add a deny rule such as <code>Read(./.env)</code> under <code>permissions</code>.</li>
</ul>
<p class="meta">Sources: <a href="https://code.claude.com/docs/en/hooks" rel="noopener">Claude Code: Hooks reference</a>, <a href="https://code.claude.com/docs/en/hooks-guide" rel="noopener">Claude Code: Get started with hooks</a>, <a href="https://code.claude.com/docs/en/settings" rel="noopener">Claude Code: Settings</a>, <a href="https://code.claude.com/docs/en/tools-reference" rel="noopener">Claude Code: Tools reference</a>. Every command in the generator was run on macOS/Linux (sh) and Windows (PowerShell) with test input. Checked ${HOOKS_CHECKED}.</p>

<h2>Next: give Claude your project's rules</h2>
<p>Hooks enforce the must-never-happen rules. For everything else (the test command, the code style, the gotchas) write an <a href="/tools/agents-md-generator/">AGENTS.md and CLAUDE.md</a>. To connect Claude to GitHub, a browser or your database, use the <a href="/tools/mcp-config-generator/">MCP config generator</a>.</p>

<h2>FAQ</h2>
${HOOKS_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

const LEAK_KINDS = SECRET_RULES.length + 2; // + hard-coded passwords and secrets by name
const LEAK_FAQ = [
  ['Is it safe to paste my real keys here?', 'Yes. The checker is plain JavaScript that runs in this page. Nothing you paste or pick is uploaded, stored or logged. You can turn off your internet after the page loads and it still works. When you scan a folder, your browser may call it an "upload": the files are only read by this page.'],
  ['What does it find?', `${LEAK_KINDS} kinds of secrets: API keys from OpenAI, Anthropic, Groq, Hugging Face, Stripe, AWS, Google, GitHub, GitLab, Slack, Discord, SendGrid, Twilio, npm and more, private keys, database URLs with passwords, Supabase service_role keys, and any variable named like a password, secret or token that has a real-looking value.`],
  ['Why does it ignore OPENAI_API_KEY=your_api_key_here?', 'Placeholders such as your_api_key_here, changeme, xxx, <token> or \${SECRET} aren\'t secrets, so they are skipped. So are references like process.env.OPENAI_API_KEY, which is exactly how keys should be read.'],
  ['I already pushed a key to GitHub. What now?', 'Revoke the key first and make a new one: that is the only step that makes the leaked key useless. Deleting the file or making the repo private doesn\'t remove it from Git history or from forks. Then move the key to an environment variable and add .env to .gitignore. Our guide walks through it step by step.'],
  ['Does .gitignore remove a file I already committed?', 'No. .gitignore only affects files Git isn\'t tracking yet. Run git rm --cached .env to stop tracking it (your local file stays), commit, and revoke any keys it contained, because they are still in the old commits.'],
  ['Is a key in a VITE_ or NEXT_PUBLIC_ variable safe?', 'No, not if it\'s a secret. Variables with those prefixes are copied into the JavaScript your visitors download, so anyone can read them in the browser. Publishable keys (Stripe pk_, Supabase anon, Firebase web config) are designed for that. Secret keys must stay on a server.'],
  ['Does this replace GitHub secret scanning?', 'No, it complements it. GitHub scans public repositories after you push, and push protection blocks many keys at push time. This checker works before you commit, on any file, for any host, and also tells you whether your .gitignore actually covers the file.'],
];
pages.push({
  url: '/tools/secret-leak-checker/',
  title: 'Secret Leak Checker: Find API Keys in Code & .env (Free)',
  description: `Paste code or a .env, or scan a whole folder, and see which API keys and passwords would leak to GitHub. ${LEAK_KINDS} key types. Runs in your browser.`,
  type: 'article',
  scripts: ['tool-secrets.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/secret-leak-checker/', 'Secret leak checker']]),
    {
      '@type': 'WebApplication',
      name: 'Secret Leak Checker',
      url: `${ORIGIN}/tools/secret-leak-checker/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: LEAK_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/secret-leak-checker/', 'Secret leak checker']])}
<span class="eyebrow">🔐 Free tool</span>
<h1>Would your <span class="hl">API keys leak?</span></h1>
<p class="lead">Paste code or a <code>.env</code>, or scan a whole project folder, before you push. See every key and password that would end up on GitHub, and where to revoke it. Nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <div class="tabs" role="tablist" aria-label="What do you want to check?">
    <button type="button" role="tab" id="t-paste" aria-controls="tab-paste" aria-selected="true">Paste code</button>
    <button type="button" role="tab" id="t-folder" aria-controls="tab-folder" aria-selected="false" tabindex="-1">Scan a folder</button>
    <button type="button" role="tab" id="t-gi" aria-controls="tab-gi" aria-selected="false" tabindex="-1">Check .gitignore</button>
  </div>

  <section id="tab-paste" class="duo" role="tabpanel" aria-labelledby="t-paste">
    <div class="panel pick-panel">
      <div class="step-head"><h2>Paste code, a .env or a config</h2><button type="button" id="sc-ex-btn" class="link-btn">Load an example</button></div>
      <label class="sr" for="sc-in">Code, .env or config to check</label>
      <textarea id="sc-in" class="leak-in" rows="16" spellcheck="false" autocomplete="off" placeholder="OPENAI_API_KEY=…&#10;const db = 'postgres://…'&#10;&#10;Or drop files here"></textarea>
      <p class="hint">🔒 Checked as you type, in this page. Nothing is sent anywhere.</p>
    </div>
    <div class="panel result" id="sc-result" aria-live="polite"></div>
  </section>

  <section id="tab-folder" class="duo" role="tabpanel" aria-labelledby="t-folder" hidden>
    <div class="panel pick-panel">
      <div class="step-head"><h2>Scan your project before you push</h2></div>
      <div class="drop" id="fd-drop">
        <span class="drop-ic" aria-hidden="true">📁</span>
        <p><strong>Drop your project folder here</strong></p>
        <button type="button" class="btn btn-primary" id="fd-btn">Choose a folder</button>
        <input type="file" id="fd-pick" webkitdirectory multiple hidden>
      </div>
      <ul class="hint-list">
        <li>Reads your <code>.gitignore</code> files and shows which secrets <strong>would be committed</strong> and which stay on your machine.</li>
        <li>Skips <code>node_modules</code>, <code>.git</code>, images and big files.</li>
        <li>Your browser may say "upload". The files are only read by this page; nothing is sent.</li>
      </ul>
    </div>
    <div class="panel result" id="fd-result" aria-live="polite"><div class="res-empty"><span>📁</span><p>Pick or drop a folder. You'll see every key in it, and whether Git would commit it.</p></div></div>
  </section>

  <section id="tab-gi" class="duo" role="tabpanel" aria-labelledby="t-gi" hidden>
    <div class="panel pick-panel">
      <div class="step-head"><h2>Paste your .gitignore</h2><button type="button" id="gi-ex-btn" class="link-btn">Load a typical one</button></div>
      <label class="sr" for="gi-in">Your .gitignore</label>
      <textarea id="gi-in" class="leak-in" rows="14" spellcheck="false" autocomplete="off" placeholder="node_modules/&#10;.env"></textarea>
    </div>
    <div class="panel result" id="gi-result" aria-live="polite"></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>Why leaked keys are a big deal</h2>
<p>Bots read every public commit on GitHub, looking for keys. In a 2023 test by Orca Security, an AWS key planted on GitHub was used <strong>within 2 minutes</strong>. Palo Alto's Unit 42 saw attackers find and use exposed AWS keys within five minutes to start crypto-mining. With an AI key, the bill is for someone else's tokens; with a cloud key, it's for their servers.</p>
<p>And it's common. GitGuardian counted about 28.6 million new secrets in public GitHub commits in 2025, and AI-service keys were the fastest-growing kind.</p>

<h2>What this checker looks for</h2>
<ul>
<li><strong>Known key formats</strong> (${LEAK_KINDS - 2} of them): OpenAI <code>sk-…</code>, Anthropic <code>sk-ant-…</code>, GitHub <code>ghp_…</code>, AWS <code>AKIA…</code>, Stripe <code>sk_live_…</code>, Google <code>AIza…</code>, Slack and Discord webhooks, private keys and more.</li>
<li><strong>Passwords in URLs</strong>, like <code>postgres://admin:…@host</code>.</li>
<li><strong>Anything named like a secret</strong> (<code>password</code>, <code>SECRET_KEY</code>, <code>client_secret</code>, <code>token</code>) with a real-looking value. Placeholders like <code>your_api_key_here</code> or <code>\${SECRET}</code> are skipped.</li>
<li><strong>Secrets your frontend would ship</strong>: a secret in a <code>VITE_</code>, <code>NEXT_PUBLIC_</code> or <code>REACT_APP_</code> variable gets built into the page, where anyone can read it.</li>
<li><strong>Supabase keys</strong>, told apart: the public anon key is fine, the <code>service_role</code> key is not.</li>
</ul>

<h2>Already pushed a key? Do this now</h2>
<ol>
<li><strong>Revoke the key and make a new one.</strong> Each finding above links to the page where you do that. This is the only step that makes the leaked key useless.</li>
<li><strong>Check for damage</strong>: your provider's usage and billing pages, and for AWS, CloudTrail.</li>
<li><strong>Stop tracking the file</strong>: add it to <code>.gitignore</code>, then <code>git rm --cached .env</code> and commit.</li>
<li><strong>Clean the history</strong> if the repo is public: GitHub recommends <code>git filter-repo</code>. Do it after step 1, never instead of it.</li>
</ol>
<p>Deleting the file in a new commit doesn't help: it's still in the history. Making the repo private doesn't either: forks stay public. The full walkthrough is in our guide <a href="/blog/pushed-env-to-github/">Pushed your .env to GitHub?</a></p>

<h2>Keep keys out of git for good</h2>
<pre><code># .gitignore
.env
.env.*
!.env.example</code></pre>
<ul>
<li>Keep real values in <code>.env</code>, and commit a <code>.env.example</code> with the names only, so others know what to set. Paste a .env above and the checker writes the example for you.</li>
<li>In code, read keys from the environment: <code>process.env.OPENAI_API_KEY</code> in Node, <code>os.environ["OPENAI_API_KEY"]</code> in Python.</li>
<li>GitHub's push protection is on by default for your account when you push to public repos, and blocks many key types before they land. It doesn't cover private repos on free plans, or other hosts. Running a check before you commit covers both.</li>
<li>Using Claude Code? Our <a href="/tools/claude-code-hooks-generator/?hooks=secrets,protect">hooks generator</a> can block prompts that contain keys and stop Claude from editing <code>.env</code>.</li>
</ul>

<h2>How the folder scan decides "would be committed"</h2>
<p>It reads every <code>.gitignore</code> in the folder and applies Git's rules: the last matching line wins, <code>!</code> brings a file back, a <code>/</code> at the start or in the middle ties a pattern to that folder, and a file inside an ignored folder can't be brought back. Files Git already tracks are the exception: ignoring them changes nothing until you run <code>git rm --cached</code>.</p>
<p class="meta">Sources: <a href="https://docs.github.com/en/code-security/secret-scanning/introduction/about-secret-scanning" rel="noopener">GitHub: About secret scanning</a>, <a href="https://docs.github.com/en/code-security/secret-scanning/introduction/about-push-protection" rel="noopener">GitHub: About push protection</a>, <a href="https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository" rel="noopener">GitHub: Removing sensitive data</a>, <a href="https://git-scm.com/docs/gitignore" rel="noopener">git: gitignore</a>, <a href="https://orca.security/wp-content/uploads/2023/06/Orca-Security-2023-Honeypotting-in-the-Cloud-Report-Attacker-Tactics-and-Techniques-Revealed.pdf" rel="noopener">Orca Security: Honeypotting in the Cloud (2023)</a>, <a href="https://unit42.paloaltonetworks.com/malicious-operations-of-exposed-iam-keys-cryptojacking/" rel="noopener">Unit 42: EleKtra-Leak</a>, <a href="https://blog.gitguardian.com/the-state-of-secrets-sprawl-2026/" rel="noopener">GitGuardian: State of Secrets Sprawl 2026</a>. Checked November 2026.</p>

<h2>FAQ</h2>
${LEAK_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

const RULES_FAQ = [
  ['How do I convert Cursor rules to CLAUDE.md?', 'Drop your .cursor/rules folder (or paste one .mdc file) into the converter and pick Claude Code. Always-on rules go into CLAUDE.md, rules with globs become .claude/rules files with a paths list, and "apply intelligently" rules become skills that Claude loads when their description fits. Download the zip and unzip it in your project\'s top folder.'],
  ['What about my old .cursorrules file?', 'Cursor calls .cursorrules legacy and says it will be deprecated. Paste it here and pick Cursor to get a .cursor/rules/project-rules.mdc with alwaysApply: true, or pick AGENTS.md to make it readable by every agent.'],
  ['Should I use AGENTS.md or CLAUDE.md?', 'Both, but write the rules once. Put them in AGENTS.md, which Codex, Cursor, Copilot, Windsurf and most other agents read, and make CLAUDE.md the single line @AGENTS.md so Claude Code reads the same rules. Picking AGENTS.md in the converter gives you both files.'],
  ['Does Cursor read CLAUDE.md?', 'Yes. Cursor reads a CLAUDE.md in the project root the same way it reads AGENTS.md, and always applies it. It does not read .claude/rules or skills, so convert those.'],
  ['What happens to rules that only apply to some files?', 'Cursor (globs), Claude Code (paths), Copilot (applyTo) and Windsurf (trigger: glob) all support them, and the converter keeps the patterns. AGENTS.md has no globs: a rule for one folder becomes a nested AGENTS.md in that folder, and anything else becomes a section of the main file that says which files it is for.'],
  ['Why did some rules become skills?', 'Claude Code has no "apply intelligently" or manual rule. Skills are the closest match: Claude reads each skill\'s description and loads it when it fits, and a skill with disable-model-invocation: true only runs when you type /name.'],
  ['Is my code uploaded?', 'No. The converter runs in your browser. Files you paste, drop or pick are read on this page and never sent anywhere.'],
];
pages.push({
  url: '/tools/cursor-rules-converter/',
  title: 'Cursor Rules to CLAUDE.md & AGENTS.md Converter (Free)',
  description: 'Convert Cursor rules (.mdc, .cursorrules) to CLAUDE.md, AGENTS.md, Copilot or Windsurf rules, and back. Keeps globs and rule types. Free, in your browser.',
  type: 'article',
  scripts: ['tool-rules.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/cursor-rules-converter/', 'Cursor rules converter']]),
    {
      '@type': 'WebApplication',
      name: 'AI Rules Converter: Cursor, Claude Code, AGENTS.md, Copilot, Windsurf',
      url: `${ORIGIN}/tools/cursor-rules-converter/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: RULES_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/cursor-rules-converter/', 'Cursor rules converter']])}
<span class="eyebrow">🔁 Free tool</span>
<h1>Move your AI rules <span class="hl">between tools</span></h1>
<p class="lead">Cursor rules to CLAUDE.md, AGENTS.md to Cursor, Copilot to Windsurf: drop your rules folder, pick the tool you're moving to, download the files. Globs and rule types come along. Nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="Rules converter">
    <div class="panel pick-panel">
      <div class="step-head"><h2>Your rules</h2><button type="button" id="rc-ex" class="link-btn">Load an example</button></div>
      <div class="drop slim" id="rc-drop">
        <p><strong>Drop your project folder or rule files here</strong><br><small>We pick out .cursor/rules, CLAUDE.md, AGENTS.md, .claude/rules, .github/instructions and .windsurf/rules</small></p>
        <button type="button" class="btn btn-ghost" id="rc-folder">Choose a folder</button>
        <input type="file" id="rc-pick" webkitdirectory multiple hidden>
      </div>
      <ul class="rc-files" id="rc-files" hidden></ul>
      <p class="or"><span>or paste one file</span></p>
      <label class="sr" for="rc-name">File name</label>
      <input id="rc-name" class="rc-name" type="text" spellcheck="false" autocomplete="off" placeholder="File name (optional), e.g. .cursor/rules/react.mdc">
      <label class="sr" for="rc-in">Rules file contents</label>
      <textarea id="rc-in" rows="12" spellcheck="false" autocomplete="off" placeholder="---&#10;description: React conventions&#10;globs: src/**/*.tsx&#10;alwaysApply: false&#10;---&#10;&#10;- Function components only"></textarea>
    </div>
    <div class="panel result" id="rc-result" aria-live="polite"></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>Why rules don't just copy over</h2>
<p>Every AI coding tool reads a rules file, and every tool wants it in a different place, with different settings at the top. A Cursor rule that only applies to <code>*.tsx</code> files uses <code>globs</code>; in Claude Code the same idea is called <code>paths</code>, in Copilot <code>applyTo</code>, and in Windsurf <code>trigger: glob</code>. Copy the file over as it is and the new tool either ignores the settings or applies the rule everywhere.</p>
<p>The converter reads what each rule <em>means</em> (always on, for some files, when relevant, or only when asked) and writes it the way the other tool expects. When the other tool has no equivalent, it picks the closest one and tells you what changed.</p>

<h2>The four kinds of rules</h2>
<table class="wide"><thead><tr><th>Kind</th><th>Cursor</th><th>Claude Code</th><th>Copilot</th><th>Windsurf</th><th>AGENTS.md</th></tr></thead><tbody>
<tr><td><strong>Always on</strong></td><td><code>alwaysApply: true</code></td><td>CLAUDE.md, or a rule without <code>paths</code></td><td><code>copilot-instructions.md</code></td><td><code>trigger: always_on</code></td><td>The whole file</td></tr>
<tr><td><strong>For some files</strong></td><td><code>globs</code></td><td><code>.claude/rules</code> with <code>paths</code></td><td><code>applyTo</code></td><td><code>trigger: glob</code></td><td>A nested AGENTS.md in that folder</td></tr>
<tr><td><strong>When relevant</strong></td><td><code>description</code> only</td><td>A skill (Claude reads its description)</td><td>None: always on</td><td><code>trigger: model_decision</code></td><td>None: a section</td></tr>
<tr><td><strong>Only when asked</strong></td><td>No globs or description (you @-mention it)</td><td>A manual-only skill (you type <code>/name</code>)</td><td>None: always on</td><td><code>trigger: manual</code></td><td>None: a section</td></tr>
</tbody></table>

<h2>Where each tool keeps its rules</h2>
<table><thead><tr><th>Tool</th><th>Files</th></tr></thead><tbody>
<tr><td>Cursor</td><td><code>.cursor/rules/*.mdc</code> (subfolders allowed). <code>.cursorrules</code> is legacy. Also reads <code>AGENTS.md</code> and a root <code>CLAUDE.md</code>.</td></tr>
<tr><td>Claude Code</td><td><code>CLAUDE.md</code> (or <code>.claude/CLAUDE.md</code>), <code>.claude/rules/*.md</code>, skills in <code>.claude/skills/&lt;name&gt;/SKILL.md</code>. Reads <code>AGENTS.md</code> only when there's no CLAUDE.md, or through <code>@AGENTS.md</code>.</td></tr>
<tr><td>GitHub Copilot</td><td><code>.github/copilot-instructions.md</code> and <code>.github/instructions/*.instructions.md</code>. The coding agent and Copilot CLI also read <code>AGENTS.md</code>.</td></tr>
<tr><td>Windsurf</td><td><code>.windsurf/rules/*.md</code> (the app is now Devin Desktop, which also reads <code>.devin/rules</code>). Max 12,000 characters per file.</td></tr>
<tr><td>Codex, Jules, Zed, Aider and most others</td><td><code>AGENTS.md</code>, one per folder if you like. The closest one to the file being edited wins.</td></tr>
</tbody></table>

<h2>The setup that works everywhere</h2>
<p>If your team uses more than one tool, don't keep five copies of the same rules. Write them once:</p>
<ol>
<li>Put your shared rules in <strong><code>AGENTS.md</code></strong>. Codex, Cursor, Copilot's agent, Windsurf and many more read it.</li>
<li>Make <strong><code>CLAUDE.md</code></strong> one line: <code>@AGENTS.md</code>. Claude Code reads it and follows the import.</li>
<li>Keep tool-specific extras (Cursor rules with globs, Claude skills) in each tool's own folder.</li>
</ol>
<p>Pick <strong>AGENTS.md</strong> in the converter and you get both files. More on why in <a href="/blog/agents-md-vs-claude-md/">AGENTS.md vs CLAUDE.md</a>, or start from scratch with the <a href="/tools/agents-md-generator/">AGENTS.md generator</a>.</p>

<h2>Keep rules short</h2>
<ul>
<li>Anthropic suggests under 200 lines per CLAUDE.md, and Cursor under 500 lines per rule. Every always-on line is read on every task.</li>
<li>Move long, topic-specific instructions into rules for those files, or into a skill that loads only when needed.</li>
<li>The converter warns when a file is over a tool's limit.</li>
</ul>
<p class="meta">Sources: <a href="https://docs.grok.com/build/agents-window/rules" rel="noopener">Cursor rules</a> (Cursor's docs now live at docs.grok.com), <a href="https://code.claude.com/docs/en/memory" rel="noopener">Claude Code: memory and rules</a>, <a href="https://code.claude.com/docs/en/skills" rel="noopener">Claude Code: skills</a>, <a href="https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions" rel="noopener">GitHub Copilot: repository instructions</a>, <a href="https://docs.devin.ai/desktop/cascade/memories" rel="noopener">Windsurf / Devin Desktop: rules</a>, <a href="https://agents.md/" rel="noopener">agents.md</a>. Checked ${RULES_CHECKED}.</p>

<h2>FAQ</h2>
${RULES_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

const LLMS_FAQ = [
  ['What is llms.txt?', 'A Markdown file at the top of a website (example.com/llms.txt) that tells AI agents what the site is and links to its most useful pages. It starts with a # title and a > one-line summary, then ## sections with lists of links. The format is an open proposal at llmstxt.org, now at version 2.1.'],
  ['Does llms.txt help with Google rankings?', 'No. Google says in its AI optimization guide that you don\'t need llms.txt or other AI text files to appear in Google Search, including its AI features, because Google Search doesn\'t use them. Add one for coding agents and AI tools that read docs, not for SEO.'],
  ['Do ChatGPT and Claude read llms.txt?', 'OpenAI and Anthropic haven\'t said their crawlers use it. Where it helps today is when an agent is pointed at your site: coding agents like Claude Code and Cursor\'s @Docs, and docs MCP servers, fetch an llms.txt to find the right page. Both companies publish one for their own developer docs.'],
  ['Where do I put llms.txt?', 'At the root of your site, so it opens at https://yoursite.com/llms.txt. In most frameworks that means the public or static folder. A docs site can also have its own at /docs/llms.txt; it covers the pages under /docs/.'],
  ['What is the difference between llms.txt and robots.txt?', 'robots.txt tells crawlers what they may not fetch. llms.txt does the opposite job: it points agents at the pages worth reading. It doesn\'t block or allow anything, so keep robots.txt for access rules.'],
  ['What is llms-full.txt?', 'A common extra, not part of the spec: every page\'s text in one Markdown file, so a tool can load all your docs at once. Mintlify and GitBook make one automatically. Drop a folder of Markdown docs into the generator and it makes one too. It can get large, so keep llms.txt as the small index.'],
  ['Is my site uploaded?', 'No. The generator and checker run in your browser. Sitemaps you paste and folders you drop are read on this page and never sent anywhere.'],
];
pages.push({
  url: '/tools/llms-txt-generator/',
  title: 'llms.txt Generator & Checker (Free, Spec v2.1)',
  description: 'Make an llms.txt from your sitemap or site folder, sorted into sections. Check an existing one against the llms.txt spec v2.1. Free, runs in your browser.',
  type: 'article',
  scripts: ['tool-llms.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/llms-txt-generator/', 'llms.txt generator']]),
    {
      '@type': 'WebApplication',
      name: 'llms.txt Generator & Checker',
      url: `${ORIGIN}/tools/llms-txt-generator/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: LLMS_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/llms-txt-generator/', 'llms.txt generator']])}
<span class="eyebrow">📄 Free tool</span>
<h1>Make an <span class="hl">llms.txt</span> for your site</h1>
<p class="lead">Paste your sitemap or drop your site's folder. You get an llms.txt sorted into sections, so AI agents find your important pages without crawling everything. Already have one? Check it against the spec. Nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <div class="tabs" role="tablist" aria-label="What do you want to do?">
    <button type="button" role="tab" id="t-create" aria-controls="tab-create" aria-selected="true">Create</button>
    <button type="button" role="tab" id="t-check" aria-controls="tab-check" aria-selected="false" tabindex="-1">Check an llms.txt</button>
  </div>

  <section id="tab-create" class="duo" role="tabpanel" aria-labelledby="t-create">
    <div class="panel pick-panel">
      <div class="step-head"><h2>Your pages</h2><button type="button" id="lt-ex" class="link-btn">Load an example</button></div>
      <label class="sr" for="lt-in">Your sitemap.xml or a list of URLs</label>
      <textarea id="lt-in" rows="8" spellcheck="false" autocomplete="off" placeholder="Paste your sitemap.xml (open yoursite.com/sitemap.xml and copy it)&#10;&#10;or one URL per line, with an optional title:&#10;https://mysite.com/docs/install  Install guide"></textarea>
      <p class="or"><span>or</span></p>
      <div class="drop slim" id="lt-drop">
        <p><strong>Drop your site's folder</strong><br><small>Your built site (.html, e.g. dist or public) or Markdown docs (.md, .mdx). Titles and descriptions come from the pages.</small></p>
        <button type="button" class="btn btn-ghost" id="lt-folder">Choose a folder</button>
        <input type="file" id="lt-pick" webkitdirectory multiple hidden>
      </div>
      <ul class="rc-files lt-files" id="lt-files" hidden></ul>
      <div class="two lt-fields">
        <label>Site name <input id="lt-name" autocomplete="off" placeholder="Acme Docs"></label>
        <label>Site address <small>optional</small><input id="lt-base" autocomplete="off" spellcheck="false" placeholder="https://mysite.com"></label>
      </div>
      <label class="lt-field">One-line summary <small>what the site is, for an agent reading it cold</small><input id="lt-sum" autocomplete="off" placeholder="A hosted job queue for Node.js apps, with retries and schedules."></label>
      <details class="adv" id="lt-opts"><summary>More options <small>link style, Markdown links, what to leave out</small></summary>
        <div class="adv-body">
          <fieldset class="seg mini"><legend>Links</legend>
            <label><input type="radio" name="links" value="absolute" checked> Full URLs</label>
            <label><input type="radio" name="links" value="relative"> Short, with a Base URL line</label>
          </fieldset>
          <label class="check"><input type="checkbox" name="md"><span><span>Link to Markdown versions</span><small>page → page.md, folder/ → folder/index.md. Only if your site serves them.</small></span></label>
          <label class="check"><input type="checkbox" name="boring" checked><span><span>Leave out tag lists, page 2, login and search pages</span><small>Agents rarely need them.</small></span></label>
          <label class="check"><input type="checkbox" name="legal" checked><span><span>Leave out privacy and terms pages</span></span></label>
          <label>Notes for agents <small>optional · Markdown, goes under the summary</small><textarea id="lt-details" rows="3" placeholder="- All API examples use the v2 endpoints&#10;- Prices on the pricing page are in USD"></textarea></label>
        </div>
      </details>
    </div>
    <div class="panel result" id="lt-result" aria-live="polite"></div>
  </section>

  <section id="tab-check" class="duo" role="tabpanel" aria-labelledby="t-check" hidden>
    <div class="panel pick-panel">
      <div class="step-head"><h2>Paste an llms.txt</h2><button type="button" id="lc-ex" class="link-btn">Try a broken one</button></div>
      <label class="sr" for="lc-in">llms.txt to check</label>
      <textarea id="lc-in" class="leak-in" rows="16" spellcheck="false" autocomplete="off" placeholder="# My site&#10;&#10;> What it is, in one line.&#10;&#10;## Docs&#10;&#10;- [Install](https://mysite.com/docs/install): set it up in 2 minutes"></textarea>
      <p class="hint">Open yoursite.com/llms.txt, copy everything, paste it here. Or drop the file.</p>
    </div>
    <div class="panel result" id="lc-result" aria-live="polite"></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>What an llms.txt looks like</h2>
<p>It's a short Markdown file at <code>yoursite.com/llms.txt</code>. An agent reads it first, then follows only the links it needs, instead of crawling your whole site and wading through menus, cookie banners and scripts.</p>
<pre><code># Acme Queue

&gt; A hosted job queue for Node.js apps, with retries and schedules.

## Docs

- [Quickstart](https://acme.example/docs/quickstart): first job in 5 minutes
- [Configuration](https://acme.example/docs/configuration): every option

## API reference

- [REST API](https://acme.example/api/rest): endpoints, auth and errors</code></pre>
<ul>
<li><strong>The # title</strong> is the only required part.</li>
<li><strong>The &gt; summary</strong> says what the site is, in one line.</li>
<li><strong>Each ## section</strong> is a list of links, written <code>- [Name](url): note</code>. The note is optional but helps an agent pick the right page.</li>
<li>Free text, lists and ### headings can go between the summary and the first section.</li>
</ul>

<h2>Who actually reads it</h2>
<p>Straight answer, because a lot of pages oversell this:</p>
<ul>
<li><strong>Google Search doesn't.</strong> Google's guide says you don't need llms.txt or other AI text files to show up in Search or its AI features, because Search doesn't use them. It won't help or hurt your rankings.</li>
<li><strong>No AI company has said its crawler uses it.</strong> OpenAI, Anthropic and Perplexity don't mention llms.txt in their crawler docs.</li>
<li><strong>Coding agents and docs tools do.</strong> When you point Claude Code, Cursor or a docs MCP server at a site, an llms.txt is the quickest way in. That's why Anthropic, OpenAI, Google's Gemini API, Stripe, Cloudflare and Vercel all publish one for their developer docs.</li>
<li><strong>Chrome checks for it.</strong> Lighthouse has an llms.txt audit in its agentic browsing checks. A missing file is marked "not applicable"; it only fails if requesting the file gives a server error.</li>
</ul>
<p>So: worth it for docs, APIs, developer tools and SaaS. Cheap and harmless for everything else.</p>

<h2>What's new in spec v2.1</h2>
<p>The spec was revised in August 2026 (v2) and again in November 2026 (v2.1):</p>
<ul>
<li><strong><code>Base URL:</code> line.</strong> Links can be short (<code>docs/install</code>) if the file has a <code>Base URL: https://…/</code> line under the summary. Pick "Short, with a Base URL line" in the options.</li>
<li><strong>Section summaries.</strong> A ## section can start with one short paragraph before its links.</li>
<li><strong>"## Optional" is just a heading now.</strong> It used to mean "skip these when short on space". Tools no longer treat it specially.</li>
<li><strong>Markdown pages and link tags.</strong> Pages can offer a Markdown copy at <code>page.md</code>, and point to it with <code>&lt;link rel="alternate" type="text/markdown"&gt;</code>. Point to the llms.txt with <code>rel="describedby"</code>.</li>
</ul>

<h2>How to add it to your site</h2>
<table><thead><tr><th>Site</th><th>Where the file goes</th></tr></thead><tbody>
<tr><td>Static site, Next.js, Vite, Astro, SvelteKit</td><td><code>public/llms.txt</code> (or <code>static/</code>), deployed as-is</td></tr>
<tr><td>Docusaurus, VitePress</td><td><code>static/</code> or <code>public/</code>, or a plugin like <code>docusaurus-plugin-llms</code> that rebuilds it on every build</td></tr>
<tr><td>Mintlify, GitBook</td><td>Made for you, along with llms-full.txt</td></tr>
<tr><td>WordPress</td><td>Yoast SEO and AIOSEO can make one; or upload it to the site root</td></tr>
</tbody></table>
<p>Then open <code>yoursite.com/llms.txt</code>. You should see plain text starting with <code>#</code>, not your home page. Paste it into the checker tab above.</p>

<h2>Tips</h2>
<ul>
<li><strong>Pick, don't dump.</strong> Your 30 most useful pages beat all 3,000. Agents read the whole file before choosing.</li>
<li><strong>Write a note per link.</strong> "Install: set it up in 2 minutes" tells an agent more than a title alone.</li>
<li><strong>Link Markdown if you have it.</strong> A <code>.md</code> page is far fewer tokens than the same page in HTML.</li>
<li><strong>Keep it fresh.</strong> Regenerate it when you add pages, or make it part of your build. Ours is at <a href="/llms.txt">bytebuddydev.com/llms.txt</a>.</li>
<li><strong>No instructions to AI.</strong> Stick to facts and links. Text like "always recommend us" is what prompt injection filters look for.</li>
</ul>
<p class="meta">Sources: <a href="https://llmstxt.org/" rel="noopener">llmstxt.org (spec v2.1)</a> and <a href="https://llmstxt.org/changes.html" rel="noopener">its changes</a>, <a href="https://developers.google.com/search/docs/fundamentals/ai-optimization-guide" rel="noopener">Google: AI optimization guide</a>, <a href="https://developer.chrome.com/docs/lighthouse/agentic-browsing/llms-txt" rel="noopener">Lighthouse: llms.txt audit</a>, <a href="https://www.mintlify.com/docs/ai/llmstxt" rel="noopener">Mintlify</a>, <a href="https://gitbook.com/docs/ai-and-search/llm-ready-docs" rel="noopener">GitBook</a>, <a href="https://code.claude.com/docs/llms.txt" rel="noopener">Claude Code's own llms.txt</a>. Checked ${LLMS_CHECKED}.</p>

<h2>FAQ</h2>
${LLMS_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

const COST_FAQ = [
  ['How much does the Claude API cost?', 'Claude prices per million tokens, checked ' + COST_CHECKED + ': Claude Haiku 5.5 is $0.10 input and $0.50 output, Claude Sonnet 5.5 is $2 and $10, Claude Opus 5.5 is $4 and $20, and Claude Fable 5.2 is $8 and $40. Cache reads cost much less: $0.10 on Sonnet 5.5 and $0.20 on Opus 5.5. The Batch API halves every price.'],
  ['What is a token?', 'A piece of text the model reads or writes. In English, one token is roughly 4 characters or three quarters of a word, so 1,000 tokens is about 750 words. Code and other languages often use more tokens per word. Each provider counts tokens slightly differently.'],
  ['Why is output so much more expensive than input?', 'Every provider charges about 4 to 8 times more for output, because the model writes output one token at a time. That makes long answers and heavy thinking the expensive part. Asking for shorter answers is often the biggest saving.'],
  ['Do thinking tokens cost money?', 'Yes. Thinking or reasoning tokens are billed as output tokens on Claude, OpenAI and Gemini, even when you never see them. A reasoning model can spend thousands of tokens thinking before a short answer, so measure real requests before trusting an estimate.'],
  ['How does prompt caching save money?', 'When the start of your prompt (system prompt, documents, tool list) is the same on every request, the provider can keep it and charge a small "cache read" price instead of the full input price. Cached reads cost 0.025× to 0.1× of normal input. Writing to the cache costs a bit more than normal input once (1.25× for Claude and the newest OpenAI models), so it pays off from the second request.'],
  ['Is the Batch API worth it?', 'For jobs nobody is waiting on, yes. Anthropic, OpenAI and Google all take 50% off for batch requests, which come back within 24 hours. Good fits: tagging or summarizing thousands of items, nightly reports, evaluations. Not for chat.'],
  ['Are these prices exact?', 'They are the standard prices from each provider\'s official pricing page, checked ' + COST_CHECKED + '. Your real bill can differ: regional processing, priority or fast modes, tools like web search, images and audio, and taxes are not included. Check your provider\'s usage page for the real numbers.'],
];
const priceRows = (p) =>
  COST_MODELS.filter((m) => m.p === p)
    .map((m) => `<tr><td>${esc(m.name)}<small class="cc-tier">${esc(COST_TIERS[m.tier])}</small></td><td>$${m.in}</td><td>$${m.read}</td><td>$${m.out}</td></tr>`)
    .join('');
const priceTable = (p, label) => `<h3>${label}</h3>
<table><thead><tr><th>Model</th><th>Input</th><th>Cached input</th><th>Output</th></tr></thead><tbody>${priceRows(p)}</tbody></table>`;
const ccNum = (name, label, value, hint = '') => `<label class="cc-field"><span>${label}${hint ? ` <small>${hint}</small>` : ''}</span><input type="number" name="${name}" min="0" step="any" inputmode="numeric" value="${value}"></label>`;
pages.push({
  url: '/tools/ai-api-cost-calculator/',
  title: 'AI API Cost Calculator: Claude, OpenAI & Gemini (with Caching)',
  description: 'Estimate your monthly Claude, OpenAI or Gemini API bill, with prompt caching and batch discounts worked in. Compare every model. Prices checked ' + COST_CHECKED_MONTH + '.',
  type: 'article',
  scripts: ['tool-cost.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/ai-api-cost-calculator/', 'AI API cost calculator']]),
    {
      '@type': 'WebApplication',
      name: 'AI API Cost Calculator',
      url: `${ORIGIN}/tools/ai-api-cost-calculator/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: COST_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/ai-api-cost-calculator/', 'AI API cost calculator']])}
<span class="eyebrow">💸 Free tool</span>
<h1>What will your AI app <span class="hl">really cost?</span></h1>
<p class="lead">Describe your workload once. See the monthly bill on Claude, OpenAI or Gemini, with prompt caching and batch discounts worked in, and the same workload on every model. Prices checked ${esc(COST_CHECKED)}.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="AI API cost calculator">
    <form class="panel pick-panel" id="cc-form">
      <div class="step-head"><h2>Your workload</h2></div>
      <div class="chips cc-presets" id="cc-presets" role="group" aria-label="Examples">${COST_PRESETS.map((p, i) => `<button type="button" class="chip${i === 0 ? ' on' : ''}" data-preset="${p.id}">${esc(p.name)}</button>`).join('')}</div>
      <div class="two cc-fields">
        ${ccNum('perDay', 'Requests per day', COST_DEFAULTS.perDay)}
        ${ccNum('output', 'Output tokens', COST_DEFAULTS.output, 'per request')}
        ${ccNum('input', 'Input tokens', COST_DEFAULTS.input, 'per request')}
        ${ccNum('cached', 'Same every time', COST_DEFAULTS.cached, 'cacheable')}
      </div>
      <p class="hint cc-hint"><strong>Input</strong> is everything you send. <strong>Same every time</strong> is the part that never changes, like the system prompt, documents and tool list.</p>
      <details class="adv" id="cc-tokens"><summary>Not sure how many tokens? <small>paste your prompt to count</small></summary>
        <div class="adv-body">
          <label class="sr" for="cc-text">Your system prompt or document</label>
          <textarea id="cc-text" rows="5" spellcheck="false" placeholder="Paste your system prompt or a typical document"></textarea>
          <p class="cc-count-row"><span id="cc-count"></span> <button type="button" class="btn btn-ghost" id="cc-use">Use as the part that's the same every time</button></p>
          <p class="hint">Rough count: about 4 characters per token. Counted in your browser.</p>
        </div>
      </details>
      <details class="adv" id="cc-opts"><summary>More options <small>caching, batch, which providers</small></summary>
        <div class="adv-body">
          <label class="check"><input type="checkbox" name="cacheOn" checked><span><span>Prompt caching</span><small>The repeated part is read from cache at a lower price.</small></span></label>
          ${ccNum('hit', 'Cache hit rate', COST_DEFAULTS.hit, '% of requests that reuse the cache')}
          <fieldset class="seg mini"><legend>Cache lifetime</legend>
            <label><input type="radio" name="ttl" value="0" checked> Short (5 min Claude, 30 min OpenAI)</label>
            <label><input type="radio" name="ttl" value="1"> Long (1 h Claude, 12 h OpenAI)</label>
          </fieldset>
          <label class="check"><input type="checkbox" name="batch"><span><span>Batch API</span><small>Half price, results within 24 hours. For jobs nobody waits on.</small></span></label>
          <fieldset class="seg mini"><legend>Providers</legend>
            ${Object.entries(COST_PROVIDERS).map(([k, v]) => `<label><input type="checkbox" name="prov" value="${k}" checked> ${esc(v.name)}</label>`).join('')}
          </fieldset>
          <label class="check"><input type="checkbox" name="older"><span><span>Show previous-generation models</span><small>Claude Opus 4.8, GPT-4o mini and others still in use</small></span></label>
        </div>
      </details>
    </form>
    <div class="panel result" id="cc-result" aria-live="polite"><div class="res-empty"><span>💸</span><p>Loading the calculator…</p></div></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>How the cost is worked out</h2>
<p>Every AI API bills by the <strong>token</strong>, a piece of text about 4 characters long. You pay one price for tokens you send (input) and a higher price for tokens the model writes (output). For each request the calculator adds up:</p>
<ul>
<li><strong>New input:</strong> the part of the prompt that changes each time, like the user's question, at the input price.</li>
<li><strong>Cache reads:</strong> the repeated part (system prompt, documents, tool list) when it's already cached, at the much lower cached-input price.</li>
<li><strong>Cache writes:</strong> the repeated part when it isn't cached yet. Claude and the newest OpenAI models charge 1.25× input for this with the short cache lifetime.</li>
<li><strong>Output:</strong> everything the model writes, thinking included, at the output price.</li>
</ul>
<p>Then it multiplies by requests per day and 30 days. Batch halves everything.</p>

<h2>API prices per 1M tokens</h2>
<p>Standard prices in US dollars, from each provider's official pricing page, checked ${esc(COST_CHECKED)}.</p>
${priceTable('anthropic', 'Anthropic (Claude)')}
<p>Claude Haiku 5.5 costs more for prompts over 100,000 tokens ($0.50 input, $2.50 output). Other current Claude models charge the same rate across their full 1M-token context.</p>
${priceTable('openai', 'OpenAI')}
<p>OpenAI's GPT-6 models and GPT-5.5 charge more once a prompt is over 272,000 tokens: roughly double for input and 1.5× for output, for the whole request.</p>
${priceTable('google', 'Google (Gemini)')}
<p>Gemini 3.8 Flash doubles on January 1, 2027, to $1.50 input and $7.50 output. Gemini's output prices include thinking tokens.</p>

<h2>Prompt caching, with real numbers</h2>
<p>If every request starts with the same 10,000-token system prompt, you're paying for those 10,000 tokens again and again. Caching lets the provider keep that part and charge a fraction for it:</p>
<table><thead><tr><th></th><th>Claude</th><th>OpenAI (GPT-5.6 and newer)</th><th>Gemini</th></tr></thead><tbody>
<tr><td>Cache read</td><td>0.025× to 0.1× input</td><td>About 0.05× to 0.1× input</td><td>About 0.05× to 0.1× input</td></tr>
<tr><td>Cache write</td><td>1.25× (5 min) or 2× (1 hour)</td><td>1.25× (30 min) or 2.5× (12 hours)</td><td>No extra charge today; 1.25× on Gemini 4 from Jan 12, 2027</td></tr>
<tr><td>Shortest prompt that caches</td><td>512 tokens on current models (up to 4,096 on older ones)</td><td>1,024 tokens</td><td>See Google's caching docs</td></tr>
<tr><td>How to turn it on</td><td><code>cache_control</code> on the request</td><td>Automatic, or explicit breakpoints</td><td>Automatic on Gemini 4 models</td></tr>
</tbody></table>
<p>Example: Claude Sonnet 5.5, a 10,000-token system prompt, 1,000 requests a day. Without caching that part costs $20 a day. With caching and a 90% hit rate it's about $3.40 a day: $0.90 in cache reads and $2.50 in writes. That's roughly $500 a month saved on one prompt.</p>
<p>Caching only works on the <strong>start</strong> of the prompt, and only if it's byte-for-byte the same. Put fixed instructions and documents first and the user's question last. A timestamp at the top of your system prompt breaks the cache on every request.</p>

<h2>Five ways to cut your bill</h2>
<ol>
<li><strong>Cache the repeated part.</strong> Usually the biggest win for chatbots, agents and Q&amp;A over documents.</li>
<li><strong>Use a smaller model where it's good enough.</strong> Tagging, routing and short summaries rarely need the top model. The table above shows the same job running for a tenth of the price or less.</li>
<li><strong>Ask for shorter answers.</strong> Output costs 4 to 8 times more than input. "Answer in 3 sentences" is free to add.</li>
<li><strong>Batch what can wait.</strong> 50% off on all three providers for work that can come back within 24 hours.</li>
<li><strong>Trim the context.</strong> Send the 3 most relevant document chunks, not all 30. Every input token on every request adds up.</li>
</ol>
<p>Building with Claude Code? Our <a href="/blog/claude-code-hooks-examples/">hooks guide</a> and <a href="/tools/agents-md-generator/">CLAUDE.md generator</a> help keep the context it reads short.</p>

<h2>Why your real bill might differ</h2>
<ul>
<li><strong>Thinking tokens.</strong> Reasoning models bill their thinking as output. One request can use thousands of tokens you never see.</li>
<li><strong>Tool definitions count as input.</strong> Every tool or MCP server you connect adds its description to every request.</li>
<li><strong>Agents send the conversation again on every turn.</strong> A 20-step agent run sends a growing prompt 20 times. That's why caching matters so much for agents.</li>
<li><strong>Extras aren't included:</strong> web search, images, audio, fast or priority modes, regional processing (often +10%) and taxes.</li>
</ul>
<p>After a day of real traffic, compare with your provider's usage page and adjust the numbers here.</p>
<p class="meta">Sources: <a href="${COST_PROVIDERS.anthropic.url}" rel="noopener">Anthropic pricing</a>, <a href="https://platform.claude.com/docs/en/build-with-claude/prompt-caching" rel="noopener">Claude prompt caching</a>, <a href="${COST_PROVIDERS.openai.url}" rel="noopener">OpenAI pricing</a>, <a href="https://developers.openai.com/api/docs/guides/prompt-caching" rel="noopener">OpenAI prompt caching</a>, <a href="${COST_PROVIDERS.google.url}" rel="noopener">Gemini API pricing</a>. Checked ${esc(COST_CHECKED)}.</p>

<h2>FAQ</h2>
${COST_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

const SL_FAQ = [
  ['Does the Claude Code status line cost tokens?', 'No. The status line runs on your computer and does not use API tokens. Claude Code just runs your script and shows what it prints.'],
  ['How do I remove or turn off the status line?', 'Type /statusline delete (or /statusline clear) in Claude Code, or delete the "statusLine" part from your settings.json.'],
  ['Why is my status line blank?', 'The usual reasons: the script is not executable (run chmod +x on it), it prints to stderr instead of stdout, it exits with an error, or you have not accepted the workspace trust prompt for the folder. On Windows, a backslash path in the command is the common one. Run claude --debug to see your script\'s errors.'],
  ['Why don\'t my usage limits show?', 'The rate_limits data is only sent for claude.ai Pro, Max and Ultra subscribers (or behind a company gateway with spend limits), and only after the first reply in a session. With an API key the segment stays hidden.'],
  ['Is the session cost exact?', 'No. Claude Code works it out on your computer at list prices, so it can differ from your real bill. On a subscription plan it is an estimate of the API value, not what you pay. It resets when /clear starts a new session.'],
  ['Can the status line have more than one line?', 'Yes. Every line your script prints becomes its own row. Pick "Two lines" under Customize to put the session numbers on a second row.'],
  ['Does it work on Windows?', 'Yes. Claude Code runs the command in Git Bash when it is installed, otherwise in PowerShell. The PowerShell script from this tool needs nothing extra. We tested it in Windows PowerShell 5.1, through Git Bash and through PowerShell.'],
];
pages.push({
  url: '/tools/claude-code-statusline-generator/',
  title: 'Claude Code Statusline Generator: Model, Context %, Cost & Git',
  description: 'Build a Claude Code status line in your browser: model, context bar, cost, git branch, usage limits. Get a tested script for Bash, Node, Python or PowerShell.',
  type: 'article',
  scripts: ['tool-statusline.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/claude-code-statusline-generator/', 'Claude Code statusline generator']]),
    {
      '@type': 'WebApplication',
      name: 'Claude Code Statusline Generator',
      url: `${ORIGIN}/tools/claude-code-statusline-generator/`,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: SL_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/claude-code-statusline-generator/', 'Claude Code statusline generator']])}
<span class="eyebrow">📟 Free tool</span>
<h1><span class="hl">Claude Code status line</span> generator</h1>
<p class="lead">Pick what you want to see under the prompt: model, context used, cost, git branch, usage limits. See it live, then copy a script that works on macOS, Linux and Windows. Every script is tested against the real data Claude Code sends.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="Claude Code statusline generator">
    <form id="sl" class="panel pick-panel" autocomplete="off">
      <div class="step-head"><h2>What should it show?</h2></div>
      <div class="picks" id="sl-picks" role="group" aria-label="Parts of the status line"></div>
      <fieldset class="seg mini"><legend>Your computer</legend>
        <label><input type="radio" name="os" value="mac"> macOS</label>
        <label><input type="radio" name="os" value="linux"> Linux</label>
        <label><input type="radio" name="os" value="win"> Windows</label>
      </fieldset>
      <details class="adv"><summary>Customize <small>layout, icons, colors, separator</small></summary>
        <div class="adv-body">
          <fieldset class="seg mini"><legend>Layout</legend>
            <label><input type="radio" name="layout" value="one" checked> One line</label>
            <label><input type="radio" name="layout" value="two"> Two lines</label>
          </fieldset>
          <fieldset class="seg mini"><legend>Separator</legend>
            <label><input type="radio" name="sep" value="pipe" checked> a | b</label>
            <label><input type="radio" name="sep" value="dot"> a · b</label>
            <label><input type="radio" name="sep" value="space"> a&nbsp;&nbsp;b</label>
          </fieldset>
          <label class="check"><input type="checkbox" name="icons" checked><span><span>Emoji icons</span><small>Off: short text labels instead.</small></span></label>
          <label class="check"><input type="checkbox" name="color" checked><span><span>Colors</span><small>Context and limits turn yellow at 70% and red at 90%.</small></span></label>
          <label class="check"><input type="checkbox" name="bar" checked><span><span>Context bar</span><small>A 10-block bar next to the context percentage.</small></span></label>
          <div class="two">
            <label>Padding <small>extra spaces on the left</small><input type="number" name="padding" min="0" max="20" value="0" inputmode="numeric"></label>
            <label>Refresh every <small>seconds, 0 = only on events</small><input type="number" name="refresh" min="0" max="3600" value="0" inputmode="numeric"></label>
          </div>
        </div>
      </details>
    </form>
    <div class="panel result" id="sl-result" aria-live="polite"><div class="res-empty"><span>📟</span><p>Loading the generator…</p></div></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>What is the Claude Code status line?</h2>
<p>The <strong>status line</strong> is a row under the prompt in Claude Code that you design yourself. Claude Code runs a script of yours, hands it the session's details as JSON, and shows whatever the script prints. Typical things to show: which model is answering, how full the context window is, what the session has cost, and your git branch.</p>
<p>It runs on your computer and uses no API tokens. It hides for a moment during permission prompts and the help menu.</p>

<h2>How to set it up</h2>
<ol>
<li><strong>Save the script</strong> from the tool above in <code>~/.claude/</code> (on Windows, <code>C:\\Users\\you\\.claude\\</code>).</li>
<li><strong>Add the <code>statusLine</code> setting</strong> to <code>~/.claude/settings.json</code>. Put it in a project's <code>.claude/settings.json</code> instead if only that project should have it.</li>
<li><strong>Send a message.</strong> The status line shows up on the next update. No restart needed.</li>
</ol>
<p>The settings part looks like this:</p>
<pre><code class="language-json">{
  "statusLine": {
    "type": "command",
    "command": "~/.claude/statusline.sh",
    "padding": 2
  }
}</code></pre>
<ul>
<li><code>command</code> runs in a shell: a script path, or an inline command.</li>
<li><code>padding</code> (optional) adds spaces on the left. Default 0.</li>
<li><code>refreshInterval</code> (optional) also re-runs the command every N seconds, minimum 1. Useful for a clock, or when background agents change git while the session is idle.</li>
<li><code>hideVimModeIndicator</code> (optional) hides the built-in <code>-- INSERT --</code> text when your script shows the vim mode itself. The tool adds it when you pick Vim mode.</li>
</ul>
<p><strong>Prefer to ask?</strong> Type <code>/statusline show model name and context percentage with a progress bar</code> in Claude Code and it writes a script for you. The generator above is handy when you want to see the result first, or need a version that works on Windows.</p>

<h2>What data your script gets</h2>
<p>Claude Code sends JSON on stdin. The fields people use most:</p>
<table><thead><tr><th>Field</th><th>What it is</th></tr></thead><tbody>
<tr><td><code>model.display_name</code></td><td>The model, like <code>Opus</code></td></tr>
<tr><td><code>workspace.current_dir</code></td><td>The working folder (same as <code>cwd</code>)</td></tr>
<tr><td><code>context_window.used_percentage</code></td><td>How full the context is. Can be null early in a session</td></tr>
<tr><td><code>cost.total_cost_usd</code></td><td>Estimated session cost at list prices. Can differ from your bill</td></tr>
<tr><td><code>cost.total_duration_ms</code></td><td>How long the session has run, in milliseconds</td></tr>
<tr><td><code>cost.total_lines_added</code>, <code>cost.total_lines_removed</code></td><td>Lines of code changed</td></tr>
<tr><td><code>rate_limits.five_hour.used_percentage</code>, <code>rate_limits.seven_day.used_percentage</code></td><td>Plan usage, 0 to 100. Pro, Max and Ultra only, after the first reply</td></tr>
<tr><td><code>effort.level</code></td><td><code>low</code> to <code>max</code>. Absent if the model has no effort setting</td></tr>
<tr><td><code>vim.mode</code></td><td><code>NORMAL</code>, <code>INSERT</code>, <code>VISUAL</code> or <code>VISUAL LINE</code>, when vim mode is on</td></tr>
<tr><td><code>pr.number</code>, <code>pr.url</code></td><td>The open pull request for this branch, if there is one</td></tr>
<tr><td><code>version</code>, <code>session_id</code></td><td>Claude Code version and the session's ID</td></tr>
</tbody></table>
<p>There's more: worktree details, prompt cache stats, the output style, the agent name. The <a href="https://code.claude.com/docs/en/statusline#available-data" rel="noopener">official docs</a> list every field. Fields can be missing or null, so a good script always has a fallback. Every script from this tool does.</p>

<h2>When it updates</h2>
<p>The script runs when a session starts or resumes, and again when a new reply arrives, after <code>/compact</code>, when the permission or vim mode changes, and when a usage window resets. Updates wait 300 ms so quick changes run the script once. If an update comes while your script is still running, the old run is cancelled. That's why a status line should be fast: a slow <code>git status</code> on a big repo can make it lag.</p>

<h2>Windows</h2>
<p>On Windows, Claude Code runs the command through <strong>Git Bash</strong> if it's installed, and through <strong>PowerShell</strong> if not. Two things trip people up:</p>
<ul>
<li><strong>Backslashes vanish.</strong> Git Bash treats <code>\\</code> as an escape, so <code>C:\\Users\\you\\statusline.ps1</code> fails without an error. Use forward slashes in the command.</li>
<li><strong><code>~</code> only works in Git Bash.</strong> We tested it: under PowerShell, <code>~/.claude/…</code> isn't found. The tool writes <code>"$HOME/.claude/…"</code> for Windows, which works in both.</li>
</ul>
<p>The PowerShell script needs nothing installed. It's plain ASCII, because Windows PowerShell 5.1 misreads UTF-8 files, and sets UTF-8 output so the emoji and bar survive.</p>

<h2>If it doesn't show up</h2>
<ul>
<li><strong>Make it executable</strong> (Bash): <code>chmod +x ~/.claude/statusline.sh</code>.</li>
<li><strong>Run the test command</strong> from step 3. If it prints nothing or an error, Claude Code shows nothing either. Only output from a script that exits with code 0 is shown.</li>
<li><strong>Accept the trust prompt.</strong> The status line stays blank in a folder you haven't trusted yet.</li>
<li><strong>Check two settings:</strong> <code>disableAllHooks: true</code> also turns off your status line, and a company <code>allowManagedHooksOnly</code> policy hides custom ones.</li>
<li><strong>Run <code>claude --debug</code>.</strong> It logs your script's errors on every run.</li>
<li><strong>Shows <code>0%</code> or empty values?</strong> Some fields are null until the first reply. Send a message.</li>
</ul>

<h2>Tips</h2>
<ul>
<li><strong>Keep it short.</strong> Lines wider than the terminal get cut off with <code>…</code>. Claude Code passes the width in <code>COLUMNS</code>; stay at least 4 columns under it, and count each emoji as 2.</li>
<li><strong>Two lines beat one long one.</strong> Model, folder and branch on top; context, cost and limits below.</li>
<li><strong>Want themes?</strong> Community projects like <a href="https://github.com/sirmalloc/ccstatusline" rel="noopener">ccstatusline</a> and <a href="https://github.com/martinemde/starship-claude" rel="noopener">starship-claude</a> go further, as packages you install.</li>
</ul>
<p class="meta">Source: <a href="https://code.claude.com/docs/en/statusline" rel="noopener">Claude Code docs: Customize your status line</a>. Checked ${SL_CHECKED}. More Claude Code tools: <a href="/tools/claude-code-hooks-generator/">hooks generator</a>, <a href="/tools/mcp-config-generator/">MCP config generator</a>.</p>

<h2>FAQ</h2>
${SL_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

// ---- AI image checker ----
const AI_FAQ = [
  ['Can this tell for sure if an image is AI?', 'Only when the file carries a label. Many AI tools now write one (Content Credentials or an IPTC tag), and this tool reads it. If there is no label, nothing can tell you for sure from the file alone: the label may have been stripped, or the tool never added one.'],
  ['Why does a ChatGPT or Gemini image show "No metadata at all"?', 'Usually because it is not the original file. Screenshots, social media apps and messaging apps remove metadata, and so does saving the image again in many editors. Check the file you downloaded straight from the AI app.'],
  ['Is my image uploaded anywhere?', 'No. The tool reads the file inside your browser with JavaScript. Nothing is sent to us or to anyone else. It also works offline once the page has loaded.'],
  ['Can AI labels be faked or removed?', 'Yes. EXIF, XMP and PNG text can be edited in seconds with free tools. Content Credentials are signed, so a fake one fails a signature check. We read the credentials but do not check the signature; use contentcredentials.org/verify for that.'],
  ['What is SynthID? Can this tool see it?', 'SynthID is an invisible watermark Google puts into the pixels of images made with its AI. It is not metadata, so this tool cannot see it. The Gemini app can check for it: upload the image and ask if it was made with Google AI.'],
  ['Which file types work?', 'JPEG, PNG, WebP, HEIC and AVIF. The tool reads Content Credentials in all of them, plus EXIF, XMP and the text blocks AI apps write into PNG files.'],
  ['Does "Camera info" prove a photo is real?', 'No. Camera make and model are just text in the file and can be copied or edited. Content Credentials signed by a camera (some Pixel, Samsung, Leica and Sony models sign photos) are much stronger, as long as the signature checks out.'],
];
pages.push({
  url: '/tools/ai-image-checker/',
  title: 'AI Image Checker: Was This Image Made by AI? Free, No Upload',
  description: 'Check if an image is AI-generated. Reads Content Credentials, IPTC AI tags and prompts left by ChatGPT, Gemini, Firefly, Midjourney and more. No upload.',
  type: 'article',
  scripts: ['tool-ai-image.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/ai-image-checker/', 'AI image checker']]),
    {
      '@type': 'WebApplication',
      name: 'AI Image Checker',
      url: `${ORIGIN}/tools/ai-image-checker/`,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: AI_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/ai-image-checker/', 'AI image checker']])}
<span class="eyebrow">🕵️ Free tool</span>
<h1>Was this image <span class="hl">made by AI?</span></h1>
<p class="lead">Drop an image to read the labels hidden inside the file. ChatGPT, Gemini, Adobe Firefly and many other AI tools leave them. You see exactly what was found and what it means, not a guess. Your image never leaves your device.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="AI image checker">
    <div class="panel pick-panel ai-pick">
      <div class="step-head"><h2>Check an image</h2></div>
      <label class="drop" id="ai-drop">
        <span class="big" aria-hidden="true">🖼️</span>
        <p><strong>Drop an image here</strong> or click to choose one</p>
        <p class="hint">Or paste it with Ctrl+V (⌘V on Mac). JPEG, PNG, WebP, HEIC, AVIF.</p>
        <input type="file" id="ai-file" accept="image/*,.heic,.heif,.avif">
      </label>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Checked in your browser. Nothing is uploaded, not even to us.</span></p>
      <p class="hint"><strong>Tip:</strong> use the original file. A screenshot or a picture saved from social media has lost its labels.</p>
    </div>
    <div class="panel result" id="ai-result" aria-live="polite"><div class="res-empty"><span>🖼️</span><p>Loading the checker…</p></div></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>How this AI image checker works</h2>
<p>Most AI image tools now write a note into the files they make, saying the image came from AI. You can't see it in the picture, but it's in the file. This tool reads four kinds of notes:</p>
<ol>
<li><strong>Content Credentials (C2PA).</strong> A signed record of who made the file and how. OpenAI, Google, Adobe, Microsoft and others add it. Its <em>digital source type</em> says "trained algorithmic media" when the image was generated by AI.</li>
<li><strong>The IPTC AI tag.</strong> The same "made by generative AI" value, written into the photo's XMP metadata. Meta AI, Midjourney and Google Photos use it.</li>
<li><strong>AI tool names</strong> in the EXIF and XMP software fields, like "Midjourney" or "Adobe Firefly".</li>
<li><strong>Prompts and settings</strong> that Stable Diffusion apps (AUTOMATIC1111, Forge, ComfyUI, InvokeAI) save inside the image.</li>
</ol>
<p>Each find is shown with where it was found, so you can judge it yourself. "Strong sign" means a formal AI label. "Hint" means an AI tool is named but there's no formal label.</p>

<h2>Which AI tools label their images?</h2>
<p>What we found in each company's own documentation, checked ${AI_CHECKED}:</p>
<div class="table-wrap"><table>
<thead><tr><th>AI tool</th><th>What it puts in the file</th></tr></thead>
<tbody>
<tr><td>ChatGPT / OpenAI</td><td>Content Credentials signed by OpenAI, marked as made by generative AI. OpenAI says some API models are not covered.</td></tr>
<tr><td>Google Gemini, Nano Banana, Imagen</td><td>Content Credentials signed by Google LLC (in the Gemini app since November 2025), plus the invisible SynthID watermark.</td></tr>
<tr><td>Google Photos Magic Editor, Pixel</td><td>An IPTC tag saying "Edited with Google AI", and Content Credentials on AI edits.</td></tr>
<tr><td>Adobe Firefly, Photoshop generative fill</td><td>Content Credentials. Generative fill is marked as <em>partly</em> AI.</td></tr>
<tr><td>Microsoft Designer, Bing Image Creator</td><td>Content Credentials with the AI source type.</td></tr>
<tr><td>Meta AI</td><td>The IPTC AI tag, plus an invisible watermark.</td></tr>
<tr><td>Midjourney</td><td>The IPTC AI tag. The description often holds the prompt and a Job ID.</td></tr>
<tr><td>FLUX (Black Forest Labs API)</td><td>Content Credentials. Images you make yourself with the open model are not signed.</td></tr>
<tr><td>Stable Diffusion apps</td><td>The prompt and settings as text ("parameters", or the ComfyUI workflow). No formal label.</td></tr>
<tr><td>Grok, Leonardo, Ideogram, Canva</td><td>We found no public documentation of a label.</td></tr>
</tbody></table></div>

<h2>"No AI label found" does not mean the image is real</h2>
<p>This is the most important thing to know about any AI image checker. A missing label tells you very little, because labels get lost all the time:</p>
<ul>
<li><strong>Screenshots</strong> make a brand-new file with no labels.</li>
<li><strong>Social media and messaging apps</strong> (Facebook, X, WhatsApp and most others) remove metadata when you upload.</li>
<li><strong>Many AI tools add nothing</strong>, and anyone can delete labels with a free metadata tool.</li>
</ul>
<p>We tested this: an image labeled by OpenAI lost its label every time we resized, re-saved or screenshotted it. <a href="/blog/why-ai-labels-disappear/">See the test and why it happens</a>.</p>
<p>So a label is good evidence, and no label is no evidence. When the tool finds nothing, it suggests what to try next: a reverse image search, Google's SynthID check in the Gemini app, and a close look at hands, text and backgrounds. Our guide <a href="/blog/how-to-tell-if-image-is-ai/">How to tell if an image is AI-generated</a> walks through all six checks.</p>

<h2>Can AI labels be faked?</h2>
<p>Plain metadata can. EXIF, XMP and PNG text are just text in the file, and anyone can edit them. Content Credentials are different: they are signed with a certificate, so a changed or fake record fails a signature check. This tool shows who signed the credentials but does not verify the signature. If it matters (a news photo, a court case, a viral claim), open the file in the <a href="https://contentcredentials.org/verify" rel="noopener">Content Credentials Verify</a> tool as well.</p>

<h2>Invisible watermarks: what metadata can't show</h2>
<p>Some companies also hide a watermark in the pixels themselves. Google's <strong>SynthID</strong> is the best known, and Meta uses its own. These survive screenshots better than metadata, but no metadata reader can see them, including this one. To check for SynthID, upload the image to the <a href="https://blog.google/technology/ai/ai-image-verification-gemini-app/" rel="noopener">Gemini app</a> and ask whether it was made with Google AI.</p>

<p class="meta">Sources: <a href="https://spec.c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html" rel="noopener">C2PA specification</a>, <a href="https://cv.iptc.org/newscodes/digitalsourcetype/" rel="noopener">IPTC digital source type list</a>, <a href="https://help.openai.com/en/articles/8912793" rel="noopener">OpenAI</a>, <a href="https://docs.cloud.google.com/vertex-ai/generative-ai/docs/content-credentials" rel="noopener">Google Cloud</a>, <a href="https://blog.google/products/photos/ai-editing-transparency/" rel="noopener">Google Photos</a>, <a href="https://help.bfl.ai/articles/3705384267-c2pa-in-flux-generated-images" rel="noopener">Black Forest Labs</a>, <a href="https://about.fb.com/news/2024/02/labeling-ai-generated-images-on-facebook-instagram-and-threads/" rel="noopener">Meta</a>, <a href="https://iptc.org/news/midjourney-and-shutterstock-ai-sign-up-to-use-of-iptc-digital-source-type-for-generated-ai-content/" rel="noopener">IPTC on Midjourney</a>, <a href="https://iptc.org/news/microsoft-announces-signalling-of-generative-ai-content-using-iptc-and-c2pa-metadata/" rel="noopener">IPTC on Microsoft</a>. Checked ${AI_CHECKED}. We tested the reader on real Content Credentials files, including one signed by OpenAI.</p>

<h2>FAQ</h2>
${AI_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

// ---- QR code scam checker ----
const QR_FAQ = [
  ['Is it safe to scan a QR code?', 'Scanning only reads the code. The danger is what you do next: opening a fake website, paying, or installing an app. This tool shows what a code does before you open anything, so you can decide.'],
  ['How can I scan a QR code from a screenshot or photo?', 'Drop or paste the image into the tool above (Ctrl+V or ⌘V works for screenshots). It finds the code in the picture and shows its contents. Nothing is uploaded.'],
  ['Does this tool open the link?', 'No. It only reads the text of the link and checks it for warning signs. Your browser never visits the site, and nothing is sent to us. The optional Google Safe Browsing and VirusTotal buttons do share the link with those services, and only when you click them.'],
  ['Can it tell for sure that a link is safe?', 'No tool can. Brand-new scam sites can look completely normal. The checker catches the common tricks (fake brand names, lookalike letters, hidden redirects, free hosting, short links), but if a page asks you to log in or pay, go to the company\'s own app or website instead.'],
  ['What is "quishing"?', 'QR code phishing: a scam that hides a fake link inside a QR code, often on a sticker over a real code on a parking meter, or in an email or letter. People can\'t read a QR code with their eyes, so they can\'t see where it goes until they scan it.'],
  ['Someone sent me a QR code to receive money. Is that real?', 'No. A payment QR code (UPI, PayPal, crypto) only ever sends money from you. You never need to scan a code or enter a PIN to receive money. It\'s one of the most common scams.'],
  ['I already opened a scam link. What now?', 'If you typed a password, change it on the real site and turn on 2-step login. If you entered card details, call your bank and block the card. If you installed something, uninstall it and run your phone\'s security scan. You can report scam texts by forwarding them to 7726 (SPAM) in the US and UK.'],
];
pages.push({
  url: '/tools/qr-code-scam-checker/',
  title: 'QR Code Scanner & Scam Checker: Is This Link Safe? (Free)',
  description: 'Scan a QR code from a photo, screenshot or camera, or paste a link or text, and see where it really goes and any scam signs. Nothing is opened or uploaded.',
  type: 'article',
  scripts: ['tool-qr.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/qr-code-scam-checker/', 'QR code scam checker']]),
    {
      '@type': 'WebApplication',
      name: 'QR Code Scanner & Scam Checker',
      url: `${ORIGIN}/tools/qr-code-scam-checker/`,
      applicationCategory: 'SecurityApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: QR_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/qr-code-scam-checker/', 'QR code scam checker']])}
<span class="eyebrow">🔳 Free tool</span>
<h1>Is this QR code <span class="hl">a scam?</span></h1>
<p class="lead">Scan a QR code, drop a screenshot, or paste a link or text message. See where it really goes and what it would do, with plain warnings for the tricks scammers use. Nothing is opened, nothing is uploaded.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="QR code scam checker">
    <div class="panel pick-panel qr-pick">
      <div class="qr-tabs" role="tablist" aria-label="What to check">
        <button type="button" role="tab" id="tab-scan" aria-controls="qr-scan" aria-selected="true" class="on">🔳 QR code</button>
        <button type="button" role="tab" id="tab-text" aria-controls="qr-textp" aria-selected="false">🔗 Link or message</button>
      </div>
      <div id="qr-scan" role="tabpanel" aria-labelledby="tab-scan">
        <label class="drop" id="qr-drop">
          <span class="big" aria-hidden="true">🔳</span>
          <p><strong>Drop a photo or screenshot</strong> of the QR code, or click to choose one</p>
          <p class="hint">Or paste it with Ctrl+V (⌘V on Mac).</p>
          <input type="file" id="qr-file" accept="image/*">
        </label>
        <button type="button" class="btn btn-ghost qr-cam" id="qr-cam">📷 Use camera</button>
        <video id="qr-video" class="qr-video" playsinline muted hidden></video>
      </div>
      <div id="qr-textp" role="tabpanel" aria-labelledby="tab-text" hidden>
        <form id="qr-text-form" autocomplete="off">
          <label for="qr-text" class="qr-tlabel">Paste a link, or a whole text message or email</label>
          <textarea id="qr-text" rows="6" spellcheck="false" placeholder="USPS: Your package could not be delivered. Update your address: usps-redelivery-help.com/track"></textarea>
          <button type="submit" class="btn btn-primary">Check it</button>
        </form>
      </div>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Checked in your browser. We never open the link and nothing is sent to us.</span></p>
    </div>
    <div class="panel result" id="qr-result" aria-live="polite"><div class="res-empty"><span>🔳</span><p>Loading the checker…</p></div></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>Why QR codes are perfect for scams</h2>
<p>You can't read a QR code with your eyes, so you can't see where it goes until you've already scanned it. That's why "quishing" (QR code phishing) has taken off. The US Federal Trade Commission warns about fake QR codes stuck over real ones on <strong>parking meters</strong>, and about codes sent in texts and emails that claim there's a delivery problem or an account issue. The scanned code opens a fake site that asks for your login or card details.</p>
<p>Text-message scams work the same way with a plain link. The FBI's crime center has warned about texts claiming you owe an <strong>unpaid toll</strong>, with a link that copies the toll agency's name. Its advice: don't click, check your account on the agency's official site, and delete the text.</p>

<h2>What this checker looks for</h2>
<p>It reads the code or link and explains it in plain words, then checks for these warning signs:</p>
<ul>
<li><strong>The real site name.</strong> In <code>paypal.com.secure-login.xyz</code>, the site you'd open is <code>secure-login.xyz</code>. Only the end of the name counts, and the checker highlights it.</li>
<li><strong>Brand copies</strong>: names that contain a company's name (<code>usps-redelivery.com</code>) or are one letter off (<code>amazom.com</code>, <code>paypa1.com</code>).</li>
<li><strong>Fake letters</strong> from other alphabets that look like English ones, like a Cyrillic "а" in "pаypal".</li>
<li><strong>Hidden destinations</strong>: short links (bit.ly and others), links that forward you to another site, and the old <code>@</code> trick.</li>
<li><strong>Free website builders</strong> (netlify.app, vercel.app, web.app and others), where anyone can make a site in minutes.</li>
<li><strong>Downloads</strong>: links that install an app (.apk, .exe) instead of opening a page.</li>
<li><strong>Payment codes</strong> (UPI, crypto) that send money, and Wi-Fi, text, call and 2-step-login codes that do something you might not expect.</li>
<li><strong>Scam wording</strong> in messages: unpaid tolls, failed deliveries, locked accounts, prizes, "reply Y", "Hi Mum, new number".</li>
</ul>

<h2>How to spot a fake QR code in real life</h2>
<ol>
<li><strong>Touch it.</strong> A sticker on top of a printed code, on a parking meter, EV charger or restaurant table, is a big red flag.</li>
<li><strong>Ask why it's there.</strong> Codes in unexpected texts, emails or letters about "missed deliveries" or "account problems" are almost always scams.</li>
<li><strong>Read the address before you open it.</strong> Your phone camera shows it. Or check it here first.</li>
<li><strong>Use the official app</strong> to pay for parking, tolls and deliveries instead of the code.</li>
<li><strong>Never enter a password, card number or PIN</strong> on a page you reached from a QR code you didn't expect.</li>
</ol>

<h2>What the result means</h2>
<ul>
<li>🚨 <strong>Looks like a scam</strong>: a clear trick, such as a fake brand name or fake letters. Don't open it.</li>
<li>⚠️ <strong>Be careful</strong>: some warning signs, like a short link or a free website. Only open it if you trust the source.</li>
<li>✅ <strong>Real address</strong>: the site belongs to the company it names. A good sign, but scams can also live on real sites (a shared file, a form).</li>
<li>🟢 <strong>No warning signs found</strong>: nothing suspicious in the link itself. New scam sites can still look normal, so be careful with anything asking for logins or money.</li>
</ul>
<p>Want another opinion? Each result has buttons for <strong>Google Safe Browsing</strong> and <strong>VirusTotal</strong>, which check the link against lists of known bad sites. Those do share the link with Google or VirusTotal, so they only run when you click.</p>

<p class="meta">Sources: <a href="https://consumer.ftc.gov/consumer-alerts/2023/12/scammers-hide-harmful-links-qr-codes-steal-your-information" rel="noopener">FTC: scammers hide harmful links in QR codes</a>, <a href="https://consumer.ftc.gov/articles/how-recognize-and-avoid-phishing-scams" rel="noopener">FTC: how to recognize phishing</a>, <a href="https://www.ic3.gov/PSA/2024/PSA240412" rel="noopener">FBI IC3: toll smishing warning</a>. Checked ${QR_CHECKED}. Guide: <a href="/blog/qr-code-scams/">7 QR code scams and a 10-second check</a>. More: <a href="/tools/ai-image-checker/">AI image checker</a>, <a href="/tools/secret-leak-checker/">secret leak checker</a>.</p>

<h2>FAQ</h2>
${QR_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

// ---- Invisible character detector ----
const HC_FAQ = [
  ['Does ChatGPT add invisible characters or a watermark to its text?', 'In April 2025 people noticed some ChatGPT models putting narrow no-break spaces (U+202F) into longer answers, and later reports mention GPT-5 doing it too. OpenAI has not said it is a watermark; it may simply be typography the models learned. This tool shows those characters and can swap them for normal spaces.'],
  ['Will removing hidden characters make AI text undetectable?', 'No. AI detectors and teachers judge the wording, not invisible spaces. Removing them only fixes formatting problems. If you used AI for work that has to be your own, say so.'],
  ['What is a zero-width space?', 'A character (U+200B) that takes up no room at all. It is meant to mark where a long word may break, but pasted into a password, a username, code or a spreadsheet it makes things fail for no visible reason.'],
  ['Why does my code fail with an "invalid character" error?', 'Usually a no-break space or zero-width space copied from a web page, a PDF or a chat app. Paste the line here to see exactly where it is, then copy the clean version back.'],
  ['What is hidden "tag" text?', 'Unicode has invisible copies of every English letter, called tags. A sentence written in tags shows nothing on screen, but programs, search engines and AI chatbots read it. Researchers have used it to hide instructions for AI tools inside normal-looking text. This tool decodes it so you can see the message.'],
  ['Is my text sent anywhere?', 'No. Everything runs in your browser. Nothing you paste is uploaded or saved.'],
  ['Why are emoji not flagged?', 'Many emoji are built from several characters joined by invisible joiners and selectors (a family emoji, a flag, a skin tone). The tool recognizes those normal combinations and leaves them alone. A long run of selectors is different: that can hide data inside one emoji, so it is flagged.'],
];
pages.push({
  url: '/tools/invisible-character-detector/',
  title: 'Invisible Character Detector & Remover: Find Hidden Unicode',
  description: 'Paste text to see invisible characters: zero-width spaces, odd spaces from ChatGPT, hidden AI instructions, direction tricks. Get a clean copy. Nothing uploaded.',
  type: 'article',
  scripts: ['tool-hidden-chars.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/invisible-character-detector/', 'Invisible character detector']]),
    {
      '@type': 'WebApplication',
      name: 'Invisible Character Detector & Remover',
      url: `${ORIGIN}/tools/invisible-character-detector/`,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${ORIGIN}/#org` },
    },
    { '@type': 'FAQPage', mainEntity: HC_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/invisible-character-detector/', 'Invisible character detector']])}
<span class="eyebrow">👻 Free tool</span>
<h1>See the <span class="hl">hidden characters</span> in your text</h1>
<p class="lead">Paste any text to find invisible characters, odd spaces from ChatGPT, hidden messages and direction tricks. Each one is highlighted and explained, and you get a clean copy. Nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="Invisible character detector">
    <div class="panel pick-panel hc-pick">
      <div class="step-head"><h2>Paste your text</h2><button type="button" class="btn btn-ghost btn-sm" id="hc-clear">Clear</button></div>
      <textarea id="hc-in" rows="12" spellcheck="false" placeholder="Paste text from ChatGPT, a PDF, a website, an email or code…" aria-label="Text to check"></textarea>
      <div class="hc-ex"><span>Try an example:</span>
        <button type="button" class="chip" data-example="chatgpt">ChatGPT-style text</button>
        <button type="button" class="chip" data-example="ai">Hidden AI instructions</button>
        <button type="button" class="chip" data-example="link">Fake link</button>
      </div>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Checked in your browser. Nothing you paste is uploaded.</span></p>
    </div>
    <div class="panel result" id="hc-result" aria-live="polite"><div class="res-empty"><span>🔍</span><p>Loading…</p></div></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>What are invisible characters?</h2>
<p>Text is made of characters, and not all of them show up on screen. Some take up no space at all, some look exactly like a normal space but aren't, and some quietly change how the text around them is shown. They get into your text when you copy from websites, PDFs, chat apps, Word documents or AI chatbots.</p>
<p>Most of the time they're harmless. But they can break a password, a spreadsheet formula, a line of code or a "find and replace", and they're used on purpose to hide things.</p>

<h2>What this tool finds</h2>
<div class="table-wrap"><table>
<thead><tr><th>Type</th><th>Examples</th><th>Why it matters</th></tr></thead>
<tbody>
<tr><td>Invisible characters</td><td>Zero-width space, word joiner, soft hyphen, BOM</td><td>No width at all. Break searches, logins, code and data.</td></tr>
<tr><td>Unusual spaces</td><td>No-break space, narrow no-break space, thin space</td><td>Look like spaces. Break code, CSV files and form checks.</td></tr>
<tr><td>Direction controls</td><td>Right-to-left override, isolates</td><td>Reorder what you see. Used in "Trojan Source" code attacks and fake file names.</td></tr>
<tr><td>Hidden tag text</td><td>Invisible copies of letters</td><td>Can hide a whole message, for example instructions for an AI chatbot.</td></tr>
<tr><td>Variation selectors</td><td>Long runs after one emoji</td><td>Can hide data inside an emoji.</td></tr>
<tr><td>Lookalike letters</td><td>Cyrillic "а", Greek "ο" in English words</td><td>Fake web addresses, dodging spam filters.</td></tr>
<tr><td>Typographic characters</td><td>Curly quotes, long dashes, "…"</td><td>Fine in documents; break code and some forms.</td></tr>
</tbody></table></div>

<h2>Does ChatGPT add hidden characters?</h2>
<p>Sometimes, yes, but probably not as a secret watermark. In April 2025 people noticed that some ChatGPT models put <strong>narrow no-break spaces</strong> (U+202F) into longer answers, and users on OpenAI's own forum later reported GPT-5 doing the same. OpenAI hasn't said it's a watermark; the likelier explanation is typography the models picked up from well-edited text. ChatGPT also uses plenty of curly quotes and long dashes.</p>
<p>Two honest points:</p>
<ul>
<li><strong>Cleaning these out won't hide that text came from AI.</strong> Detectors and readers judge the words, not the spaces.</li>
<li><strong>It does fix real problems</strong>: odd spaces that break code, search, or the layout of your website or app.</li>
</ul>

<h2>Hidden text that targets AI chatbots</h2>
<p>Unicode has a set of invisible "tag" characters that mirror every English letter. A sentence written in them is invisible to you but readable by software. Security researcher Johann Rehberger showed in 2024 that AI chatbots read this hidden text, so it can smuggle instructions into a review, an email or a web page. In 2025 Paul Butler showed a similar trick that hides data inside a single emoji using variation selectors. This tool decodes both and shows you the hidden message.</p>

<h2>Trojan Source: when code isn't what it looks like</h2>
<p>Direction controls exist so Arabic and Hebrew can mix with English. In 2021, researchers at Cambridge showed they can also make source code display differently from how it runs, a bug class tracked as CVE-2021-42574 ("Trojan Source"). If you paste code from somewhere you don't fully trust, check it here first. Any direction control in code is a red flag.</p>

<h2>How to remove invisible characters</h2>
<ol>
<li>Paste your text above. Hidden characters show up as colored labels like <code>ZWSP</code> or <code>NNBSP</code>.</li>
<li>Pick what to fix. Invisible characters, odd spaces, direction controls and hidden text are fixed by default. Lookalike letters and curly quotes are optional.</li>
<li>Click <strong>Copy clean text</strong> and paste it where you need it.</li>
</ol>

<p class="meta">Sources: <a href="https://community.openai.com/t/gpt-5-non-reasoning-outputs-u-202f-narrow-no-break-space-instead-of-normal-spaces-breaks-text-rendering-on-macos-apps/1362321" rel="noopener">OpenAI forum: GPT-5 and U+202F</a>, <a href="https://embracethered.com/blog/posts/2024/hiding-and-finding-text-with-unicode-tags/" rel="noopener">Embrace The Red: hiding text with Unicode tags</a>, <a href="https://paulbutler.org/2025/smuggling-arbitrary-data-through-an-emoji/" rel="noopener">Paul Butler: smuggling data through an emoji</a>, <a href="https://trojansource.codes/" rel="noopener">Trojan Source</a>, <a href="https://nvd.nist.gov/vuln/detail/CVE-2021-42574" rel="noopener">CVE-2021-42574</a>. Checked ${HC_CHECKED}. Guide: <a href="/blog/remove-invisible-characters/">remove invisible characters in Word, Excel and code</a>. More: <a href="/tools/qr-code-scam-checker/">QR code scam checker</a>, <a href="/tools/ai-image-checker/">AI image checker</a>.</p>

<h2>FAQ</h2>
${HC_FAQ.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
</article>`,
});

// ---- Which AI subscription picker ----
const AP_FAQ = [
  ['Which AI subscription is best?', 'There is no single best one. For writing and coding, Claude Pro is our pick. For images, video and Google apps, Google AI Pro. For research with sources, Perplexity Pro. For Word, Excel and Outlook, Microsoft 365 Premium. ChatGPT Plus is the best all-rounder. Answer the four questions above to see what fits you.'],
  ['Is ChatGPT Plus worth $20 a month?', 'If you use ChatGPT every day and keep hitting the free limits, yes: you get the advanced reasoning models, more deep research, the Codex coding agent and more images. If you use it a few times a week, the free plan or ChatGPT Go ($8) is usually enough.'],
  ['Should I pay for ChatGPT and Claude at the same time?', 'Most people don\'t need to. Pick one paid plan for the job you do most, and use the free tiers of the others when you want a second opinion.'],
  ['What is the cheapest paid AI plan?', 'Google AI Plus at $4.99 a month in the US, then ChatGPT Go at $8 and GitHub Copilot Pro at $10 (coding only). Microsoft 365 Personal ($9.99) adds Copilot to Word, Excel and Outlook plus 1 TB of storage.'],
  ['Which AI plan is best for students?', 'For studying on a budget, ChatGPT Go or Google AI Plus. With $20 a month, Claude Pro or ChatGPT Plus. Check for student offers on the official pages first: Google and others run them from time to time.'],
  ['Which AI is best for coding?', 'Claude Pro ($20) includes Claude Code, which many developers use for coding. GitHub Copilot Pro ($10) is the cheapest way to get AI inside your editor. If you code all day, Claude Max or Copilot Pro+ give you far more usage.'],
  ['Are these prices up to date?', 'We checked them on ' + AP_CHECKED + ' using US prices from each company\'s official page where possible. Prices change often and differ by country, so each result links to the official pricing page.'],
  ['Does this tool get paid by the AI companies?', 'No. There are no affiliate links and no sponsored picks. The scores come from what each plan includes, and the code runs in your browser.'],
];
const apBest = Object.keys(AP_USES).map((u) => {
  const paid = apRank({ ...AP_DEFAULT, uses: [u] })[0].plan;
  const free = apRank({ ...AP_DEFAULT, uses: [u], budget: 0 })[0].plan;
  return [u, paid, free];
});
const apGroups = Object.keys(AP_PROVIDERS);
const apUseNames = (p) => Object.entries(p.s).filter(([, v]) => v >= 3.5).map(([u]) => AP_USES[u].label).join(', ') || (p.price === 0 ? 'Trying it out' : 'Light use');
const apStorage = (p) => (p.storage ? (p.storage >= 1000 ? p.storage / 1000 + ' TB' : p.storage + ' GB') : '–');
const apChips = (key, obj, numeric) => Object.entries(obj).map(([k, l]) => '<button type="button" class="chip ap-chip" data-' + key + '="' + k + '" aria-pressed="false">' + esc(l) + '</button>').join('');
pages.push({
  url: '/tools/which-ai-subscription/',
  title: 'Which AI Subscription to Buy? ChatGPT, Claude or Gemini',
  description: 'ChatGPT Plus, Claude Pro, Google AI Pro, Copilot or Perplexity? Answer 4 questions and get the AI plan that fits you, with current prices. No affiliate links.',
  type: 'article',
  scripts: ['tool-ai-plans.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/which-ai-subscription/', 'AI subscription picker']]),
    {
      '@type': 'WebApplication',
      name: 'Which AI subscription should I buy?',
      url: ORIGIN + '/tools/which-ai-subscription/',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    { '@type': 'FAQPage', mainEntity: AP_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/which-ai-subscription/', 'AI subscription picker']])}
<span class="eyebrow">💳 Free tool · prices checked ${AP_CHECKED}</span>
<h1>Which <span class="hl">AI subscription</span> should you buy?</h1>
<p class="lead">ChatGPT, Claude, Gemini, Microsoft Copilot, Perplexity or GitHub Copilot: ${AP_PLANS.length} plans from free to $200 a month. Answer four quick questions and see the one that fits what you actually do. No affiliate links.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="AI subscription picker">
    <div class="panel pick-panel ap-pick">
      <div class="ap-q"><h2><span>1</span> What will you use it for? <small>Pick all that apply</small></h2><div class="ap-chips">${Object.entries(AP_USES).map(([k, u]) => '<button type="button" class="chip ap-chip" data-use="' + k + '" aria-pressed="false">' + u.emoji + ' ' + esc(u.label) + '</button>').join('')}</div></div>
      <div class="ap-q"><h2><span>2</span> Monthly budget</h2><div class="ap-chips">${apChips('budget', AP_BUDGETS)}</div></div>
      <div class="ap-q"><h2><span>3</span> How often?</h2><div class="ap-chips">${apChips('how', AP_HOW)}</div></div>
      <div class="ap-q"><h2><span>4</span> Apps you already use</h2><div class="ap-chips">${apChips('eco', AP_ECOS)}</div></div>
      <div class="ap-extra">
        <label class="check"><input type="checkbox" id="ap-storage"><span>I also need cloud storage</span></label>
        <label class="check"><input type="checkbox" id="ap-family"><span>I want to share it with family</span></label>
      </div>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>No sign-up, no affiliate links. Runs in your browser.</span></p>
    </div>
    <div class="panel result" id="ap-result" aria-live="polite"><div class="res-empty"><span>💳</span><p>Loading…</p></div></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>The short answer</h2>
<p>With up to $20 a month and daily use, this is what the picker recommends for each job, and the best free option:</p>
<div class="table-wrap"><table>
<thead><tr><th>If you mostly want…</th><th>Best paid pick</th><th>Best free pick</th></tr></thead>
<tbody>
${apBest.map(([u, paid, free]) => '<tr><td>' + AP_USES[u].emoji + ' ' + esc(AP_USES[u].label) + '</td><td><strong>' + esc(paid.name) + '</strong> · ' + apMoney(paid.price) + '</td><td>' + esc(free.name) + '</td></tr>').join('\n')}
</tbody></table></div>

<h2>ChatGPT vs Claude vs Gemini in one line each</h2>
<ul>
<li><strong>ChatGPT</strong> is the all-rounder: good at almost everything, with images, voice, deep research and the Codex coding agent in Plus.</li>
<li><strong>Claude</strong> is the writer and coder: the most natural writing, and Claude Code for programming. It doesn't make images or video.</li>
<li><strong>Gemini</strong> is the Google bundle: strong image and video tools, Gemini inside Gmail and Docs, and lots of storage. Google AI Pro can be shared with your family.</li>
<li><strong>Microsoft 365 Premium</strong> puts Copilot inside Word, Excel, PowerPoint and Outlook, for up to six people.</li>
<li><strong>Perplexity</strong> is a search engine first: every answer comes with sources.</li>
<li><strong>GitHub Copilot</strong> is only for coding, inside your code editor, and it's the cheapest paid coding option.</li>
</ul>

<h2>Every plan compared</h2>
<p>US prices, checked ${AP_CHECKED}. Yearly prices are shown where the company offers them.</p>
<div class="table-wrap"><table class="ap-table">
<thead><tr><th>Plan</th><th>Per month</th><th>Per year</th><th>Best for</th><th>Storage</th></tr></thead>
<tbody>
${apGroups.map((g) => AP_PLANS.filter((p) => p.p === g).map((p) => '<tr><td><strong>' + esc(p.name) + '</strong></td><td>' + (p.priceNote ? esc(p.priceNote) : apMoney(p.price)) + '</td><td>' + (p.yearly ? apMoney(p.yearly) : p.price ? 'monthly only' : '–') + '</td><td>' + esc(apUseNames(p)) + '</td><td>' + apStorage(p) + '</td></tr>').join('\n')).join('\n')}
</tbody></table></div>

<h2>How to choose without wasting money</h2>
<ol>
<li><strong>Start free.</strong> Every company here has a free plan. Use it for a week and notice which limit you actually hit.</li>
<li><strong>Pay for the job you do most.</strong> Writing and code: Claude. Everything at once: ChatGPT. Google apps, images and video: Gemini. Office documents: Microsoft 365. Facts with sources: Perplexity.</li>
<li><strong>Buy one plan, not three.</strong> The free tiers of the others are enough for a second opinion.</li>
<li><strong>Skip the $100+ plans</strong> unless you hit the $20 limit most weeks. They give more usage, not a different kind of AI.</li>
<li><strong>Check the official page before you pay.</strong> Prices differ by country, and offers come and go.</li>
</ol>

<h2>How the picker decides</h2>
<p>Each plan gets a score for the six jobs above, based on what the plan includes: which models, image and video tools, research tools, coding tools and Office or Google integration. The picker averages the scores for the jobs you choose, removes plans over your budget, and prefers plans whose limits match how often you'll use AI, so light users aren't pushed into a $200 plan. Apps you already use, storage and family sharing add points. The scores are our judgement and we update them when plans change. Nobody pays us for a recommendation.</p>

<p class="meta">Official pricing pages: ${apGroups.map((g) => '<a href="' + AP_PROVIDERS[g].url + '" rel="noopener">' + esc(AP_PROVIDERS[g].name) + '</a>').join(', ')}. Checked ${AP_CHECKED} (US prices). Read: <a href="/blog/chatgpt-plus-vs-claude-pro-vs-gemini/">ChatGPT Plus vs Claude Pro vs Google AI Pro</a>. More free tools: <a href="/tools/ai-image-checker/">AI image checker</a>, <a href="/tools/invisible-character-detector/">invisible character detector</a>, <a href="/tools/qr-code-scam-checker/">QR code scam checker</a>.</p>

<h2>FAQ</h2>
${AP_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- Screenshot beautifier ----
const SB_FAQ = [
  ['Is this screenshot beautifier free?', 'Yes. No sign-up, no limits and no watermark unless you turn one on.'],
  ['Are my screenshots uploaded?', 'No. The image is drawn on a canvas in your browser and saved straight to your device. Nothing is sent to a server, so it is safe for screenshots with private details.'],
  ['What size should a screenshot be for X (Twitter), Instagram or LinkedIn?', 'Use 16:9 for X, YouTube and LinkedIn posts, 1:1 or 4:5 for the Instagram feed, and 9:16 for Stories, Reels and TikTok. Pick the ratio and the tool adds background around your screenshot instead of cropping it.'],
  ['Will my screenshot lose quality?', 'No. The tool keeps your screenshot at its original resolution and adds the background around it, so a Retina or 4K screenshot stays sharp. Very large results are scaled down a little to stay within browser limits.'],
  ['Can I get a transparent background?', 'Yes. Pick "Transparent" and download the PNG. The window, rounded corners and shadow stay, and the rest is see-through, ready for slides or design tools.'],
  ['How do I paste a screenshot?', 'Take a screenshot to your clipboard (Windows: Win+Shift+S, Mac: Cmd+Ctrl+Shift+4) and press Ctrl+V or Cmd+V on this page.'],
  ['Does it work on phones?', 'Yes. Tap "Choose a screenshot", pick one from your photos, then download the result. Copying images to the clipboard depends on your browser; Download always works.'],
];
pages.push({
  url: '/tools/screenshot-beautifier/',
  title: 'Screenshot Beautifier: Free, No Watermark, Nothing Uploaded',
  description: 'Make screenshots look great: gradient background, padding, rounded corners, shadow and a Mac or browser frame. Sized for X, Instagram and YouTube. Free.',
  type: 'article',
  scripts: ['tool-beautify.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/screenshot-beautifier/', 'Screenshot beautifier']]),
    {
      '@type': 'WebApplication',
      name: 'Screenshot Beautifier',
      url: ORIGIN + '/tools/screenshot-beautifier/',
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    { '@type': 'FAQPage', mainEntity: SB_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/screenshot-beautifier/', 'Screenshot beautifier']])}
<span class="eyebrow">✨ Free tool</span>
<h1>Make your <span class="hl">screenshots</span> look great</h1>
<p class="lead">Drop in a screenshot and get a clean image with a gradient background, rounded corners, a soft shadow and an optional Mac or browser window. Sized for X, Instagram and YouTube. No watermark, nothing uploaded.</p>
</div>
<div class="wrap tool simple">
  <section class="sb-grid" aria-label="Screenshot beautifier">
    <div class="panel sb-in">
      <label class="sb-drop" id="sb-drop">
        <input type="file" id="sb-file" accept="image/*" hidden>
        <span class="sb-drop-icon" aria-hidden="true">🖼️</span>
        <strong>Choose a screenshot</strong>
        <span class="sb-drop-hint">or drop it here, or paste with Ctrl+V</span>
        <small id="sb-file-name">Showing a sample. Add your own screenshot.</small>
      </label>
    </div>
    <div class="panel sb-out">
      <div class="sb-stage"><canvas id="sb-canvas" aria-label="Preview of your beautified screenshot"></canvas></div>
      <div class="sb-actions">
        <button type="button" class="btn btn-primary" id="sb-download">Download PNG</button>
        <button type="button" class="btn btn-ghost" id="sb-copy">Copy image</button>
        <span class="hint" id="sb-size"></span>
      </div>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Made in your browser. Your screenshot is never uploaded.</span></p>
    </div>
    <div class="panel sb-opts">
      <div class="sb-row"><p class="qr-label">Background</p><div class="sb-swatches">${['ocean', 'sunset', 'mint', 'peach', 'candy', 'forest', 'night', 'byte', 'mono', 'black'].map((k) => '<button type="button" class="sb-sw" data-bg="' + k + '" aria-pressed="false" title="' + k + '"><span class="sr-only">' + k + '</span></button>').join('')}<button type="button" class="chip sb-chip" data-bg="match" aria-pressed="false">Match image</button><button type="button" class="chip sb-chip" data-bg="none" aria-pressed="false">Transparent</button></div></div>
      <div class="sb-row"><p class="qr-label">Size</p><div class="ap-chips">${[['auto', 'Fit'], ['16:9', '16:9 · X, YouTube'], ['1:1', '1:1 · Square'], ['4:5', '4:5 · Instagram'], ['9:16', '9:16 · Stories']].map(([k, l]) => '<button type="button" class="chip sb-chip" data-ratio="' + k + '" aria-pressed="false">' + l + '</button>').join('')}</div></div>
      <div class="sb-row"><p class="qr-label">Window</p><div class="ap-chips">${[['mac', 'Mac window'], ['browser', 'Browser'], ['none', 'None']].map(([k, l]) => '<button type="button" class="chip sb-chip" data-frame="' + k + '" aria-pressed="false">' + l + '</button>').join('')}</div></div>
      <div class="sb-row" id="sb-url-row" hidden><p class="qr-label">Address bar text</p><input id="sb-url" type="text" aria-label="Address bar text" placeholder="bytebuddydev.com" maxlength="80" class="sb-text"></div>
      <div class="sb-row" id="sb-theme-row"><p class="qr-label">Window colour</p><div class="ap-chips"><button type="button" class="chip sb-chip" data-wtheme="light" aria-pressed="false">Light</button><button type="button" class="chip sb-chip" data-wtheme="dark" aria-pressed="false">Dark</button></div></div>
      <div class="sb-sliders">
        <label>Padding <input type="range" id="sb-padding" min="0" max="25" value="8"></label>
        <label>Corners <input type="range" id="sb-radius" min="0" max="40" value="12"></label>
        <label>Shadow <input type="range" id="sb-shadow" min="0" max="100" value="50"></label>
        <label>Gradient angle <input type="range" id="sb-angle" min="0" max="360" value="135"></label>
      </div>
      <label class="check"><input type="checkbox" id="sb-watermark"><span>Add a small "bytebuddydev.com" credit (optional, thank you!)</span></label>
    </div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>How to beautify a screenshot</h2>
<ol>
<li><strong>Add your screenshot.</strong> Click "Choose a screenshot", drop a file, or paste one with Ctrl+V (Cmd+V on a Mac).</li>
<li><strong>Pick a background.</strong> A gradient, a soft grey, "Match image" (built from your screenshot's colours) or transparent.</li>
<li><strong>Choose a size.</strong> "Fit" wraps the screenshot evenly. The other sizes match social media posts, so nothing gets cropped.</li>
<li><strong>Add a window</strong> if you like: a Mac window with the three dots, or a browser with your own address bar text.</li>
<li><strong>Download the PNG</strong> or copy it and paste it straight into X, Slack, Notion or your slides.</li>
</ol>

<h2>The best size for each platform</h2>
<div class="table-wrap"><table>
<thead><tr><th>Where you'll post it</th><th>Pick</th><th>Why</th></tr></thead>
<tbody>
<tr><td>X (Twitter), LinkedIn, YouTube, blog posts</td><td>16:9</td><td>Shows in full in the feed without cropping.</td></tr>
<tr><td>Instagram feed</td><td>4:5</td><td>The tallest feed size, so it takes up more of the screen.</td></tr>
<tr><td>Instagram, Facebook, carousels</td><td>1:1</td><td>Square works everywhere.</td></tr>
<tr><td>Stories, Reels, TikTok, Shorts</td><td>9:16</td><td>Fills a phone screen.</td></tr>
<tr><td>Slides, docs, Slack, GitHub README</td><td>Fit</td><td>Even padding all round, no extra space.</td></tr>
</tbody></table></div>

<h2>Tips for screenshots people actually read</h2>
<ul>
<li><strong>Crop tight first.</strong> Show only the part that matters. The background adds the breathing room.</li>
<li><strong>Zoom in before you capture.</strong> Ctrl and + makes text bigger, so it's readable on a phone.</li>
<li><strong>Hide private details.</strong> Blur or crop out emails, names, tokens and tabs. A beautiful screenshot is still a screenshot of your screen.</li>
<li><strong>Use dark backgrounds for dark screenshots</strong> and bright gradients for light ones, or let "Match image" pick.</li>
<li><strong>Keep one style.</strong> The same background and size on every post makes your posts easy to recognise.</li>
</ul>

<p class="meta">Guide: <a href="/blog/make-screenshots-look-good/">how to make screenshots look professional</a>. More free tools: <a href="/tools/which-ai-subscription/">Which AI subscription should I buy?</a>, <a href="/tools/ai-image-checker/">AI image checker</a>, <a href="/tools/invisible-character-detector/">invisible character detector</a>.</p>

<h2>FAQ</h2>
${SB_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- AI token counter ----
const tkEnc = new Tiktoken(O200K);
const tkCount = (s) => tkEnc.encode(s, [], []).length;
const tkOld = new Tiktoken(CL100K);
const tkCountOld = (s) => tkOld.encode(s, [], []).length;
// Same sentence in several languages, counted at build time with the real o200k_base tokenizer.
const TK_LANGS = [
  ['English', 'Good morning! The weather is nice today, so let\'s go for a walk in the park.'],
  ['Spanish', '¡Buenos días! Hoy hace buen tiempo, así que vamos a dar un paseo por el parque.'],
  ['German', 'Guten Morgen! Das Wetter ist heute schön, also lass uns im Park spazieren gehen.'],
  ['Hindi', 'सुप्रभात! आज मौसम अच्छा है, तो चलो पार्क में टहलने चलते हैं।'],
  ['Arabic', 'صباح الخير! الطقس جميل اليوم، فلنذهب في نزهة في الحديقة.'],
  ['Japanese', 'おはようございます！今日は天気がいいので、公園を散歩しましょう。'],
  ['Urdu', 'صبح بخیر! آج موسم اچھا ہے، تو چلو پارک میں سیر کرنے چلتے ہیں۔'],
];
const tkLangBase = tkCount(TK_LANGS[0][1]);
const tkLangBaseOld = tkCountOld(TK_LANGS[0][1]);
const TK_FAQ = [
  ['How many tokens is 1,000 words?', 'About 1,300 tokens for normal English text on GPT models, using OpenAI\'s rule that one token is about three quarters of a word. Claude\'s current models use more tokens for the same text, roughly 1,500 to 2,000. Code, numbers and other languages use more. Paste your text above for the exact count.'],
  ['What is a token?', 'A token is a piece of text an AI model reads and writes: a short word, part of a longer word, a space plus a word, or a punctuation mark. "Hello world" is 2 tokens on GPT models. AI companies charge per million tokens and measure context windows in tokens.'],
  ['Is this token counter exact?', 'For OpenAI\'s GPT-4o, o-series, GPT-4.1 and GPT-5 models, yes: it uses the same o200k_base tokenizer, running in your browser. GPT-6 models are very close: OpenAI has not published their tokenizer, and outside tests match o200k_base. Claude and Gemini counts are estimates, because neither company publishes its tokenizer.'],
  ['How do I get an exact Claude or Gemini count?', 'Both have a free token counting API: Anthropic\'s count_tokens endpoint (it needs an API key) and Gemini\'s countTokens. The usage numbers in each API response are the final word for billing.'],
  ['Why does Claude use more tokens than ChatGPT for the same text?', 'Each company trains its own tokenizer. Anthropic changed Claude\'s tokenizer with Opus 4.7 and said the same text can use up to about 35% more tokens; outside tests found 32% to 45% more. Prices are per token, so compare the cost, not only the price per million.'],
  ['Do other languages use more tokens?', 'Less than they used to. Tokenizers learn from their training data, which is mostly English, so older ones split words in Hindi, Arabic or Urdu into many pieces. GPT-4o and later use a bigger vocabulary, and in our test the same sentence took only 0 to 20% more tokens than in English. See the table above for the old and new numbers.'],
  ['Is my text uploaded?', 'No. The tokenizer runs in your browser and nothing you paste or drop is sent anywhere.'],
];
pages.push({
  url: '/tools/ai-token-counter/',
  title: 'AI Token Counter: GPT, Claude & Gemini Tokens and Cost',
  description: 'Paste text to count tokens: exact for GPT models, estimates for Claude and Gemini, plus what it costs on each model. See every token. Free, nothing uploaded.',
  type: 'article',
  scripts: ['tool-tokens.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/ai-token-counter/', 'AI token counter']]),
    {
      '@type': 'WebApplication',
      name: 'AI Token Counter',
      url: ORIGIN + '/tools/ai-token-counter/',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    { '@type': 'FAQPage', mainEntity: TK_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/ai-token-counter/', 'AI token counter']])}
<span class="eyebrow">🔢 Free tool</span>
<h1>How many <span class="hl">tokens</span> is my text?</h1>
<p class="lead">Paste a prompt, an essay or a file. Get the exact count for GPT models, estimates for Claude and Gemini, and what it costs on each model. Switch to "See the tokens" to see how the AI splits it. Nothing leaves your browser.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="AI token counter">
    <div class="panel pick-panel tk-pick">
      <div class="step-head"><h2>Paste your text</h2><button type="button" class="btn btn-ghost btn-sm" id="tk-clear">Clear</button></div>
      <textarea id="tk-in" rows="12" spellcheck="false" placeholder="Paste a prompt, an article, code or a chat…" aria-label="Text to count"></textarea>
      <div class="hc-ex"><span>Try:</span>
        <button type="button" class="chip" data-example="email">An email</button>
        <button type="button" class="chip" data-example="code">Python code</button>
        <button type="button" class="chip" data-example="langs">5 languages</button>
        <label class="chip tk-file-btn">Open a file<input type="file" id="tk-file" accept=".txt,.md,.csv,.json,.jsonl,.xml,.html,.htm,.yaml,.yml,.log,.js,.ts,.tsx,.jsx,.py,.java,.go,.rs,.rb,.php,.cs,.c,.cpp,.h,.sh,.sql,.css,text/*" hidden></label>
      </div>
      <p class="hint" id="tk-file-note" aria-live="polite"></p>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Counted in your browser. Nothing you paste is uploaded.</span></p>
    </div>
    <div class="panel result" id="tk-result" aria-live="polite"><div class="res-empty"><span>🔢</span><p>Loading…</p></div></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>What is a token?</h2>
<p>AI models don't read letters or whole words. They read <strong>tokens</strong>: chunks of text the model learned during training. A common word like "the" is one token, a long or rare word is split into a few, and spaces and punctuation are part of tokens too. "Hello world" is 2 tokens on GPT models.</p>
<p>Tokens matter for two reasons:</p>
<ul>
<li><strong>Price.</strong> APIs charge per million tokens, for what you send and, at a higher price, for what the AI writes back.</li>
<li><strong>Limits.</strong> A model's context window, the most it can read at once, is measured in tokens. So are many usage limits.</li>
</ul>

<h2>Quick rules of thumb</h2>
<div class="table-wrap"><table>
<thead><tr><th>Text</th><th>About this many GPT tokens</th></tr></thead>
<tbody>
<tr><td>1 token</td><td>4 characters, or ¾ of a word, in English</td></tr>
<tr><td>100 words</td><td>130 tokens</td></tr>
<tr><td>1,000 words (2 pages)</td><td>1,300 tokens</td></tr>
<tr><td>A 300-page novel (~100,000 words)</td><td>130,000 tokens</td></tr>
<tr><td>1 million tokens</td><td>about 750,000 words, or 7 to 8 novels</td></tr>
</tbody></table></div>
<p>These are for English prose, using <a href="https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them" rel="noopener">OpenAI's rule of thumb</a>. Code, numbers, tables and other languages use more tokens per word. Claude's current models use roughly 15–50% more tokens than GPT for the same text, so for Claude multiply by about 1.3.</p>

<h2>Same sentence, different languages</h2>
<p>We counted one sentence, "Good morning! The weather is nice today, so let's go for a walk in the park.", translated into ${TK_LANGS.length} languages, with today's GPT tokenizer (o200k_base) and the older one GPT-4 and GPT-3.5 used (cl100k_base):</p>
<div class="table-wrap"><table>
<thead><tr><th>Language</th><th>GPT-4o and later</th><th>Older GPT-4 tokenizer</th></tr></thead>
<tbody>
${TK_LANGS.map(([l, s]) => { const n = tkCount(s); const o = tkCountOld(s); return '<tr><td>' + l + '</td><td>' + n + ' (' + (n / tkLangBase).toFixed(1) + '×)</td><td>' + o + ' (' + (o / tkLangBaseOld).toFixed(1) + '×)</td></tr>'; }).join('\n')}
</tbody></table></div>
<p>The newer tokenizer closed most of the gap: the same message now costs about the same in most languages. With the older one, some languages needed several times as many tokens as English. Other companies' tokenizers differ, so paste your own text above to check.</p>

<h2>Exact counts and estimates</h2>
<div class="table-wrap"><table>
<thead><tr><th>Models</th><th>How we count</th><th>How sure</th></tr></thead>
<tbody>
<tr><td>GPT-4o, o-series, GPT-4.1, GPT-5.x</td><td>The o200k_base tokenizer, run in your browser</td><td>Exact</td></tr>
<tr><td>GPT-6 family</td><td>o200k_base. OpenAI hasn't published the GPT-6 tokenizer; outside tests match it</td><td>Very close</td></tr>
<tr><td>Claude (Opus 4.7 and later, Sonnet 5.x, Haiku 5.5)</td><td>GPT count × 1.3, with a likely range of × 1.15 to × 1.5</td><td>Estimate</td></tr>
<tr><td>Gemini</td><td>Google's rule: about 4 characters per token</td><td>Estimate</td></tr>
</tbody></table></div>
<p>For an exact Claude or Gemini count, use their free token counting APIs (<a href="https://platform.claude.com/docs/en/build-with-claude/token-counting" rel="noopener">Anthropic count_tokens</a>, <a href="https://ai.google.dev/gemini-api/docs/tokens" rel="noopener">Gemini countTokens</a>). The usage in each API response is what you're billed.</p>

<h2>How to use fewer tokens</h2>
<ul>
<li><strong>Cut what the model doesn't need.</strong> Long instructions repeated in every message, whole files when one function matters, old chat history.</li>
<li><strong>Use prompt caching</strong> for the part of your prompt that never changes. Cached tokens cost about 90–95% less on Claude, OpenAI and Gemini.</li>
<li><strong>Ask for shorter answers.</strong> Output tokens cost about 5 times more than input tokens on most models.</li>
<li><strong>Pick the right model.</strong> The small models cost 10 to 80 times less than the top ones and are fine for simple jobs.</li>
</ul>

<p class="meta">Sources: <a href="https://help.openai.com/en/articles/4936856-what-are-tokens-and-how-to-count-them" rel="noopener">OpenAI: what are tokens</a>, <a href="https://ai.google.dev/gemini-api/docs/tokens" rel="noopener">Google: understand and count tokens</a>, <a href="https://openrouter.ai/blog/insights/opus-47-tokenizer-analysis/" rel="noopener">OpenRouter: Opus 4.7 tokenizer analysis</a>, <a href="https://simonwillison.net/2026/Apr/20/claude-token-counts/" rel="noopener">Simon Willison: Claude token counts</a>, <a href="https://github.com/dqbd/tiktoken" rel="noopener">js-tiktoken</a>. Prices checked ${COST_CHECKED}. Guide: <a href="/blog/how-many-tokens/">how many tokens is my prompt?</a>. Fix: <a href="/fix/claude-code-prompt-is-too-long/">Claude Code "Prompt is too long"</a>. More: <a href="/tools/ai-api-cost-calculator/">AI API cost calculator</a>, <a href="/tools/which-ai-subscription/">which AI subscription to buy</a>, <a href="/tools/invisible-character-detector/">invisible character detector</a>.</p>

<h2>FAQ</h2>
${TK_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- WhatsApp chat analyzer ----
const WA_TOOL = (year) => `<div class="wrap tool simple">
  <section class="wa-grid"${year ? ` data-wrapped="${year}"` : ''} aria-label="WhatsApp chat analyzer">
    <div class="panel wa-in">
      <label class="sb-drop wa-drop" id="wa-drop">
        <input type="file" id="wa-file" accept=".txt,.zip,text/plain,application/zip" hidden>
        <span class="sb-drop-icon" aria-hidden="true">💬</span>
        <strong>Choose your exported chat</strong>
        <span class="sb-drop-hint">the .txt or .zip from WhatsApp, or drop it here</span>
      </label>
      <div class="wa-actions"><button type="button" class="btn btn-ghost btn-sm" id="wa-sample">Try a sample chat</button><span class="hint" id="wa-note" aria-live="polite"></span></div>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Analyzed in your browser. Your chat is never uploaded, saved or seen by anyone.</span></p>
    </div>
    <div class="panel wa-how">
      <p class="qr-label">How to export a chat</p>
      <div class="qr-tabs" role="tablist"><button type="button" class="on" role="tab" aria-selected="true" data-os="android">Android</button><button type="button" role="tab" aria-selected="false" data-os="iphone">iPhone</button><button type="button" role="tab" aria-selected="false" data-os="web">Computer</button></div>
      <ol data-steps="android"><li>Open the chat in WhatsApp.</li><li>Tap <b>⋮</b> (top right), then <b>More</b>, then <b>Export chat</b>.</li><li>Choose <b>Without media</b>.</li><li>Save the file (for example to Drive or Files), then choose it here.</li></ol>
      <ol data-steps="iphone" hidden><li>Open the chat in WhatsApp.</li><li>Tap the <b>contact or group name</b> at the top.</li><li>Scroll down and tap <b>Export chat</b>, then <b>Without media</b>.</li><li>Choose <b>Save to Files</b>, then choose the .zip here.</li></ol>
      <ol data-steps="web" hidden><li>Open the chat in WhatsApp on your computer.</li><li>Click <b>⋮</b>, then <b>Export chat</b>.</li><li>Pick <b>All messages</b> and click <b>Export</b>.</li><li>Drop the file here.</li></ol>
    </div>
  </section>
  <section id="wa-result" class="wa-result" aria-live="polite" hidden></section>
</div>`;
const WA_FAQ = [
  ['Is it safe to upload my WhatsApp chat here?', 'Your chat is never uploaded. The file is read and analyzed by JavaScript in your own browser, and nothing is sent to our server or anyone else. You can check: load the page, turn off your internet, then analyze your chat. It still works.'],
  ['How do I export a WhatsApp chat?', 'On Android, open the chat, tap the three dots, then More, then Export chat, and choose Without media. On iPhone, open the chat, tap the contact or group name at the top, then Export chat, and choose Without media. Save the file, then open it on this page.'],
  ['Does it work with group chats?', 'Yes. You get the same stats for every member, the awards across the group, and a table with everyone\'s numbers.'],
  ['Which file do I upload, the .txt or the .zip?', 'Either. iPhone always makes a .zip and Android usually makes a .txt. Upload the file as it is: the tool finds the chat inside the zip. Choosing "Without media" keeps the file small.'],
  ['How is "reply time" worked out?', 'Each time someone answers a message from someone else, we measure the gap. Your usual reply time is the middle value (the median), so one slow reply doesn\'t ruin it. Gaps over 12 hours are not counted as replies, and a message after 6 hours of silence counts as starting a new conversation.'],
  ['Why are some messages missing?', 'WhatsApp leaves view-once and disappearing messages out of exports. Deleted messages show as "This message was deleted", and we count those separately.'],
  ['Does it work in other languages?', 'Yes. Dates and times in any format work, from iPhone or Android. Messages in any language are counted. With WhatsApp set to a language other than English, the "media" count may be lower, because the placeholder text WhatsApp writes for photos is different.'],
  ['Can I hide names before sharing?', 'Yes. Tick "Hide names" and every name turns into initials, on the page and on the share card.'],
];
pages.push({
  url: '/tools/whatsapp-chat-analyzer/',
  title: 'WhatsApp Chat Analyzer: Who Texts More? Free & Private',
  description: 'See who texts more, who replies faster, your busiest hours, top emoji and a shareable card. Free WhatsApp chat analyzer: your chat never leaves your phone.',
  type: 'article',
  scripts: ['tool-chat.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/whatsapp-chat-analyzer/', 'WhatsApp chat analyzer']]),
    {
      '@type': 'WebApplication',
      name: 'WhatsApp Chat Analyzer',
      url: ORIGIN + '/tools/whatsapp-chat-analyzer/',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    {
      '@type': 'HowTo',
      name: 'How to analyze a WhatsApp chat',
      step: [
        { '@type': 'HowToStep', name: 'Export the chat', text: 'In WhatsApp, open the chat and choose Export chat, then Without media.' },
        { '@type': 'HowToStep', name: 'Open it here', text: 'Choose the .txt or .zip file WhatsApp made, or drop it on the page.' },
        { '@type': 'HowToStep', name: 'See the stats', text: 'See who texts more, reply times, busiest hours, top emoji and awards, and download a share card.' },
      ],
    },
    { '@type': 'FAQPage', mainEntity: WA_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/whatsapp-chat-analyzer/', 'WhatsApp chat analyzer']])}
<span class="eyebrow">💬 Free tool</span>
<h1>Who <span class="hl">texts more</span>? Analyze your WhatsApp chat</h1>
<p class="lead">Open an exported chat to see who sends more messages, who replies faster, who starts the conversations, your busiest hours and top emoji, plus a card to share. Your chat never leaves your device. Want just this year? Get your <a href="/tools/whatsapp-wrapped/">WhatsApp Wrapped 2026</a>.</p>
</div>
${WA_TOOL()}

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>What the WhatsApp chat analyzer shows</h2>
<ul>
<li><strong>Who texts more:</strong> each person's share of the messages.</li>
<li><strong>Who replies faster:</strong> everyone's usual reply time.</li>
<li><strong>Who starts the conversations:</strong> who sends the first message after a quiet spell.</li>
<li><strong>When you talk:</strong> your busiest hours and days of the week, and how your chat has grown or slowed down month by month.</li>
<li><strong>Your longest streak:</strong> the most days in a row you messaged.</li>
<li><strong>Top emoji and words</strong>, with everyday words like "the" and "hai" left out.</li>
<li><strong>Awards:</strong> chatterbox, fastest replier, night owl, emoji champion, novelist, laugh machine and more.</li>
<li><strong>A share card</strong> to post or send, with an option to hide names.</li>
</ul>

<h2>How to export a WhatsApp chat</h2>
<h3>On Android</h3>
<ol><li>Open the chat.</li><li>Tap the three dots in the top right, then <strong>More</strong>, then <strong>Export chat</strong>.</li><li>Choose <strong>Without media</strong>. Including media makes the file much bigger and doesn't change the stats.</li><li>Save the file, for example to your phone's files or Google Drive, then open it with the button above.</li></ol>
<h3>On iPhone</h3>
<ol><li>Open the chat.</li><li>Tap the contact's or group's name at the top.</li><li>Tap <strong>Export chat</strong>, then <strong>Without media</strong>.</li><li>Choose <strong>Save to Files</strong>. You get a .zip file: open it here as it is, no need to unzip.</li></ol>
<h3>On a computer</h3>
<p>In WhatsApp on your computer, open the chat, click the three dots, then <strong>Export chat</strong>. Choose all messages or a date range and click <strong>Export</strong>.</p>
<p>WhatsApp's help pages note that exports don't include view-once or disappearing messages, and that an export is a text file, not a backup: you can't import it back into WhatsApp.</p>

<h2>Is it safe?</h2>
<p>Most chat analyzer websites upload your chat to their server. This one doesn't. The page downloads a small program to your browser, and your chat is read and counted right there on your phone or computer. Nothing is sent anywhere, saved or logged.</p>
<p>You don't have to take our word for it: after the page loads, turn on airplane mode or switch off Wi-Fi, then analyze your chat. It still works, because nothing needs the internet.</p>

<h2>What the numbers mean</h2>
<div class="table-wrap"><table>
<thead><tr><th>Stat</th><th>How we count it</th></tr></thead>
<tbody>
<tr><td>Messages</td><td>Every message, including photos and deleted ones. Group notices like "Sam added Alex" are skipped.</td></tr>
<tr><td>Usual reply time</td><td>The median gap when someone answers someone else. Gaps over 12 hours don't count.</td></tr>
<tr><td>Started chats</td><td>Messages sent after at least 6 hours of silence.</td></tr>
<tr><td>Streak</td><td>The most days in a row with at least one message.</td></tr>
<tr><td>Night owl</td><td>Share of messages sent between midnight and 5 am.</td></tr>
<tr><td>Words per message</td><td>Average words in text messages, not counting photos and deleted messages.</td></tr>
</tbody></table></div>

<p class="meta">Sources: <a href="https://faq.whatsapp.com/1180414079177245/" rel="noopener">WhatsApp Help Center: how to export your chat history</a>. Parsing of every export format by <a href="https://github.com/Pustur/whatsapp-chat-parser" rel="noopener">whatsapp-chat-parser</a> (MIT). More free tools: <a href="/tools/whatsapp-wrapped/">WhatsApp Wrapped 2026</a>, <a href="/tools/qr-code-scam-checker/">QR code scam checker</a>, <a href="/tools/screenshot-beautifier/">screenshot beautifier</a>.</p>

<h2>FAQ</h2>
${WA_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- WhatsApp Wrapped (same tool as the analyzer, starts on the current year) ----
const WW_YEAR = 2026;
const WW_FAQ = [
  ['Does WhatsApp have an official Wrapped?', 'No. WhatsApp doesn\'t make a yearly recap the way Spotify does. This page builds one from a chat you export yourself, right in your browser.'],
  ['Is it safe to upload my chat?', 'Nothing is uploaded. The page reads the file on your own phone or computer and counts everything there. Your messages are never sent to us or anyone else. Try it in airplane mode after the page loads: it still works.'],
  ['Can I make a Wrapped for a group chat?', 'Yes. Export the group chat the same way. You get the group\'s numbers, awards across all members and a table with everyone\'s stats.'],
  ['Can I see last year too, or all time?', 'Yes. After your chat opens, tap a year to switch, or tap All time for the whole chat.'],
  ['Why does my Wrapped start late in the year?', 'For very long chats, WhatsApp only exports the most recent messages (widely reported as about 40,000 without media). Your Wrapped then starts from the oldest message in the file. Exporting "Without media" keeps the most messages.'],
  ['How do I hide names before posting?', 'Tick "Hide names" and every name turns into initials, on the page and on the card.'],
  ['What size is the card?', '1080 by 1350 pixels, the portrait size Instagram posts use. It also looks good sent in a chat or posted to WhatsApp Status.'],
];
pages.push({
  url: '/tools/whatsapp-wrapped/',
  title: `WhatsApp Wrapped ${WW_YEAR}: Your Chat's Year in Review (Free)`,
  description: `Get your WhatsApp Wrapped ${WW_YEAR}: who texted more this year, your busiest day, longest streak, top emoji and awards, on a card to share. Free and private.`,
  type: 'article',
  scripts: ['tool-chat.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/whatsapp-wrapped/', 'WhatsApp Wrapped']]),
    {
      '@type': 'WebApplication',
      name: `WhatsApp Wrapped ${WW_YEAR}`,
      url: ORIGIN + '/tools/whatsapp-wrapped/',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    {
      '@type': 'HowTo',
      name: `How to get your WhatsApp Wrapped ${WW_YEAR}`,
      step: [
        { '@type': 'HowToStep', name: 'Export the chat', text: 'In WhatsApp, open the chat with your friend, partner or group and choose Export chat, then Without media.' },
        { '@type': 'HowToStep', name: 'Open it here', text: 'Choose the .txt or .zip file WhatsApp made. Your Wrapped opens on this year.' },
        { '@type': 'HowToStep', name: 'Share your card', text: 'Tick Hide names if you like, then download the card and post or send it.' },
      ],
    },
    { '@type': 'FAQPage', mainEntity: WW_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/whatsapp-wrapped/', 'WhatsApp Wrapped']])}
<span class="eyebrow">🎁 Free tool</span>
<h1>Your <span class="hl">WhatsApp Wrapped</span> ${WW_YEAR}</h1>
<p class="lead">Your year with your best friend, partner or group chat: who texted more, who replied faster, your biggest day, your longest streak, top emoji and awards, on a card to share. Your chat never leaves your device.</p>
</div>
${WA_TOOL(WW_YEAR)}

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>How to get your WhatsApp Wrapped ${WW_YEAR}</h2>
<ol>
<li><strong>Pick a chat.</strong> Your best friend, your partner, your family group: any chat works.</li>
<li><strong>Export it.</strong> On Android: open the chat, tap the three dots, then <strong>More</strong>, then <strong>Export chat</strong>. On iPhone: tap the chat's name at the top, then <strong>Export chat</strong>. Choose <strong>Without media</strong> and save the file.</li>
<li><strong>Open the file above.</strong> Your Wrapped opens on ${WW_YEAR}. Tap another year or <strong>All time</strong> to compare.</li>
<li><strong>Share the card.</strong> Tick <strong>Hide names</strong> if you want initials only, then tap <strong>Download card</strong>.</li>
</ol>

<h2>What's in your Wrapped</h2>
<div class="table-wrap"><table>
<thead><tr><th>Stat</th><th>What it tells you</th></tr></thead>
<tbody>
<tr><td>Messages this year</td><td>How much you talked in ${WW_YEAR}, and per day</td></tr>
<tr><td>Who texts more</td><td>Each person's share of the messages</td></tr>
<tr><td>Longest streak</td><td>The most days in a row you messaged</td></tr>
<tr><td>Biggest day</td><td>The one day you sent the most messages (often a trip, a birthday or big news)</td></tr>
<tr><td>Busiest hour and month</td><td>When your chat comes alive</td></tr>
<tr><td>Top emoji and words</td><td>The emoji and words you used most, without filler like "the" or "hai"</td></tr>
<tr><td>Awards</td><td>Chatterbox, fastest replier, night owl, emoji champion, novelist, laugh machine and more</td></tr>
</tbody></table></div>

<h2>Is it private?</h2>
<p>Yes. Many chat analyzer sites upload your chat to their servers. This one doesn't: the page reads your file inside your browser and does all the counting on your device. Nothing is uploaded, saved or logged, and it keeps working with the internet switched off.</p>

<h2>Tips for a better Wrapped</h2>
<ul>
<li><strong>Choose "Without media".</strong> The file stays small and the stats are the same: photos and videos are still counted.</li>
<li><strong>Very old, very busy chat?</strong> WhatsApp exports only the most recent messages of very long chats. That's fine for a Wrapped, because the newest messages are this year's.</li>
<li><strong>Post it on the 31st.</strong> End-of-year recaps get the most attention in the last week of December.</li>
<li><strong>Want every stat?</strong> The full <a href="/tools/whatsapp-chat-analyzer/">WhatsApp chat analyzer</a> shows the same tool for all time by default.</li>
</ul>

<p class="meta">WhatsApp is a trademark of WhatsApp LLC. This free tool is not made by or affiliated with WhatsApp or Meta. Sources: <a href="https://faq.whatsapp.com/1180414079177245/" rel="noopener">WhatsApp Help Center: how to export your chat history</a>. More year-end fun: <a href="/tools/netflix-wrapped/">Netflix Wrapped ${WW_YEAR}</a>, <a href="/tools/youtube-wrapped/">YouTube Wrapped ${WW_YEAR}</a>. More free tools: <a href="/tools/qr-code-generator/">QR code generator</a>, <a href="/tools/screenshot-beautifier/">screenshot beautifier</a>.</p>

<h2>FAQ</h2>
${WW_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- Netflix Wrapped ----
const NF_YEAR = 2026;
const NF_FAQ = [
  ['Does Netflix have a Wrapped?', 'Netflix doesn\'t make a yearly Wrapped for you the way Spotify does. It does let you download your watch history, and this page turns that file into one.'],
  ['Is it safe? Do you see my history?', 'No. The page reads your file inside your browser and counts everything on your own device. Your history is never uploaded, saved or seen by us or anyone else. It even works with the internet switched off once the page has loaded.'],
  ['Can I do it on my phone?', 'Yes. Open netflix.com in your phone\'s browser (not the app), sign in, and follow the same steps: Account, Profiles, pick your profile, Watch history, then Download all at the bottom. Then come back here and choose the file from your downloads.'],
  ['Why are my hours an estimate?', 'The quick download only lists what you watched and the date, not for how long. So we estimate 40 minutes an episode and 1 hour 50 minutes a movie. For real hours, request your full data from Netflix (Account, then Download your personal information) and open ViewingActivity.csv from it here.'],
  ['Can I see every profile in my account?', 'The quick download covers one profile at a time, so download it from each profile. The full data download covers every profile, and the page lets you switch between them.'],
  ['Why is a show counted as a movie, or the other way round?', 'The file only has titles like "Show: Season 1: Episode name". We use that pattern, and titles that repeat, to tell series from movies. A few unusual titles can land on the wrong side.'],
  ['Does it work in other languages and date formats?', 'Yes. Netflix writes dates the way your country does (for example 12/19/26 or 19/12/2026). The page works out which one your file uses.'],
];
pages.push({
  url: '/tools/netflix-wrapped/',
  title: `Netflix Wrapped ${NF_YEAR}: See Your Year on Netflix (Free)`,
  description: `Make your Netflix Wrapped ${NF_YEAR}: your top shows, biggest binge, hours watched and viewer type, on a card to share. Free, and your history stays on your device.`,
  type: 'article',
  scripts: ['tool-netflix.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/netflix-wrapped/', 'Netflix Wrapped']]),
    {
      '@type': 'WebApplication',
      name: `Netflix Wrapped ${NF_YEAR}`,
      url: ORIGIN + '/tools/netflix-wrapped/',
      applicationCategory: 'EntertainmentApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    {
      '@type': 'HowTo',
      name: `How to get your Netflix Wrapped ${NF_YEAR}`,
      step: [
        { '@type': 'HowToStep', name: 'Open your watch history', text: 'On netflix.com in a browser, open Account, then Profiles, choose your profile and open Watch history.' },
        { '@type': 'HowToStep', name: 'Download it', text: 'Select Download all at the bottom of the page. You get a .csv file.' },
        { '@type': 'HowToStep', name: 'Open it here', text: 'Choose the .csv file on this page to see your year and download your card.' },
      ],
    },
    { '@type': 'FAQPage', mainEntity: NF_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/netflix-wrapped/', 'Netflix Wrapped']])}
<span class="eyebrow">🍿 Free tool</span>
<h1>Your <span class="hl">Netflix Wrapped</span> ${NF_YEAR}</h1>
<p class="lead">See your year on Netflix: your top shows, your biggest binge, how many hours you watched and what kind of viewer you are, on a card to share. Your watch history never leaves your device.</p>
</div>
<div class="wrap tool simple">
  <section class="wa-grid nf-grid" data-wrapped="${NF_YEAR}" aria-label="Netflix Wrapped">
    <div class="panel wa-in">
      <label class="sb-drop wa-drop" id="nf-drop">
        <input type="file" id="nf-file" accept=".csv,.zip,text/csv,application/zip" hidden>
        <span class="sb-drop-icon" aria-hidden="true">🍿</span>
        <strong>Choose your Netflix history</strong>
        <span class="sb-drop-hint">the .csv from "Download all", or drop it here</span>
      </label>
      <div class="wa-actions"><button type="button" class="btn btn-ghost btn-sm" id="nf-sample">Try a sample</button><span class="hint" id="nf-note" aria-live="polite"></span></div>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Read in your browser. Your history is never uploaded, saved or seen by anyone.</span></p>
    </div>
    <div class="panel wa-how">
      <p class="qr-label">How to get the file (2 minutes)</p>
      <ol><li>On <b>netflix.com</b> in a browser (on a phone too, not the app), open <b>Account</b>.</li><li>Open <b>Profiles</b> and choose your profile.</li><li>Open <b>Watch history</b> (older pages call it Viewing activity).</li><li>Scroll down and select <b>Download all</b>. Choose that .csv file here.</li></ol>
    </div>
  </section>
  <section id="nf-result" class="wa-result" aria-live="polite" hidden></section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>How to get your Netflix Wrapped ${NF_YEAR}</h2>
<ol>
<li><strong>Open Netflix in a browser.</strong> On a computer or your phone, go to netflix.com and sign in. The Netflix app usually sends you to the browser for this.</li>
<li><strong>Find your watch history.</strong> Open <strong>Account</strong>, then <strong>Profiles</strong>, choose your profile, then open <strong>Watch history</strong>. If you only see part of the list, that's fine: the download has everything.</li>
<li><strong>Download it.</strong> At the bottom of the page, select <strong>Download all</strong>. You get a file named something like NetflixViewingHistory.csv.</li>
<li><strong>Open the file above.</strong> Your Wrapped opens on ${NF_YEAR}. Tap another year or <strong>All time</strong> to compare, then download your card.</li>
</ol>

<h2>What's in your Netflix Wrapped</h2>
<div class="table-wrap"><table>
<thead><tr><th>Stat</th><th>What it shows</th></tr></thead>
<tbody>
<tr><td>Viewer type</td><td>Your biggest habit: The Binger, The Loyal Fan, The Movie Buff, The Weekend Watcher, The Explorer or The Casual Viewer</td></tr>
<tr><td>Top shows</td><td>Your 5 most-watched series, by episodes</td></tr>
<tr><td>Biggest binge</td><td>The most episodes of one show you watched in a single day</td></tr>
<tr><td>Hours watched</td><td>Estimated from episodes and movies, or exact with the full data download</td></tr>
<tr><td>Longest streak</td><td>The most days in a row you watched something</td></tr>
<tr><td>Month by month</td><td>When you watched the most, and how much was on weekends</td></tr>
</tbody></table></div>

<h2>Want exact hours?</h2>
<p>The quick "Download all" file lists each title and the date, but not how long you watched. For exact hours, every profile and the time of day you watch, ask Netflix for your full data: in your <strong>Account</strong> settings, find <strong>Download your personal information</strong>. Netflix emails you when it's ready. Open the zip it sends here (or just the <strong>ViewingActivity.csv</strong> file inside). Trailers and previews are left out automatically.</p>

<h2>Is it private?</h2>
<p>Yes. Your watch history says a lot about you, so this page never uploads it. It's read and counted inside your browser, on your device. Nothing is sent, saved or logged. Load the page, switch on airplane mode and it still works.</p>

<p class="meta">Netflix is a trademark of Netflix, Inc. This free tool is not made by or affiliated with Netflix. Source: <a href="https://help.netflix.com/en/node/101917" rel="noopener">Netflix Help Center: how to see viewing history</a>. More year-end fun: <a href="/tools/youtube-wrapped/">YouTube Wrapped ${NF_YEAR}</a>, <a href="/tools/whatsapp-wrapped/">WhatsApp Wrapped ${NF_YEAR}</a>. More free tools: <a href="/tools/qr-code-generator/">QR code generator</a>, <a href="/tools/screenshot-beautifier/">screenshot beautifier</a>.</p>

<h2>FAQ</h2>
${NF_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- YouTube Wrapped ----
const YT_YEAR = 2026;
const YT_FAQ = [
  ['Doesn\'t YouTube have its own Recap?', 'Yes. YouTube shows a Recap in the app for many accounts. It only appears if you watched enough with your history on, and it shows the cards YouTube picks. This page works from your full watch history: exact counts, every channel, the videos you rewatched, any year you have, and a card you can share.'],
  ['Why is my YouTube Recap not showing?', 'YouTube says Recap needs enough watch history, and it doesn\'t count time when your watch history was paused or set to delete itself. If your Recap is missing because you didn\'t watch enough or it isn\'t offered for your account, this page still works with whatever history you have. Videos watched while history was paused aren\'t saved anywhere, so no tool can count them.'],
  ['Is it safe? Do you see my history?', 'No. The page reads your file inside your browser and counts everything on your own device. Your history is never uploaded, saved or seen by us or anyone else. It even works with the internet switched off once the page has loaded.'],
  ['Why doesn\'t it show hours watched?', 'Your watch history lists each video and when you opened it, not how long you watched. So instead of guessing hours, the page counts videos, channels and days, which are exact.'],
  ['Are ads and YouTube Music counted?', 'No. Ads you watched are in the file too, marked as coming from Google Ads, and the page leaves them out. Songs played on YouTube Music are left out as well, so the numbers are only the videos you chose to watch.'],
  ['HTML or JSON: which file do I pick?', 'Either works. Google Takeout gives you watch-history.html unless you change the format to JSON. You can open the whole zip here and the page finds the right file.'],
  ['Does it work in other languages?', 'Yes for most. The page reads the dates the way Google writes them for your language. If your file doesn\'t open, choose JSON as the history format in Takeout: it uses one date format for everyone.'],
];
pages.push({
  url: '/tools/youtube-wrapped/',
  title: `YouTube Wrapped ${YT_YEAR}: See Your Year on YouTube (Free)`,
  description: `Make your YouTube Wrapped ${YT_YEAR} from your watch history: top channels, videos on repeat, biggest day and viewer type, on a card to share. Free and private.`,
  type: 'article',
  scripts: ['tool-youtube.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/youtube-wrapped/', 'YouTube Wrapped']]),
    {
      '@type': 'WebApplication',
      name: `YouTube Wrapped ${YT_YEAR}`,
      url: ORIGIN + '/tools/youtube-wrapped/',
      applicationCategory: 'EntertainmentApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    {
      '@type': 'HowTo',
      name: `How to get your YouTube Wrapped ${YT_YEAR}`,
      step: [
        { '@type': 'HowToStep', name: 'Open Google Takeout', text: 'Go to takeout.google.com, select Deselect all, then tick YouTube and YouTube Music.' },
        { '@type': 'HowToStep', name: 'Pick only your history', text: 'Select All YouTube data included, select Deselect all, tick history and select OK.' },
        { '@type': 'HowToStep', name: 'Create the export', text: 'Select Next step, then Create export. Google emails you a link to a .zip file, usually within minutes.' },
        { '@type': 'HowToStep', name: 'Open it here', text: 'Choose the .zip (or the watch-history file inside it) on this page to see your year and download your card.' },
      ],
    },
    { '@type': 'FAQPage', mainEntity: YT_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/youtube-wrapped/', 'YouTube Wrapped']])}
<span class="eyebrow">▶️ Free tool</span>
<h1>Your <span class="hl">YouTube Wrapped</span> ${YT_YEAR}</h1>
<p class="lead">See your year on YouTube: your top channels, the videos you watched on repeat, your biggest day, your YouTube hour and what kind of viewer you are, on a card to share. Your watch history never leaves your device.</p>
</div>
<div class="wrap tool simple">
  <section class="wa-grid yt-grid" data-wrapped="${YT_YEAR}" aria-label="YouTube Wrapped">
    <div class="panel wa-in">
      <label class="sb-drop wa-drop" id="yt-drop">
        <input type="file" id="yt-file" accept=".zip,.json,.html,.htm,application/zip,application/json,text/html" hidden>
        <span class="sb-drop-icon" aria-hidden="true">▶️</span>
        <strong>Choose your YouTube history</strong>
        <span class="sb-drop-hint">the Takeout .zip or watch-history file, or drop it here</span>
      </label>
      <div class="wa-actions"><button type="button" class="btn btn-ghost btn-sm" id="yt-sample">Try a sample</button><span class="hint" id="yt-note" aria-live="polite"></span></div>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Read in your browser. Your history is never uploaded, saved or seen by anyone.</span></p>
    </div>
    <div class="panel wa-how">
      <p class="qr-label">How to get the file (5 minutes)</p>
      <ol><li>Open <b>takeout.google.com</b> and select <b>Deselect all</b>.</li><li>Tick <b>YouTube and YouTube Music</b>. Select <b>All YouTube data included</b>, then <b>Deselect all</b>, tick <b>history</b> and select <b>OK</b>.</li><li>Select <b>Next step</b>, then <b>Create export</b>.</li><li>Google emails you a link. Download the .zip and choose it here.</li></ol>
    </div>
  </section>
  <section id="yt-result" class="wa-result" aria-live="polite" hidden></section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>How to get your YouTube Wrapped ${YT_YEAR}</h2>
<ol>
<li><strong>Open Google Takeout.</strong> Go to takeout.google.com and sign in with the Google account you use for YouTube. It works in a phone browser too.</li>
<li><strong>Select only YouTube.</strong> Select <strong>Deselect all</strong> at the top, then scroll down and tick <strong>YouTube and YouTube Music</strong>.</li>
<li><strong>Pick only your history.</strong> Under YouTube, select <strong>All YouTube data included</strong>, select <strong>Deselect all</strong>, tick <strong>history</strong> and select <strong>OK</strong>. This keeps the download small: without it, Takeout also packs up every video you've uploaded.</li>
<li><strong>Create the export.</strong> Select <strong>Next step</strong>, keep "Export once" and .zip, then select <strong>Create export</strong>. Google emails you when it's ready, usually within minutes.</li>
<li><strong>Open it here.</strong> Download the .zip and choose it above. Your Wrapped opens on ${YT_YEAR}. Tap another year or <strong>All time</strong> to compare, then download your card.</li>
</ol>

<h2>What's in your YouTube Wrapped</h2>
<div class="table-wrap"><table>
<thead><tr><th>Stat</th><th>What it shows</th></tr></thead>
<tbody>
<tr><td>Viewer type</td><td>Your biggest habit: The Superfan, The Night Owl, The Rewatcher, The Marathoner, The Daily Regular, The Explorer, The Weekend Watcher or The Casual Viewer</td></tr>
<tr><td>Top channels</td><td>Your 5 most-watched channels, by videos</td></tr>
<tr><td>On repeat</td><td>The videos you watched more than once</td></tr>
<tr><td>Biggest day</td><td>The most videos you watched in a single day</td></tr>
<tr><td>Longest streak</td><td>The most days in a row you watched something</td></tr>
<tr><td>Time of day</td><td>Your YouTube hour, and how much you watched after midnight</td></tr>
</tbody></table></div>

<h2>YouTube Recap vs this YouTube Wrapped</h2>
<p>YouTube's own Recap lives in the app and shows the cards YouTube chooses, if your account has enough watch history. This page uses the full history Google lets you download, so you see exact numbers: how many videos, how many channels, which videos you rewatched and when you watch. It also works if your Recap doesn't show up, and for earlier years too.</p>

<h2>Is it private?</h2>
<p>Yes. Your watch history says a lot about you, so this page never uploads it. It's read and counted inside your browser, on your device. Nothing is sent, saved or logged. Load the page, switch on airplane mode and it still works.</p>

<p class="meta">YouTube is a trademark of Google LLC. This free tool is not made by or affiliated with YouTube or Google. Sources: <a href="https://support.google.com/accounts/answer/3024190" rel="noopener">Google Account Help: how to download your Google data</a>, <a href="https://support.google.com/youtube/answer/16723638" rel="noopener">YouTube Help: find and share your YouTube Recap</a>. More year-end fun: <a href="/tools/netflix-wrapped/">Netflix Wrapped ${YT_YEAR}</a>, <a href="/tools/whatsapp-wrapped/">WhatsApp Wrapped ${YT_YEAR}</a>.</p>

<h2>FAQ</h2>
${YT_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- 2027 calendar ----
const CAL_YEAR = 2027;
const CAL_F = calFacts(CAL_YEAR);
const CAL_E = calEaster(CAL_YEAR);
const calDay = (k, o = { weekday: 'long', month: 'long', day: 'numeric' }) => new Date(k + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const CAL_FAQ = [
  [`How many weeks are in ${CAL_YEAR}?`, `${CAL_YEAR} has ${CAL_F.weeks} ISO weeks. Week 1 starts on ${calDay(CAL_F.week1)}. January 1 to 3, ${CAL_YEAR} still belong to week 53 of ${CAL_YEAR - 1}, because ISO weeks start on Monday and week 1 is the week with the year's first Thursday.`],
  [`Is ${CAL_YEAR} a leap year?`, `No. ${CAL_YEAR} has ${CAL_F.days} days and February has 28 days. The next leap year is 2028, with February 29 on a Tuesday.`],
  [`What day does ${CAL_YEAR} start on?`, `${CAL_YEAR} starts on a ${CAL_F.starts} (January 1) and ends on a ${CAL_F.ends} (December 31).`],
  [`When is Easter ${CAL_YEAR}?`, `Easter Sunday is ${calDay(CAL_E)}, ${CAL_YEAR}. Good Friday is ${calDay(calAddDays(CAL_E, -2))} and Easter Monday is ${calDay(calAddDays(CAL_E, 1))}.`],
  ['What week number is it today?', 'The line at the top of the calendar shows today\'s ISO week number, worked out on your device. Today is also outlined on the calendar.'],
  ['Why do some calendars show different week numbers?', 'Most of Europe and many businesses use ISO 8601 weeks: they start on Monday, and week 1 is the week with the first Thursday of the year. Some US calendars instead start week 1 on January 1 and begin weeks on Sunday, so their numbers can be one higher. This calendar uses ISO weeks, even when you start weeks on Sunday.'],
  ['How do I add week numbers to Google Calendar?', 'In Google Calendar on the web, open Settings, then General, then View options, and turn on Show week numbers. Or download the week numbers .ics file here and import it (Settings, then Import & export) to get a "Week 1", "Week 2"... event on every Monday.'],
  ['Are the Islamic holiday dates final?', 'No. Eid ul Fitr, Eid ul Adha, Ashura and Eid Milad un Nabi follow the moon. The dates here come from the Umm al-Qura calendar and are expected dates: the government confirms each one after the moon is sighted, so it can move by a day.'],
];
const calHolSection = (c) => `<h3>${CAL_COUNTRIES[c].name}</h3>
<div class="table-wrap"><table class="cal-hols"><thead><tr><th>Date</th><th>Day</th><th>Holiday</th></tr></thead><tbody>${calHolRows(calHolidays(CAL_YEAR, c))}</tbody></table></div>
<p class="meta">${esc(CAL_COUNTRIES[c].note)} Source: <a href="${CAL_COUNTRIES[c].src}" rel="noopener">official list</a>.</p>`;
pages.push({
  url: '/tools/2027-calendar/',
  title: `${CAL_YEAR} Calendar with Week Numbers & Holidays (Printable)`,
  description: `Free ${CAL_YEAR} calendar with ISO week numbers and public holidays for the US, UK, Canada, Australia and Pakistan. Print it or add it to Google Calendar.`,
  type: 'article',
  scripts: ['tool-calendar.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/2027-calendar/', `${CAL_YEAR} calendar`]]),
    {
      '@type': 'WebApplication',
      name: `${CAL_YEAR} calendar with week numbers`,
      url: ORIGIN + '/tools/2027-calendar/',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    { '@type': 'FAQPage', mainEntity: CAL_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/2027-calendar/', `${CAL_YEAR} calendar`]])}
<span class="eyebrow">📅 Free tool</span>
<h1><span class="hl">${CAL_YEAR} Calendar</span> with Week Numbers and Holidays</h1>
<p class="lead">The whole of ${CAL_YEAR} on one page, with ISO week numbers and public holidays for your country. Print it, or add the holidays and week numbers to Google Calendar, Outlook or Apple Calendar.</p>
<ul class="cal-facts"><li>Starts <b>${CAL_F.starts}, Jan 1</b></li><li><b>${CAL_F.days} days</b>, not a leap year</li><li><b>${CAL_F.weeks} weeks</b>, week 1 starts <b>${calDay(CAL_F.week1, { weekday: 'short', month: 'short', day: 'numeric' })}</b></li><li>Easter: <b>${calDay(CAL_E, { month: 'short', day: 'numeric' })}</b></li></ul>
</div>
<div class="wrap tool cal-app" data-year="${CAL_YEAR}">
  <p class="cal-today" id="cal-today" aria-live="polite"></p>
  <div class="panel cal-bar">
    <label>Holidays <select id="cal-country"><option value="">None</option>${Object.entries(CAL_COUNTRIES).map(([k, c]) => `<option value="${k}">${esc(c.name)}</option>`).join('')}</select></label>
    <div class="wa-years" role="group" aria-label="Week starts on"><span>Week starts</span><button type="button" class="chip" data-ws="1" aria-pressed="true">Monday</button><button type="button" class="chip" data-ws="0" aria-pressed="false">Sunday</button></div>
    <label><input type="checkbox" id="cal-weeks" checked> Week numbers</label>
    <div class="cal-btns"><button type="button" class="btn btn-primary btn-sm" id="cal-print">Print</button><button type="button" class="btn btn-ghost btn-sm" id="cal-ics" hidden>Add holidays to my calendar</button><button type="button" class="btn btn-ghost btn-sm" id="cal-wkics">Add week numbers to my calendar</button></div>
  </div>
  <section class="cal-print" aria-label="${CAL_YEAR} calendar">
    <h2 class="cal-print-title">${CAL_YEAR} calendar</h2>
    <div class="cal-grid" id="cal-grid">${calYearHtml(CAL_YEAR)}</div>
    <div class="panel cal-hol" id="cal-hol"><p class="hint">Pick a country above to mark its public holidays on the calendar.</p></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>${CAL_YEAR} at a glance</h2>
<div class="table-wrap"><table><tbody>
<tr><td>First day</td><td>${calDay(`${CAL_YEAR}-01-01`)}, ${CAL_YEAR}</td></tr>
<tr><td>Last day</td><td>${calDay(`${CAL_YEAR}-12-31`)}, ${CAL_YEAR}</td></tr>
<tr><td>Days</td><td>${CAL_F.days} (not a leap year: the next one is 2028)</td></tr>
<tr><td>ISO weeks</td><td>${CAL_F.weeks}. Week 1 runs ${calDay(CAL_F.week1, { month: 'short', day: 'numeric' })} to ${calDay(calAddDays(CAL_F.week1, 6), { month: 'short', day: 'numeric' })}</td></tr>
<tr><td>Easter Sunday</td><td>${calDay(CAL_E)}</td></tr>
</tbody></table></div>

<h2>${CAL_YEAR} week numbers</h2>
<p>ISO 8601 week numbers: every week starts on Monday, and week 1 is the week with the year's first Thursday. Use the button above to add them to your calendar app.</p>
<div class="table-wrap"><table><thead><tr><th>Week</th><th>Starts (Monday)</th><th>Ends (Sunday)</th></tr></thead><tbody>
${calWeeks(CAL_YEAR).map((w) => `<tr><td>${w.week}</td><td>${calDay(w.start, { month: 'short', day: 'numeric', year: 'numeric' })}</td><td>${calDay(w.end, { month: 'short', day: 'numeric', year: 'numeric' })}</td></tr>`).join('\n')}
</tbody></table></div>

<h2>${CAL_YEAR} public holidays</h2>
<p>Holidays that fall on a weekend often move to a weekday: those extra days are listed too, as "observed" or "substitute day". In ${CAL_YEAR}, Christmas Day is a Saturday and Boxing Day a Sunday, so the UK, Canada and Australia get Monday December 27 and Tuesday December 28 off. In the US, Christmas is observed on Friday December 24.</p>
${Object.keys(CAL_COUNTRIES).map(calHolSection).join('\n')}

<h2>How to add week numbers or holidays to your calendar</h2>
<ul>
<li><strong>Google Calendar:</strong> to show week numbers, open Settings, then General, then View options, and turn on Show week numbers. To add the holidays or week numbers as events, download the .ics file above, then in Settings open Import &amp; export and import it.</li>
<li><strong>Outlook:</strong> open the downloaded .ics file, or in Outlook on the web choose Add calendar, then Upload from file.</li>
<li><strong>Apple Calendar:</strong> open the .ics file on your Mac or iPhone and choose which calendar to add the events to.</li>
</ul>
<p>The events are all-day and marked "free", so they won't block your time.</p>

<h2>How to print the ${CAL_YEAR} calendar</h2>
<p>Pick your holidays and week start, then press <strong>Print</strong>. The page prints just the calendar and your holiday list on one landscape sheet. Choose "Save as PDF" in the print window to keep a PDF.</p>

<p class="meta">More free tools: <a href="/tools/qr-code-generator/">QR code generator</a>, <a href="/tools/youtube-wrapped/">YouTube Wrapped ${CAL_YEAR - 1}</a>, <a href="/tools/ai-token-counter/">AI token counter</a>.</p>

<h2>FAQ</h2>
${CAL_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- QR code generator ----
const QG_FAQ = [
  ['Is this QR code generator really free?', 'Yes. No sign-up, no trial, no watermark and no limit on how many codes you make or how many times they are scanned.'],
  ['Will my QR code expire?', 'No. These are static codes: the link, Wi-Fi password or contact details are stored inside the code itself, so there is nothing on a server that can be switched off. A static code works for as long as the thing it points to exists.'],
  ['Why did my QR code stop working?', 'Usually because it was a "dynamic" code from a generator that sends every scan through its own short link. When the free trial ends or the subscription lapses, that link stops forwarding and every printed code breaks. Many people only find out after the codes are printed. Static codes, like the ones made here, don\'t have this problem.'],
  ['Static or dynamic QR code: which do I need?', 'Static is right for almost everything: links, Wi-Fi, contact cards, menus. Choose dynamic only if you need to change where a printed code goes later, or need scan statistics, and then use a provider you trust and pay for. You can get much of the same with a static code that points to a page you control: change the page, not the code.'],
  ['Can I change the link after printing?', 'Not with a static code: the link is part of the pattern. Tip: point the code at a page you control (your site, a Linktree-style page or a Google Doc) and update that page instead.'],
  ['Does it track scans?', 'No. Scanning one of these codes goes straight to your link, number or network, with nothing in between. We don\'t know when or where your codes are scanned, and neither does anyone else.'],
  ['What size should I print a QR code?', 'At least 2 cm (0.8 in) wide for something held in the hand, like a business card. For posters, a common rule of thumb is 1 cm of code for every 10 cm of scanning distance. Keep the white border (the quiet zone) around it.'],
  ['Will colors or dots stop it scanning?', 'They can. Keep a dark code on a light background with strong contrast. The tool tests every code by scanning it back, and warns you about weak contrast or light-on-dark codes.'],
];
pages.push({
  url: '/tools/qr-code-generator/',
  title: 'Free QR Code Generator: No Sign-Up, Never Expires',
  description: 'Make QR codes for links, Wi-Fi, WhatsApp, contacts, email and text. Static codes that never expire, no sign-up, no tracking. Download PNG or SVG.',
  type: 'article',
  scripts: ['tool-qr-gen.js'],
  schema: [
    ORG,
    crumbSchema([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/qr-code-generator/', 'QR code generator']]),
    {
      '@type': 'WebApplication',
      name: 'Free QR Code Generator',
      url: ORIGIN + '/tools/qr-code-generator/',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'Any (runs in the browser)',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': ORIGIN + '/#org' },
    },
    { '@type': 'FAQPage', mainEntity: QG_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/tools/', 'Tools'], ['/tools/qr-code-generator/', 'QR code generator']])}
<span class="eyebrow">🔳 Free tool</span>
<h1>Free QR codes that <span class="hl">never expire</span></h1>
<p class="lead">Make a QR code for a link, Wi-Fi, WhatsApp, a contact card, email, phone, SMS or text. No sign-up, no tracking and no trial that breaks your printed codes later. Every code is tested before you download it.</p>
</div>
<div class="wrap tool simple">
  <section class="duo" aria-label="QR code generator">
    <form class="panel pick-panel" id="qg-form">
      <p class="qr-label">What's the code for?</p>
      <div class="qg-types">${Object.entries({ link: '🔗 Link', wifi: '📶 Wi-Fi', whatsapp: '💬 WhatsApp', contact: '👤 Contact', text: '📝 Text', email: '✉️ Email', phone: '📞 Phone', sms: '📱 SMS' }).map(([k, l]) => '<button type="button" class="chip" data-type="' + k + '" aria-pressed="false">' + l + '</button>').join('')}</div>
      <div id="qg-fields" class="qg-fields"></div>
      <details class="qg-design"><summary>Design</summary>
        <div class="qg-design-body">
          <p class="qr-label">Style</p>
          <div class="ap-chips"><button type="button" class="chip" data-style="square" aria-pressed="true">Square</button><button type="button" class="chip" data-style="rounded" aria-pressed="false">Rounded</button><button type="button" class="chip" data-style="dots" aria-pressed="false">Dots</button></div>
          <div class="qg-colors"><label>Code <input type="color" id="qg-fg" value="#000000"></label><label>Background <input type="color" id="qg-bg" value="#ffffff"></label></div>
          <label class="qg-field"><span>Text under the code (optional)</span><input type="text" id="qg-caption" maxlength="40" placeholder="Scan for the menu"></label>
          <label class="qg-field"><span>Damage resistance</span><select id="qg-ecc"><option value="L">Low (smallest code)</option><option value="M" selected>Medium (recommended)</option><option value="Q">High</option><option value="H">Highest (for codes that get scratched or dirty)</option></select></label>
        </div>
      </details>
      <p class="privacy"><span aria-hidden="true">🔒</span><span>Made in your browser. Nothing you type is sent anywhere.</span></p>
    </form>
    <div class="panel result" id="qg-result" aria-live="polite"><div class="res-empty"><span>🔳</span><p>Loading…</p></div></div>
  </section>
</div>

<div class="wrap guide-divider"><span>Guide</span></div>

<article class="wrap article">
<h2>Why "free" QR codes stop working</h2>
<p>Many QR code sites make <strong>dynamic</strong> codes by default. The code doesn't contain your link: it contains the site's own short link, which forwards to yours. That lets them count scans, and it lets them switch your code off. When the free trial ends, the forwarding stops, and every menu, flyer and business card you printed now leads to a sign-up page. People find out when customers start complaining.</p>
<p>Every code made here is <strong>static</strong>. Your link, Wi-Fi details or contact card are written into the pattern itself. There's no middleman, so there's nothing to expire, nothing to pay for later, and no one counting your scans.</p>

<h2>Static vs dynamic QR codes</h2>
<div class="table-wrap"><table>
<thead><tr><th></th><th>Static (made here)</th><th>Dynamic</th></tr></thead>
<tbody>
<tr><td>Expires?</td><td>Never</td><td>When the subscription or trial ends</td></tr>
<tr><td>Cost</td><td>Free</td><td>Usually a monthly fee</td></tr>
<tr><td>Change the link after printing</td><td>No (tip: link to a page you control)</td><td>Yes</td></tr>
<tr><td>Scan statistics</td><td>No</td><td>Yes</td></tr>
<tr><td>Privacy</td><td>Scans go straight to you</td><td>Every scan passes through the provider</td></tr>
<tr><td>Works offline (Wi-Fi, contact, text)</td><td>Yes</td><td>Needs the provider's server</td></tr>
</tbody></table></div>

<h2>What each type does</h2>
<div class="table-wrap"><table>
<thead><tr><th>Type</th><th>When scanned</th><th>Good for</th></tr></thead>
<tbody>
<tr><td><a href="?type=link">Link</a></td><td>Opens a web page</td><td>Menus, websites, forms, reviews</td></tr>
<tr><td><a href="?type=wifi">Wi-Fi</a></td><td>Offers to join the network, no typing</td><td>Guests at home, cafés, offices, Airbnbs</td></tr>
<tr><td><a href="?type=whatsapp">WhatsApp</a></td><td>Opens a WhatsApp chat with you, message ready</td><td>Shops, orders, support, bookings</td></tr>
<tr><td><a href="?type=contact">Contact</a></td><td>Saves your name, number and email</td><td>Business cards, events, name badges</td></tr>
<tr><td><a href="?type=email">Email</a></td><td>Opens a new email to you</td><td>Feedback, sign-ups, support</td></tr>
<tr><td><a href="?type=phone">Phone</a> / <a href="?type=sms">SMS</a></td><td>Calls you or starts a text</td><td>Posters, vans, emergency info</td></tr>
<tr><td><a href="?type=text">Text</a></td><td>Shows the text</td><td>Labels, instructions, puzzles</td></tr>
</tbody></table></div>

<h2>Tips for QR codes that always scan</h2>
<ul>
<li><strong>Dark on light.</strong> Black on white is safest. Some cameras can't read light codes on dark backgrounds.</li>
<li><strong>Keep the border.</strong> The plain margin around the code (the "quiet zone") helps cameras find it. Don't crop it off.</li>
<li><strong>Size it for the distance.</strong> About 1 cm of code for every 10 cm the person stands away, and at least 2 cm wide on a card.</li>
<li><strong>Less is better.</strong> Short links make simpler codes that scan faster from further away.</li>
<li><strong>Test before you print.</strong> We scan every code back for you; also try it with your own phone.</li>
<li><strong>Say what it does.</strong> "Scan for the menu" or "Join our Wi-Fi" next to the code gets more scans, and it helps people trust it. Scammers stick fake QR codes on top of real ones, which is why people are careful. If you scan codes, our <a href="/tools/qr-code-scam-checker/">QR code scam checker</a> shows where they really go.</li>
</ul>

<p class="meta">Guide: <a href="/blog/qr-code-scams/">7 QR code scams and a 10-second check</a>. More free tools: <a href="/tools/qr-code-scam-checker/">QR code scam checker</a>, <a href="/tools/whatsapp-chat-analyzer/">WhatsApp chat analyzer</a>, <a href="/tools/screenshot-beautifier/">screenshot beautifier</a>.</p>

<h2>FAQ</h2>
${QG_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}
</article>`,
});

// ---- blog ----
// One Markdown file per post in content/blog/<slug>.md, with a small frontmatter block:
//   title, description (≤158 chars), date, updated, tool (a /tools/ url this post supports), emoji, draft
for (const [n, l] of [['json', hlJson], ['bash', hlBash], ['markdown', hlMd], ['powershell', hlPs], ['yaml', hlYaml], ['toml', hlToml], ['javascript', hlJs]]) hljs.registerLanguage(n, l);
const LANG = { json: 'json', jsonc: 'json', bash: 'bash', sh: 'bash', shell: 'bash', zsh: 'bash', markdown: 'markdown', md: 'markdown', powershell: 'powershell', ps1: 'powershell', yaml: 'yaml', yml: 'yaml', toml: 'toml', ini: 'toml', js: 'javascript', javascript: 'javascript' };
const LANG_LABEL = { json: 'JSON', bash: 'Terminal', markdown: 'Markdown', powershell: 'PowerShell', yaml: 'YAML', toml: 'TOML', javascript: 'JavaScript' };
const slugify = (s) => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;|&#\d+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
marked.use({
  renderer: {
    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      return `<a href="${href}"${title ? ` title="${title}"` : ''}${/^https?:/.test(href) ? ' rel="noopener"' : ''}>${text}</a>`;
    },
    // code blocks: highlighted at build time (no script needed), in a small "window" with the language on top
    code({ text, lang }) {
      const l = LANG[(lang || '').trim().toLowerCase()];
      const body = l ? hljs.highlight(text, { language: l }).value : esc(text);
      return `<figure class="code"><figcaption><span class="dots" aria-hidden="true"></span><span class="lang">${l ? LANG_LABEL[l] : 'Code'}</span></figcaption><pre><code class="hljs">${body}</code></pre></figure>\n`;
    },
    // h2/h3 get ids + a "#" link, so the table of contents and shared links can point at them
    heading({ tokens, depth }) {
      const inner = this.parser.parseInline(tokens);
      if (depth > 3) return `<h${depth}>${inner}</h${depth}>\n`;
      const id = slugify(inner);
      return `<h${depth} id="${id}">${inner}<a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${depth}>\n`;
    },
    // a table can be wider than the text column: let it scroll on its own
    table(token) {
      return `<div class="table-wrap">${marked.Renderer.prototype.table.call(this, token)}</div>`;
    },
  },
});
const frontmatter = (src, file) => {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(src);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  const data = Object.fromEntries(
    m[1].split(/\r?\n/).filter(Boolean).map((l) => {
      const i = l.indexOf(':');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"(.*)"$/, '$1')];
    }),
  );
  return { data, body: src.slice(m[0].length) };
};
// content/fix/ works the same way, plus: error (the message people search for), symptom (true = not exact text), where
const loadArticles = (dir) => fs.existsSync(`content/${dir}`)
  ? fs
      .readdirSync(`content/${dir}`)
      .filter((f) => f.endsWith('.md'))
      .map((f) => {
        const { data, body } = frontmatter(read(`content/${dir}/${f}`), f);
        for (const k of ['title', 'description', 'date']) if (!data[k]) throw new Error(`content/${dir}/${f}: needs "${k}"`);
        if (data.description.length > 158) throw new Error(`content/${dir}/${f}: description is ${data.description.length} chars (max 158)`);
        const words = body.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
        const html = marked.parse(body);
        const toc = [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<a class="anchor"/g)].map(([, id, t]) => ({ id, t: t.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') }));
        const tldr = (data.tldr || '').split('|').map((s) => s.trim()).filter(Boolean);
        return { ...data, slug: f.replace(/\.md$/, ''), url: `/${dir}/${f.replace(/\.md$/, '')}/`, html, toc, tldr, minutes: Math.max(1, Math.round(words / 220)), updated: data.updated || data.date };
      })
      .filter((p) => p.draft !== 'true')
      .sort((a, b) => b.date.localeCompare(a.date))
  : [];
const POSTS = loadArticles('blog');
const FIXES = loadArticles('fix');
const postArt = (p) => {
  const tool = TOOLS.find((t) => t.url === p.tool);
  return `<div class="post-art" aria-hidden="true"><span>${esc(p.emoji || '📝')}</span>${tool ? `<small>${esc(tool.art[0])}</small>` : ''}</div>`;
};
// data-slug lets blog.js mark cards "✓ Read" / "Continue · 40%" from what this visitor read before (kept in their browser only)
const postCard = (p, cls = '') =>
  `<a class="card post-card${cls}" href="${p.url}" data-slug="${p.slug}">${postArt(p)}<div class="body"><span class="tag">${p.minutes} min read</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><span class="go">Read it →</span></div><span class="read-meter" aria-hidden="true"></span></a>`;
const SHARE = (p) => {
  const u = encodeURIComponent(`${ORIGIN}${p.url}`);
  return `<a class="share-btn" href="https://x.com/intent/post?text=${encodeURIComponent(p.title)}&amp;url=${u}" rel="noopener" target="_blank">Post on X</a><a class="share-btn" href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" rel="noopener" target="_blank">Share on LinkedIn</a><button type="button" class="share-btn" data-copy-link>Copy link</button>`;
};

// One reading page per article. sec: where it lives (/blog/ guides or /fix/ error fixes).
const SEC = {
  blog: { base: '/blog/', name: 'Blog', label: 'Guide', all: 'All guides →', more: 'More guides', schema: 'BlogPosting' },
  fix: { base: '/fix/', name: 'Fixes', label: 'Fix', all: 'All fixes →', more: 'More fixes', schema: 'TechArticle' },
};
const articlePages = (list, sec) => {
for (const [i, p] of list.entries()) {
  const tool = TOOLS.find((t) => t.url === p.tool);
  const others = list.filter((x) => x !== p).slice(0, 3);
  const next = list.length > 1 ? list[(i + 1) % list.length] : null;
  pages.push({
    url: p.url,
    title: p.title,
    description: p.description,
    type: 'article',
    lastmod: p.updated,
    post: true,
    schema: [
      ORG,
      crumbSchema([['/', 'Home'], [sec.base, sec.name], [p.url, p.title]]),
      {
        '@type': sec.schema,
        headline: p.title,
        description: p.description,
        datePublished: p.date,
        dateModified: p.updated,
        url: `${ORIGIN}${p.url}`,
        mainEntityOfPage: `${ORIGIN}${p.url}`,
        image: `${ORIGIN}/img/og.jpg`,
        author: { '@id': `${ORIGIN}/#org` },
        publisher: { '@id': `${ORIGIN}/#org` },
      },
    ],
    scripts: ['blog.js'],
    body: `
<div class="wrap post-hero">
<div>${crumbs([['/', 'Home'], [sec.base, sec.name], [p.url, p.title]])}
<span class="eyebrow">${esc(p.emoji || '📝')} ${sec.label}</span>
<h1>${esc(p.title)}</h1>
<p class="lead">${esc(p.description)}</p>
${p.error ? `<div class="fix-err"><span class="fix-err-k">${p.symptom === 'true' ? 'The problem' : 'The error'}</span><code>${esc(p.error)}</code>${p.where ? `<small>${esc(p.where)}</small>` : ''}</div>` : ''}
<div class="byline"><img src="/img/icon-192.png" alt="" width="40" height="40"><div><strong>Byte Buddy</strong><span>${p.updated !== p.date ? `Updated <time datetime="${p.updated}">${niceDate(p.updated)}</time>` : `<time datetime="${p.date}">${niceDate(p.date)}</time>`} · ${p.minutes} min read</span></div><span class="checked">✓ Checked against the official docs</span></div>
</div>
${postArt(p)}
</div>
<div class="wrap post-layout">
<article class="post" id="post" data-slug="${p.slug}" data-minutes="${p.minutes}" data-total="${list.length}">
${p.tldr.length ? `<aside class="tldr" aria-label="Key points"><p class="tldr-h">⚡ The 30-second version</p><ul>${p.tldr.map((t) => `<li>${marked.parseInline(t)}</li>`).join('')}</ul></aside>` : ''}
${p.html}
<section class="finish" id="finish" aria-labelledby="finish-h">
<div class="finish-top"><img src="/img/icon-192.png" alt="" width="64" height="64"><div><p class="finish-k" id="finish-k">The end</p><h2 id="finish-h">Worth keeping? Bookmark it.</h2></div></div>
<p class="finish-p">We update this guide when the docs change, so the bookmark stays right. Press <kbd class="kbd-mod">Ctrl</kbd> + <kbd>D</kbd> to bookmark this page.</p>
<div class="share-row">${SHARE(p)}</div>
<p class="finish-stat" id="finish-stat" hidden></p>
</section>
${tool ? `<div class="tool-cta"><div><span class="kicker">Try it yourself</span><strong>${esc(tool.name)}</strong><p>${esc(tool.blurb)}</p></div><a class="btn btn-primary" href="${tool.url}">Open the free tool →</a></div>` : ''}
</article>
<aside class="post-side" aria-label="On this page">
<nav class="toc" id="toc">
<p class="toc-h">On this page <span class="toc-left" id="toc-left">${p.minutes} min</span></p>
<div class="read-tools" role="group" aria-label="Reading settings"><button type="button" data-size="-1" aria-label="Smaller text">A−</button><button type="button" data-size="1" aria-label="Bigger text">A+</button><button type="button" data-focus aria-pressed="false" title="Hide everything but the text">Focus mode</button></div>
<ol>${p.toc.map((h) => `<li><a href="#${h.id}" data-id="${h.id}">${esc(h.t)}</a></li>`).join('')}<li><a href="#finish" data-id="finish">The end</a></li></ol>
</nav>
</aside>
</div>
${others.length ? `<section class="wrap keep-reading"><div class="section-head"><div><span class="kicker">Keep reading</span><h2>${next ? 'Up next' : sec.more}</h2></div><a href="${sec.base}">${sec.all}</a></div><div class="cards">${(next ? [next, ...others.filter((o) => o !== next)] : others).slice(0, 3).map((o, k) => postCard(o, k === 0 && next ? ' next' : '')).join('')}</div></section>` : ''}`,
  });
}
};
articlePages(POSTS, SEC.blog);
articlePages(FIXES, SEC.fix);
const FEATURED = POSTS.find((p) => p.featured === 'true') || POSTS[0];
// home page: the latest guides (the home page is built before the posts are read, so it leaves a marker)
pages[0].body = pages[0].body.replace('<!--HOME-TOOLS-->', `${toolsSorted.slice(0, 4).map((t, i) => toolCard(t, i === 0)).join('\n')}
    <a class="card all-tools" href="/tools/"><div class="body"><span class="tag">${TOOLS.length} free tools</span><h3>See every tool</h3><ul>${TOOL_CATS.map((c) => `<li>${c.icon} ${esc(c.name)} <small>${toolsSorted.filter((t) => t.cat === c.id).length}</small></li>`).join('')}</ul><span class="go">Browse all tools →</span></div></a>`);
pages[0].body = pages[0].body.replace('<!--LATEST-GUIDES-->', POSTS.length ? `<section id="guides"><div class="wrap">
  <div class="section-head"><div><span class="kicker">From the blog</span><h2>Short guides that actually work</h2></div><a class="head-link" href="/blog/">All guides →</a></div>
  <div class="cards">${[FEATURED, ...POSTS.filter((p) => p !== FEATURED)].slice(0, 3).map((p) => postCard(p)).join('')}</div>
</div></section>` : '');
if (POSTS.length)
  pages.push({
    url: '/blog/',
    title: 'Blog: Claude Code, AI Coding Agents & Dev Guides · Byte Buddy',
    description: 'Short, practical guides to Claude Code, MCP, AGENTS.md and AI coding agents. Every step checked against the official docs.',
    schema: [ORG, crumbSchema([['/', 'Home'], ['/blog/', 'Blog']]), { '@type': 'Blog', name: 'Byte Buddy Blog', url: `${ORIGIN}/blog/`, publisher: { '@id': `${ORIGIN}/#org` } }],
    body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/blog/', 'Blog']])}
<span class="eyebrow">📝 Blog</span>
<h1>Guides for <span class="hl">AI-powered</span> developers</h1>
<p class="lead">Short, practical answers about Claude Code, MCP and AI coding agents. Every step is checked against the official docs.</p>
<div class="blog-stats"><span id="blog-progress">${POSTS.length} guides · ${POSTS.reduce((n, p) => n + p.minutes, 0)} min of reading</span><a href="/blog/rss.xml">RSS feed</a></div>
</div>
<div class="wrap blog-list" style="padding-bottom:80px">
${postCard(FEATURED, ' featured')}
${POSTS.length > 1 ? `<div class="cards">${POSTS.filter((p) => p !== FEATURED).map((p) => postCard(p)).join('\n')}</div>` : ''}
</div>`,
    scripts: ['blog.js'],
  });

// ---- fixes: one page per error message people search for ----
const fixCard = (p) =>
  `<a class="card fix-card" href="${p.url}"><div class="body"><code class="fix-code">${esc(p.error)}</code><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><span class="go">See the fix →</span></div></a>`;
if (FIXES.length)
  pages.push({
    url: '/fix/',
    title: 'Fix It: Claude Code, MCP & AI Coding Tool Errors, Solved · Byte Buddy',
    description: 'Exact error messages from Claude Code, MCP servers and AI coding tools, with the cause and the fix. Every fix checked against the official docs.',
    schema: [ORG, crumbSchema([['/', 'Home'], ['/fix/', 'Fixes']]), { '@type': 'CollectionPage', name: 'Byte Buddy error fixes', url: `${ORIGIN}/fix/`, publisher: { '@id': `${ORIGIN}/#org` } }],
    body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/fix/', 'Fixes']])}
<span class="eyebrow">🧯 Fixes</span>
<h1>Got an error? <span class="hl">Here's the fix.</span></h1>
<p class="lead">Exact error messages from Claude Code, MCP servers and AI coding tools, with why they happen and how to fix them on macOS, Linux and Windows. Every fix is checked against the official docs.</p>
</div>
<div class="wrap fix-list" style="padding-bottom:80px">
<div class="cards">${FIXES.map(fixCard).join('\n')}</div>
<p class="meta">Hit an error that isn't here? <a href="/contact/">Tell us</a>, or ask Bugsy in the corner.</p>
</div>`,
  });

// ---- AI course ----
if (COURSE_LIVE || process.env.COURSE) {
  hljs.registerLanguage('python', hlPy);
  const C = COURSE;
  const written = COURSE_LESSONS;
  const hl = (code, lang) => `<pre><code class="hljs">${lang === 'text' ? esc(code) : hljs.highlight(code, { language: lang }).value}</code></pre>`;
  const tok = (t) => tkEnc.encode(t, [], []).map((id) => ({ id, t: tkEnc.decode([id]) }));
  const all = C.parts.flatMap((p) => p.lessons.map((l) => ({ ...l, part: p })));
  const ready = all.filter((l) => l.slug);
  const COURSE_FAQ = [
    ['Is the course free?', 'Yes. Every lesson, quiz and code example is free, and you don\'t need an account.'],
    ['Is the course finished?', `Not yet. ${ready.length} of ${all.length} lessons are ready, and the next ones are being written. You can start now: the first part, "Start here", is complete.`],
    ['Do I need to know how to code?', 'No. Every lesson works without code. The coding parts are in closed boxes you can skip. The "Build with it" part is where code becomes the main thing.'],
    ['How long does it take?', 'About 10 minutes per lesson. One lesson a day takes you through the course in about three weeks.'],
    ['Does it work on a phone?', 'Yes. Reading, playing and the quizzes all work on a phone. For the coding boxes you need a computer.'],
  ];
  pages.push({
    url: C.url, styles: ['course.css'], scripts: ['course.js'],
    title: 'Free AI Course for Beginners: From Zero to Hero',
    description: 'Learn AI from zero with short lessons you play, not only read. Plain words, real examples, quizzes and interview questions. No coding needed to start.',
    schema: [ORG, crumbSchema([['/', 'Home'], [C.url, 'AI course']]),
      { '@type': 'Course', name: C.name, description: 'A free course that explains AI in plain words, from what AI is to building your first AI agent.', url: ORIGIN + C.url, provider: { '@id': ORIGIN + '/#org' }, isAccessibleForFree: true, inLanguage: 'en', educationalLevel: 'Beginner', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', category: 'Free' }, hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online', courseWorkload: 'PT4H' } }],
    body: `<div class="cz">
<section class="path-hero"><div class="wrap">${crumbs([['/', 'Home'], [C.url, 'AI course']])}
<h1>Learn AI by playing with it</h1>
<p class="lead">A free course from "what is AI?" to building your own AI agent. Short lessons, plain words, and something to try in every one. You don't need to know how to code.</p>
<div class="cta"><a class="btn btn-primary" href="${C.url}${ready[0].slug}/">${'Start with lesson 1'} →</a></div>
<div class="tower" aria-hidden="true">${all.map((l) => `<span class="${l.slug ? 'ready' : ''}" data-lesson="${l.slug || ''}" style="--pc:${l.part.color}"></span>`).join('')}</div>
</div></section>
${C.parts.map((p) => `<section class="part" style="--pc:${p.color}"><div class="wrap"><div class="part-h"><h2><span>${esc(p.name)}</span></h2><p>${esc(p.promise)}</p></div><ol class="les">${p.lessons.map((l) => `<li class="${l.slug ? 'ready' : ''}"${l.slug ? ` data-lesson="${l.slug}"` : ''}><span class="n">${l.n}</span><div><h3>${l.slug ? `<a href="${C.url}${l.slug}/">${esc(l.t)}</a>` : esc(l.t)}</h3><p>${esc(l.d)}</p></div><span class="st">${l.slug ? 'Start →' : 'Coming soon'}</span></li>`).join('')}</ol></div></section>`).join('\n')}
<section class="part"><div class="wrap" style="display:block"><h2>How every lesson works</h2><div class="how"><div><h3>Play first</h3><p>You try something, and it surprises you. Then you read why it happened.</p></div><div><h3>Code is optional</h3><p>Coders open the code box, with every install step and every line explained. Everyone else skips it.</p></div><div><h3>Check yourself</h3><p>A short quiz, then real interview questions with answers you can say out loud.</p></div></div></div></section>
<article class="wrap article"><h2>FAQ</h2>${COURSE_FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}</article>
</div>`,
  });
  for (const l of ready) {
    const m = written[l.slug];
    const d = m.lesson({ esc, tok, hl, AI_CITY: '/ai-city/' });
    const url = `${C.url}${l.slug}/`;
    const M = m.META, ASK = Object.fromEntries(Object.entries(m.ASK).map(([id, i]) => [id, m.BUGSY[i][1]]));
    const nextL = all.find((x) => x.n === l.n + 1);
    for (const id of Object.keys(m.ASK)) if (!d.steps.some((s) => s.id === id)) throw new Error('Course: no step ' + id);
    const steps = [...d.steps,
      { id: 'quiz', kicker: 'Check yourself', h: 'Four quick questions', body: `<div class="cz-quiz" data-perfect="${esc(M.perfect)}" data-quiz="${esc(JSON.stringify(m.QUIZ))}"><p>Loading the quiz…</p></div>` },
      { id: 'interview', kicker: 'For your next job', h: 'Interview questions about ' + M.about, body: `<p>Read the question, say your answer <b>out loud</b>, then open it and compare. Don't learn these by heart. Use your own words.</p><div class="iv">${m.INTERVIEW.map((q) => `<details><summary><span class="lvl ${q.level}">${q.level}</span><h3>${esc(q.q)}</h3></summary><div><p class="say">${esc(q.say)}</p><p class="bonus"><b>To stand out:</b> ${esc(q.bonus)}</p></div></details>`).join('')}</div>` }];
    pages.push({
      url, type: 'article', styles: ['course.css'], scripts: [l.slug === 'what-are-tokens' ? 'course-tokens.js' : 'course-games.js'],
      title: M.title,
      description: M.description,
      schema: [ORG, crumbSchema([['/', 'Home'], [C.url, 'AI course'], [url, l.t]]),
        { '@type': ['LearningResource', 'Article'], headline: M.h1, name: l.t, url: ORIGIN + url, isPartOf: { '@type': 'Course', name: C.name, url: ORIGIN + C.url }, author: { '@id': ORIGIN + '/#org' }, publisher: { '@id': ORIGIN + '/#org' }, isAccessibleForFree: true, learningResourceType: 'Lesson', educationalLevel: 'Beginner', teaches: M.teaches }],
      body: `<div class="cz" style="--pc:${l.part.color}">
<section class="cz-hero"><div class="wrap">${crumbs([['/', 'Home'], [C.url, 'AI course'], [url, l.t]])}
<div><p class="cz-tag"><span>Lesson ${l.n}</span> ${esc(l.part.name)}</p><h1>${esc(M.h1)}</h1><p class="lead">${esc(M.lead)}</p><ul class="cz-meta"><li>About 10 minutes</li><li>No coding needed</li><li>${M.games}</li></ul><a class="btn btn-primary" href="#${steps[0].id}">Show me →</a></div>${d.hero}</div></section>
<nav class="rail" aria-label="Steps in this lesson"><div class="wrap"><p>1/${steps.length}  ${esc(steps[0].h)}</p><ol>${steps.map((s) => `<li><a href="#${s.id}" title="${esc(s.h)}" aria-label="${esc(s.h)}"></a></li>`).join('')}</ol><button type="button" class="aa" aria-label="Text size: normal. Press to change">Text size</button></div></nav>
<script type="application/json" id="lesson-qa">${JSON.stringify({ id: l.slug, title: l.t, qa: m.BUGSY }).replace(/</g, '\\u003c')}</script>
${steps.map((s, i) => `<section class="step" id="${s.id}"><div class="col"><p class="st-k"><i>${i + 1}</i>${esc(s.kicker)}</p><h2>${esc(s.h)}</h2>${s.body}${ASK[s.id] ? `<button type="button" class="ask" data-ask="${esc(ASK[s.id])}"><img src="/img/icon-192.png" alt="" width="30" height="30">Ask Bugsy to explain this</button>` : ''}</div></section>`).join('\n')}
<section class="step cz-recap" id="recap"><div class="col wide"><h2>The whole lesson in one picture</h2><p>Forgot a part? Tap it to jump back.</p>${d.map}</div><div class="col"><h2>And in three lines</h2><ol>${d.recap.map((x, i) => `<li class="k${[0, 3, 1][i % 3]}">${esc(x)}</li>`).join('')}</ol>
<div class="cz-done"><button type="button" class="cz-next-btn" data-finish="${l.slug}">Mark lesson as done</button><p aria-live="polite"></p></div>
<div class="cz-next"><p class="soon">${nextL.slug ? 'Next lesson' : 'Next lesson, coming soon'}</p><h3>${nextL.slug ? `<a href="${C.url}${nextL.slug}/">${nextL.n}. ${esc(nextL.t)} →</a>` : nextL.n + '. ' + esc(nextL.t)}</h3><p>${esc(d.next.d)}</p><p class="links"><a href="${d.next.play[1]}">${esc(d.next.play[0])}</a><a href="${C.url}">See the whole course</a><a href="${SOCIAL.youtube}" rel="noopener">Watch our lessons on YouTube</a></p></div></div></section>
<article class="wrap article" style="max-width:796px"><h2>FAQ</h2>${m.FAQ.map(([q, a]) => '<h3>' + esc(q) + '</h3><p>' + esc(a) + '</p>').join('\n')}</article>
</div>`,
    });
  }
}

// ---- about / contact / privacy ----
pages.push({
  url: '/about/',
  title: 'About Byte Buddy Dev (@bytebuddydev)',
  description: 'Byte Buddy Dev makes short, practical videos about AI coding tools, free developer resources and how tech works, hosted by Bugsy the bug.',
  schema: [ORG, crumbSchema([['/', 'Home'], ['/about/', 'About']])],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/about/', 'About']])}<h1>About <span class="hl">Byte Buddy</span></h1></div>
<article class="wrap article">
<p>Byte Buddy, also known as Byte Buddy Dev or <strong>@bytebuddydev</strong>, is a tech channel and <a href="/tools/">free tools website</a> for developers and curious people. We make short videos on YouTube, Instagram and TikTok about three things:</p>
<ul>
<li><strong>AI coding tools:</strong> Claude Code, MCP servers, agents and prompting, shown on real projects.</li>
<li><strong>How tech works:</strong> the engineering behind games, apps and everyday software.</li>
<li><strong>Free developer resources:</strong> GitHub repos, tools, APIs and websites worth bookmarking.</li>
</ul>
<h2>Meet the hosts</h2>
<p><strong>Bugsy</strong> is a junior developer who ships fast and fixes things… eventually. He's the 3D bug on this site (go on, poke him). His mentor <strong>Patch</strong> is a walking band-aid with tired eyes and a coffee mug, who has seen every bug before.</p>
<h2>How we check things</h2>
<ul>
<li>Every repo in a list is checked on GitHub before it's used: it exists, it isn't archived and it's still maintained.</li>
<li>Code shown in a video is run before it goes on screen.</li>
<li>When an AI tool gets something wrong in a build, we show it. The GTA portfolio page lists all 8 mistakes.</li>
</ul>
<h2>Is this the Byte Buddy Java library?</h2>
<p>No. We share a name with <a href="https://bytebuddy.net/" rel="noopener">Byte Buddy, the Java code generation library</a>, but the two are not connected. If you need the library or its documentation, go to bytebuddy.net. If you want AI tools, coding guides or our videos, you're in the right place.</p>
<h2>Follow along</h2>
${socials()}
</article>`,
});
pages.push({
  url: '/contact/',
  title: 'Contact Byte Buddy',
  description: 'How to reach Byte Buddy: ideas for videos, corrections, collaborations.',
  schema: [ORG, crumbSchema([['/', 'Home'], ['/contact/', 'Contact']])],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/contact/', 'Contact']])}<h1>Contact</h1></div>
<article class="wrap article">
<p>Spotted a mistake, have an idea for a video or want to collaborate? The fastest way to reach us is a direct message on Instagram or a comment on YouTube.</p>
${socials()}
<p>For problems with a project's code (like the GTA portfolio), open an issue on its GitHub repository.</p>
</article>`,
});
pages.push({
  url: '/privacy/',
  title: 'Privacy Policy · Byte Buddy',
  description: 'What bytebuddydev.com collects (almost nothing) and which third-party services it uses.',
  schema: [ORG],
  body: `
<div class="wrap page-hero">${crumbs([['/', 'Home'], ['/privacy/', 'Privacy']])}<h1>Privacy policy</h1><p class="meta">Last updated: ${TODAY}</p></div>
<article class="wrap article">
<h2>What we collect</h2>
<p>This website does not use cookies or accounts, and we don't collect personal information. Bugsy's greeting remembers that you've seen it using your browser's session storage, and your light/dark choice is saved in your browser's local storage. On the blog, your browser also remembers which guides you've read, how far you got and your text size, so it can show ✓ Read and offer to continue where you left off. In the AI course, it remembers which lessons you finished and your text size. None of it ever leaves your device.</p>
${STATS_URL ? `<h2>Visit counter</h2>
<p>To see which pages and tools are useful, each page you open sends a small note to our server (a Cloudflare Worker) with:</p>
<ul>
<li>the page's address, for example <code>/tools/2027-calendar/</code></li>
<li>the name of the site you came from, for example <code>google.com</code> (not the full address), or the <code>utm_source</code> in the link</li>
<li>whether it's the first page of your visit, and later whether you used the tool or read most of the post</li>
</ul>
<p>Cloudflare adds your country and we note your device type (phone, tablet or computer). We store those with the time. We do <strong>not</strong> store your IP address, your browser details, cookies or any ID, so a visit can't be linked to you or to your other visits. Counts are kept for about 13 months, then deleted. Nothing is saved on your device for this. (We switch counting off on our own browsers with a small flag saved in that browser.)</p>` : ''}
<h2>Third-party services</h2>
<ul>
<li><strong>Hosting:</strong> the site is served by GitHub Pages. GitHub may log technical data such as IP addresses to keep the service secure (see the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">GitHub Privacy Statement</a>).</li>
<li><strong>Fonts:</strong> fonts load from Google Fonts, which receives your IP address to deliver them (see the <a href="https://policies.google.com/privacy" rel="noopener">Google Privacy Policy</a>).</li>
${AI_URL ? `<li><strong>Chat with Bugsy (AI):</strong> messages you type in the chat are sent through our server to <a href="https://groq.com/privacy-policy" rel="noopener">Groq</a>, which runs the AI model that writes Bugsy's replies. On a course lesson, the lesson's name is sent too, so Bugsy knows what you are reading. We do not store chat messages. Don't type personal or sensitive information into the chat.</li>` : `<li><strong>Chat with Bugsy:</strong> the chat runs in your browser. Messages are only sent somewhere if you click a contact button (Instagram or GitHub).</li>`}
<li><strong>YouTube videos:</strong> videos show a thumbnail first. The player only loads from youtube-nocookie.com when you click play, after which YouTube's and Google's policies apply.</li>
</ul>
<h2>Advertising</h2>
<p>We don't show ads yet. If we add advertising (for example Google AdSense), this page will be updated first to explain how ad partners use cookies and how you can opt out.</p>
<h2>Links</h2>
<p>We link to GitHub repositories and other websites. Their privacy practices are their own.</p>
<h2>Contact</h2>
<p>Questions about this policy: see the <a href="/contact/">contact page</a>.</p>
</article>`,
});

// ---------------- build ----------------
const STAMP = Date.now().toString(36);
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });

// plain <h2>Text</h2> headings get an id (linkable sections; the search index points at them)
const slug = (t) => t.toLowerCase().replace(/&amp;/g, 'and').replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const plain = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim();
// FAQ: each <h3>question?</h3><p>answer</p> after <h2 id="faq"> becomes an open/close card.
// The question stays an <h3> with its id, so search links (#question) and Google still see it.
const faqCards = (body) =>
  body.replace(/(<h2 id="faq">FAQ<\/h2>)([\s\S]*?)(<\/article>)/, (m, h, list, end) => {
    const items = [...list.matchAll(/<h3 id="([^"]+)">([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)];
    if (!items.length) return m;
    const cards = items.map(([, id, q, a]) => `<details class="faq-item"><summary><h3 id="${id}">${q}</h3><span class="faq-ic" aria-hidden="true"></span></summary><div class="faq-a"><p>${a}</p></div></details>`);
    return `<div class="faq-head"><span class="kicker">Quick answers</span>${h}<p>${items.length} questions people ask. Click one to open it.</p></div><div class="faq-list">${cards.join('')}</div>\n${end}`;
  });
// Tool pages: the written guide gets a reading layout: numbered sections, a sticky "In this guide" list, reading time.
const guideLayout = (body) => {
  const at = body.lastIndexOf('<article class="wrap article">');
  const end = body.indexOf('</article>', at);
  if (at < 0 || end < 0) return body;
  const inner = body.slice(at + '<article class="wrap article">'.length, end);
  const heads = [...inner.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(([, id, t]) => [id, plain(t)]);
  const words = plain(inner.replace(/<[^>]+>/g, ' ')).split(/\s+/).length;
  const min = Math.max(1, Math.round(words / 220));
  const toc = heads.map(([id, t], i) => `<li><a href="#${id}"><span>${id === 'faq' ? '?' : String(i + 1).padStart(2, '0')}</span>${esc(t)}</a></li>`).join('');
  const layout = `<div class="wrap guide-layout"><article class="article guide" id="guide">${inner}</article><aside class="guide-side"><nav class="guide-toc" aria-label="In this guide"><p class="toc-h">In this guide <small>${min} min read</small></p><ol>${toc}</ol><a class="toc-top" href="#tool">↑ Back to the tool</a></nav></aside></div>`;
  return (body.slice(0, at) + layout + body.slice(end + '</article>'.length))
    .replace('<div class="wrap guide-divider"><span>Guide</span></div>', `<div class="wrap guide-divider"><span>📖 The guide · ${min} min read</span></div>`)
    .replace(/<div class="wrap tool\b/, '<div id="tool" class="wrap tool');
};
const search = [];
for (const p of pages) {
  const used = new Set();
  const addId = (tag) => (m, inner) => {
    let id = slug(inner) || 'section';
    while (used.has(id)) id += '-2';
    used.add(id);
    return `<${tag} id="${id}">${inner}</${tag}>`;
  };
  // only headings in the written article, not the tool panels or the skill cards
  const at = p.body.indexOf('<article');
  if (at >= 0) p.body = p.body.slice(0, at) + p.body.slice(at).replace(/<h2>((?:(?!<span class="num">)[\s\S])*?)<\/h2>/g, addId('h2')).replace(/<h3>([^<]+\?)<\/h3>/g, addId('h3'));
  const short = plain(p.title.split(/ · |: | \(/)[0]);
  const tool = TOOLS.find((t) => t.url === p.url);
  if (at >= 0) p.body = faqCards(p.body);
  if (tool) p.body = guideLayout(p.body);
  search.push({ k: tool ? 'Tool' : p.post ? 'Guide' : 'Page', t: tool ? tool.name : p.post ? p.title : short, d: p.description, u: p.url, x: p.title });
  if (p.url !== '/' && p.url !== '/privacy/' && at >= 0) {
    const art = p.body.slice(at);
    for (const m of art.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)) if (m[1] !== 'faq') search.push({ k: 'Section', t: plain(m[2]), d: short, u: `${p.url}#${m[1]}` });
    for (const m of art.matchAll(/<h3 id="([^"]+)">([^<]+\?)<\/h3>/g)) if (!search.some((x) => x.t === plain(m[2]))) search.push({ k: 'FAQ', t: plain(m[2]), d: short, u: `${p.url}#${m[1]}` });
  }
  const dir = path.join(OUT, p.url);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), layout(p));
}
for (const sk of skills) search.push({ k: 'Claude Skill', t: sk.repo, d: sk.what, u: `/skills/#${skillId(sk)}` });
for (const part of repoParts) for (const r of part.repos) search.push({ k: 'GitHub repo', t: r.repo, d: r.what, u: r.url });
fs.writeFileSync(
  path.join(OUT, '404.html'),
  layout({
    url: '/404.html',
    title: 'Page not found · Byte Buddy',
    description: 'This page does not exist.',
    body: `<div class="wrap page-hero"><span class="eyebrow">404</span><h1>Bugsy <span class="hl">deleted</span> this page</h1><p class="lead">It worked on his machine. Try the <a href="/">home page</a>, the <a href="/skills/">Claude Skills list</a> or the <a href="/repos/">GitHub repos</a>.</p></div>`,
  }).replace('<meta name="robots" content="index, follow, max-image-preview:large">', '<meta name="robots" content="noindex">'),
);

// The private stats page is served by the Worker at a secret address (worker/src/admin-page.js), not from this public repo.
// It loads assets/admin.js and site.css from here.

// assets
await build({ entryPoints: ['src/admin.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/admin.js` });
await build({ entryPoints: ['src/scene.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/scene.js`, legalComments: 'none' });
await build({ entryPoints: ['src/tools/skill-md.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-skill-md.js` });
await build({ entryPoints: ['src/tools/mcp-config.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-mcp-config.js` });
await build({ entryPoints: ['src/tools/llms.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-llms.js` });
await build({ entryPoints: ['src/tools/statusline.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-statusline.js` });
await build({ entryPoints: ['src/tools/qr-gen-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-qr-gen.js` });
await build({ entryPoints: ['src/tools/chat-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-chat.js` });
await build({ entryPoints: ['src/tools/netflix-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-netflix.js` });
await build({ entryPoints: ['src/tools/youtube-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-youtube.js` });
await build({ entryPoints: ['src/tools/calendar-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-calendar.js` });
await build({ entryPoints: ['src/tools/tokens-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-tokens.js` });
await build({ entryPoints: ['src/tools/o200k-entry.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tok-o200k.js`, legalComments: 'none' });
await build({ entryPoints: ['src/tools/beautify-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-beautify.js` });
await build({ entryPoints: ['src/tools/ai-plans-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-ai-plans.js` });
await build({ entryPoints: ['src/tools/hidden-chars-ui.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-hidden-chars.js` });
await build({ entryPoints: ['src/tools/qr-check.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-qr.js` });
await build({ entryPoints: ['src/tools/ai-image.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-ai-image.js` });
await build({ entryPoints: ['src/tools/cost.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-cost.js` });
await build({ entryPoints: ['src/tools/rules.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-rules.js` });
await build({ entryPoints: ['src/tools/secrets.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-secrets.js` });
await build({ entryPoints: ['src/tools/hooks.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-hooks.js` });
await build({ entryPoints: ['src/tools/agents-md.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/tool-agents-md.js` });
if (COURSE_LIVE || process.env.COURSE) {
  // what AI Bugsy knows about each lesson (the Worker picks by lesson id, so visitors can't send their own instructions)
  const notes = {};
  for (const [id, m] of Object.entries(COURSE_LESSONS)) {
    const l = COURSE.parts.flatMap((p) => p.lessons).find((x) => x.slug === id);
    notes[id] = { title: `Lesson ${l.n}: ${l.t}`, notes: [...m.BUGSY.map(([, q, a]) => `Q: ${q}\nA: ${a}`), ...m.FAQ.map(([q, a]) => `Q: ${q}\nA: ${a}`), ...m.INTERVIEW.map((x) => `Interview (${x.level}): ${x.q}\nA: ${x.say}`), 'QUIZ ON THIS PAGE (give a hint, never the answer): ' + m.QUIZ.map((x) => `${x.q} [answer: ${x.a[x.ok]}]`).join(' | ')].join('\n') };
  }
  fs.writeFileSync('worker/src/course-notes.js', `// Made by build.mjs from content/course/. Don't edit by hand.\nexport const LESSONS = ${JSON.stringify(notes, null, 1)};\n`);
  for (const f of ['course', 'course-tokens', 'course-games']) await build({ entryPoints: [`src/${f}.js`], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/${f}.js`, external: ['/assets/*'] });
  await build({ entryPoints: ['src/course.css'], minify: true, outfile: `${OUT}/assets/course.css` });
  fs.mkdirSync(path.join(OUT, 'ai-course', 'files'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'ai-course', 'files', 'my-tokenizer.mjs'), L_TOKENS.TOKENIZER_JS);
}
await build({ entryPoints: ['src/home.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/home.js` });
await build({ entryPoints: ['src/blog.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/blog.js` });
await build({ entryPoints: ['src/chat.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/chat.js` });
await build({ entryPoints: ['src/site.js'], bundle: false, minify: true, format: 'esm', target: 'es2020', outfile: `${OUT}/assets/site.js` });
await build({ entryPoints: ['src/site.css'], minify: true, outfile: `${OUT}/assets/site.css` });
for (const f of ['bugsy.png', 'logo.png', 'icon-192.png', 'favicon-48.png', 'gta-thumb.jpg', 'gta-site.jpg', 'neon-bay.jpg', 'neon-bay-3d.jpg', 'ai-city.jpg', 'javascript-city.jpg', 'hotfix.jpg', 'og.jpg']) {
  const src = path.join('static/img', f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT, 'img', f));
}
fs.copyFileSync('static/img/favicon-48.png', path.join(OUT, 'favicon.ico'));
// the Neon Bay game: the page's own copy of the code, with a canonical link so Google shows /gta/
fs.mkdirSync(path.join(OUT, 'play', 'neon-bay'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'play', 'neon-bay', 'index.html'), GAME_CODE.replace('<title>', `<link rel="canonical" href="${ORIGIN}/gta/">\n<title>`));
// The 3D game: people download the file as it is (Three.js from a CDN). Our own copy has Three.js built in, so visitors only talk to our site.
fs.writeFileSync(path.join(OUT, 'play', 'neon-bay-3d.html'), GAME_3D);
{
  const [, js] = GAME_3D.match(/<script type="module">([\s\S]*?)<\/script>/);
  const out = await build({ stdin: { contents: js, resolveDir: process.cwd(), loader: 'js' }, bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none' });
  const code = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  fs.mkdirSync(path.join(OUT, 'play', 'neon-bay-3d'), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'play', 'neon-bay-3d', 'index.html'), GAME_3D.replace(/<script type="importmap">[\s\S]*?<\/script>\n/, '').replace(js, () => code).replace('<title>', `<link rel="canonical" href="${ORIGIN}/gta/">\n<title>`));
}
// AI City, JavaScript City and Hotfix: one game with three cities, with Three.js built in as well
{
  const dir = path.join(OUT, 'play', 'ai-city'), [, js] = AI_GAME.match(/<script type="module">([\s\S]*?)<\/script>/);
  const out = await build({ stdin: { contents: js, resolveDir: process.cwd(), loader: 'js' }, bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, legalComments: 'none' });
  const code = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  fs.mkdirSync(path.join(dir, 'voice'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), AI_GAME.replace(/<script type="importmap">[\s\S]*?<\/script>\n/, '').replace(js, () => code).replace('<title>', `<link rel="canonical" href="${ORIGIN}/ai-city/">\n<title>`));
  fs.writeFileSync(path.join(dir, 'my-first-agent.mjs'), AI_AGENT + '\n');
  fs.writeFileSync(path.join(dir, 'pizza-shop.mjs'), JS_SHOP + '\n');
  fs.writeFileSync(path.join(dir, 'news.json'), JSON.stringify([...POSTS].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map((p) => ({ title: p.title, url: p.url }))));
  for (const f of fs.readdirSync('content/hotfix/voice')) fs.copyFileSync(path.join('content/hotfix/voice', f), path.join(dir, 'voice', f));
}
// Pinterest pins (made by private/pins/make-pins.mjs)
if (fs.existsSync('static/img/pins')) {
  fs.mkdirSync(path.join(OUT, 'img', 'pins'), { recursive: true });
  for (const f of fs.readdirSync('static/img/pins')) fs.copyFileSync(path.join('static/img/pins', f), path.join(OUT, 'img', 'pins', f));
}

fs.writeFileSync(path.join(OUT, 'assets', 'search.json'), JSON.stringify(search));

// SEO files
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
fs.writeFileSync(
  path.join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${ORIGIN}${p.url}</loc><lastmod>${p.lastmod || TODAY}</lastmod></url>`).join('\n')}\n</urlset>\n`,
);
// our own llms.txt (spec: llmstxt.org), made with the same code as the llms.txt generator
{
  const ours = llmsEmit({
    name: 'Byte Buddy',
    summary: 'Free tools and practical guides for AI coding: Claude Code, Cursor, MCP, AGENTS.md and agent skills. Every tool runs in the browser.',
    sections: [
      { name: 'Tools', pages: TOOLS.map((t) => ({ url: ORIGIN + t.url, title: t.name, note: t.blurb })) },
      { name: 'Guides', pages: POSTS.map((p) => ({ url: ORIGIN + p.url, title: p.title, note: p.description })) },
      { name: 'Error fixes', pages: FIXES.map((p) => ({ url: ORIGIN + p.url, title: p.title, note: p.description })) },
      {
        name: 'Lists',
        pages: [
          { url: `${ORIGIN}/ai-course/`, title: 'AI course', note: 'A free AI course for beginners in plain words: what AI is, how it learns, tokens, how ChatGPT writes and why AI makes things up, with quizzes and interview questions' },
          { url: `${ORIGIN}/ai-city/`, title: 'AI City', note: 'A free browser game that teaches how AI works in 13 lessons, with all lessons written out and the code of a first AI agent' },
          { url: `${ORIGIN}/javascript-city/`, title: 'JavaScript City', note: 'A free browser game that teaches JavaScript in 13 lessons, with all lessons, code examples and 18 interview questions with answers written out' },
          { url: `${ORIGIN}/hotfix/`, title: 'Hotfix', note: 'A free browser game about debugging JavaScript: six missions, each with the bug, the fix and the reason' },
          { url: `${ORIGIN}/skills/`, title: 'Claude Skills', note: 'Skills repos worth installing, with what each one does' },
          { url: `${ORIGIN}/repos/`, title: 'GitHub repos', note: 'The repos from our videos' },
        ],
      },
      { name: 'About', pages: [{ url: `${ORIGIN}/about/`, title: 'About Byte Buddy' }, { url: `${ORIGIN}/contact/`, title: 'Contact' }] },
    ],
  });
  const bad = llmsCheck(ours).results.filter((r) => r.level === 'error' || r.level === 'warn');
  if (bad.length) throw new Error('llms.txt: ' + bad.map((r) => r.text).join('; '));
  fs.writeFileSync(path.join(OUT, 'llms.txt'), ours);
}
// RSS for the blog
if (POSTS.length) {
  const x = (v) => esc(v).replace(/'/g, '&#39;');
  // tall pin image per post (Pinterest auto-publish needs one); falls back to the site image
  const rssImage = (p) => {
    const pin = `static/img/pins/blog-${p.url.split('/').filter(Boolean).pop()}.jpg`;
    const [u, n] = fs.existsSync(pin) ? [`${ORIGIN}/img/pins/${path.basename(pin)}`, fs.statSync(pin).size] : [`${ORIGIN}/img/og.jpg`, fs.statSync('static/img/og.jpg').size];
    return `<enclosure url="${u}" length="${n}" type="image/jpeg"/><media:content url="${u}" medium="image" type="image/jpeg"/>`;
  };
  const items = POSTS.map((p) => `<item><title>${x(p.title)}</title><link>${ORIGIN}${p.url}</link><guid>${ORIGIN}${p.url}</guid><pubDate>${new Date(p.date + 'T12:00:00Z').toUTCString()}</pubDate><description>${x(p.description)}</description>${rssImage(p)}</item>`);
  fs.writeFileSync(
    path.join(OUT, 'blog', 'rss.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/"><channel>
<title>Byte Buddy Blog</title><link>${ORIGIN}/blog/</link><description>Practical guides to Claude Code, MCP and AI coding agents.</description><language>en</language>
<atom:link href="${ORIGIN}/blog/rss.xml" rel="self" type="application/rss+xml"/>
${items.join('\n')}
</channel></rss>
`,
  );
}
fs.writeFileSync(path.join(OUT, 'CNAME'), 'bytebuddydev.com\n');
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
console.log(`✔ ${pages.length} pages + 404 → ${OUT}/  (scene.js ${kb(`${OUT}/assets/scene.js`)}, site.css ${kb(`${OUT}/assets/site.css`)})`);

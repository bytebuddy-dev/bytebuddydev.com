// llms.txt generator and checker logic (bytebuddydev.com/tools/llms-txt-generator/). No DOM in here.
// Spec: https://llmstxt.org/ (v2.1, November 2026). In order:
//   # Name                    (the only required part)
//   > short summary
//   Base URL: https://…/      (optional, v2.1: relative links resolve against it)
//   free text, H3+ allowed    (H1 and H2 are reserved)
//   ## Section                (zero or more: optional summary paragraph, then a list of [name](url): notes)
export const CHECKED = 'December 2026';
export const SPEC_VERSION = 'v2.1';

// ---------------------------------------------------------------- reading what the user gives us
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'");
const isUrl = (s) => /^https?:\/\/[^\s/]+/i.test(s);

/**
 * Pasted text → pages. Understands:
 *  - a sitemap.xml (<url><loc>) · a sitemap index (returns its child sitemaps in `sitemaps`)
 *  - one URL per line, optionally followed by a title ("https://x/a  About us" or "https://x/a | About us | note")
 *  - markdown links ("- [About](https://x/a): note"), so an existing llms.txt can be pasted to rebuild it
 */
export const parseSource = (text) => {
  const t = text.trim();
  if (/<sitemapindex[\s>]/i.test(t)) {
    return { pages: [], sitemaps: [...t.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => decode(m[1])) };
  }
  if (/<urlset[\s>]|<loc>/i.test(t)) {
    return { pages: [...t.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => ({ url: decode(m[1]) })).filter((p) => isUrl(p.url)), sitemaps: [] };
  }
  const pages = [];
  for (const raw of t.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('>')) continue;
    const md = line.match(/^(?:[-*+]\s+)?\[([^\]]*)\]\(([^)\s]+)\)(?:\s*:?\s*(.*))?$/);
    if (md) {
      pages.push({ url: md[2], title: md[1].trim() || undefined, note: md[3]?.trim() || undefined });
      continue;
    }
    const parts = line.replace(/^[-*+]\s+/, '').split(/\s*\|\s*|\t|\s{2,}|\s+(?=\S)/);
    const url = parts[0];
    if (!isUrl(url) && !url.startsWith('/')) continue;
    // "url title words…" → the rest of the line is the title, unless pipes split it into title | note
    const rest = line.replace(/^[-*+]\s+/, '').slice(url.length).trim();
    const [title, note] = rest.includes('|') ? rest.replace(/^\|\s*/, '').split(/\s*\|\s*/) : [rest];
    pages.push({ url, title: title || undefined, note: note || undefined });
  }
  return { pages, sitemaps: [] };
};

// Pages agents almost never need. Skipped by default; the tool says how many.
const BORING = [
  [/\/(?:tags?|categor(?:y|ies)|topics?|authors?|archives?)(?:\/|$)/i, 'tag, category and author lists'],
  [/\/page\/\d+\/?$|[?&](?:page|p)=\d+/i, 'page 2, 3… of lists'],
  [/\/(?:login|log-in|signin|sign-in|signup|sign-up|register|logout|account|cart|checkout|my-account)(?:\/|$)/i, 'login and account pages'],
  [/\/(?:search|feed|rss|amp)(?:\/|$)|\/404(?:\.html)?$/i, 'search, feeds and 404'],
  [/\.(?:xml|json|jpe?g|png|gif|webp|svg|ico|pdf|zip|css|js|txt|woff2?)$/i, 'files that aren\'t pages'],
  [/\/(?:wp-admin|wp-content|wp-json|cdn-cgi)(?:\/|$)/i, 'WordPress and CDN internals'],
];
const LEGAL = /\/(?:privacy|privacy-policy|terms|terms-of-service|tos|cookies?|cookie-policy|legal|gdpr|imprint|impressum|disclaimer)(?:\/|\.html?)?$/i;
export const boringReason = (url) => BORING.find(([re]) => re.test(url))?.[1];

// ---------------------------------------------------------------- titles and sections
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'vs', 'with']);
const WORDS = { api: 'API', apis: 'APIs', faq: 'FAQ', faqs: 'FAQs', ui: 'UI', ux: 'UX', css: 'CSS', html: 'HTML', js: 'JS', ts: 'TS', sdk: 'SDK', sdks: 'SDKs', cli: 'CLI', json: 'JSON', yaml: 'YAML', ai: 'AI', llm: 'LLM', llms: 'LLMs', mcp: 'MCP', seo: 'SEO', url: 'URL', urls: 'URLs', id: 'ID', ids: 'IDs', http: 'HTTP', sql: 'SQL', oauth: 'OAuth', jwt: 'JWT', ios: 'iOS', macos: 'macOS', github: 'GitHub', npm: 'npm', md: 'MD', aws: 'AWS', gcp: 'GCP', k8s: 'K8s', ci: 'CI', cd: 'CD', nextjs: 'Next.js', nodejs: 'Node.js', vuejs: 'Vue.js', nuxt: 'Nuxt', react: 'React', vercel: 'Vercel', netlify: 'Netlify', cloudflare: 'Cloudflare', stripe: 'Stripe', supabase: 'Supabase', firebase: 'Firebase', docker: 'Docker', kubernetes: 'Kubernetes', python: 'Python', typescript: 'TypeScript', javascript: 'JavaScript', wordpress: 'WordPress', shopify: 'Shopify', rest: 'REST', graphql: 'GraphQL', webhooks: 'webhooks' };
/** "getting-started_guide" → "Getting started guide" (sentence case, known acronyms kept). */
export const humanize = (slug) => {
  const words = decodeURIComponent(slug)
    .replace(/\.(?:html?|mdx?|php|aspx?)$/i, '')
    .split(/[-_\s.+]+/)
    .filter(Boolean)
    .map((w, i) => {
      const lo = w.toLowerCase();
      if (WORDS[lo]) return WORDS[lo];
      if (/\d/.test(w) && /[a-z]/i.test(w) && w !== lo && w !== w.toUpperCase()) return w; // v2Beta etc.
      if (i > 0 && SMALL.has(lo)) return lo;
      return i === 0 ? lo[0].toUpperCase() + lo.slice(1) : lo;
    });
  return words.join(' ') || 'Home';
};

// The first folder of a URL picks its section. Known folder names get a nicer heading and a place in the order.
const SECTION_NAMES = [
  [/^(?:docs?|documentation|manual|handbook|learn)$/, 'Docs'],
  [/^(?:getting-started|get-started|quickstart|start|intro|introduction|tutorials?)$/, 'Getting started'],
  [/^(?:guides?|how-?to|howtos?|recipes|cookbook)$/, 'Guides'],
  [/^(?:api|reference|api-reference|apis|sdk|sdks|cli)$/, 'API reference'],
  [/^(?:concepts|core-concepts|fundamentals|architecture)$/, 'Concepts'],
  [/^(?:examples?|samples?|demos?|templates?|showcase)$/, 'Examples'],
  [/^(?:integrations?|plugins?|extensions?|connectors?)$/, 'Integrations'],
  [/^(?:tools?|apps?|products?|features?|solutions?|services?)$/, null], // keep the folder's own name
  [/^(?:pricing|plans|about|about-us|company|team|contact|contact-us|careers|jobs)$/, 'About'],
  [/^(?:faqs?|help|support|troubleshooting|kb|knowledge-base)$/, 'Help'],
  [/^(?:blog|posts?|articles?|news|stories|insights|resources)$/, 'Blog'],
  [/^(?:changelog|releases?|release-notes|whats-new|updates)$/, 'Changelog'],
];
const ORDER = ['Pages', 'Getting started', 'Docs', 'Guides', 'Concepts', 'API reference', 'Examples', 'Integrations', 'Help', 'About', 'Blog', 'Changelog', 'Legal'];
const sectionFor = (seg) => {
  for (const [re, name] of SECTION_NAMES) if (re.test(seg)) return name || humanize(seg);
  return humanize(seg);
};

const pathParts = (url, base) => {
  let p;
  try {
    p = new URL(url, base || 'https://x.invalid/').pathname;
  } catch {
    p = url;
  }
  return p.split('/').filter(Boolean);
};

/**
 * Pages → sections. Each page: { url, title?, note? }.
 * Returns { sections: [{ name, pages }], skipped: { reason: count }, origin }.
 */
export const group = (pages, { skipBoring = true, base = '' } = {}) => {
  const seen = new Set();
  const skipped = {};
  const bySection = new Map();
  let origin = '';
  for (const p of pages) {
    let abs;
    try {
      abs = new URL(p.url, base || undefined).href;
    } catch {
      abs = p.url;
    }
    const key = abs.replace(/[#?].*$/, '').replace(/\/index\.html?$/i, '/').replace(/\/$/, '');
    if (seen.has(key)) continue;
    seen.add(key);
    const why = skipBoring && boringReason(abs);
    if (why) {
      skipped[why] = (skipped[why] || 0) + 1;
      continue;
    }
    if (!origin) try { origin = new URL(abs).origin; } catch {}
    const parts = pathParts(abs).filter((s) => !/^index\.html?$/i.test(s));
    let name;
    if (LEGAL.test(abs)) name = 'Legal';
    else if (parts.length <= 1) name = 'Pages';
    else name = sectionFor(parts[0]);
    const title = p.title?.trim() || (parts.length ? humanize(parts[parts.length - 1]) : 'Home');
    if (!bySection.has(name)) bySection.set(name, []);
    bySection.get(name).push({ url: abs, title, note: p.note?.trim() || '', depth: parts.length });
  }
  // a top-level page with the same name as a folder ("/docs" next to "/docs/x") belongs at the top of that section
  const pagesSec = bySection.get('Pages') || [];
  for (const pg of [...pagesSec]) {
    const seg = pathParts(pg.url)[0];
    if (!seg) continue;
    const name = sectionFor(seg);
    if (name !== 'Pages' && bySection.has(name)) {
      pagesSec.splice(pagesSec.indexOf(pg), 1);
      bySection.get(name).unshift(pg);
    }
  }
  if (!pagesSec.length) bySection.delete('Pages');
  // "Home" first, then shallow pages before deep ones, keeping the source's order otherwise
  for (const list of bySection.values()) list.sort((a, b) => (a.depth === 0 ? -1 : b.depth === 0 ? 1 : 0) || Math.min(a.depth, 3) - Math.min(b.depth, 3));
  // single-link folders fold into "Pages" so the file isn't a wall of one-line sections
  const sections = [...bySection.entries()].map(([name, list]) => ({ name, pages: list }));
  const many = sections.filter((s) => s.pages.length > 1 || ORDER.includes(s.name));
  const lonely = sections.filter((s) => !many.includes(s)).flatMap((s) => s.pages);
  if (lonely.length) {
    const pg = many.find((s) => s.name === 'Pages');
    if (pg) pg.pages.push(...lonely);
    else many.push({ name: 'Pages', pages: lonely });
  }
  const rank = (n) => (ORDER.indexOf(n) < 0 ? ORDER.indexOf('Help') - 0.5 : ORDER.indexOf(n));
  many.sort((a, b) => rank(a.name) - rank(b.name));
  return { sections: many, skipped, origin };
};

// ---------------------------------------------------------------- writing the file
/** The markdown version of a page, as the spec proposes: dir/ → dir/index.md, page.html → page.md, page → page.md. */
export const mdUrl = (url) => {
  const [path, rest = ''] = url.split(/(?=[?#])/);
  if (/\.md$/i.test(path)) return url;
  if (path.endsWith('/')) return path + 'index.md' + rest;
  if (/\.html?$/i.test(path)) return path.replace(/\.html?$/i, '.md') + rest;
  if (/^https?:\/\/[^/]+$/i.test(path)) return path + '/index.md' + rest;
  return path + '.md' + rest;
};

const oneLine = (s) => s.replace(/\s+/g, ' ').trim();
const linkText = (s) => oneLine(s).replace(/[[\]]/g, '');

/**
 * opts: { name, summary, details, sections:[{name, summary?, pages}], links: 'absolute'|'relative', md: bool }
 * Relative links get a "Base URL:" line (spec v2.1) so they still work when the file is pasted or read from disk.
 */
export const emit = ({ name, summary, details, sections, links = 'absolute', md = false }) => {
  const all = sections.flatMap((s) => s.pages);
  const origins = new Set(all.map((p) => { try { return new URL(p.url).origin; } catch { return ''; } }));
  const base = links === 'relative' && origins.size === 1 && [...origins][0] ? [...origins][0] + '/' : '';
  const href = (u) => {
    const v = md ? mdUrl(u) : u;
    if (base && v.startsWith(base)) return v.slice(base.length) || './';
    return v;
  };
  const out = [`# ${oneLine(name) || 'My site'}`, ''];
  if (oneLine(summary || '')) out.push(`> ${oneLine(summary)}`, '');
  if (base) out.push(`Base URL: ${base}`, '');
  if ((details || '').trim()) out.push(details.trim().replace(/^#{1,2}(?=\s)/gm, '###'), '');
  for (const s of sections) {
    if (!s.pages.length) continue;
    out.push(`## ${oneLine(s.name)}`, '');
    if (s.summary) out.push(oneLine(s.summary), '');
    for (const p of s.pages) out.push(`- [${linkText(p.title)}](${href(p.url)})${p.note ? `: ${oneLine(p.note)}` : ''}`);
    out.push('');
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
};

/** llms-full.txt (a common extra, not part of the spec): every page's markdown in one file. */
export const emitFull = ({ name, summary, docs }) => {
  const out = [`# ${oneLine(name) || 'My site'}`, ''];
  if (oneLine(summary || '')) out.push(`> ${oneLine(summary)}`, '');
  for (const d of docs) {
    out.push('---', '', `# ${oneLine(d.title)}`, '', `Source: ${d.url}`, '', d.body.trim().replace(/^# .*\n+/, ''), '');
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
};

// ---------------------------------------------------------------- files from a folder
const FM = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const fmField = (fm, k) => {
  const m = fm.match(new RegExp(`^${k}:\\s*(.+)$`, 'mi'));
  return m ? m[1].trim().replace(/^(['"])(.*)\1$/, '$2') : '';
};
const stripMd = (s) => s.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`~]/g, '').replace(/<[^>]+>/g, '').trim();
/** A markdown/MDX file → { title, note, body }. Title: frontmatter title, else the first # heading. */
export const readMarkdown = (text) => {
  const m = text.match(FM);
  const fm = m ? m[1] : '';
  let body = m ? text.slice(m[0].length) : text;
  body = body.replace(/^(?:import|export)\s.+$/gm, '').trim(); // MDX
  const h1 = body.match(/^#\s+(.+)$/m);
  const title = fmField(fm, 'title') || fmField(fm, 'sidebar_label') || (h1 ? stripMd(h1[1]) : '');
  let note = fmField(fm, 'description') || fmField(fm, 'summary') || fmField(fm, 'excerpt');
  if (!note) {
    const para = body
      .replace(/^#.*$/gm, '')
      .replace(/```[\s\S]*?```/g, '')
      .split(/\n\s*\n/)
      .map((p) => stripMd(p.replace(/\n/g, ' ')))
      .find((p) => p.length > 30 && !/^[|>:-]/.test(p));
    if (para) note = para.length > 160 ? para.slice(0, 157).replace(/\s+\S*$/, '') + '…' : para;
  }
  const draft = /^(?:draft|hidden|unlisted):\s*true\b/im.test(fm);
  return { title, note, body, draft };
};

/** A page's <title> often ends with " | Site name". Find that shared suffix, so we can use it as the site name and strip it. */
export const commonTitleSuffix = (titles) => {
  const counts = new Map();
  for (const t of titles) {
    const m = t.match(/\s[|–—·•:-]\s([^|–—·•]+)$/);
    if (m) counts.set(m[1].trim(), (counts.get(m[1].trim()) || 0) + 1);
  }
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return best && best[1] >= Math.max(2, titles.length * 0.4) ? best[0] : '';
};
export const stripSuffix = (title, suffix) => {
  if (!suffix) return title.trim();
  const re = new RegExp(`\\s[|–—·•:-]\\s${suffix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
  return title.replace(re, '').trim() || title.trim();
};

/**
 * File path in a site folder → its URL. index.html → the folder URL. Markdown files lose their
 * extension (how Docusaurus, VitePress, Astro and most docs tools publish them).
 */
export const fileToUrl = (path, base) => {
  let p = path.replace(/\\/g, '/').replace(/^\.?\//, '');
  p = p.replace(/(^|\/)(?:index|README|readme)\.(?:html?|mdx?)$/i, '$1');
  p = p.replace(/\.mdx?$/i, '');
  const b = (base || 'https://example.com').replace(/\/+$/, '');
  return `${b}/${p}`;
};

// ---------------------------------------------------------------- checking a file
export const estimateTokens = (s) => Math.round(s.length / 4);
const LINK_ITEM = /^[-*+]\s+\[([^\]]*)\]\(\s*([^)\s]*)\s*\)(.*)$/;

/**
 * Check text against the spec. Returns { results:[{level,text,line?}], outline:{ title, summary, base, sections:[{name, links, line}] }, tokens }.
 * level: error (breaks the format) · warn (works, but worth fixing) · info (tip) · ok.
 */
export const check = (input) => {
  const results = [];
  const add = (level, text, line) => results.push({ level, text, line });
  const text = input.replace(/^﻿/, '');
  const lines = text.split(/\r?\n/);
  const outline = { title: '', summary: '', base: '', sections: [] };
  const tokens = estimateTokens(text);
  if (!text.trim()) return { results, outline, tokens };

  // code fences: skip their contents so a "# comment" in a bash block isn't read as a heading
  let inFence = false;
  const kind = lines.map((l) => {
    if (/^\s*(```|~~~)/.test(l)) {
      inFence = !inFence;
      return 'fence';
    }
    return inFence ? 'code' : null;
  });

  const first = lines.findIndex((l) => l.trim());
  if (!/^#\s+\S/.test(lines[first])) {
    if (/^#{2,}\s/.test(lines[first])) add('error', `Line ${first + 1}: the file must start with an H1 ("# Your site"), not "${lines[first].match(/^#+/)[0]}". The H1 is the only required part.`, first + 1);
    else if (/<html|<!doctype/i.test(lines[first])) add('error', 'This is an HTML page, not an llms.txt. If your site returns its home page for /llms.txt, the file isn\'t there yet.', first + 1);
    else add('error', 'The file must start with an H1: a line like "# Your site". It\'s the only required part.', first + 1);
  } else {
    outline.title = lines[first].replace(/^#\s+/, '').trim();
    add('ok', `Starts with the H1 title "${outline.title}"`);
  }

  let sec = null;
  let i = outline.title ? first + 1 : first;
  let sawSummary = false;
  let afterTop = false;
  const urls = new Map();
  let relCount = 0;
  let httpCount = 0;
  let htmlCount = 0;
  let mdCount = 0;
  let badItems = 0;
  for (; i < lines.length; i++) {
    const l = lines[i];
    const n = i + 1;
    if (kind[i]) {
      if (sec && kind[i] === 'fence' && !sec.warnedCode) {
        sec.warnedCode = true;
        add('warn', `Line ${n}: a code block inside "## ${sec.name}". Sections are for a summary and a list of links; put code in the top part, before the first ##.`, n);
      }
      continue;
    }
    if (!l.trim()) continue;
    if (/^#\s/.test(l)) {
      add('error', `Line ${n}: a second H1. Only the title uses "#"; use "##" for sections, or "###" for headings in the top part.`, n);
      continue;
    }
    if (/^##\s/.test(l)) {
      afterTop = true;
      sec = { name: l.replace(/^##\s+/, '').trim(), links: 0, line: n, items: 0, summary: false };
      outline.sections.push(sec);
      continue;
    }
    if (!sec) {
      // the top part: summary, Base URL, free text
      if (/^>/.test(l) && !sawSummary && !outline.base && !afterTop) {
        sawSummary = true;
        outline.summary = l.replace(/^>\s?/, '').trim();
        const prev = lines.slice(first + 1, i).some((x) => x.trim());
        if (prev) add('warn', `Line ${n}: the > summary should come right after the title, before any other text.`, n);
        continue;
      }
      const b = l.match(/^Base URL:\s*(.*)$/i);
      if (b) {
        const v = b[1].trim();
        if (!/^Base URL:/.test(l)) add('warn', `Line ${n}: write it exactly as "Base URL:" so parsers find it.`, n);
        if (!/^https?:\/\/[^\s/]+/i.test(v)) add('error', `Line ${n}: Base URL must be a full address like https://example.com/docs/, got "${v || 'nothing'}".`, n);
        else outline.base = v.endsWith('/') ? v : v + '/';
        continue;
      }
      continue;
    }
    // inside a ## section
    if (/^#{3,}\s/.test(l)) {
      add('warn', `Line ${n}: "${l.trim()}" under "## ${sec.name}". Headings inside a section aren't part of the format; make it its own ## section.`, n);
      continue;
    }
    if (/^\s+[-*+]\s/.test(l)) {
      add('warn', `Line ${n}: a nested list item. Readers only expect one flat list per section.`, n);
      continue;
    }
    if (/^[-*+]\s/.test(l)) {
      sec.items++;
      const m = l.match(LINK_ITEM);
      if (!m) {
        badItems++;
        const bare = l.match(/https?:\/\/\S+/);
        if (bare) add('error', `Line ${n}: a bare URL. Write it as a link: - [Name](${bare[0]})`, n);
        else add('error', `Line ${n}: every list item needs a [name](url) link first.`, n);
        continue;
      }
      const [, name, url, rest] = m;
      if (!name.trim()) add('error', `Line ${n}: the link has no name. Use - [Page name](${url}).`, n);
      if (!url) {
        add('error', `Line ${n}: "[${name}]()" has no URL.`, n);
        continue;
      }
      if (rest.trim() && !/^\s*:/.test(rest)) add('warn', `Line ${n}: put a colon between the link and its notes: [${name}](${url}): ${rest.trim()}`, n);
      sec.links++;
      const isAbs = /^[a-z][a-z0-9+.-]*:/i.test(url);
      if (!isAbs) relCount++;
      if (/^http:\/\//i.test(url)) httpCount++;
      const abs = isAbs ? url : (outline.base || 'https://site.invalid/') + url.replace(/^\//, '');
      if (/\.md(?:[?#].*)?$/i.test(url)) mdCount++;
      else htmlCount++;
      if (urls.has(abs)) add('warn', `Line ${n}: ${url} is already linked on line ${urls.get(abs)}.`, n);
      else urls.set(abs, n);
      continue;
    }
    // a paragraph: allowed once, before the list
    if (!sec.items && !sec.summary) {
      sec.summary = true;
      continue;
    }
    add('warn', `Line ${n}: text in "## ${sec.name}" ${sec.items ? 'after its list' : 'beyond one summary paragraph'}. A section is one short summary, then a list of links.`, n);
  }

  if (!sawSummary && outline.title) add('warn', 'No summary. Add one line right after the title, starting with ">", saying what the site or project is. Agents read it first.');
  else if (sawSummary) add('ok', 'Has a > summary');
  const total = outline.sections.reduce((a, s) => a + s.links, 0);
  for (const s of outline.sections) if (!s.items) add('warn', `"## ${s.name}" (line ${s.line}) has no links. Sections should end with a list of links.`, s.line);
  if (!outline.sections.length) add('warn', 'No ## sections with links. That\'s valid, but the point of llms.txt is to point agents at your important pages.');
  else if (total && !badItems) add('ok', `${total} link${total === 1 ? '' : 's'} in ${outline.sections.length} section${outline.sections.length === 1 ? '' : 's'}, all in the [name](url) format`);
  if (relCount && !outline.base) add('warn', `${relCount} relative link${relCount === 1 ? '' : 's'} and no Base URL line. They break when the file is pasted into a chat or read from disk. Add "Base URL: https://your-site/" under the summary, or use full URLs.`);
  else if (relCount) add('ok', `Relative links resolve against ${outline.base}`);
  if (httpCount) add('warn', `${httpCount} link${httpCount === 1 ? ' uses' : 's use'} http://. Use https:// if your site supports it.`);
  if (outline.sections.some((s) => /^optional$/i.test(s.name))) add('info', 'About "## Optional": since spec v2 it\'s an ordinary heading. Tools no longer skip it, so a plain name like "More" or "Extras" reads better.');
  if (tokens > 10000) add('warn', `About ${tokens.toLocaleString('en-US')} tokens. llms.txt should stay small enough to fit in an agent's context; keep notes short and move detail into the linked pages.`);
  if (htmlCount && !mdCount && total >= 3) add('info', 'Your links point to normal web pages. If your site can serve a Markdown copy of each page (page.md, or index.md for folders), link those instead: agents read them with less noise.');
  return { results, outline, tokens };
};

// ---------------------------------------------------------------- example (a made-up docs site)
export const EXAMPLE_SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[
  '',
  'docs/',
  'docs/quickstart',
  'docs/install',
  'docs/configuration',
  'docs/deploy-to-vercel',
  'api/',
  'api/rest',
  'api/webhooks',
  'api/rate-limits',
  'examples/nextjs-starter',
  'examples/cron-jobs',
  'pricing',
  'about',
  'blog/',
  'blog/launch-week',
  'blog/v2-is-here',
  'blog/tag/release',
  'blog/page/2',
  'changelog',
  'privacy',
  'terms',
  'login',
]
  .map((p) => `  <url><loc>https://acme-queue.example/${p}</loc></url>`)
  .join('\n')}
</urlset>`;

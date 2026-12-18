// Scam QR code & link checker: what a QR code or link really does, and the warning signs.
// Pure code (no DOM, no network). It never opens or fetches the link.

export const CHECKED = 'December 19, 2026';

// ---------- punycode (RFC 3492) decode, for xn-- labels ----------
function punyDecode(input) {
  const base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700;
  let n = 128, i = 0, bias = 72;
  const out = [];
  let b = input.lastIndexOf('-');
  if (b < 0) b = 0;
  for (let j = 0; j < b; j++) out.push(input.charCodeAt(j));
  const adapt = (delta, num, first) => {
    delta = first ? Math.floor(delta / damp) : delta >> 1;
    delta += Math.floor(delta / num);
    let k = 0;
    while (delta > ((base - tMin) * tMax) >> 1) { delta = Math.floor(delta / (base - tMin)); k += base; }
    return k + Math.floor(((base - tMin + 1) * delta) / (delta + skew));
  };
  for (let idx = b > 0 ? b + 1 : 0; idx < input.length; ) {
    const oldi = i;
    for (let w = 1, k = base; ; k += base) {
      if (idx >= input.length) throw new Error('bad punycode');
      const c = input.charCodeAt(idx++);
      const digit = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : base;
      if (digit >= base) throw new Error('bad punycode');
      i += digit * w;
      const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
      if (digit < t) break;
      w *= base - t;
    }
    bias = adapt(i - oldi, out.length + 1, oldi === 0);
    n += Math.floor(i / (out.length + 1));
    i %= out.length + 1;
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}
export const toUnicodeHost = (host) =>
  host.split('.').map((l) => { if (!l.startsWith('xn--')) return l; try { return punyDecode(l.slice(4)); } catch { return l; } }).join('.');

// ---------- domains ----------
// Two-part endings where the real site name is one level deeper (a short list, not the full public suffix list).
const SUFFIX2 = new Set(('co.uk org.uk ac.uk gov.uk me.uk ltd.uk com.au net.au org.au gov.au co.nz org.nz co.in net.in org.in gov.in ' +
  'com.pk net.pk org.pk gov.pk edu.pk co.za org.za gov.za com.br gov.br com.mx com.ar co.jp ne.jp or.jp com.cn com.hk com.tw com.tr gov.tr ' +
  'com.sa com.eg com.ng co.ke com.sg com.my co.id com.ph com.vn co.kr co.il com.bd com.ua').split(' '));
// Platforms where anyone can make a free site at name.platform. The site name is the part before the platform.
const FREE_HOSTS = new Set(('github.io pages.dev workers.dev netlify.app vercel.app web.app firebaseapp.com herokuapp.com blogspot.com ' +
  'wixsite.com weebly.com glitch.me ngrok.io ngrok-free.app ngrok.app azurewebsites.net cloudfront.net r2.dev onrender.com replit.app ' +
  'repl.co surge.sh webflow.io framer.app framer.website carrd.co godaddysites.com square.site mystrikingly.com sites.google.com ' +
  'firebasestorage.googleapis.com storage.googleapis.com s3.amazonaws.com translate.goog').split(' '));
export function siteOf(host) {
  const h = host.toLowerCase().replace(/\.$/, '');
  const parts = h.split('.');
  if (parts.length <= 2) return { domain: h, platform: null };
  for (let k = 3; k >= 2; k--) {
    const end = parts.slice(-k).join('.');
    if (FREE_HOSTS.has(end) && parts.length > k) return { domain: parts.slice(-(k + 1)).join('.'), platform: end };
  }
  const last2 = parts.slice(-2).join('.');
  if (SUFFIX2.has(last2)) return { domain: parts.slice(-3).join('.'), platform: null };
  return { domain: last2, platform: null };
}
const labelOf = (domain) => {
  const parts = domain.split('.');
  return SUFFIX2.has(parts.slice(-2).join('.')) ? parts.slice(0, -2).join('.') : parts.slice(0, -1).join('.');
};

// Brands scammers copy most, with their real domains.
export const BRANDS = {
  PayPal: ['paypal.com', 'paypal.me', 'paypalobjects.com'],
  Google: ['google.com', 'youtube.com', 'gmail.com', 'goo.gl', 'g.co', 'youtu.be', 'googleapis.com', 'googleusercontent.com', 'gstatic.com', 'googlevideo.com', 'withgoogle.com', 'blogger.com'],
  Apple: ['apple.com', 'icloud.com', 'apple.co'],
  Microsoft: ['microsoft.com', 'live.com', 'outlook.com', 'office.com', 'microsoftonline.com', 'xbox.com', 'bing.com', 'office365.com', 'sharepoint.com', 'aka.ms', 'windows.com', 'azure.com', 'msn.com', 'skype.com', 'onedrive.com', 'live.net', 'microsoftstore.com'],
  Amazon: ['amazon.com', 'amazon.co.uk', 'amazon.de', 'amazon.in', 'amazon.ca', 'amazon.com.au', 'amazon.fr', 'amazon.es', 'amazon.it', 'amazon.co.jp', 'amazon.sa', 'amazon.ae', 'a.co', 'amzn.to', 'amzn.eu', 'aws.amazon.com', 'amazonaws.com', 'primevideo.com', 'audible.com'],
  Netflix: ['netflix.com'],
  Facebook: ['facebook.com', 'fb.com', 'fb.me', 'meta.com', 'fbcdn.net', 'messenger.com'],
  Instagram: ['instagram.com'],
  WhatsApp: ['whatsapp.com', 'wa.me', 'whatsapp.net'],
  USPS: ['usps.com'],
  UPS: ['ups.com'],
  FedEx: ['fedex.com'],
  DHL: ['dhl.com', 'dhl.de'],
  'Royal Mail': ['royalmail.com'],
  IRS: ['irs.gov'],
  Chase: ['chase.com'],
  'Bank of America': ['bankofamerica.com', 'bofa.com'],
  'Wells Fargo': ['wellsfargo.com'],
  Citi: ['citi.com', 'citibank.com'],
  Coinbase: ['coinbase.com'],
  Binance: ['binance.com'],
  MetaMask: ['metamask.io'],
  DocuSign: ['docusign.com', 'docusign.net'],
  Dropbox: ['dropbox.com', 'dropboxusercontent.com'],
  Adobe: ['adobe.com'],
  LinkedIn: ['linkedin.com', 'lnkd.in'],
  X: ['x.com', 'twitter.com', 't.co', 'twimg.com'],
  Telegram: ['telegram.org', 't.me', 'telegram.me'],
  TikTok: ['tiktok.com'],
  Steam: ['steampowered.com', 'steamcommunity.com'],
  Roblox: ['roblox.com'],
  Discord: ['discord.com', 'discord.gg', 'discordapp.com'],
  eBay: ['ebay.com', 'ebay.co.uk'],
  Walmart: ['walmart.com'],
  Spotify: ['spotify.com'],
  OpenAI: ['openai.com', 'chatgpt.com'],
};
// Words used to match a brand inside a domain name (lowercase, no spaces).
const BRAND_WORDS = {
  PayPal: ['paypal'], Google: ['google', 'gmail', 'youtube'], Apple: ['apple', 'icloud', 'appleid'], Microsoft: ['microsoft', 'office365', 'outlook', 'onedrive'],
  Amazon: ['amazon'], Netflix: ['netflix'], Facebook: ['facebook'], Instagram: ['instagram'], WhatsApp: ['whatsapp'], USPS: ['usps'], UPS: ['ups'], FedEx: ['fedex'],
  DHL: ['dhl'], 'Royal Mail': ['royalmail'], IRS: ['irs'], Chase: ['chase'], 'Bank of America': ['bankofamerica'], 'Wells Fargo': ['wellsfargo'], Citi: ['citibank', 'citi'],
  Coinbase: ['coinbase'], Binance: ['binance'], MetaMask: ['metamask'], DocuSign: ['docusign'], Dropbox: ['dropbox'], Adobe: ['adobe'], LinkedIn: ['linkedin'],
  X: ['twitter'], Telegram: ['telegram'], TikTok: ['tiktok'], Steam: ['steampowered', 'steamcommunity'], Roblox: ['roblox'], Discord: ['discord'],
  eBay: ['ebay'], Walmart: ['walmart'], Spotify: ['spotify'], OpenAI: ['openai', 'chatgpt'],
};
const OFFICIAL = new Map(Object.entries(BRANDS).flatMap(([b, ds]) => ds.map((d) => [d, b])));
const officialBrand = (host, domain) => {
  if (OFFICIAL.has(domain)) return OFFICIAL.get(domain);
  // a few brands live on a subdomain of a shared domain (aws.amazon.com is still amazon.com)
  for (const [d, b] of OFFICIAL) if (host === d || host.endsWith('.' + d)) return b;
  return null;
};

// Lookalike letters and numbers, folded to plain letters.
const skeleton = (s) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[аа]/g, 'a').replace(/[её]/g, 'e').replace(/[оο]/g, 'o').replace(/[рρ]/g, 'p').replace(/[сϲ]/g, 'c').replace(/[хχ]/g, 'x').replace(/[уу]/g, 'y').replace(/[іı]/g, 'i').replace(/ѕ/g, 's').replace(/ј/g, 'j').replace(/ԁ/g, 'd').replace(/ɡ/g, 'g').replace(/ӏ/g, 'l').replace(/ո/g, 'n').replace(/ս/g, 'u')
    .replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/\$/g, 's').replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/[-_.]/g, '');
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
// Short brand words (apple, gmail) must be a whole word in the name, so applebees.com and outlookindia.com don't match.
const WHOLE_WORD = new Set(['apple', 'gmail', 'outlook', 'usps', 'discord', 'icloud', 'adobe']);
function brandLookalike(label) {
  const raw = label.toLowerCase();
  const sk = skeleton(label);
  const tokens = raw.split(/[^a-z]+/).filter(Boolean);
  const skTokens = label.toLowerCase().split(/[-_.]+/).map(skeleton).filter(Boolean);
  for (const [brand, words] of Object.entries(BRAND_WORDS)) {
    for (const w of words) {
      const whole = WHOLE_WORD.has(w) || w.length < 6;
      if (whole ? tokens.includes(w) || tokens.some((t) => t.startsWith(w + 'id') || t.startsWith(w + 'support')) : raw.includes(w)) return { brand, how: 'contains' };
      if (raw !== sk && (whole ? skTokens.includes(w) : sk.includes(w))) return { brand, how: 'swapped' };
      // one or two typos in the whole name: paypall, amazom, micros0ft
      const max = w.length >= 9 ? 2 : w.length >= 6 ? 1 : 0;
      if (max && lev(sk, w) <= max) return { brand, how: 'typo' };
    }
  }
  return null;
}

export const SHORTENERS = new Set(('bit.ly bitly.com tinyurl.com t.co is.gd rb.gy cutt.ly ow.ly shorturl.at tiny.cc s.id t.ly goo.gl buff.ly ' +
  'rebrand.ly bl.ink shorte.st adf.ly qrco.de qr.co qrcodes.pro l.ead.me me-qr.com tinu.be v.gd lnkd.in amzn.to youtu.be wa.me t.me ' +
  'surl.li u.to clck.ru link.ly short.gy shorturl.asia urlz.fr 2u.pw han.gl').split(' '));
// Shorteners that only ever point at one company's own site are fine; the rest hide where you'll land.
const OWN_SHORTENERS = new Set(['amzn.to', 'youtu.be', 'wa.me', 't.me', 'lnkd.in', 'goo.gl', 't.co']);
const SCARY_WORDS = /(log-?in|sign-?in|verify|verification|account|secure|security|update|confirm|unlock|suspend|locked|billing|invoice|refund|prize|winner|gift|reward|bonus|claim|toll|parcel|redeliver|delivery|customs|wallet|airdrop|seed|recover|support|helpdesk|password|banking|payment)/i;
const FILE_EXT = /\.(apk|exe|msi|scr|bat|cmd|dmg|pkg|jar|vbs|ps1|iso|zip|rar|7z)$/i;
const REDIRECT_PARAMS = ['url', 'u', 'q', 'redirect', 'redirect_uri', 'redirect_url', 'redir', 'next', 'dest', 'destination', 'target', 'to', 'goto', 'link', 'out', 'continue', 'return', 'returnurl', 'r'];

/**
 * Check one link. Returns { ok, url, href, host, unicodeHost, domain, platform, brand, flags, verdict, inner }.
 * flags: [{ level: 'danger'|'warn'|'info'|'good', title, detail }]
 */
export function analyzeUrl(input, depth = 0) {
  let raw = String(input || '').trim().replace(/^[<("']+|[>)"'.,;!?]+$/g, '');
  const flags = [];
  const add = (level, title, detail) => flags.push({ level, title, detail });
  if (/^(javascript|data|vbscript|file):/i.test(raw)) {
    add('danger', 'Runs code or opens a file, not a website', `It starts with "${raw.split(':')[0]}:", which browsers treat as code or a local file. Real QR codes and messages never need this.`);
    return finish({ ok: true, url: raw, href: raw, host: '', unicodeHost: '', domain: '', platform: null, brand: null, flags });
  }
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = 'http://' + raw.replace(/^\/+/, '');
  let u;
  try { u = new URL(raw); } catch { return { ok: false, url: input, flags: [], verdict: null }; }
  const host = u.hostname.toLowerCase();
  const unicodeHost = toUnicodeHost(host);
  const isIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[');
  const { domain, platform } = isIp ? { domain: host, platform: null } : siteOf(host);
  const brand = isIp ? null : officialBrand(host, domain);
  const r = { ok: true, url: String(input).trim(), href: u.href, host, unicodeHost, domain, unicodeDomain: toUnicodeHost(domain), platform, brand, flags };

  if (u.protocol !== 'http:' && u.protocol !== 'https:') add('warn', `Not a normal web link (${u.protocol})`, 'This opens an app or a different kind of address, not a web page.');
  if (u.username || u.password || /@/.test(raw.split('/')[2] || '')) add('danger', 'Uses the @ trick to hide the real site', `Everything before the "@" is ignored. This link really goes to ${host}, not to the name written before it.`);
  if (isIp) add('warn', 'Uses a number instead of a name', `The address is a raw IP address (${host}). Real companies use their name, like paypal.com.`);
  if (unicodeHost !== host) {
    const sk = skeleton(labelOf(toUnicodeHost(domain)));
    const look = brandLookalike(sk);
    add(look ? 'danger' : 'warn', look ? `Fake letters made to look like ${look.brand}` : 'Uses letters from another alphabet', `The name is really "${host}" but shows as "${unicodeHost}". ${look ? `It is built to look like ${look.brand}'s site.` : 'Some of these letters look like English letters but are not.'}`);
  }
  if (brand) add('good', `This is ${brand}'s real domain`, `${domain} belongs to ${brand}. Still check that you expected a link from them.`);
  else if (!isIp) {
    const look = unicodeHost === host ? brandLookalike(labelOf(domain)) : null;
    if (look) {
      const why = look.how === 'contains' ? `has "${look.brand}" in its name` : look.how === 'swapped' ? 'swaps letters for lookalike numbers or letters' : 'is one or two letters off';
      add('danger', `Pretends to be ${look.brand}`, `The site is ${domain}, which ${why}. ${look.brand}'s real site is ${BRANDS[look.brand][0]}.`);
    } else {
      // brand name in the subdomain or path while the real site is something else
      const rest = (host.slice(0, -domain.length) + u.pathname).toLowerCase();
      const restTokens = rest.split(/[^a-z]+/);
      const hit = Object.entries(BRAND_WORDS).find(([, ws]) => ws.some((w) => (WHOLE_WORD.has(w) || w.length < 6 ? restTokens.includes(w) : rest.includes(w))));
      if (hit) add('danger', `Mentions ${hit[0]}, but it's a different site`, `"${hit[0]}" appears in the link, but the site you'd really open is ${domain}. ${hit[0]}'s real site is ${BRANDS[hit[0]][0]}.`);
    }
  }
  if (platform) add('warn', `Free website on ${platform}`, `Anyone can make a site at something.${platform} for free in a few minutes. Real banks and delivery companies don't use these.`);
  if (SHORTENERS.has(domain) || SHORTENERS.has(host)) {
    if (OWN_SHORTENERS.has(domain)) add('info', 'Short link', `${domain} is a short-link service that only points to its own company's site.`);
    else add('warn', 'Short link hides where it goes', `${domain} is a link shortener, so you can't see the real destination. Scam texts and fake QR stickers use them a lot. Don't open it unless you trust the sender.`);
  }
  if (u.protocol === 'http:' && /^http:\/\//i.test(String(input).trim())) add('warn', 'Not encrypted (http, not https)', 'Anything you type on this page can be read on the way. Real login and payment pages always use https.');
  if (/\.(zip|mov)$/i.test(host)) add('warn', `Domain ends in .${host.split('.').pop()}, like a file`, `".${host.split('.').pop()}" is a real domain ending. Scammers use it so the link looks like a file name.`);
  if (!isIp && host.split('.').length - domain.split('.').length >= 3) add('info', 'Many parts before the real name', `The real site is only the last part: ${domain}. The rest (${host.slice(0, -domain.length - 1)}) can be anything the owner wants.`);
  if (u.port && !['80', '443'].includes(u.port)) add('warn', `Unusual port :${u.port}`, 'Normal websites don\'t put a port number in the address.');
  if (FILE_EXT.test(u.pathname)) add('danger', `Downloads a file (${u.pathname.split('.').pop().toUpperCase()})`, 'This link downloads a program or archive instead of opening a page. Don\'t install apps from a QR code or a text message.');
  const hostTokens = host.split(/[^a-z]+/);
  const payWord = !brand && ['pay', 'paid', 'fee', 'fine', 'fines', 'ticket', 'citation', 'tolls'].find((w) => hostTokens.includes(w));
  if (payWord && !SCARY_WORDS.test(host)) add('warn', 'Uses words scammers love', `The site name contains "${payWord}". Fake parking, toll and fine sites use names like this.`);
  if (!brand && SCARY_WORDS.test(host)) add('warn', 'Uses words scammers love', `The site name contains words like "${host.match(SCARY_WORDS)[0]}". Scam sites use them to look official and urgent.`);
  if (u.href.length > 200) add('info', 'Very long link', 'Long links can hide the real address in the middle. Look at the site name above, not the end of the link.');

  // links that pass you on to another site
  if (depth < 2) {
    for (const [k, v] of u.searchParams) {
      if (!REDIRECT_PARAMS.includes(k.toLowerCase())) continue;
      if (/^(https?:)?\/\/[^/]/i.test(v) || /^https?%3a/i.test(v)) {
        const inner = analyzeUrl(decodeURIComponent(v.replace(/^\/\//, 'https://')), depth + 1);
        if (inner.ok && inner.domain && inner.domain !== domain) {
          r.inner = inner;
          add(inner.verdict.level === 'danger' ? 'danger' : 'warn', `Sends you on to ${inner.domain}`, `This ${brand ? `${brand} ` : ''}link forwards you to another site: ${inner.domain}. Scammers hide bad links behind trusted sites this way.`);
        }
        break;
      }
    }
  }
  return finish(r);
}
function finish(r) {
  const has = (l) => r.flags.some((f) => f.level === l);
  r.verdict = has('danger')
    ? { level: 'danger', title: 'Looks like a scam', text: 'This link has clear warning signs. Don\'t open it, and don\'t enter anything on the page it opens.' }
    : has('warn')
      ? { level: 'warn', title: 'Be careful', text: 'Some warning signs. Only open it if you trust where it came from, and never type a password or card number on it.' }
      : r.brand
        ? { level: 'good', title: `Real ${r.brand} address`, text: 'The site name matches the real company. That\'s a good sign, but scams can still come from real sites (for example a shared file or a form).' }
        : { level: 'ok', title: 'No warning signs found', text: 'We found no red flags in the link itself. That doesn\'t prove it\'s safe: new scam sites look normal. If it asks you to log in or pay, go to the company\'s site yourself instead.' };
  return r;
}

// ---------- what a QR code does ----------
const kv = (s) => Object.fromEntries(s.split(/(?<!\\);/).filter(Boolean).map((p) => { const i = p.indexOf(':'); return [p.slice(0, i).toUpperCase(), p.slice(i + 1).replace(/\\([;,:\\"])/g, '$1')]; }));
/**
 * Read a QR code's text. Returns { type, title, action, fields: [[label, value]], flags, links: [analyzeUrl...] }.
 */
export function readQr(text) {
  const t = String(text || '').trim();
  const out = { type: 'text', title: 'Plain text', action: 'Shows this text. Nothing happens when you scan it.', fields: [], flags: [], links: [] };
  const add = (level, title, detail) => out.flags.push({ level, title, detail });
  if (/^WIFI:/i.test(t)) {
    const f = kv(t.slice(5));
    Object.assign(out, { type: 'wifi', title: 'Wi-Fi network', action: `Joins the Wi-Fi network "${f.S || '?'}".` });
    out.fields.push(['Network name', f.S || '?'], ['Security', f.T || 'none'], ['Password', f.P ? '•'.repeat(Math.min(f.P.length, 12)) + ` (${f.P.length} characters)` : 'none']);
    if (!f.T || /^nopass$/i.test(f.T)) add('warn', 'Open network with no password', 'Anyone nearby can see what you send on an open network. Avoid logging in or paying while connected.');
    add('info', 'Check the network name with staff', 'Fake Wi-Fi with a copied name is a known trick in cafes and airports. Ask staff for the real network name.');
    return out;
  }
  if (/^(SMSTO|SMS):/i.test(t)) {
    const [, num = '', body = ''] = t.match(/^(?:SMSTO|SMS):([^:]*):?([\s\S]*)$/i) || [];
    Object.assign(out, { type: 'sms', title: 'Text message', action: `Opens a text message to ${num || '?'}.` });
    out.fields.push(['To', num], ['Message', body]);
    if (/^\d{4,6}$/.test(num.replace(/\D/g, ''))) add('warn', 'Short number', 'Texts to short numbers can sign you up to paid services. Make sure you know what it is.');
    out.links = extractLinks(body).map((l) => analyzeUrl(l));
    return out;
  }
  if (/^tel:/i.test(t)) {
    Object.assign(out, { type: 'tel', title: 'Phone call', action: `Calls ${t.slice(4)}.` });
    out.fields.push(['Number', t.slice(4)]);
    add('info', 'Check the number', 'If it claims to be your bank or a delivery company, call the number on their official website or your card instead.');
    return out;
  }
  if (/^mailto:/i.test(t)) {
    const [addr, q = ''] = t.slice(7).split('?');
    const p = new URLSearchParams(q);
    Object.assign(out, { type: 'email', title: 'Email', action: `Opens an email to ${decodeURIComponent(addr)}.` });
    out.fields.push(['To', decodeURIComponent(addr)]);
    if (p.get('subject')) out.fields.push(['Subject', p.get('subject')]);
    if (p.get('body')) out.fields.push(['Message', p.get('body')]);
    return out;
  }
  if (/^upi:\/\/pay/i.test(t)) {
    const p = new URL(t.replace(/^upi:\/\//i, 'https://upi/')).searchParams;
    Object.assign(out, { type: 'pay', title: 'UPI payment', action: `Pays money to ${p.get('pn') || p.get('pa') || 'someone'}${p.get('am') ? ` (${p.get('am')} ${p.get('cu') || 'INR'})` : ''}.` });
    out.fields.push(['Pays to', p.get('pn') || ''], ['UPI ID', p.get('pa') || ''], ['Amount', p.get('am') ? `${p.get('am')} ${p.get('cu') || 'INR'}` : 'you type it'], ['Note', p.get('tn') || '']);
    add('danger', 'Scanning this SENDS money', 'A payment QR code only ever takes money from you. You never need to scan a code or enter your PIN to receive money. If someone says "scan to get your refund or prize", it\'s a scam.');
    return out;
  }
  if (/^(bitcoin|ethereum|litecoin|dogecoin|tron|solana|bitcoincash):/i.test(t)) {
    const coin = t.split(':')[0].toLowerCase();
    const [addr, q = ''] = t.slice(coin.length + 1).split('?');
    const p = new URLSearchParams(q);
    Object.assign(out, { type: 'pay', title: `${coin[0].toUpperCase() + coin.slice(1)} payment`, action: `Sends ${coin} to the address ${addr.slice(0, 10)}…${addr.slice(-6)}.` });
    out.fields.push(['Address', addr], ['Amount', p.get('amount') || 'you choose']);
    add('danger', 'Crypto payments can\'t be undone', 'Once sent, nobody can reverse it. "Send crypto to double it", "pay a fee to unlock your account" and fake donation codes are common scams.');
    return out;
  }
  if (/^otpauth:\/\//i.test(t)) {
    const label = decodeURIComponent(t.replace(/^otpauth:\/\/[^/]+\//i, '').split('?')[0]);
    Object.assign(out, { type: 'otp', title: '2-step login code', action: `Adds a 2-step login code for "${label}" to your authenticator app.` });
    out.fields.push(['Account', label]);
    add('warn', 'Only scan this from your own account settings', 'This code is for setting up 2-step login. If someone sent it to you, they may be trying to get into an account.');
    return out;
  }
  if (/^BEGIN:VCARD/i.test(t)) {
    const g = (k) => (t.match(new RegExp(`^${k}[^:]*:(.*)$`, 'im')) || [])[1]?.trim() || '';
    Object.assign(out, { type: 'contact', title: 'Contact card', action: `Adds a contact: ${g('FN') || g('N').replace(/;/g, ' ').trim() || 'unnamed'}.` });
    for (const [k, l] of [['FN', 'Name'], ['ORG', 'Company'], ['TEL', 'Phone'], ['EMAIL', 'Email'], ['URL', 'Website']]) if (g(k)) out.fields.push([l, g(k)]);
    out.links = extractLinks(g('URL')).map((l) => analyzeUrl(l));
    return out;
  }
  if (/^geo:/i.test(t)) {
    Object.assign(out, { type: 'geo', title: 'Map location', action: `Opens a map at ${t.slice(4).split('?')[0]}.` });
    return out;
  }
  if (/^BEGIN:VEVENT|^BEGIN:VCALENDAR/i.test(t)) {
    Object.assign(out, { type: 'event', title: 'Calendar event', action: 'Adds an event to your calendar.' });
    return out;
  }
  if (/^(market|itms-apps|itms-services):/i.test(t)) {
    Object.assign(out, { type: 'app', title: 'App install', action: 'Opens an app store or installs an app.' });
    if (/^itms-services:/i.test(t)) add('danger', 'Installs an app from outside the App Store', 'This kind of link installs an iPhone app that Apple did not review. Don\'t accept it.');
    return out;
  }
  const links = extractLinks(t);
  if (links.length === 1 && links[0].length >= t.length - 2) {
    const a = analyzeUrl(links[0]);
    Object.assign(out, { type: 'url', title: 'Website link', action: a.ok ? `Opens ${a.unicodeHost || a.host}.` : 'Opens a link.', links: [a] });
    return out;
  }
  out.links = links.map((l) => analyzeUrl(l));
  out.fields.push(['Text', t]);
  return out;
}

// ---------- links inside a message ----------
const TLDS = 'com|net|org|info|biz|io|co|me|app|dev|xyz|top|site|online|shop|store|live|click|link|icu|vip|cc|tk|ml|ga|cf|gq|ly|to|gl|gd|at|in|us|uk|ca|au|de|fr|pk|ru|cn|zip|mov|win|bid|loan|work|support|help|services|cloud|digital|world|today|life|fun|best|pro|asia|mobi|tel|page|gov|edu|io';
const LINK_RE = new RegExp(`(?:https?:\\/\\/|www\\.)[^\\s<>"']+|\\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+(?:${TLDS})(?::\\d+)?(?:\\/[^\\s<>"']*)?`, 'gi');
export function extractLinks(text) {
  const str = String(text || '');
  const found = [...str.matchAll(LINK_RE)].filter((m) => str[m.index - 1] !== '@').map((m) => m[0]);
  return [...new Set(found.map((s) => s.replace(/[>)\]"'.,;!?]+$/, '')).filter((s) => !/^[\w.+-]+@/.test(s)))];
}

// Wording that shows up again and again in scam texts and emails.
const SCAM_PHRASES = [
  [/unpaid (toll|tolls|fee)|toll (balance|fee|charge)|outstanding toll/i, 'Unpaid toll', 'Fake "unpaid toll" texts are one of the most common scams right now. Toll agencies don\'t text you payment links.'],
  [/(package|parcel|shipment|delivery).{0,40}(could not|couldn't|unable|failed|on hold|held|pending|suspended)|redeliver|re-deliver|incomplete address|address (is )?incomplete/i, 'Delivery problem', 'Fake delivery texts ask you to "fix the address" or pay a small fee. Real couriers don\'t do this by text link.'],
  [/(account|card).{0,30}(suspended|locked|limited|disabled|blocked|on hold|deactivated)|unusual (activity|sign-?in)|verify your (account|identity)/i, 'Account "locked"', 'Scammers say your account is locked to make you log in on their fake page.'],
  [/you (have )?(won|been selected)|claim your (prize|reward|gift)|winner|free (iphone|gift)|gift card/i, 'Prize or gift', 'You can\'t win a contest you never entered.'],
  [/final (notice|warning|reminder)|within (24|48) hours|immediately|urgent|act now|today only|expires? (today|soon|in)/i, 'Rush', 'Scams rush you so you don\'t stop and check.'],
  [/refund|overpaid|tax return|rebate/i, 'Refund bait', 'Fake refunds ask for your card or bank details "to send the money".'],
  [/reply (y|yes|1)|text (y|yes) /i, '"Reply Y" trick', 'Scam texts ask you to reply so their link becomes clickable, or to confirm your number is active.'],
  [/(wallet|seed phrase|recovery phrase|private key)/i, 'Crypto wallet', 'Nobody legitimate ever asks for your seed phrase or private key.'],
  [/(job|work from home|part[- ]time).{0,40}(per day|daily|\$\d+)|earn \$?\d+/i, 'Easy-money job', 'Text-message job offers with high daily pay are a common scam.'],
  [/hi mum|hi mom|hey dad|new number/i, '"Hi Mum, new number"', 'A classic scam: someone pretends to be family with a new phone and soon asks for money.'],
];
export function scanMessage(text) {
  const t = String(text || '');
  const phrases = SCAM_PHRASES.filter(([re]) => re.test(t)).map(([, title, detail]) => ({ level: 'warn', title, detail }));
  const links = extractLinks(t).map((l) => analyzeUrl(l)).filter((a) => a.ok);
  return { phrases, links };
}

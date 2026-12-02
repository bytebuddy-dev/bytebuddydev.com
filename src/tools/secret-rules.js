// Secret leak checker rules (bytebuddydev.com/tools/secret-leak-checker/). Pure functions, no DOM: tested with Node.
// Nothing here holds a real or real-looking key: tests and samples build fake ones at runtime.

/** Where to revoke each kind of key. Filled with the page you'd actually click "revoke" on. */
export const REVOKE = {
  openai: ['OpenAI', 'https://platform.openai.com/api-keys'],
  anthropic: ['Anthropic', 'https://platform.claude.com/settings/keys'],
  openrouter: ['OpenRouter', 'https://openrouter.ai/settings/keys'],
  groq: ['Groq', 'https://console.groq.com/keys'],
  xai: ['xAI', 'https://console.x.ai/'],
  hf: ['Hugging Face', 'https://huggingface.co/settings/tokens'],
  replicate: ['Replicate', 'https://replicate.com/account/api-tokens'],
  github: ['GitHub', 'https://github.com/settings/tokens'],
  gitlab: ['GitLab', 'https://gitlab.com/-/user_settings/personal_access_tokens'],
  aws: ['AWS', 'https://console.aws.amazon.com/iam/home#/security_credentials'],
  google: ['Google Cloud', 'https://console.cloud.google.com/apis/credentials'],
  stripe: ['Stripe', 'https://dashboard.stripe.com/apikeys'],
  slack: ['Slack', 'https://api.slack.com/apps'],
  discord: ['Discord', 'https://discord.com/developers/applications'],
  telegram: ['Telegram', null, 'Message @BotFather, send /revoke and pick the bot.'],
  sendgrid: ['SendGrid', 'https://app.sendgrid.com/settings/api_keys'],
  twilio: ['Twilio', 'https://console.twilio.com/'],
  mailgun: ['Mailgun', 'https://app.mailgun.com/'],
  npm: ['npm', null, 'On npmjs.com: your avatar → Access Tokens, or run npm token list then npm token delete <id>. It can take up to an hour to stop working.'],
  pypi: ['PyPI', 'https://pypi.org/manage/account/'],
  shopify: ['Shopify', null, 'Uninstall and reinstall the custom app, or rotate its token in the app settings.'],
  digitalocean: ['DigitalOcean', 'https://cloud.digitalocean.com/account/api/tokens'],
  linear: ['Linear', 'https://linear.app/settings/account/security'],
  notion: ['Notion', 'https://www.notion.so/profile/integrations'],
  mapbox: ['Mapbox', 'https://account.mapbox.com/access-tokens/'],
  azure: ['Azure', null, 'In the Azure portal, open the storage account → Access keys → Rotate key.'],
  supabase: ['Supabase', null, 'Project Settings → API Keys in the Supabase dashboard: create a new secret key and delete the old one.'],
  db: ['your database', null, 'Change this user\'s password at your database host, then update it wherever the app reads it.'],
  pem: ['the key owner', null, 'Make a new key pair, put the new public key where the old one was used (server, GitHub, cloud), and delete the old one there.'],
  generic: [null, null, 'Change it wherever it was issued (the service\'s dashboard, or your own app).'],
};

/**
 * Known key formats, most specific first. A match that overlaps an earlier one on the same line is skipped,
 * so "sk-ant-…" is reported once, as Anthropic, not again as an OpenAI-style key.
 * level: 'high' = a live credential; 'medium' = a test key or something that's sometimes meant to be public.
 */
export const RULES = [
  { id: 'pem', what: 'a private key', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/, rv: 'pem', level: 'high' },
  { id: 'putty', what: 'a PuTTY private key', re: /PuTTY-User-Key-File-\d+:/, rv: 'pem', level: 'high' },
  { id: 'anthropic', what: 'an Anthropic API key', re: /\bsk-ant-[A-Za-z0-9_-]{20,}/, rv: 'anthropic', level: 'high' },
  { id: 'openrouter', what: 'an OpenRouter API key', re: /\bsk-or-v1-[A-Za-z0-9]{32,}/, rv: 'openrouter', level: 'high' },
  { id: 'stripe-live', what: 'a Stripe live secret key', re: /\b[sr]k_live_[A-Za-z0-9]{20,}/, rv: 'stripe', level: 'high' },
  { id: 'stripe-test', what: 'a Stripe test key', re: /\b[sr]k_test_[A-Za-z0-9]{20,}/, rv: 'stripe', level: 'medium', note: 'Test keys can\'t move real money, but they still open your Stripe test data. Keep them out of git too.' },
  { id: 'stripe-whsec', what: 'a Stripe webhook secret', re: /\bwhsec_[A-Za-z0-9]{20,}/, rv: 'stripe', level: 'high' },
  { id: 'openai', what: 'an OpenAI API key', re: /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}/, rv: 'openai', level: 'high' },
  { id: 'groq', what: 'a Groq API key', re: /\bgsk_[A-Za-z0-9]{20,}/, rv: 'groq', level: 'high' },
  { id: 'xai', what: 'an xAI API key', re: /\bxai-[A-Za-z0-9]{40,}/, rv: 'xai', level: 'high' },
  { id: 'hf', what: 'a Hugging Face token', re: /\bhf_[A-Za-z0-9]{30,}/, rv: 'hf', level: 'high' },
  { id: 'replicate', what: 'a Replicate API token', re: /\br8_[A-Za-z0-9]{30,}/, rv: 'replicate', level: 'high' },
  { id: 'github', what: 'a GitHub token', re: /\bgh[pousr]_[A-Za-z0-9]{30,}/, rv: 'github', level: 'high' },
  { id: 'github-pat', what: 'a GitHub fine-grained token', re: /\bgithub_pat_[A-Za-z0-9_]{30,}/, rv: 'github', level: 'high' },
  { id: 'gitlab', what: 'a GitLab token', re: /\bglpat-[A-Za-z0-9_-]{20,}/, rv: 'gitlab', level: 'high' },
  { id: 'aws-id', what: 'an AWS access key ID', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/, rv: 'aws', level: 'high', note: 'The key ID alone can\'t sign requests, but its secret key is usually on a nearby line. Treat the pair as leaked.' },
  { id: 'aws-secret', what: 'an AWS secret access key', re: /aws_?secret_?(?:access_?)?key["']?\s*[:=]\s*["']?([A-Za-z0-9/+]{40})(?![A-Za-z0-9/+])/i, rv: 'aws', level: 'high', group: 1 },
  { id: 'google', what: 'a Google API key', re: /\bAIza[0-9A-Za-z_-]{35}\b/, rv: 'google', level: 'medium', note: 'Keys for Maps or Firebase in a web app are meant to be seen by browsers. Make sure this one is restricted to your site and the APIs you use.' },
  { id: 'google-oauth', what: 'a Google OAuth client secret', re: /\bGOCSPX-[A-Za-z0-9_-]{24,}/, rv: 'google', level: 'high' },
  { id: 'gcp-sa', what: 'a Google service account key file', re: /"type"\s*:\s*"service_account"/, rv: 'google', level: 'high', note: 'This JSON file holds a private key. Delete the key under IAM → Service accounts → Keys.' },
  { id: 'slack', what: 'a Slack token', re: /\bxox[abeprs]-[A-Za-z0-9-]{10,}/, rv: 'slack', level: 'high' },
  { id: 'slack-hook', what: 'a Slack webhook URL', re: /https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]{16,}/, rv: 'slack', level: 'high' },
  { id: 'discord-hook', what: 'a Discord webhook URL', re: /https:\/\/(?:ptb\.|canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]{30,}/, rv: 'discord', level: 'high' },
  { id: 'telegram', what: 'a Telegram bot token', re: /\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b/, rv: 'telegram', level: 'high' },
  { id: 'sendgrid', what: 'a SendGrid API key', re: /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{30,}/, rv: 'sendgrid', level: 'high' },
  { id: 'twilio', what: 'a Twilio API key', re: /\bSK[0-9a-f]{32}\b/, rv: 'twilio', level: 'high' },
  { id: 'mailgun', what: 'a Mailgun API key', re: /\bkey-[0-9a-f]{32}\b/, rv: 'mailgun', level: 'high' },
  { id: 'npm', what: 'an npm token', re: /\bnpm_[A-Za-z0-9]{36}\b/, rv: 'npm', level: 'high' },
  { id: 'pypi', what: 'a PyPI token', re: /\bpypi-AgE[A-Za-z0-9_-]{50,}/, rv: 'pypi', level: 'high' },
  { id: 'shopify', what: 'a Shopify access token', re: /\bshp(?:at|ss|ca|pa)_[a-fA-F0-9]{32}\b/, rv: 'shopify', level: 'high' },
  { id: 'digitalocean', what: 'a DigitalOcean token', re: /\bdo[por]_v1_[a-f0-9]{64}\b/, rv: 'digitalocean', level: 'high' },
  { id: 'linear', what: 'a Linear API key', re: /\blin_api_[A-Za-z0-9]{40}\b/, rv: 'linear', level: 'high' },
  { id: 'notion', what: 'a Notion integration secret', re: /\b(?:secret_[A-Za-z0-9]{43}|ntn_[A-Za-z0-9]{40,})\b/, rv: 'notion', level: 'high' },
  { id: 'mapbox', what: 'a Mapbox secret token', re: /\bsk\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/, rv: 'mapbox', level: 'high' },
  { id: 'azure-storage', what: 'an Azure storage account key', re: /AccountKey=[A-Za-z0-9+/]{80,}={0,2}/, rv: 'azure', level: 'high' },
  { id: 'jwt', what: 'a JWT', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, rv: 'generic', level: 'medium' },
  { id: 'db-url', what: 'a database URL with a password', re: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|rediss?|amqps?|mssql|sqlserver):\/\/[^\s:@/"'`]+:([^\s@/"'`]+)@/, rv: 'db', level: 'high', group: 1 },
  { id: 'url-pass', what: 'a URL with a password in it', re: /\bhttps?:\/\/[^\s:@/"'`]+:([^\s@/"'`]{3,})@[^\s"'`]+/, rv: 'generic', level: 'high', group: 1 },
];

// Names that usually hold a secret. "tokenizer", "max_tokens" and "csrf_token_name" are not secrets: see NOT_SECRET_NAME.
const SECRET_NAME = /(?:api[_-]?key|apikey|secret|token|passw(?:or)?d|passwd|pwd|auth[_-]?key|access[_-]?key|private[_-]?key|client[_-]?secret|credentials?|signing[_-]?key|encryption[_-]?key)(?:[_-]?(?:key|value|str|string))?$/i;
const NOT_SECRET_NAME = /(?:tokens|tokenizer|token_?(?:type|url|endpoint|uri|name|limit|count|ttl|expir\w*|length|header|path|file)|(?:max|min|num|total)_?tokens?|password_?(?:reset|hint|min|max|length|policy|field|label|regex|confirm\w*)|secret_?(?:name|ref|id|arn)|key_?(?:id|name)|public_?key|publishable_?key|anon_?key|site_?key)$/i;
const PLACEHOLDER = /^(?:x{3,}|\*{3,}|\.{3,}|-+|_+|0+|changeme|change_?me|replace_?me|your[\w .-]*|my[\w-]*(?:key|secret|token|password)|<[^>]*>|\[[^\]]*\]|\{\{.*\}\}|\$\{?[\w.:-]*\}?|%[\w]+%|example\w*|sample\w*|dummy\w*|fake\w*|test(?:ing)?|placeholder|todo|tbd|none|null|nil|undefined|true|false|yes|no|on|off|secret|password|passw0rd|token|api[_-]?key|redacted|hidden|\w+_here|insert[\w-]*|enter[\w-]*|put[\w-]*|set[\w-]*|required|optional|string|str|text|value|env|default)$/i;
const LOOKS_FAKE = /example|dummy|fake|sample|placeholder|xxxxx|your[_-]|redacted|\.\.\.|…|•|<|>|\{\{|\$\{|changeme|0123456789|1234567890|abcdefghij|(.)\1{7,}/i;

/** Shannon entropy in bits per character: random keys score ~4–6, words and paths ~2–3.5. */
export const entropy = (s) => {
  const f = {};
  for (const c of s) f[c] = (f[c] || 0) + 1;
  return -Object.values(f).reduce((a, n) => a + (n / s.length) * Math.log2(n / s.length), 0);
};

/** "sk-proj-AbC…" → "sk-proj-AbC•••••••• (51 chars)" — enough to recognise it, not enough to use it. */
export const mask = (v) => {
  const show = Math.min(v.length > 24 ? 10 : 4, Math.floor(v.length / 3));
  return `${v.slice(0, show)}${'•'.repeat(8)}`;
};

const decodeJwt = (t) => {
  try {
    const b = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const s = typeof atob === 'function' ? atob(b + '='.repeat((4 - (b.length % 4)) % 4)) : Buffer.from(b, 'base64').toString('utf8');
    return JSON.parse(s);
  } catch {
    return null;
  }
};

// a line is "env-like" when it's NAME=value / NAME: value at the start (a .env, .ini, YAML or TOML file)
const ENV_LINE = /^\s*(?:export\s+|set\s+|\$env:)?["']?([A-Za-z_][\w.-]*)["']?\s*(=|:)\s*(.*)$/;
// in code we only trust quoted literals: apiKey = "…", "password": "…", token: '…'
const CODE_ASSIGN = /["']?([A-Za-z_][\w.-]*)["']?\s*(?::=|=>|==?|:)\s*(?:"([^"\n]*)"|'([^'\n]*)'|`([^`\n$]*)`)/g;
const FRONTEND = /^(?:NEXT_PUBLIC_|VITE_|REACT_APP_|EXPO_PUBLIC_|PUBLIC_|NUXT_PUBLIC_|GATSBY_)/;

const cleanValue = (v) => v.trim().replace(/^["'`]|["'`]$/g, '').replace(/\s+#.*$/, '');

const genericOk = (name, value) => {
  if (!SECRET_NAME.test(name) || NOT_SECRET_NAME.test(name)) return false;
  if (!value || PLACEHOLDER.test(value) || LOOKS_FAKE.test(value)) return false;
  if (/^\d+$/.test(value) || /^[\w-]+\.(?:json|pem|key|txt|yml|yaml|env)$/i.test(value) || /^[./~]/.test(value) || /\s/.test(value)) return false;
  if (/^(?:process\.env|os\.environ|env\(|getenv|config\.|settings\.|import\.meta)/.test(value)) return false;
  const isPw = /passw|pwd/i.test(name);
  if (isPw) return value.length >= 6;
  return value.length >= 16 && entropy(value) >= 3.2;
};

/**
 * Finds secrets in one text. Returns [{ line, col, rule, what, level, value, name?, note?, frontend? }].
 * file is only used for hints (e.g. a .env file), never sent anywhere.
 */
export function scanText(text, file = '') {
  const out = [];
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  lines.forEach((line, i) => {
    if (line.length > 4000) line = line.slice(0, 4000); // minified bundles: still scan the start
    const taken = [];
    const free = (a, b) => !taken.some(([x, y]) => a < y && b > x);
    const envm = ENV_LINE.exec(line);
    const varName = envm?.[1];
    for (const r of RULES) {
      const re = new RegExp(r.re.source, r.re.flags.includes('g') ? r.re.flags : r.re.flags + 'g');
      for (const m of line.matchAll(re)) {
        const val = r.group ? m[r.group] : m[0];
        const start = r.group ? m.index + m[0].lastIndexOf(val) : m.index;
        if (!free(m.index, m.index + m[0].length)) continue;
        taken.push([m.index, m.index + m[0].length]);
        if (r.group && (PLACEHOLDER.test(val) || LOOKS_FAKE.test(val) || /^(?:pass(?:word)?|pwd|secret|admin|user|root)$/i.test(val))) continue;
        if (!r.group && r.id !== 'pem' && r.id !== 'putty' && r.id !== 'gcp-sa' && LOOKS_FAKE.test(m[0])) continue;
        const f = { line: i + 1, col: start + 1, rule: r.id, what: r.what, level: r.level, value: val, rv: r.rv, note: r.note };
        if (r.id === 'jwt') {
          const p = decodeJwt(m[0]);
          if (p?.role === 'anon') continue; // a Supabase anon key: designed to be public
          if (p?.role === 'service_role') Object.assign(f, { what: 'a Supabase service_role key', level: 'high', rv: 'supabase', note: 'This key skips Row Level Security: anyone who has it can read and change all your data.' });
          else f.note = 'Could be a session or API token. If it grants access and hasn\'t expired, treat it as a password.';
        }
        out.push(f);
      }
    }
    // generic NAME=value secrets
    const cands = [];
    if (envm && !/^\s*(?:#|\/\/)/.test(line)) {
      const v = cleanValue(envm[3]);
      const quoted = /^\s*["'`]/.test(envm[3]);
      // unquoted on a "name: value" line in code: skip expressions like config.apiKey or getToken(),
      if (quoted || !/[(),;]$|^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+,?$/.test(v)) cands.push([envm[1], v, line.indexOf(v, line.length - envm[3].length)]);
    } else for (const m of line.matchAll(CODE_ASSIGN)) cands.push([m[1], m[2] ?? m[3] ?? m[4], m.index + m[0].length - (m[2] ?? m[3] ?? m[4]).length - 1]);
    for (const [name, value, at] of cands) {
      const last = name.split('.').pop();
      if (!genericOk(last, value)) continue;
      if (!free(at, at + value.length)) continue;
      taken.push([at, at + value.length]);
      out.push({ line: i + 1, col: at + 1, rule: 'generic', what: /passw|pwd/i.test(last) ? 'a hard-coded password' : 'a hard-coded secret', level: 'high', value, name: last, rv: 'generic' });
    }
    // a secret in a variable the frontend build bakes into the page
    if (varName && FRONTEND.test(varName)) for (const f of out) if (f.line === i + 1 && f.level === 'high') f.frontend = varName;
  });
  out.sort((a, b) => a.line - b.line || a.col - b.col);
  for (const f of out) f.masked = mask(f.value);
  return out;
}

/** True when the text looks like a .env file (mostly NAME=value lines). */
export const looksLikeEnv = (text, file = '') => {
  if (/(^|\/)\.env(\.|$)/.test(file)) return true;
  const lines = text.split(/\r?\n/).filter((l) => l.trim() && !/^\s*#/.test(l));
  return lines.length > 0 && lines.filter((l) => /^\s*(?:export\s+)?[A-Z_][A-Z0-9_]*\s*=/.test(l)).length / lines.length >= 0.6;
};

/** The same text with every found secret swapped for a placeholder: safe to paste into an issue or an AI chat. */
export const redact = (text, found) => {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n');
  const byLine = {};
  for (const f of found) (byLine[f.line] ||= []).push(f);
  for (const [n, fs] of Object.entries(byLine)) {
    let l = lines[n - 1];
    for (const f of fs.sort((a, b) => b.col - a.col)) {
      if (f.rule === 'pem' || f.rule === 'putty' || f.rule === 'gcp-sa') continue;
      const at = l.indexOf(f.value, f.col - 1) >= 0 ? l.indexOf(f.value, f.col - 1) : l.indexOf(f.value);
      if (at >= 0) l = l.slice(0, at) + '<REDACTED>' + l.slice(at + f.value.length);
    }
    lines[n - 1] = l;
  }
  // private key bodies: drop everything between BEGIN and END
  return lines.join('\n').replace(/(-----BEGIN [A-Z ]*PRIVATE KEY[A-Z ]*-----)[\s\S]*?(-----END [A-Z ]*PRIVATE KEY[A-Z ]*-----)/g, '$1\n<REDACTED>\n$2').replace(/("private_key"\s*:\s*")[^"]*(")/g, '$1<REDACTED>$2');
};

/** .env → .env.example: keeps every name and comment, blanks the values that are secrets (or all, if strict). */
export const envExample = (text, found, strict = false) => {
  const secretLines = new Set(found.map((f) => f.line));
  return String(text)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l, i) => {
      const m = /^(\s*(?:export\s+)?[A-Za-z_][\w.-]*\s*=)(.*)$/.exec(l);
      if (!m) return l;
      const name = m[1].replace(/^\s*(?:export\s+)?/, '').replace(/\s*=$/, '');
      return strict || secretLines.has(i + 1) || SECRET_NAME.test(name) ? `${m[1]}` : l;
    })
    .join('\n');
};

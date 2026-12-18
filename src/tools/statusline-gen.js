// Claude Code status line generator: the pure part (no DOM), so Node tests can run every script it makes.
// Field names come from code.claude.com/docs/en/statusline ("Available data"), checked 2026-12-17.

export const CHECKED = 'December 17, 2026';

// line: which row it goes on in the two-line layout. color: ANSI code, or 'level' (green/yellow/red by %).
export const SEGMENTS = [
  { id: 'model', label: 'Model', icon: '🤖', line: 1, color: '36', sub: 'Which model is answering, like Opus or Sonnet.' },
  { id: 'dir', label: 'Folder', icon: '📁', line: 1, color: '34', sub: 'The folder Claude Code is working in.' },
  { id: 'git', label: 'Git branch', icon: '🌿', line: 1, color: '35', sub: 'Your current branch. Hidden outside a git repo.' },
  { id: 'ctx', label: 'Context used', icon: '🧠', line: 2, color: 'level', sub: 'How full the context window is. Green, then yellow at 70%, red at 90%.' },
  { id: 'cost', label: 'Session cost', icon: '💰', line: 2, color: '33', sub: 'Estimated cost of this session at API list prices, in US dollars.' },
  { id: 'time', label: 'Session time', icon: '🕒', line: 2, color: '', sub: 'How long the session has been running.' },
  { id: 'lines', label: 'Lines changed', icon: '📝', line: 2, color: '', sub: 'Lines of code added and removed this session.' },
  { id: 'limits', label: 'Usage limits', icon: '⏳', line: 2, color: 'level', sub: 'Your 5-hour and weekly limits. Pro, Max and Ultra plans only.' },
  { id: 'effort', label: 'Effort level', icon: '⚡', line: 1, color: '', sub: 'The effort level, like high or max, when the model has one.' },
  { id: 'vim', label: 'Vim mode', icon: '⌨️', line: 1, color: '36', sub: 'NORMAL or INSERT, when vim mode is on. Hides the built-in -- INSERT -- text.' },
  { id: 'pr', label: 'Pull request', icon: '🔀', line: 1, color: '', sub: 'The open pull request for this branch, if there is one.' },
  { id: 'version', label: 'Claude Code version', icon: '🏷️', line: 1, color: '90', sub: 'Which Claude Code version you are running.' },
];
export const byId = Object.fromEntries(SEGMENTS.map((s) => [s.id, s]));
export const DEFAULT_PICKS = ['model', 'dir', 'git', 'ctx', 'cost'];
export const SEPS = { pipe: ' | ', dot: ' · ', space: '  ' };
export const DEFAULTS = { picked: DEFAULT_PICKS, icons: true, color: true, sep: 'pipe', layout: 'one', bar: true, padding: 0, refresh: 0 };
export const LANGS = {
  bash: { name: 'Bash', file: 'statusline.sh' },
  node: { name: 'Node.js', file: 'statusline.js' },
  python: { name: 'Python', file: 'statusline.py' },
  ps: { name: 'PowerShell', file: 'statusline.ps1' },
};
// Languages offered in the tool (all tested with real interpreters; Bash with jq 1.8).
export const SHOWN = ['bash', 'node', 'python', 'ps'];
export const defaultLang = (os) => (os === 'win' ? 'ps' : 'bash');

// Labels that sit in front of each value. Icons on: an emoji. Icons off: a short word or nothing.
const PRE = {
  model: ['🤖 ', '['], dir: ['📁 ', ''], git: ['🌿 ', 'git:'], ctx: ['🧠 ', 'ctx '], cost: ['💰 ', ''], time: ['🕒 ', ''],
  lines: ['📝 ', ''], limits: ['⏳ ', ''], effort: ['⚡ ', 'effort:'], vim: ['', ''], pr: ['🔀 ', ''], version: ['', ''],
};
const pre = (id, o) => PRE[id][o.icons ? 0 : 1];
const post = (id, o) => (id === 'model' && !o.icons ? ']' : '');
const BAR_W = 10;

// Sample session for the preview. Same shape as what Claude Code sends.
export const SAMPLES = {
  fresh: { label: 'New session', ctx: 8, five: 12, week: 30, cost: 0.06, ms: 95000, add: 12, del: 3 },
  busy: { label: 'Busy', ctx: 55, five: 74, week: 41, cost: 1.84, ms: 1574000, add: 156, del: 23 },
  full: { label: 'Nearly full', ctx: 93, five: 96, week: 88, cost: 6.4, ms: 5422000, add: 912, del: 340 },
};
export const sampleInput = (k = 'busy') => {
  const s = SAMPLES[k];
  return {
    cwd: '/home/you/my-app',
    session_id: 'test-session-abc',
    model: { id: 'claude-opus-5-5', display_name: 'Opus' },
    workspace: { current_dir: '/home/you/my-app', project_dir: '/home/you/my-app', added_dirs: [] },
    version: '2.1.350',
    cost: { total_cost_usd: s.cost, total_duration_ms: s.ms, total_api_duration_ms: 2300, total_lines_added: s.add, total_lines_removed: s.del },
    context_window: { used_percentage: s.ctx, remaining_percentage: 100 - s.ctx, context_window_size: 1000000 },
    effort: { level: 'high' },
    vim: { mode: 'NORMAL' },
    rate_limits: { five_hour: { used_percentage: s.five, resets_at: 1738425600 }, seven_day: { used_percentage: s.week, resets_at: 1738857600 } },
    pr: { number: 1234, url: 'https://github.com/you/my-app/pull/1234', review_state: 'pending' },
  };
};

// ---------------------------------------------------------------- reference renderer (the preview, and the test oracle)
const level = (p) => (p >= 90 ? '31' : p >= 70 ? '33' : '32');
const bar = (p) => {
  const f = Math.floor((Math.min(Math.max(p, 0), 100) * BAR_W) / 100);
  return '▓'.repeat(f) + '░'.repeat(BAR_W - f);
};
const base = (p) => p.split(/[/\\]/).filter(Boolean).pop() || p;
const fl = (v) => Math.floor(Number(v) || 0);

/** Returns rows of colored parts: [[{t, c}, ...], ...]. git = the branch name the script would find (null outside a repo). */
export const render = (d, opts, git = 'main') => {
  const o = { ...DEFAULTS, ...opts };
  const rows = [[], []];
  const row = (s) => rows[o.layout === 'two' ? s.line - 1 : 0];
  for (const id of o.picked) {
    const s = byId[id];
    if (!s) continue;
    const seg = (parts) => row(s).push(parts);
    const one = (t, c = s.color) => seg([{ t: pre(id, o) + t + post(id, o), c }]);
    if (id === 'model') one(d.model?.display_name ?? 'Claude');
    if (id === 'dir') one(base(d.workspace?.current_dir || d.cwd || ''));
    if (id === 'git' && git) one(git);
    if (id === 'ctx') {
      const p = fl(d.context_window?.used_percentage);
      one(`${o.bar ? bar(p) + ' ' : ''}${p}%`, level(p));
    }
    if (id === 'cost') one('$' + (Number(d.cost?.total_cost_usd) || 0).toFixed(2));
    if (id === 'time') {
      const sec = Math.floor(fl(d.cost?.total_duration_ms) / 1000);
      one(`${Math.floor(sec / 60)}m ${sec % 60}s`);
    }
    if (id === 'lines') seg([{ t: pre(id, o), c: '' }, { t: '+' + fl(d.cost?.total_lines_added), c: '32' }, { t: ' ', c: '' }, { t: '-' + fl(d.cost?.total_lines_removed), c: '31' }].filter((x) => x.t));
    if (id === 'limits') {
      const parts = [];
      for (const [k, name] of [['five_hour', '5h'], ['seven_day', '7d']]) {
        const v = d.rate_limits?.[k]?.used_percentage;
        if (v === undefined || v === null) continue;
        if (parts.length) parts.push({ t: ' ', c: '' });
        parts.push({ t: `${name} ${fl(v)}%`, c: level(fl(v)) });
      }
      if (parts.length) seg(pre(id, o) ? [{ t: pre(id, o), c: '' }, ...parts] : parts);
    }
    if (id === 'effort' && d.effort?.level) one(d.effort.level);
    if (id === 'vim' && d.vim?.mode) one(d.vim.mode);
    if (id === 'pr' && d.pr?.number) one('PR #' + d.pr.number);
    if (id === 'version' && d.version) one('v' + d.version);
  }
  return rows.filter((r) => r.length);
};
const ansi = (p, color) => (color && p.c ? `\x1b[${p.c}m${p.t}\x1b[0m` : p.t);
/** What the script should print, exactly (with ANSI codes if colors are on). */
export const expected = (d, opts, git) => {
  const o = { ...DEFAULTS, ...opts };
  const sep = o.color ? `\x1b[90m${SEPS[o.sep]}\x1b[0m` : SEPS[o.sep];
  return render(d, o, git).map((r) => r.map((seg) => seg.map((p) => ansi(p, o.color)).join('')).join(sep)).join('\n');
};

// ---------------------------------------------------------------- settings.json
const HOME_FILE = (lang) => `~/.claude/${LANGS[lang].file}`;
// Windows: Claude Code runs the command in Git Bash, or in PowerShell when Git Bash is missing. "~" only works in
// Git Bash; a quoted "$HOME/..." works in both (tested), and keeps forward slashes as the docs ask.
export const command = (lang, os) => {
  const f = os === 'win' && lang !== 'bash' ? `"$HOME/.claude/${LANGS[lang].file}"` : HOME_FILE(lang);
  if (lang === 'bash') return f;
  if (lang === 'node') return `node ${f}`;
  if (lang === 'python') return `${os === 'win' ? 'python' : 'python3'} ${f}`;
  return `powershell -NoProfile -ExecutionPolicy Bypass -File ${f}`;
};
export const settings = (lang, os, opts) => {
  const o = { ...DEFAULTS, ...opts };
  const sl = { type: 'command', command: command(lang, os) };
  if (o.padding > 0) sl.padding = o.padding;
  if (o.refresh > 0) sl.refreshInterval = o.refresh;
  if (o.picked.includes('vim')) sl.hideVimModeIndicator = true;
  return { statusLine: sl };
};
export const settingsText = (lang, os, opts) => JSON.stringify(settings(lang, os, opts), null, 2) + '\n';

// The docs' own test tip: pipe a sample in and see what prints.
const MOCK = '{"model":{"display_name":"Opus"},"workspace":{"current_dir":"/home/user/project"},"context_window":{"used_percentage":25},"cost":{"total_cost_usd":0.42,"total_duration_ms":754000},"session_id":"test-session-abc"}';
export const testCommand = (lang, os) => {
  const c = command(lang, os);
  if (os === 'win' && lang !== 'bash') return `'${MOCK}' | ${c}`; // PowerShell
  return `echo '${MOCK}' | ${c}`;
};

// ---------------------------------------------------------------- script writers
const HEAD = 'Claude Code status line. Made with bytebuddydev.com/tools/claude-code-statusline-generator/';
const uses = (o, ...ids) => ids.some((id) => o.picked.includes(id));
const q = (s) => JSON.stringify(s); // a safe double-quoted string literal for JS and Python
// PowerShell files stay plain ASCII (Windows PowerShell 5.1 misreads UTF-8 files without a BOM), so non-ASCII text is built from code points.
const psStr = (s) => {
  const out = [];
  let lit = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (cp < 128) lit += ch;
    else {
      if (lit) out.push(`'${lit.replace(/'/g, "''")}'`);
      lit = '';
      out.push(`(U 0x${cp.toString(16).toUpperCase()})`);
    }
  }
  if (lit || !out.length) out.push(`'${lit.replace(/'/g, "''")}'`);
  return out.length === 1 ? out[0] : `(${out.join(' + ')})`;
};

const segCode = {
  node: (id, o, L) => {
    const P = (s) => q(pre(id, o) + s);
    const c = byId[id].color;
    return {
      model: `${L}.push(paint('${c}', ${q(pre(id, o))} + (d.model?.display_name ?? 'Claude')${post(id, o) ? ' + ' + q(post(id, o)) : ''}));`,
      dir: `${L}.push(paint('${c}', ${q(pre(id, o))} + path.basename(dir)));`,
      git: `try {
    const branch = execFileSync('git', ['-C', dir, 'branch', '--show-current'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (branch) ${L}.push(paint('${c}', ${q(pre(id, o))} + branch));
  } catch {}`,
      ctx: `const pct = Math.floor(d.context_window?.used_percentage || 0);
  ${L}.push(paint(level(pct), ${q(pre(id, o))} + ${o.bar ? 'bar(pct) + \' \' + ' : ''}pct + '%'));`,
      cost: `${L}.push(paint('${c}', ${q(pre(id, o) + '$')} + (Number(d.cost?.total_cost_usd) || 0).toFixed(2)));`,
      time: `const secs = Math.floor((d.cost?.total_duration_ms || 0) / 1000);
  ${L}.push(paint('${c}', ${q(pre(id, o))} + Math.floor(secs / 60) + 'm ' + (secs % 60) + 's'));`,
      lines: `${L}.push(${q(pre(id, o))} + paint('32', '+' + (d.cost?.total_lines_added || 0)) + ' ' + paint('31', '-' + (d.cost?.total_lines_removed || 0)));`,
      limits: `const limits = [];
  for (const [key, name] of [['five_hour', '5h'], ['seven_day', '7d']]) {
    const v = d.rate_limits?.[key]?.used_percentage;
    if (v !== undefined && v !== null) limits.push(paint(level(Math.floor(v)), name + ' ' + Math.floor(v) + '%'));
  }
  if (limits.length) ${L}.push(${q(pre(id, o))} + limits.join(' '));`,
      effort: `if (d.effort?.level) ${L}.push(paint('${c}', ${P('')} + d.effort.level));`,
      vim: `if (d.vim?.mode) ${L}.push(paint('${c}', ${P('')} + d.vim.mode));`,
      pr: `if (d.pr?.number) ${L}.push(paint('${c}', ${P('PR #')} + d.pr.number));`,
      version: `if (d.version) ${L}.push(paint('${c}', ${P('v')} + d.version));`,
    }[id];
  },
  python: (id, o, L) => {
    const c = byId[id].color;
    return {
      model: `${L}.append(paint('${c}', ${q(pre(id, o))} + str(get(d, 'model', 'display_name') or 'Claude')${post(id, o) ? ' + ' + q(post(id, o)) : ''}))`,
      dir: `${L}.append(paint('${c}', ${q(pre(id, o))} + basename(directory)))`,
      git: `try:
    branch = subprocess.run(['git', '-C', directory, 'branch', '--show-current'], capture_output=True, text=True, encoding='utf-8').stdout.strip()
    if branch:
        ${L}.append(paint('${c}', ${q(pre(id, o))} + branch))
except Exception:
    pass`,
      ctx: `pct = int(num(get(d, 'context_window', 'used_percentage')))
${L}.append(paint(level(pct), ${q(pre(id, o))} + ${o.bar ? "bar(pct) + ' ' + " : ''}str(pct) + '%'))`,
      cost: `${L}.append(paint('${c}', ${q(pre(id, o) + '$')} + '%.2f' % num(get(d, 'cost', 'total_cost_usd'))))`,
      time: `secs = int(num(get(d, 'cost', 'total_duration_ms'))) // 1000
${L}.append(paint('${c}', ${q(pre(id, o))} + '%dm %ds' % (secs // 60, secs % 60)))`,
      lines: `${L}.append(${q(pre(id, o))} + paint('32', '+%d' % num(get(d, 'cost', 'total_lines_added'))) + ' ' + paint('31', '-%d' % num(get(d, 'cost', 'total_lines_removed'))))`,
      limits: `limits = []
for key, name in (('five_hour', '5h'), ('seven_day', '7d')):
    v = get(d, 'rate_limits', key, 'used_percentage')
    if v is not None:
        limits.append(paint(level(int(v)), '%s %d%%' % (name, int(v))))
if limits:
    ${L}.append(${q(pre(id, o))} + ' '.join(limits))`,
      effort: `if get(d, 'effort', 'level'):
    ${L}.append(paint('${c}', ${q(pre(id, o))} + str(get(d, 'effort', 'level'))))`,
      vim: `if get(d, 'vim', 'mode'):
    ${L}.append(paint('${c}', ${q(pre(id, o))} + str(get(d, 'vim', 'mode'))))`,
      pr: `if get(d, 'pr', 'number'):
    ${L}.append(paint('${c}', ${q(pre(id, o) + 'PR #')} + str(get(d, 'pr', 'number'))))`,
      version: `if d.get('version'):
    ${L}.append(paint('${c}', ${q(pre(id, o) + 'v')} + str(d['version'])))`,
    }[id];
  },
  ps: (id, o, L) => {
    const c = byId[id].color;
    const P = (s) => psStr(pre(id, o) + s);
    return {
      model: `$name = if ($d.model.display_name) { $d.model.display_name } else { 'Claude' }
$${L} += Paint '${c}' (${P('')} + $name${post(id, o) ? ' + ' + psStr(post(id, o)) : ''})`,
      dir: `$${L} += Paint '${c}' (${P('')} + (Split-Path $dir -Leaf))`,
      git: `$branch = git -C $dir branch --show-current 2>$null
if ($branch) { $${L} += Paint '${c}' (${P('')} + $branch) }`,
      ctx: `$pct = [int][math]::Floor([double]$d.context_window.used_percentage)
$${L} += Paint (Level $pct) (${P('')} + ${o.bar ? "(Bar $pct) + ' ' + " : ''}$pct + '%')`,
      cost: `$${L} += Paint '${c}' (${P('$')} + ([double]$d.cost.total_cost_usd).ToString('0.00', [Globalization.CultureInfo]::InvariantCulture))`,
      time: `$secs = [int64][math]::Floor([double]$d.cost.total_duration_ms / 1000)
$${L} += Paint '${c}' (${P('')} + [math]::Floor($secs / 60) + 'm ' + ($secs % 60) + 's')`,
      lines: `$${L} += ${P('')} + (Paint '32' ('+' + [int64]$d.cost.total_lines_added)) + ' ' + (Paint '31' ('-' + [int64]$d.cost.total_lines_removed))`,
      limits: `$limits = @()
foreach ($w in @(@('five_hour', '5h'), @('seven_day', '7d'))) {
  $v = $null
  if ($d.rate_limits) { $v = $d.rate_limits.($w[0]).used_percentage }
  if ($null -ne $v) { $p = [int][math]::Floor([double]$v); $limits += Paint (Level $p) ($w[1] + ' ' + $p + '%') }
}
if ($limits.Count) { $${L} += ${P('')} + ($limits -join ' ') }`,
      effort: `if ($d.effort.level) { $${L} += Paint '${c}' (${P('')} + $d.effort.level) }`,
      vim: `if ($d.vim.mode) { $${L} += Paint '${c}' (${P('')} + $d.vim.mode) }`,
      pr: `if ($d.pr.number) { $${L} += Paint '${c}' (${P('PR #')} + $d.pr.number) }`,
      version: `if ($d.version) { $${L} += Paint '${c}' (${P('v')} + $d.version) }`,
    }[id];
  },
  bash: (id, o, L) => {
    const c = byId[id].color;
    const P = (s) => pre(id, o) + s;
    return {
      model: `${L}+=("$(paint '${c}' "${P('')}$MODEL${post(id, o)}")")`,
      dir: `${L}+=("$(paint '${c}' "${P('')}\${DIR##*[/\\\\]}")")`,
      git: `BRANCH=$(git -C "$DIR" branch --show-current 2>/dev/null)
if [ -n "$BRANCH" ]; then ${L}+=("$(paint '${c}' "${P('')}$BRANCH")"); fi`,
      ctx: `${L}+=("$(paint "$(level "$PCT")" "${P('')}${o.bar ? '$(bar "$PCT") ' : ''}$PCT%")")`,
      cost: `${L}+=("$(paint '${c}' "${P('')}\\$$(LC_NUMERIC=C printf '%.2f' "$COST")")")`,
      time: `${L}+=("$(paint '${c}' "${P('')}$((SECS / 60))m $((SECS % 60))s")")`,
      lines: `${L}+=("${P('')}$(paint 32 "+$ADDED") $(paint 31 "-$REMOVED")")`,
      limits: `LIMITS=""
if [ -n "$FIVE_H" ]; then LIMITS="$(paint "$(level "$FIVE_H")" "5h $FIVE_H%")"; fi
if [ -n "$WEEK" ]; then LIMITS="\${LIMITS:+$LIMITS }$(paint "$(level "$WEEK")" "7d $WEEK%")"; fi
if [ -n "$LIMITS" ]; then ${L}+=("${P('')}$LIMITS"); fi`,
      effort: `if [ -n "$EFFORT" ]; then ${L}+=("$(paint '${c}' "${P('')}$EFFORT")"); fi`,
      vim: `if [ -n "$VIM" ]; then ${L}+=("$(paint '${c}' "${P('')}$VIM")"); fi`,
      pr: `if [ -n "$PR" ]; then ${L}+=("$(paint '${c}' "${P('PR #')}$PR")"); fi`,
      version: `if [ -n "$VERSION" ]; then ${L}+=("$(paint '${c}' "${P('v')}$VERSION")"); fi`,
    }[id];
  },
};
// Segments with no color still go through paint() with '' so the code reads the same; paint skips empty codes.

const segs = (lang, o, indent = '') => {
  const lineVar = (s) => {
    const n = o.layout === 'two' ? s.line : 1;
    return lang === 'ps' ? `line${n}` : lang === 'python' ? `line${n}` : lang === 'bash' ? `LINE${n}` : `line${n}`;
  };
  return o.picked
    .filter((id) => byId[id])
    .map((id) => segCode[lang](id, o, lineVar(byId[id])))
    .map((code) => code.split('\n').map((l) => (l ? indent + l.replace(/^ {2}/, '') : l)).join('\n'))
    .join('\n');
};

export const script = (lang, opts) => {
  const o = { ...DEFAULTS, ...opts, picked: (opts?.picked || DEFAULTS.picked).filter((id) => byId[id]) };
  const sep = SEPS[o.sep];
  const lines = o.layout === 'two' ? [1, 2] : [1];
  if (lang === 'node') {
    return `#!/usr/bin/env node
// ${HEAD}
const { execFileSync } = require('child_process');
const path = require('path');

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let d = {};
  try { d = JSON.parse(input); } catch {}
  const dir = d.workspace?.current_dir || d.cwd || process.cwd();
  ${o.color ? "const paint = (code, text) => (code ? `\\x1b[${code}m${text}\\x1b[0m` : text);" : 'const paint = (code, text) => text;'}
  const level = (pct) => (pct >= 90 ? '31' : pct >= 70 ? '33' : '32');
  const bar = (pct) => {
    const filled = Math.floor((Math.min(Math.max(pct, 0), 100) * ${BAR_W}) / 100);
    return '▓'.repeat(filled) + '░'.repeat(${BAR_W} - filled);
  };
  ${lines.map((n) => `const line${n} = [];`).join('\n  ')}

${segs('node', o, '  ')}

  const sep = paint('90', ${q(sep)});
  for (const line of [${lines.map((n) => `line${n}`).join(', ')}]) if (line.length) console.log(line.join(sep));
});
`;
  }
  if (lang === 'python') {
    return `#!/usr/bin/env python3
# ${HEAD}
import json, os, subprocess, sys

sys.stdout.reconfigure(encoding='utf-8')
try:
    d = json.loads(sys.stdin.buffer.read().decode('utf-8') or '{}')
except ValueError:
    d = {}

def get(obj, *keys):
    for k in keys:
        obj = obj.get(k) if isinstance(obj, dict) else None
    return obj

def num(v):
    return v if isinstance(v, (int, float)) else 0

def paint(code, text):
    ${o.color ? "return '\\033[%sm%s\\033[0m' % (code, text) if code else text" : 'return text'}

def level(pct):
    return '31' if pct >= 90 else '33' if pct >= 70 else '32'

def bar(pct):
    filled = min(max(pct, 0), 100) * ${BAR_W} // 100
    return '▓' * filled + '░' * (${BAR_W} - filled)

def basename(p):
    return os.path.basename(p.rstrip('/\\\\').replace('\\\\', '/')) or p

directory = get(d, 'workspace', 'current_dir') or d.get('cwd') or os.getcwd()
${lines.map((n) => `line${n} = []`).join('\n')}

${segs('python', o)}

sep = paint('90', ${q(sep)})
for line in (${lines.map((n) => `line${n}`).join(', ')}${lines.length === 1 ? ',' : ''}):
    if line:
        print(sep.join(line))
`;
  }
  if (lang === 'ps') {
    return `# ${HEAD}
# Run it with: powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME/.claude/statusline.ps1"
$utf8 = New-Object System.Text.UTF8Encoding $false
[Console]::InputEncoding = $utf8
[Console]::OutputEncoding = $utf8
$raw = [Console]::In.ReadToEnd()
try { $d = $raw | ConvertFrom-Json } catch { $d = $null }
if (-not $d) { $d = New-Object PSObject }
$dir = if ($d.workspace.current_dir) { $d.workspace.current_dir } elseif ($d.cwd) { $d.cwd } else { (Get-Location).Path }
$esc = [char]27
function U([int]$cp) { [char]::ConvertFromUtf32($cp) }
function Paint([string]$code, [string]$text) { ${o.color ? 'if ($code) { "$esc[$($code)m$text$esc[0m" } else { $text }' : '$text'} }
function Level([int]$pct) { if ($pct -ge 90) { '31' } elseif ($pct -ge 70) { '33' } else { '32' } }
function Bar([int]$pct) {
  $filled = [math]::Floor([math]::Min([math]::Max($pct, 0), 100) * ${BAR_W} / 100)
  ([string](U 0x2593)) * $filled + ([string](U 0x2591)) * (${BAR_W} - $filled)
}
${lines.map((n) => `$line${n} = @()`).join('\n')}

${segs('ps', o)}

$sep = Paint '90' ${psStr(sep)}
${lines.map((n) => `if ($line${n}.Count) { [Console]::Out.Write(($line${n} -join $sep) + "\`n") }`).join('\n')}
`;
  }
  // bash
  const jqVars = [
    ['MODEL', '.model.display_name // "Claude"'],
    ['DIR', '.workspace.current_dir // .cwd // ""'],
    uses(o, 'ctx') && ['PCT', '(.context_window.used_percentage // 0 | floor)'],
    uses(o, 'cost') && ['COST', '(.cost.total_cost_usd // 0)'],
    uses(o, 'time') && ['SECS', '((.cost.total_duration_ms // 0) / 1000 | floor)'],
    uses(o, 'lines') && ['ADDED', '(.cost.total_lines_added // 0)'],
    uses(o, 'lines') && ['REMOVED', '(.cost.total_lines_removed // 0)'],
    uses(o, 'limits') && ['FIVE_H', '(.rate_limits.five_hour.used_percentage // "" | if type == "number" then floor else . end)'],
    uses(o, 'limits') && ['WEEK', '(.rate_limits.seven_day.used_percentage // "" | if type == "number" then floor else . end)'],
    uses(o, 'effort') && ['EFFORT', '.effort.level // ""'],
    uses(o, 'vim') && ['VIM', '.vim.mode // ""'],
    uses(o, 'pr') && ['PR', '.pr.number // ""'],
    uses(o, 'version') && ['VERSION', '.version // ""'],
  ].filter(Boolean);
  const jqDefaults = jqVars.map(([k]) => (k === 'MODEL' ? ': "${MODEL:=Claude}"' : ['PCT', 'COST', 'SECS', 'ADDED', 'REMOVED'].includes(k) ? ': "${' + k + ':=0}"' : '')).filter(Boolean).join('\n');
  return `#!/usr/bin/env bash
# ${HEAD}
# Needs jq: brew install jq (macOS), sudo apt install jq (Linux), winget install jqlang.jq (Windows)
input=$(cat)

# One jq call reads every field; @sh quotes each value safely for eval.
eval "$(printf '%s' "$input" | jq -r '
${jqVars.map(([k, f]) => `  @sh "${k}=\\(${f})"`).join(',\n')}
' 2>/dev/null)"
# Fall back to safe values if the input was not valid JSON.
${jqDefaults}

ESC=$'\\033'
${o.color ? `paint() { if [ -n "$1" ]; then printf '%s[%sm%s%s[0m' "$ESC" "$1" "$2" "$ESC"; else printf '%s' "$2"; fi; }` : `paint() { printf '%s' "$2"; }`}
level() { if [ "$1" -ge 90 ]; then echo 31; elif [ "$1" -ge 70 ]; then echo 33; else echo 32; fi; }
bar() {
  local pct=$1 filled i out=""
  if [ "$pct" -gt 100 ]; then pct=100; fi
  if [ "$pct" -lt 0 ]; then pct=0; fi
  filled=$((pct * ${BAR_W} / 100))
  for ((i = 0; i < ${BAR_W}; i++)); do if [ "$i" -lt "$filled" ]; then out+="▓"; else out+="░"; fi; done
  printf '%s' "$out"
}
${lines.map((n) => `LINE${n}=()`).join('\n')}

${segs('bash', o)}

SEP=$(paint 90 ${shq(sep)})
print_line() { local out="" part; for part in "$@"; do out="\${out:+$out$SEP}$part"; done; printf '%s\\n' "$out"; }
${lines.map((n) => `if [ \${#LINE${n}[@]} -gt 0 ]; then print_line "\${LINE${n}[@]}"; fi`).join('\n')}
exit 0
`;
};
function shq(s) {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

/** What the user has to install for this script, by OS. */
export const needs = (lang, os) => {
  if (lang === 'bash') {
    if (os === 'win') return ['Git for Windows (Git Bash), so Claude Code can run Bash scripts', 'jq: winget install jqlang.jq'];
    return [os === 'mac' ? 'jq: brew install jq' : 'jq: sudo apt install jq (or your package manager)'];
  }
  if (lang === 'node') return ['Node.js (any recent version)'];
  if (lang === 'python') return [os === 'win' ? 'Python 3 from python.org (the python command)' : 'Python 3 (the python3 command)'];
  return os === 'win' ? [] : ['PowerShell (pwsh). Windows has it built in; on macOS/Linux Bash or Node is simpler'];
};

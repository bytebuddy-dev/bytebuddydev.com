var k=[{id:"model",label:"Model",icon:"\u{1F916}",line:1,color:"36",sub:"Which model is answering, like Opus or Sonnet."},{id:"dir",label:"Folder",icon:"\u{1F4C1}",line:1,color:"34",sub:"The folder Claude Code is working in."},{id:"git",label:"Git branch",icon:"\u{1F33F}",line:1,color:"35",sub:"Your current branch. Hidden outside a git repo."},{id:"ctx",label:"Context used",icon:"\u{1F9E0}",line:2,color:"level",sub:"How full the context window is. Green, then yellow at 70%, red at 90%."},{id:"cost",label:"Session cost",icon:"\u{1F4B0}",line:2,color:"33",sub:"Estimated cost of this session at API list prices, in US dollars."},{id:"time",label:"Session time",icon:"\u{1F552}",line:2,color:"",sub:"How long the session has been running."},{id:"lines",label:"Lines changed",icon:"\u{1F4DD}",line:2,color:"",sub:"Lines of code added and removed this session."},{id:"limits",label:"Usage limits",icon:"\u23F3",line:2,color:"level",sub:"Your 5-hour and weekly limits. Pro, Max and Ultra plans only."},{id:"effort",label:"Effort level",icon:"\u26A1",line:1,color:"",sub:"The effort level, like high or max, when the model has one."},{id:"vim",label:"Vim mode",icon:"\u2328\uFE0F",line:1,color:"36",sub:"NORMAL or INSERT, when vim mode is on. Hides the built-in -- INSERT -- text."},{id:"pr",label:"Pull request",icon:"\u{1F500}",line:1,color:"",sub:"The open pull request for this branch, if there is one."},{id:"version",label:"Claude Code version",icon:"\u{1F3F7}\uFE0F",line:1,color:"90",sub:"Which Claude Code version you are running."}],h=Object.fromEntries(k.map(e=>[e.id,e])),Z=["model","dir","git","ctx","cost"],O={pipe:" | ",dot:" \xB7 ",space:"  "},b={picked:Z,icons:!0,color:!0,sep:"pipe",layout:"one",bar:!0,padding:0,refresh:0},w={bash:{name:"Bash",file:"statusline.sh"},node:{name:"Node.js",file:"statusline.js"},python:{name:"Python",file:"statusline.py"},ps:{name:"PowerShell",file:"statusline.ps1"}},A=["node","python","ps"],F=e=>e==="win"?"ps":"node",Q={model:["\u{1F916} ","["],dir:["\u{1F4C1} ",""],git:["\u{1F33F} ","git:"],ctx:["\u{1F9E0} ","ctx "],cost:["\u{1F4B0} ",""],time:["\u{1F552} ",""],lines:["\u{1F4DD} ",""],limits:["\u23F3 ",""],effort:["\u26A1 ","effort:"],vim:["",""],pr:["\u{1F500} ",""],version:["",""]},r=(e,t)=>Q[e][t.icons?0:1],g=(e,t)=>e==="model"&&!t.icons?"]":"",m=10,R={fresh:{label:"New session",ctx:8,five:12,week:30,cost:.06,ms:95e3,add:12,del:3},busy:{label:"Busy",ctx:55,five:74,week:41,cost:1.84,ms:1574e3,add:156,del:23},full:{label:"Nearly full",ctx:93,five:96,week:88,cost:6.4,ms:5422e3,add:912,del:340}},D=(e="busy")=>{let t=R[e];return{cwd:"/home/you/my-app",session_id:"test-session-abc",model:{id:"claude-opus-5-5",display_name:"Opus"},workspace:{current_dir:"/home/you/my-app",project_dir:"/home/you/my-app",added_dirs:[]},version:"2.1.350",cost:{total_cost_usd:t.cost,total_duration_ms:t.ms,total_api_duration_ms:2300,total_lines_added:t.add,total_lines_removed:t.del},context_window:{used_percentage:t.ctx,remaining_percentage:100-t.ctx,context_window_size:1e6},effort:{level:"high"},vim:{mode:"NORMAL"},rate_limits:{five_hour:{used_percentage:t.five,resets_at:1738425600},seven_day:{used_percentage:t.week,resets_at:1738857600}},pr:{number:1234,url:"https://github.com/you/my-app/pull/1234",review_state:"pending"}}},q=e=>e>=90?"31":e>=70?"33":"32",ee=e=>{let t=Math.floor(Math.min(Math.max(e,0),100)*m/100);return"\u2593".repeat(t)+"\u2591".repeat(m-t)},te=e=>e.split(/[/\\]/).filter(Boolean).pop()||e,_=e=>Math.floor(Number(e)||0),H=(e,t,n="main")=>{let i={...b,...t},s=[[],[]],c=o=>s[i.layout==="two"?o.line-1:0];for(let o of i.picked){let u=h[o];if(!u)continue;let x=d=>c(u).push(d),f=(d,I=u.color)=>x([{t:r(o,i)+d+g(o,i),c:I}]);if(o==="model"&&f(e.model?.display_name??"Claude"),o==="dir"&&f(te(e.workspace?.current_dir||e.cwd||"")),o==="git"&&n&&f(n),o==="ctx"){let d=_(e.context_window?.used_percentage);f(`${i.bar?ee(d)+" ":""}${d}%`,q(d))}if(o==="cost"&&f("$"+(Number(e.cost?.total_cost_usd)||0).toFixed(2)),o==="time"){let d=Math.floor(_(e.cost?.total_duration_ms)/1e3);f(`${Math.floor(d/60)}m ${d%60}s`)}if(o==="lines"&&x([{t:r(o,i),c:""},{t:"+"+_(e.cost?.total_lines_added),c:"32"},{t:" ",c:""},{t:"-"+_(e.cost?.total_lines_removed),c:"31"}].filter(d=>d.t)),o==="limits"){let d=[];for(let[I,X]of[["five_hour","5h"],["seven_day","7d"]]){let C=e.rate_limits?.[I]?.used_percentage;C!=null&&(d.length&&d.push({t:" ",c:""}),d.push({t:`${X} ${_(C)}%`,c:q(_(C))}))}d.length&&x(r(o,i)?[{t:r(o,i),c:""},...d]:d)}o==="effort"&&e.effort?.level&&f(e.effort.level),o==="vim"&&e.vim?.mode&&f(e.vim.mode),o==="pr"&&e.pr?.number&&f("PR #"+e.pr.number),o==="version"&&e.version&&f("v"+e.version)}return s.filter(o=>o.length)};var ne=e=>`~/.claude/${w[e].file}`,U=(e,t)=>{let n=t==="win"&&e!=="bash"?`"$HOME/.claude/${w[e].file}"`:ne(e);return e==="bash"?n:e==="node"?`node ${n}`:e==="python"?`${t==="win"?"python":"python3"} ${n}`:`powershell -NoProfile -ExecutionPolicy Bypass -File ${n}`},se=(e,t,n)=>{let i={...b,...n},s={type:"command",command:U(e,t)};return i.padding>0&&(s.padding=i.padding),i.refresh>0&&(s.refreshInterval=i.refresh),i.picked.includes("vim")&&(s.hideVimModeIndicator=!0),{statusLine:s}},W=(e,t,n)=>JSON.stringify(se(e,t,n),null,2)+`
`,L='{"model":{"display_name":"Opus"},"workspace":{"current_dir":"/home/user/project"},"context_window":{"used_percentage":25},"cost":{"total_cost_usd":0.42,"total_duration_ms":754000},"session_id":"test-session-abc"}',B=(e,t)=>{let n=U(e,t);return t==="win"&&e!=="bash"?`'${L}' | ${n}`:`echo '${L}' | ${n}`},E="Claude Code status line. Made with bytebuddydev.com/tools/claude-code-statusline-generator/",$=(e,...t)=>t.some(n=>e.picked.includes(n)),l=e=>JSON.stringify(e),T=e=>{let t=[],n="";for(let i of e){let s=i.codePointAt(0);s<128?n+=i:(n&&t.push(`'${n.replace(/'/g,"''")}'`),n="",t.push(`(U 0x${s.toString(16).toUpperCase()})`))}return(n||!t.length)&&t.push(`'${n.replace(/'/g,"''")}'`),t.length===1?t[0]:`(${t.join(" + ")})`},ie={node:(e,t,n)=>{let i=c=>l(r(e,t)+c),s=h[e].color;return{model:`${n}.push(paint('${s}', ${l(r(e,t))} + (d.model?.display_name ?? 'Claude')${g(e,t)?" + "+l(g(e,t)):""}));`,dir:`${n}.push(paint('${s}', ${l(r(e,t))} + path.basename(dir)));`,git:`try {
    const branch = execFileSync('git', ['-C', dir, 'branch', '--show-current'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (branch) ${n}.push(paint('${s}', ${l(r(e,t))} + branch));
  } catch {}`,ctx:`const pct = Math.floor(d.context_window?.used_percentage || 0);
  ${n}.push(paint(level(pct), ${l(r(e,t))} + ${t.bar?"bar(pct) + ' ' + ":""}pct + '%'));`,cost:`${n}.push(paint('${s}', ${l(r(e,t)+"$")} + (Number(d.cost?.total_cost_usd) || 0).toFixed(2)));`,time:`const secs = Math.floor((d.cost?.total_duration_ms || 0) / 1000);
  ${n}.push(paint('${s}', ${l(r(e,t))} + Math.floor(secs / 60) + 'm ' + (secs % 60) + 's'));`,lines:`${n}.push(${l(r(e,t))} + paint('32', '+' + (d.cost?.total_lines_added || 0)) + ' ' + paint('31', '-' + (d.cost?.total_lines_removed || 0)));`,limits:`const limits = [];
  for (const [key, name] of [['five_hour', '5h'], ['seven_day', '7d']]) {
    const v = d.rate_limits?.[key]?.used_percentage;
    if (v !== undefined && v !== null) limits.push(paint(level(Math.floor(v)), name + ' ' + Math.floor(v) + '%'));
  }
  if (limits.length) ${n}.push(${l(r(e,t))} + limits.join(' '));`,effort:`if (d.effort?.level) ${n}.push(paint('${s}', ${i("")} + d.effort.level));`,vim:`if (d.vim?.mode) ${n}.push(paint('${s}', ${i("")} + d.vim.mode));`,pr:`if (d.pr?.number) ${n}.push(paint('${s}', ${i("PR #")} + d.pr.number));`,version:`if (d.version) ${n}.push(paint('${s}', ${i("v")} + d.version));`}[e]},python:(e,t,n)=>{let i=h[e].color;return{model:`${n}.append(paint('${i}', ${l(r(e,t))} + str(get(d, 'model', 'display_name') or 'Claude')${g(e,t)?" + "+l(g(e,t)):""}))`,dir:`${n}.append(paint('${i}', ${l(r(e,t))} + basename(directory)))`,git:`try:
    branch = subprocess.run(['git', '-C', directory, 'branch', '--show-current'], capture_output=True, text=True, encoding='utf-8').stdout.strip()
    if branch:
        ${n}.append(paint('${i}', ${l(r(e,t))} + branch))
except Exception:
    pass`,ctx:`pct = int(num(get(d, 'context_window', 'used_percentage')))
${n}.append(paint(level(pct), ${l(r(e,t))} + ${t.bar?"bar(pct) + ' ' + ":""}str(pct) + '%'))`,cost:`${n}.append(paint('${i}', ${l(r(e,t)+"$")} + '%.2f' % num(get(d, 'cost', 'total_cost_usd'))))`,time:`secs = int(num(get(d, 'cost', 'total_duration_ms'))) // 1000
${n}.append(paint('${i}', ${l(r(e,t))} + '%dm %ds' % (secs // 60, secs % 60)))`,lines:`${n}.append(${l(r(e,t))} + paint('32', '+%d' % num(get(d, 'cost', 'total_lines_added'))) + ' ' + paint('31', '-%d' % num(get(d, 'cost', 'total_lines_removed'))))`,limits:`limits = []
for key, name in (('five_hour', '5h'), ('seven_day', '7d')):
    v = get(d, 'rate_limits', key, 'used_percentage')
    if v is not None:
        limits.append(paint(level(int(v)), '%s %d%%' % (name, int(v))))
if limits:
    ${n}.append(${l(r(e,t))} + ' '.join(limits))`,effort:`if get(d, 'effort', 'level'):
    ${n}.append(paint('${i}', ${l(r(e,t))} + str(get(d, 'effort', 'level'))))`,vim:`if get(d, 'vim', 'mode'):
    ${n}.append(paint('${i}', ${l(r(e,t))} + str(get(d, 'vim', 'mode'))))`,pr:`if get(d, 'pr', 'number'):
    ${n}.append(paint('${i}', ${l(r(e,t)+"PR #")} + str(get(d, 'pr', 'number'))))`,version:`if d.get('version'):
    ${n}.append(paint('${i}', ${l(r(e,t)+"v")} + str(d['version'])))`}[e]},ps:(e,t,n)=>{let i=h[e].color,s=c=>T(r(e,t)+c);return{model:`$name = if ($d.model.display_name) { $d.model.display_name } else { 'Claude' }
$${n} += Paint '${i}' (${s("")} + $name${g(e,t)?" + "+T(g(e,t)):""})`,dir:`$${n} += Paint '${i}' (${s("")} + (Split-Path $dir -Leaf))`,git:`$branch = git -C $dir branch --show-current 2>$null
if ($branch) { $${n} += Paint '${i}' (${s("")} + $branch) }`,ctx:`$pct = [int][math]::Floor([double]$d.context_window.used_percentage)
$${n} += Paint (Level $pct) (${s("")} + ${t.bar?"(Bar $pct) + ' ' + ":""}$pct + '%')`,cost:`$${n} += Paint '${i}' (${s("$")} + ([double]$d.cost.total_cost_usd).ToString('0.00', [Globalization.CultureInfo]::InvariantCulture))`,time:`$secs = [int64][math]::Floor([double]$d.cost.total_duration_ms / 1000)
$${n} += Paint '${i}' (${s("")} + [math]::Floor($secs / 60) + 'm ' + ($secs % 60) + 's')`,lines:`$${n} += ${s("")} + (Paint '32' ('+' + [int64]$d.cost.total_lines_added)) + ' ' + (Paint '31' ('-' + [int64]$d.cost.total_lines_removed))`,limits:`$limits = @()
foreach ($w in @(@('five_hour', '5h'), @('seven_day', '7d'))) {
  $v = $null
  if ($d.rate_limits) { $v = $d.rate_limits.($w[0]).used_percentage }
  if ($null -ne $v) { $p = [int][math]::Floor([double]$v); $limits += Paint (Level $p) ($w[1] + ' ' + $p + '%') }
}
if ($limits.Count) { $${n} += ${s("")} + ($limits -join ' ') }`,effort:`if ($d.effort.level) { $${n} += Paint '${i}' (${s("")} + $d.effort.level) }`,vim:`if ($d.vim.mode) { $${n} += Paint '${i}' (${s("")} + $d.vim.mode) }`,pr:`if ($d.pr.number) { $${n} += Paint '${i}' (${s("PR #")} + $d.pr.number) }`,version:`if ($d.version) { $${n} += Paint '${i}' (${s("v")} + $d.version) }`}[e]},bash:(e,t,n)=>{let i=h[e].color,s=c=>r(e,t)+c;return{model:`${n}+=("$(paint ${i} "${s("")}$MODEL${g(e,t)}")")`,dir:`${n}+=("$(paint ${i} "${s("")}\${DIR##*[/\\\\]}")")`,git:`BRANCH=$(git -C "$DIR" branch --show-current 2>/dev/null)
if [ -n "$BRANCH" ]; then ${n}+=("$(paint ${i} "${s("")}$BRANCH")"); fi`,ctx:`${n}+=("$(paint "$(level "$PCT")" "${s("")}${t.bar?'$(bar "$PCT") ':""}$PCT%")")`,cost:`${n}+=("$(paint ${i} "${s("")}\\$$(LC_NUMERIC=C printf '%.2f' "$COST")")")`,time:`${n}+=("$(paint ${i} "${s("")}$((SECS / 60))m $((SECS % 60))s")")`,lines:`${n}+=("${s("")}$(paint 32 "+$ADDED") $(paint 31 "-$REMOVED")")`,limits:`LIMITS=""
if [ -n "$FIVE_H" ]; then LIMITS="$(paint "$(level "$FIVE_H")" "5h $FIVE_H%")"; fi
if [ -n "$WEEK" ]; then LIMITS="\${LIMITS:+$LIMITS }$(paint "$(level "$WEEK")" "7d $WEEK%")"; fi
if [ -n "$LIMITS" ]; then ${n}+=("${s("")}$LIMITS"); fi`,effort:`if [ -n "$EFFORT" ]; then ${n}+=("$(paint ${i} "${s("")}$EFFORT")"); fi`,vim:`if [ -n "$VIM" ]; then ${n}+=("$(paint ${i} "${s("")}$VIM")"); fi`,pr:`if [ -n "$PR" ]; then ${n}+=("$(paint ${i} "${s("PR #")}$PR")"); fi`,version:`if [ -n "$VERSION" ]; then ${n}+=("$(paint ${i} "${s("v")}$VERSION")"); fi`}[e]}},j=(e,t,n="")=>{let i=s=>{let c=t.layout==="two"?s.line:1;return e==="ps"?`line${c}`:e==="python"?`line${c}`:e==="bash"?`LINE${c}`:`line${c}`};return t.picked.filter(s=>h[s]).map(s=>ie[e](s,t,i(h[s]))).map(s=>s.split(`
`).map(c=>c&&n+c.replace(/^ {2}/,"")).join(`
`)).join(`
`)},V=(e,t)=>{let n={...b,...t,picked:(t?.picked||b.picked).filter(o=>h[o])},i=O[n.sep],s=n.layout==="two"?[1,2]:[1];if(e==="node")return`#!/usr/bin/env node
// ${E}
const { execFileSync } = require('child_process');
const path = require('path');

let input = '';
process.stdin.on('data', (chunk) => (input += chunk));
process.stdin.on('end', () => {
  let d = {};
  try { d = JSON.parse(input); } catch {}
  const dir = d.workspace?.current_dir || d.cwd || process.cwd();
  ${n.color?"const paint = (code, text) => (code ? `\\x1b[${code}m${text}\\x1b[0m` : text);":"const paint = (code, text) => text;"}
  const level = (pct) => (pct >= 90 ? '31' : pct >= 70 ? '33' : '32');
  const bar = (pct) => {
    const filled = Math.floor((Math.min(Math.max(pct, 0), 100) * ${m}) / 100);
    return '\u2593'.repeat(filled) + '\u2591'.repeat(${m} - filled);
  };
  ${s.map(o=>`const line${o} = [];`).join(`
  `)}

${j("node",n,"  ")}

  const sep = paint('90', ${l(i)});
  for (const line of [${s.map(o=>`line${o}`).join(", ")}]) if (line.length) console.log(line.join(sep));
});
`;if(e==="python")return`#!/usr/bin/env python3
# ${E}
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
    ${n.color?"return '\\033[%sm%s\\033[0m' % (code, text) if code else text":"return text"}

def level(pct):
    return '31' if pct >= 90 else '33' if pct >= 70 else '32'

def bar(pct):
    filled = min(max(pct, 0), 100) * ${m} // 100
    return '\u2593' * filled + '\u2591' * (${m} - filled)

def basename(p):
    return os.path.basename(p.rstrip('/\\\\').replace('\\\\', '/')) or p

directory = get(d, 'workspace', 'current_dir') or d.get('cwd') or os.getcwd()
${s.map(o=>`line${o} = []`).join(`
`)}

${j("python",n)}

sep = paint('90', ${l(i)})
for line in (${s.map(o=>`line${o}`).join(", ")}${s.length===1?",":""}):
    if line:
        print(sep.join(line))
`;if(e==="ps")return`# ${E}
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
function Paint([string]$code, [string]$text) { ${n.color?'if ($code) { "$esc[$($code)m$text$esc[0m" } else { $text }':"$text"} }
function Level([int]$pct) { if ($pct -ge 90) { '31' } elseif ($pct -ge 70) { '33' } else { '32' } }
function Bar([int]$pct) {
  $filled = [math]::Floor([math]::Min([math]::Max($pct, 0), 100) * ${m} / 100)
  ([string](U 0x2593)) * $filled + ([string](U 0x2591)) * (${m} - $filled)
}
${s.map(o=>`$line${o} = @()`).join(`
`)}

${j("ps",n)}

$sep = Paint '90' ${T(i)}
${s.map(o=>`if ($line${o}.Count) { [Console]::Out.Write(($line${o} -join $sep) + "\`n") }`).join(`
`)}
`;let c=[["MODEL",'.model.display_name // "Claude"'],["DIR",'.workspace.current_dir // .cwd // ""'],$(n,"ctx")&&["PCT","(.context_window.used_percentage // 0 | floor)"],$(n,"cost")&&["COST","(.cost.total_cost_usd // 0)"],$(n,"time")&&["SECS","((.cost.total_duration_ms // 0) / 1000 | floor)"],$(n,"lines")&&["ADDED","(.cost.total_lines_added // 0)"],$(n,"lines")&&["REMOVED","(.cost.total_lines_removed // 0)"],$(n,"limits")&&["FIVE_H",'(.rate_limits.five_hour.used_percentage // "" | if type == "number" then floor else . end)'],$(n,"limits")&&["WEEK",'(.rate_limits.seven_day.used_percentage // "" | if type == "number" then floor else . end)'],$(n,"effort")&&["EFFORT",'.effort.level // ""'],$(n,"vim")&&["VIM",'.vim.mode // ""'],$(n,"pr")&&["PR",'.pr.number // ""'],$(n,"version")&&["VERSION",'.version // ""']].filter(Boolean);return`#!/usr/bin/env bash
# ${E}
# Needs jq: brew install jq (macOS), sudo apt install jq (Linux), winget install jqlang.jq (Windows)
input=$(cat)

# One jq call reads every field; @sh quotes each value safely for eval.
eval "$(printf '%s' "$input" | jq -r '
${c.map(([o,u])=>`  @sh "${o}=\\(${u})"`).join(`,
`)}
')"

ESC=$'\\033'
${n.color?`paint() { if [ -n "$1" ]; then printf '%s[%sm%s%s[0m' "$ESC" "$1" "$2" "$ESC"; else printf '%s' "$2"; fi; }`:`paint() { printf '%s' "$2"; }`}
level() { if [ "$1" -ge 90 ]; then echo 31; elif [ "$1" -ge 70 ]; then echo 33; else echo 32; fi; }
bar() {
  local pct=$1 filled i out=""
  if [ "$pct" -gt 100 ]; then pct=100; fi
  if [ "$pct" -lt 0 ]; then pct=0; fi
  filled=$((pct * ${m} / 100))
  for ((i = 0; i < ${m}; i++)); do if [ "$i" -lt "$filled" ]; then out+="\u2593"; else out+="\u2591"; fi; done
  printf '%s' "$out"
}
${s.map(o=>`LINE${o}=()`).join(`
`)}

${j("bash",n)}

SEP=$(paint 90 ${oe(i)})
print_line() { local out="" part; for part in "$@"; do out="\${out:+$out$SEP}$part"; done; printf '%s\\n' "$out"; }
${s.map(o=>`if [ \${#LINE${o}[@]} -gt 0 ]; then print_line "\${LINE${o}[@]}"; fi`).join(`
`)}
exit 0
`};function oe(e){return`'${e.replace(/'/g,"'\\''")}'`}var G=(e,t)=>e==="bash"?t==="win"?["Git for Windows (Git Bash), so Claude Code can run Bash scripts","jq: winget install jqlang.jq"]:[t==="mac"?"jq: brew install jq":"jq: sudo apt install jq (or your package manager)"]:e==="node"?["Node.js (any recent version)"]:e==="python"?[t==="win"?"Python 3 from python.org (the python command)":"Python 3 (the python3 command)"]:t==="win"?[]:["PowerShell (pwsh). Windows has it built in; on macOS/Linux Bash or Node is simpler"];var v=e=>String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");var P=async(e,t)=>{try{await navigator.clipboard.writeText(t),e.textContent="Copied \u2713"}catch{e.textContent="Select & copy"}setTimeout(()=>e.textContent=e.dataset.label,1500)},K=(e,t)=>{let n=document.createElement("a");n.href=URL.createObjectURL(new Blob([t],{type:"text/markdown"})),n.download=e,n.click(),setTimeout(()=>URL.revokeObjectURL(n.href),1e3)};var p=e=>document.querySelector(e),S=p("#sl");S.addEventListener("submit",e=>e.preventDefault());var ae=()=>{let e=(navigator.userAgentData?.platform||navigator.platform||"").toLowerCase();return e.includes("win")?"win":e.includes("mac")?"mac":"linux"},a={...b,picked:[...b.picked],os:ae(),lang:null,sample:"busy"},Y=()=>a.lang||F(a.os),N=p("#sl-result");N.innerHTML=`<div class="sl-preview">
  <div class="sl-term" aria-label="Preview of your status line">
    <div class="sl-bar" aria-hidden="true"><i></i><i></i><i></i><span>claude</span></div>
    <div class="sl-screen"><p class="sl-dim">\u25CF Done. The tests pass and the README is updated.</p><p class="sl-prompt">&gt; <span class="sl-caret"></span></p><div id="sl-rows" class="sl-rows"></div></div>
  </div>
  <div class="chips sl-samples" id="sl-samples" role="group" aria-label="Preview with">${Object.entries(R).map(([e,t])=>`<button type="button" class="chip${e===a.sample?" on":""}" data-sample="${e}">${v(t.label)}</button>`).join("")}</div>
</div>
<div class="app-tabs" id="sl-langs" role="group" aria-label="Script language"></div>
<ol class="sl-steps">
  <li><p class="save-line">Save this script as <code id="sl-file"></code></p>
    <pre class="out"><code id="sl-script"></code></pre>
    <div class="res-actions"><button type="button" class="btn btn-primary" data-act="copy-script" data-label="Copy script">Copy script</button><button type="button" class="btn btn-ghost" data-act="dl" data-label="Download">Download</button></div>
    <p class="hint" id="sl-chmod"></p></li>
  <li><p class="save-line">Add this to <code id="sl-settings-file"></code></p>
    <pre class="out"><code id="sl-settings"></code></pre>
    <div class="res-actions"><button type="button" class="btn btn-ghost" data-act="copy-settings" data-label="Copy settings">Copy settings</button></div>
    <p class="hint">Already have a settings.json? Add just the <code>"statusLine"</code> part inside its outer braces.</p></li>
  <li><p class="save-line">Test it <small id="sl-test-where"></small></p>
    <pre class="out sl-test"><code id="sl-test"></code></pre>
    <div class="res-actions"><button type="button" class="btn btn-ghost" data-act="copy-test" data-label="Copy test command">Copy test command</button></div>
    <p class="hint">Your status line appears in Claude Code after your next message. No restart needed.</p></li>
</ol>
<div id="sl-needs"></div>`;var re=(e,t)=>{let n=`<span class="${t.color?"a90":""}">${v(O[t.sep])}</span>`;return e.map(i=>`<div class="sl-row" style="padding-left:${t.padding}ch">${i.map(s=>s.map(c=>`<span class="${t.color&&c.c?"a"+c.c:""}">${v(c.t)}</span>`).join("")).join(n)}</div>`).join("")},y={script:"",settings:"",test:""},M=()=>{let e=Y(),t={...a},n=H(D(a.sample),t,"main");p("#sl-rows").innerHTML=n.length?re(n,t):'<div class="sl-row sl-dim">(pick something on the left)</div>',p("#sl-langs").innerHTML=Object.entries(w).filter(([u])=>A.includes(u)).map(([u,x])=>`<button type="button" class="app-tab${u===e?" on":""}" data-lang="${u}" aria-pressed="${u===e}">${x.name}</button>`).join(""),y={script:V(e,t),settings:W(e,a.os,t),test:B(e,a.os)};let i=`~/.claude/${w[e].file}`;p("#sl-file").textContent=a.os==="win"?`%USERPROFILE%\\.claude\\${w[e].file}`:i,p("#sl-script").textContent=y.script,p("#sl-chmod").innerHTML=e==="bash"?`Then make it runnable: <code>chmod +x ~/.claude/statusline.sh</code>${a.os==="win"?" (in Git Bash)":""}`:"",p("#sl-chmod").hidden=e!=="bash",p("#sl-settings-file").textContent=a.os==="win"?"%USERPROFILE%\\.claude\\settings.json":"~/.claude/settings.json",p("#sl-settings").textContent=y.settings,p("#sl-test").textContent=y.test,p("#sl-test-where").textContent=a.os==="win"?e==="bash"?"in Git Bash":"in PowerShell":"in your terminal";let s=G(e,a.os),c=a.picked.includes("limits")?'<p class="callout-p">Usage limits only show on Pro, Max and Ultra plans, after the first reply. With an API key they stay hidden.</p>':"";p("#sl-needs").innerHTML=`<div class="callout ${s.length?"meh":"good"}"><strong>${s.length?"\u26A0\uFE0F Install first":"\u2705 Nothing to install"}</strong>${s.length?`<ul>${s.map(u=>`<li>${v(u)}</li>`).join("")}</ul>`:""}${c}</div>`;let o=new URLSearchParams;a.picked.join()!==b.picked.join()&&o.set("show",a.picked.join(",")),a.lang&&o.set("lang",a.lang),a.layout==="two"&&o.set("layout","two"),a.icons||o.set("icons","0"),history.replaceState(null,"",location.pathname+(o.toString()?"?"+o:"")+location.hash)};N.addEventListener("click",e=>{let t=e.target.closest("[data-lang], [data-act], [data-sample]");if(t){if(t.dataset.lang&&(a.lang=t.dataset.lang),t.dataset.sample){a.sample=t.dataset.sample;for(let n of N.querySelectorAll("[data-sample]"))n.classList.toggle("on",n===t)}if(t.dataset.act==="copy-script")return P(t,y.script);if(t.dataset.act==="copy-settings")return P(t,y.settings);if(t.dataset.act==="copy-test")return P(t,y.test);if(t.dataset.act==="dl")return K(w[Y()].file,y.script);M()}});var z=p("#sl-picks"),J=()=>{z.innerHTML=k.map(e=>{let t=a.picked.includes(e.id);return`<button type="button" class="pick${t?" on":""}" data-id="${e.id}" aria-pressed="${t}" title="${v(e.sub)}"><span class="ic" aria-hidden="true">${e.icon}</span>${v(e.label)}<span class="tick" aria-hidden="true">${t?"\u2713":"+"}</span></button>`}).join("")};z.addEventListener("click",e=>{let t=e.target.closest("[data-id]");if(!t)return;let n=t.dataset.id;a.picked=a.picked.includes(n)?a.picked.filter(i=>i!==n):k.map(i=>i.id).filter(i=>i===n||a.picked.includes(i)),J(),M()});S.addEventListener("input",e=>{let t=e.target;t.name==="os"&&(a.os=t.value,a.lang==="ps"&&t.value!=="win"&&(a.lang=null)),t.name==="layout"&&(a.layout=t.value),t.name==="sep"&&(a.sep=t.value),["icons","color","bar"].includes(t.name)&&(a[t.name]=t.checked),t.name==="padding"&&(a.padding=Math.min(Math.max(parseInt(t.value,10)||0,0),20)),t.name==="refresh"&&(a.refresh=Math.min(Math.max(parseInt(t.value,10)||0,0),3600)),M()});{let e=new URLSearchParams(location.search),t=(e.get("show")||"").split(",").filter(n=>h[n]);t.length&&(a.picked=k.map(n=>n.id).filter(n=>t.includes(n))),A.includes(e.get("lang"))&&(a.lang=e.get("lang")),["mac","linux","win"].includes(e.get("os"))&&(a.os=e.get("os")),e.get("layout")==="two"&&(a.layout="two"),e.get("icons")==="0"&&(a.icons=!1),S.querySelector(`input[name="layout"][value="${a.layout}"]`).checked=!0,S.elements.icons.checked=a.icons,S.querySelector(`input[name="os"][value="${a.os}"]`).checked=!0,J(),M()}

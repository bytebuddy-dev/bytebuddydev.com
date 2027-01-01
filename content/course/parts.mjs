// Reusable pieces for lessons: flow drawings, mind maps, the code box.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Flow drawing. items: [shape, icon, title, small text]; shape: round | box | hex | diamond. loop = an arrow back to the start. */
export const flow = (items, { label, loop } = {}) => `<figure class="cz-flow${loop ? ' loops' : ''}"><ol>${items.map(([shape, icon, t, s], i) => `<li style="--d:${i}"><span class="fl-s ${shape.split(' ').map((x) => 'fl-' + x).join(' ')} k${i % 6}" aria-hidden="true"><i>${icon}</i></span><b>${t}</b><small>${s}</small></li>`).join('')}</ol>${loop ? `<p class="fl-loop"><span aria-hidden="true">↺</span> ${loop}</p>` : ''}${label ? `<figcaption>${label}</figcaption>` : ''}</figure>`;

/** Mind map. branches: [icon, title, [short leaves], id of the step it belongs to] */
export const mindmap = (center, branches) => `<div class="cz-map" data-map><svg aria-hidden="true"></svg><p class="mm-c">${center}</p>${branches.map(([icon, t, leaves, id], i) => `<a class="mm-b k${i % 6}" href="#${id}" style="--d:${i}"><span class="mm-t"><i aria-hidden="true">${icon}</i>${t}</span>${leaves.map((l) => `<span class="mm-l">${l}</span>`).join('')}</a>`).join('')}</div>`;

/** Tap-to-sort game. cards: [text, right answer 0|1, why] */
export const sorter = (labels, cards, end) => `<div class="cz-sort" data-sort="${esc(JSON.stringify({ labels, cards, end }))}"><p class="so-card">${esc(cards[0][0])}</p></div>`;

const ol = (lang, c, hl) => {
  const js = lang === 'js', file = js ? c.file + '.mjs' : c.file + '.py';
  return `<div data-l="${lang}"${js ? '' : ' hidden'}><ol class="doit">
<li><h3>Get ready</h3>${c.first ? (js
    ? `<p>You need Node.js. It runs JavaScript on your computer. Download the version marked <b>LTS</b> from <a href="https://nodejs.org/" rel="noopener">nodejs.org</a> and click through the installer.</p><p>Then open a terminal (on Windows: press Start and type "PowerShell") and check it:</p>${hl('node --version', 'bash')}<p>You should see a version number, like v24.</p>`
    : `<p>You need Python. Download it from <a href="https://www.python.org/downloads/" rel="noopener">python.org</a>. On Windows, tick <b>"Add python.exe to PATH"</b> in the installer.</p><p>Then open a terminal and check it (on a Mac, type <code>python3</code> instead of <code>python</code>):</p>${hl('python --version', 'bash')}<p>You should see a version number, like Python 3.12.</p>`)
    : `<p>You need ${js ? 'Node.js' : 'Python'}. Nothing else to install. Never used it? Follow step 1 of the <a href="/ai-course/what-is-ai/#code">code part in lesson 1</a> first.</p>`}</li>
<li><h3>Make a file</h3><p>Make a folder, and in it a file called <code>${file}</code>. Paste this:</p>${hl(c[lang], js ? 'javascript' : 'python')}<h4>What the lines do</h4><ul class="lines">${c.lines[lang].map(([a, b]) => `<li><code>${esc(a)}</code> ${b}</li>`).join('')}</ul></li>
<li><h3>Run it</h3><p>In the terminal, go to your folder with <code>cd</code> and the folder's name. Then:</p>${hl((js ? 'node ' : 'python ') + file, 'bash')}<p>You should see:</p>${hl(c.out, 'text')}${c.after}</li></ol></div>`;
};
/** c: { file, js, py, out, lines: { js, py }, intro, after, extra, first } */
export const codeBox = (c, hl) => `<details class="coder"><summary><span><b>Open the code part</b><small>About 10 minutes. Not a coder? Skip it, you miss nothing for the next lesson.</small></span></summary><div class="coder-in">${c.intro}
<div class="lang-tabs" role="group" aria-label="Language"><button type="button" data-l="js" aria-pressed="true">JavaScript</button><button type="button" data-l="py" aria-pressed="false">Python</button></div>
${ol('js', c, hl)}${ol('py', c, hl)}
<h3 class="stuck-h">Stuck? The usual reasons</h3><div class="stuck">
<details><summary>"node" or "python" is not recognized</summary><p>Close the terminal and open a new one. It only notices new programs when it starts. Still nothing? Run the installer again, and for Python tick "Add python.exe to PATH".</p></details>
<details><summary>Cannot find module, or can't open file</summary><p>The terminal is in a different folder than your file. Type <code>dir</code> on Windows or <code>ls</code> on a Mac. You should see your file's name. If not, use <code>cd</code> to go to the right folder.</p></details>
</div><div class="extra"><h3>Try this next</h3><p>${c.extra}</p></div></div></details>`;
export { esc };

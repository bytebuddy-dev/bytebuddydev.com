// Reads the labels inside an image file that say whether AI made it.
// Pure code (no DOM), so it runs in the browser and in Node tests.
// It reads metadata only: C2PA Content Credentials, IPTC/XMP digital source type,
// EXIF, and PNG text chunks. It does NOT verify C2PA signatures.

export const CHECKED = 'December 19, 2026';

// ---------- small helpers ----------
const td = new TextDecoder('utf-8');
const latin = new TextDecoder('latin1');
const u8 = (b) => (b instanceof Uint8Array ? b : new Uint8Array(b));
const str = (b, s, e) => td.decode(b.subarray(s, e));
const ascii = (b, s, n) => latin.decode(b.subarray(s, s + n));
const be32 = (b, o) => ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];
const be16 = (b, o) => (b[o] << 8) | b[o + 1];
const le32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const le24 = (b, o) => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16);
const indexOf = (b, needle, from = 0) => {
  const n = typeof needle === 'string' ? new TextEncoder().encode(needle) : needle;
  outer: for (let i = from; i <= b.length - n.length; i++) {
    for (let j = 0; j < n.length; j++) if (b[i + j] !== n[j]) continue outer;
    return i;
  }
  return -1;
};
const clean = (s) => String(s ?? '').replace(/\0+$/g, '').trim();

async function inflate(bytes, format = 'deflate') {
  if (typeof DecompressionStream === 'undefined') return null;
  try {
    const ds = new DecompressionStream(format);
    const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
    return new Uint8Array(await out.arrayBuffer());
  } catch {
    return null;
  }
}

// ---------- IPTC digital source types ----------
const DST = 'http://cv.iptc.org/newscodes/digitalsourcetype/';
export const SOURCE_TYPES = {
  trainedAlgorithmicMedia: { ai: 'full', label: 'Made by generative AI' },
  compositeWithTrainedAlgorithmicMedia: { ai: 'part', label: 'Edited with generative AI (part of the image is AI)' },
  algorithmicMedia: { ai: 'touch', label: 'Made by an algorithm, not by generative AI' },
  compositeSynthetic: { ai: 'part', label: 'Composite that includes generative AI parts' },
  algorithmicallyEnhanced: { ai: 'touch', label: 'Enhanced by an algorithm' },
  digitalCapture: { ai: 'none', label: 'Captured by a camera' },
  computationalCapture: { ai: 'none', label: 'Captured by a camera with computational processing' },
  negativeFilm: { ai: 'none', label: 'Scanned from a film negative' },
  positiveFilm: { ai: 'none', label: 'Scanned from film' },
  print: { ai: 'none', label: 'Scanned from a print' },
  minorHumanEdits: { ai: 'none', label: 'Captured, with minor human edits' },
  compositeCapture: { ai: 'none', label: 'Composite of captured images' },
  composite: { ai: 'none', label: 'Composite' },
  digitalArt: { ai: 'none', label: 'Digital art made by a person' },
  dataDrivenMedia: { ai: 'none', label: 'Made from data' },
  virtualRecording: { ai: 'none', label: 'Recording of a virtual scene (may include AI)' },
  screenCapture: { ai: 'none', label: 'Screenshot' },
};
export const sourceType = (v) => {
  if (!v) return null;
  const s = String(v).trim();
  const key = s.startsWith(DST) ? s.slice(DST.length) : s.replace(/^.*[/#]/, '');
  return SOURCE_TYPES[key] ? { key, uri: s, ...SOURCE_TYPES[key] } : { key, uri: s, ai: 'unknown', label: key };
};

// Names of AI generators that show up in Software / CreatorTool / claim generator fields.
const AI_TOOLS = [
  [/dall[·\-\s]?e/i, 'DALL·E (OpenAI)'],
  [/gpt[-\s]?image|gpt-4o|chatgpt|openai/i, 'OpenAI (ChatGPT images)'],
  [/firefly/i, 'Adobe Firefly'],
  [/midjourney/i, 'Midjourney'],
  [/stable[\s-]?diffusion|sdxl|automatic1111|\bforge\b/i, 'Stable Diffusion'],
  [/comfyui/i, 'ComfyUI'],
  [/invokeai/i, 'InvokeAI'],
  [/fooocus/i, 'Fooocus'],
  [/novelai/i, 'NovelAI'],
  [/imagen|gemini|nano[\s-]?banana|google ai|synthid/i, 'Google AI (Gemini / Imagen)'],
  [/bing image creator|image creator from microsoft|microsoft designer|copilot|azure openai/i, 'Microsoft (Designer / Copilot)'],
  [/meta ai|imagine with meta|emu\b/i, 'Meta AI'],
  [/leonardo/i, 'Leonardo.ai'],
  [/ideogram/i, 'Ideogram'],
  [/\bflux\b|black forest labs/i, 'FLUX (Black Forest Labs)'],
  [/grok|aurora|xai\b/i, 'xAI Grok'],
  [/runway/i, 'Runway'],
  [/krea/i, 'Krea'],
  [/recraft/i, 'Recraft'],
  [/playground\s?(ai|v\d)/i, 'Playground'],
  [/kandinsky/i, 'Kandinsky'],
  [/dreamstudio|stability ai/i, 'Stability AI'],
  [/canva.*(magic|dream|ai)/i, 'Canva AI'],
];
export const aiToolName = (s) => {
  if (!s) return null;
  for (const [re, name] of AI_TOOLS) if (re.test(s)) return name;
  return null;
};

// ---------- CBOR (RFC 8949), enough for C2PA ----------
function cbor(b, start = 0) {
  let p = start;
  const len = (ai) => {
    if (ai < 24) return ai;
    if (ai === 24) return b[p++];
    if (ai === 25) { const v = be16(b, p); p += 2; return v; }
    if (ai === 26) { const v = be32(b, p); p += 4; return v; }
    if (ai === 27) { const v = be32(b, p) * 2 ** 32 + be32(b, p + 4); p += 8; return v; }
    if (ai === 31) return -1;
    throw new Error('bad cbor');
  };
  const half = (h) => {
    const e = (h >> 10) & 31, f = h & 1023, s = h & 0x8000 ? -1 : 1;
    return e === 0 ? s * 2 ** -14 * (f / 1024) : e === 31 ? (f ? NaN : s * Infinity) : s * 2 ** (e - 15) * (1 + f / 1024);
  };
  const item = (depth = 0) => {
    if (depth > 64 || p >= b.length) throw new Error('bad cbor');
    const ib = b[p++], mt = ib >> 5, ai = ib & 31;
    if (mt === 7) {
      if (ai === 20) return false;
      if (ai === 21) return true;
      if (ai === 22 || ai === 23) return null;
      if (ai === 25) { const v = half(be16(b, p)); p += 2; return v; }
      if (ai === 26) { const v = new DataView(b.buffer, b.byteOffset + p, 4).getFloat32(0); p += 4; return v; }
      if (ai === 27) { const v = new DataView(b.buffer, b.byteOffset + p, 8).getFloat64(0); p += 8; return v; }
      if (ai < 24) return ai;
      if (ai === 24) return b[p++];
      throw new Error('bad cbor');
    }
    const n = len(ai);
    if (mt === 0) return n;
    if (mt === 1) return -1 - n;
    if (mt === 2 || mt === 3) {
      let bytes;
      if (n === -1) {
        const parts = [];
        while (b[p] !== 0xff) parts.push(item(depth + 1));
        p++;
        if (mt === 3) return parts.join('');
        bytes = new Uint8Array(parts.reduce((a, x) => a + x.length, 0));
        let o = 0;
        for (const x of parts) (bytes.set(x, o), (o += x.length));
        return bytes;
      }
      if (p + n > b.length) throw new Error('bad cbor');
      bytes = b.subarray(p, p + n);
      p += n;
      return mt === 3 ? td.decode(bytes) : bytes;
    }
    if (mt === 4) {
      const a = [];
      if (n === -1) { while (b[p] !== 0xff) a.push(item(depth + 1)); p++; }
      else for (let i = 0; i < n; i++) a.push(item(depth + 1));
      return a;
    }
    if (mt === 5) {
      const m = {};
      const one = () => { const k = item(depth + 1); m[typeof k === 'object' ? JSON.stringify(k) : k] = item(depth + 1); };
      if (n === -1) { while (b[p] !== 0xff) one(); p++; }
      else for (let i = 0; i < n; i++) one();
      return m;
    }
    if (mt === 6) return item(depth + 1); // tag: keep the value
    throw new Error('bad cbor');
  };
  return item();
}
export const decodeCbor = (b) => cbor(u8(b));

// ---------- JUMBF boxes (ISO 19566-5), used by C2PA ----------
function boxes(b, s = 0, e = b.length) {
  const out = [];
  let p = s;
  while (p + 8 <= e) {
    let size = be32(b, p);
    const type = ascii(b, p + 4, 4);
    let head = 8;
    if (size === 1) { size = be32(b, p + 8) * 2 ** 32 + be32(b, p + 12); head = 16; }
    else if (size === 0) size = e - p;
    if (size < head || p + size > e) break;
    out.push({ type, start: p + head, end: p + size });
    p += size;
  }
  return out;
}
// A 'jumb' superbox: its 'jumd' description (label) and its content boxes.
function jumb(b, box) {
  const kids = boxes(b, box.start, box.end);
  const d = kids[0];
  if (!d || d.type !== 'jumd') return null;
  const toggles = b[d.start + 16];
  let label = '';
  if (toggles & 2) {
    const z = b.indexOf(0, d.start + 17);
    label = str(b, d.start + 17, z < 0 || z > d.end ? d.end : z);
  }
  const typeHex = [...b.subarray(d.start, d.start + 4)].map((x) => String.fromCharCode(x)).join('');
  return { label, type4: typeHex, kids: kids.slice(1) };
}
function readJumbTree(b, box, depth = 0) {
  const j = jumb(b, box);
  if (!j || depth > 8) return null;
  const node = { label: j.label, type4: j.type4, children: [], content: null };
  for (const k of j.kids) {
    if (k.type === 'jumb') {
      const c = readJumbTree(b, k, depth + 1);
      if (c) node.children.push(c);
    } else if (k.type === 'cbor') {
      try { node.content = { kind: 'cbor', value: cbor(b.subarray(k.start, k.end)) }; } catch { node.content = { kind: 'cbor', value: null }; }
    } else if (k.type === 'json') {
      try { node.content = { kind: 'json', value: JSON.parse(str(b, k.start, k.end)) }; } catch { node.content = { kind: 'json', value: null }; }
    } else if (k.type === 'xml ') {
      node.content = { kind: 'xml', value: str(b, k.start, k.end) };
    } else if (!node.content) {
      node.content = { kind: k.type, size: k.end - k.start };
    }
  }
  return node;
}

// ---------- X.509 (just the names we want to show) ----------
function der(b, p) {
  const tag = b[p];
  let len = b[p + 1], h = 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + b[p + 2 + i];
    h = 2 + n;
  }
  return { tag, start: p + h, end: p + h + len };
}
function derKids(b, node) {
  const out = [];
  for (let p = node.start; p < node.end; ) {
    const k = der(b, p);
    if (k.end > node.end || k.end <= p) break;
    out.push(k);
    p = k.end;
  }
  return out;
}
const OID_NAMES = { '2.5.4.3': 'CN', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.6': 'C' };
function oid(b, n) {
  const v = b.subarray(n.start, n.end);
  const parts = [Math.floor(v[0] / 40), v[0] % 40];
  let x = 0;
  for (let i = 1; i < v.length; i++) {
    x = x * 128 + (v[i] & 0x7f);
    if (!(v[i] & 0x80)) (parts.push(x), (x = 0));
  }
  return parts.join('.');
}
function x509Names(cert) {
  try {
    const b = u8(cert);
    const tbs = derKids(b, derKids(b, der(b, 0))[0]);
    let i = tbs[0].tag === 0xa0 ? 1 : 0; // skip [0] version
    const issuer = tbs[i + 2], subject = tbs[i + 4];
    const name = (n) => {
      const o = {};
      for (const set of derKids(b, n)) for (const atv of derKids(b, set)) {
        const [t, v] = derKids(b, atv);
        const k = OID_NAMES[oid(b, t)];
        if (k) o[k] = str(b, v.start, v.end);
      }
      return o;
    };
    return { subject: name(subject), issuer: name(issuer) };
  } catch {
    return null;
  }
}

// ---------- C2PA manifest store -> summary ----------
const flat = (n, out = []) => (out.push(n), n.children.forEach((c) => flat(c, out)), out);
const toolName = (x) => {
  if (!x) return '';
  if (typeof x === 'string') return x;
  if (Array.isArray(x)) return x.map(toolName).filter(Boolean).join(', ');
  if (typeof x === 'object') return x.version && !String(x.name || '').includes(x.version) ? [x.name, x.version].filter(Boolean).join(' ') : String(x.name || '');
  return String(x);
};
export function readC2pa(store) {
  const b = u8(store);
  const top = boxes(b).find((x) => x.type === 'jumb');
  if (!top) return null;
  const tree = readJumbTree(b, top);
  if (!tree || tree.label !== 'c2pa') return null;
  const manifests = tree.children.map((m) => {
    const all = flat(m);
    const claim = all.find((n) => /^c2pa\.claim(\.v\d+)?$/.test(n.label))?.content?.value || {};
    const assertionStore = m.children.find((n) => n.label === 'c2pa.assertions');
    const assertions = (assertionStore?.children || []).map((a) => ({ label: a.label, value: a.content?.value ?? null }));
    const actions = assertions
      .filter((a) => /^c2pa\.actions(\.v\d+)?(__\d+)?$/.test(a.label))
      .flatMap((a) => (a.value && Array.isArray(a.value.actions) ? a.value.actions : []))
      .map((x) => ({
        action: x.action,
        sourceType: sourceType(x.digitalSourceType || x.parameters?.digitalSourceType),
        agent: toolName(x.softwareAgent),
        when: x.when || '',
        description: x.description || x.parameters?.description || '',
      }));
    const ingredients = assertions.filter((a) => /^c2pa\.ingredient/.test(a.label)).map((a) => ({
      title: a.value?.['dc:title'] || a.value?.title || '',
      relationship: a.value?.relationship || '',
    }));
    const training = assertions.find((a) => /c2pa\.training-mining|cawg\.training-mining/.test(a.label))?.value || null;
    const creative = assertions.find((a) => /schema-org\.CreativeWork/.test(a.label))?.value || null;
    let signer = null, signedAt = '';
    const sig = all.find((n) => n.label === 'c2pa.signature')?.content?.value;
    if (Array.isArray(sig)) {
      let headers = {};
      try { headers = { ...(sig[0] && sig[0].length ? cbor(sig[0]) : {}), ...(sig[1] || {}) }; } catch { headers = sig[1] || {}; }
      const chain = headers['33'] ?? headers.x5chain;
      const leaf = Array.isArray(chain) ? chain[0] : chain;
      if (leaf instanceof Uint8Array) signer = x509Names(leaf);
      const tst = headers.sigTst || headers.sigTst2;
      if (tst) signedAt = 'has timestamp';
    }
    return {
      label: m.label,
      generator: toolName(claim.claim_generator_info) || toolName(claim.claim_generator) || '',
      title: claim['dc:title'] || '',
      format: claim['dc:format'] || '',
      actions,
      ingredients,
      training,
      creative,
      signer,
      signedAt,
      assertionLabels: assertions.map((a) => a.label),
    };
  });
  if (!manifests.length) return null;
  // The active manifest is the last one in the store.
  return { manifests, active: manifests[manifests.length - 1] };
}

// ---------- EXIF (TIFF) ----------
const EXIF_TAGS = {
  0x010e: 'ImageDescription', 0x010f: 'Make', 0x0110: 'Model', 0x0131: 'Software', 0x0132: 'DateTime',
  0x013b: 'Artist', 0x8298: 'Copyright', 0x9003: 'DateTimeOriginal', 0x9286: 'UserComment', 0xa430: 'CameraOwnerName',
  0xa433: 'LensMake', 0xa434: 'LensModel', 0x9c9b: 'XPTitle', 0x9c9c: 'XPComment', 0x9c9d: 'XPAuthor', 0x9c9e: 'XPKeywords',
  0x9c9f: 'XPSubject', 0x8827: 'ISO', 0x829a: 'ExposureTime', 0x829d: 'FNumber', 0x920a: 'FocalLength', 0xa002: 'PixelXDimension', 0xa003: 'PixelYDimension',
};
export function readExif(tiff) {
  const b = u8(tiff);
  const out = {};
  if (b.length < 8) return out;
  const le = b[0] === 0x49;
  const r16 = (o) => (le ? b[o] | (b[o + 1] << 8) : be16(b, o));
  const r32 = (o) => (le ? le32(b, o) : be32(b, o));
  const seen = new Set();
  const ifd = (off, depth) => {
    if (!off || off + 2 > b.length || seen.has(off) || depth > 3) return;
    seen.add(off);
    const n = r16(off);
    for (let i = 0; i < n && i < 512; i++) {
      const e = off + 2 + i * 12;
      if (e + 12 > b.length) break;
      const tag = r16(e), type = r16(e + 2), count = r32(e + 4);
      if (tag === 0x8769 || tag === 0x8825) { if (tag === 0x8769) ifd(r32(e + 8), depth + 1); continue; }
      const name = EXIF_TAGS[tag];
      if (!name) continue;
      const size = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 }[type] || 1;
      const total = size * count;
      const vo = total <= 4 ? e + 8 : r32(e + 8);
      if (vo + total > b.length || total > 65536) continue;
      let v;
      if (type === 2) v = clean(str(b, vo, vo + total));
      else if (type === 7 && tag === 0x9286) {
        const head = ascii(b, vo, 8);
        const body = b.subarray(vo + 8, vo + total);
        v = clean(head.startsWith('UNICODE') ? new TextDecoder(le ? 'utf-16le' : 'utf-16be').decode(body) : td.decode(body));
      } else if (type === 1 && tag >= 0x9c9b && tag <= 0x9c9f) v = clean(new TextDecoder('utf-16le').decode(b.subarray(vo, vo + total)));
      else if (type === 3) v = r16(vo);
      else if (type === 4) v = r32(vo);
      else if (type === 5 || type === 10) { const d = r32(vo + 4); v = d ? +(r32(vo) / d).toFixed(4) : 0; }
      else continue;
      if (v !== '' && v != null) out[name] = v;
    }
    if (depth === 0) ifd(r32(off + 2 + n * 12), depth + 1); // IFD1 (thumbnail) is harmless
  };
  ifd(r32(4), 0);
  return out;
}

// ---------- XMP ----------
function xmpValues(xmp, name) {
  const vals = [];
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const m of xmp.matchAll(new RegExp(`${esc}\\s*=\\s*"([^"]*)"`, 'g'))) vals.push(m[1]);
  for (const m of xmp.matchAll(new RegExp(`<${esc}(?:\\s[^>]*)?>([\\s\\S]*?)</${esc}>`, 'g'))) {
    const inner = m[1];
    const lis = [...inner.matchAll(/<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/g)].map((x) => x[1]);
    if (lis.length) vals.push(...lis);
    else {
      const res = inner.match(/rdf:resource\s*=\s*"([^"]*)"/);
      vals.push(res ? res[1] : inner);
    }
  }
  for (const m of xmp.matchAll(new RegExp(`<${esc}\\s[^>]*rdf:resource\\s*=\\s*"([^"]*)"[^>]*/>`, 'g'))) vals.push(m[1]);
  const unxml = (s) => s.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, '&').trim();
  return [...new Set(vals.map(unxml).filter(Boolean))];
}
const XMP_FIELDS = [
  ['DigitalSourceType', 'Iptc4xmpExt:DigitalSourceType'],
  ['DigitalSourceType', 'Iptc4xmpCore:DigitalSourceType'],
  ['CreatorTool', 'xmp:CreatorTool'],
  ['Credit', 'photoshop:Credit'],
  ['Creator', 'dc:creator'],
  ['Description', 'dc:description'],
  ['Title', 'dc:title'],
  ['Rights', 'dc:rights'],
  ['Software agent', 'stEvt:softwareAgent'],
  ['Make', 'tiff:Make'],
  ['Model', 'tiff:Model'],
  ['Software', 'tiff:Software'],
  ['C2PA provenance', 'dcterms:provenance'],
  ['Credit line', 'Iptc4xmpCore:CreditLine'],
  ['AI system used', 'Iptc4xmpExt:AISystemUsed'],
  ['AI system version', 'Iptc4xmpExt:AISystemVersionUsed'],
  ['AI prompt', 'Iptc4xmpExt:AIPromptInformation'],
  ['AI prompt writer', 'Iptc4xmpExt:AIPromptWriterName'],
];
export function readXmp(xmp) {
  const out = {};
  for (const [k, name] of XMP_FIELDS) {
    const v = xmpValues(xmp, name);
    if (v.length) out[k] = [...new Set([...(out[k] || []), ...v])];
  }
  return out;
}

// ---------- containers ----------
function readJpeg(b, r) {
  const app11 = new Map(); // box instance -> [{seq, data}]
  let p = 2;
  while (p + 4 <= b.length) {
    if (b[p] !== 0xff) { p++; continue; }
    const m = b[p + 1];
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { p += 2; continue; }
    if (m === 0xd9 || m === 0xda) break;
    const len = be16(b, p + 2);
    const s = p + 4, e = p + 2 + len;
    if (e > b.length) break;
    if (m === 0xe1 && ascii(b, s, 6) === 'Exif\0\0') r.exif = { ...r.exif, ...readExif(b.subarray(s + 6, e)) };
    else if (m === 0xe1 && ascii(b, s, 29) === 'http://ns.adobe.com/xap/1.0/\0') r.xmp.push(str(b, s + 29, e));
    else if (m === 0xe1 && ascii(b, s, 35) === 'http://ns.adobe.com/xmp/extension/\0') r.xmp.push(str(b, s + 75, e));
    else if (m === 0xeb && ascii(b, s, 2) === 'JP') {
      // CI(2) En(2) Z(4) then the JUMBF box (LBox, TBox repeated in every segment after the first)
      const en = be16(b, s + 2), z = be32(b, s + 4);
      const data = b.subarray(s + 8, e);
      if (!app11.has(en)) app11.set(en, []);
      app11.get(en).push({ z, data });
    } else if (m === 0xfe) r.text.Comment = clean(str(b, s, e));
    else if ((m >= 0xc0 && m <= 0xc3) || (m >= 0xc5 && m <= 0xc7) || (m >= 0xc9 && m <= 0xcb) || (m >= 0xcd && m <= 0xcf)) {
      r.height = be16(b, s + 1);
      r.width = be16(b, s + 3);
    }
    p = e;
  }
  for (const parts of app11.values()) {
    parts.sort((a, c) => a.z - c.z);
    const chunks = parts.map((x, i) => (i === 0 ? x.data : x.data.subarray(8)));
    const all = new Uint8Array(chunks.reduce((a, x) => a + x.length, 0));
    let o = 0;
    for (const c of chunks) (all.set(c, o), (o += c.length));
    const c = readC2pa(all);
    if (c) r.c2pa = c;
  }
}

async function readPng(b, r) {
  let p = 8;
  while (p + 12 <= b.length) {
    const len = be32(b, p), type = ascii(b, p + 4, 4), s = p + 8, e = s + len;
    if (e > b.length) break;
    if (type === 'IHDR') { r.width = be32(b, s); r.height = be32(b, s + 4); }
    else if (type === 'tEXt') {
      const z = b.indexOf(0, s);
      if (z > s && z < e) r.text[latin.decode(b.subarray(s, z))] = latin.decode(b.subarray(z + 1, e));
    } else if (type === 'zTXt') {
      const z = b.indexOf(0, s);
      if (z > s && z < e) {
        const v = await inflate(b.subarray(z + 2, e));
        if (v) r.text[latin.decode(b.subarray(s, z))] = latin.decode(v);
      }
    } else if (type === 'iTXt') {
      const z = b.indexOf(0, s);
      if (z > s && z < e) {
        const key = latin.decode(b.subarray(s, z));
        const comp = b[z + 1];
        const z2 = b.indexOf(0, z + 3), z3 = b.indexOf(0, z2 + 1);
        if (z2 > 0 && z3 > 0 && z3 < e) {
          let body = b.subarray(z3 + 1, e);
          if (comp) body = (await inflate(body)) || new Uint8Array();
          const v = td.decode(body);
          if (key === 'XML:com.adobe.xmp') r.xmp.push(v);
          else r.text[key] = v;
        }
      }
    } else if (type === 'eXIf') r.exif = { ...r.exif, ...readExif(b.subarray(s, e)) };
    else if (type === 'caBX') { const c = readC2pa(b.subarray(s, e)); if (c) r.c2pa = c; }
    else if (type === 'IEND') break;
    p = e + 4;
  }
}

function readWebp(b, r) {
  let p = 12;
  while (p + 8 <= b.length) {
    const type = ascii(b, p, 4), len = le32(b, p + 4), s = p + 8, e = s + len;
    if (e > b.length) break;
    if (type === 'VP8X') { r.width = le24(b, s + 4) + 1; r.height = le24(b, s + 7) + 1; }
    else if (type === 'VP8 ' && !r.width) { r.width = (b[s + 6] | (b[s + 7] << 8)) & 0x3fff; r.height = (b[s + 8] | (b[s + 9] << 8)) & 0x3fff; }
    else if (type === 'VP8L' && !r.width) { const v = le32(b, s + 1); r.width = (v & 0x3fff) + 1; r.height = ((v >> 14) & 0x3fff) + 1; }
    else if (type === 'EXIF') { const o = ascii(b, s, 6) === 'Exif\0\0' ? 6 : 0; r.exif = { ...r.exif, ...readExif(b.subarray(s + o, e)) }; }
    else if (type === 'XMP ') r.xmp.push(str(b, s, e));
    else if (type === 'C2PA') { const c = readC2pa(b.subarray(s, e)); if (c) r.c2pa = c; }
    p = e + (len & 1);
  }
}

// C2PA in ISO BMFF (HEIC, AVIF, MP4): a top-level 'uuid' box with this UUID.
const C2PA_UUID = 'd8fec3d61b0e483c92975828877ec481';
function readBmff(b, r) {
  const ispe = indexOf(b, 'ispe');
  if (ispe > 0 && ispe + 16 <= b.length) { r.width = be32(b, ispe + 8); r.height = be32(b, ispe + 12); }
  for (const box of boxes(b)) {
    if (box.type !== 'uuid') continue;
    const uuid = [...b.subarray(box.start, box.start + 16)].map((x) => x.toString(16).padStart(2, '0')).join('');
    if (uuid !== C2PA_UUID) continue;
    // purpose string, then (for 'manifest') an 8-byte merkle offset, then the JUMBF store
    const z = b.indexOf(0, box.start + 20);
    const purpose = str(b, box.start + 20, z);
    if (purpose !== 'manifest') continue;
    const c = readC2pa(b.subarray(z + 1 + 8, box.end));
    if (c) r.c2pa = c;
  }
}

function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8) return 'JPEG';
  if (b[0] === 0x89 && ascii(b, 1, 3) === 'PNG') return 'PNG';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'WebP';
  if (ascii(b, 4, 4) === 'ftyp') {
    const brand = ascii(b, 8, 4);
    if (/avi[fs]/.test(brand)) return 'AVIF';
    if (/hei[cx]|mif1|msf1|heim|heis|hevc/.test(brand)) return 'HEIC';
    return 'ISO BMFF';
  }
  if (ascii(b, 0, 3) === 'GIF') return 'GIF';
  if ((b[0] === 0x49 && b[1] === 0x49) || (b[0] === 0x4d && b[1] === 0x4d)) return 'TIFF';
  return null;
}

// ---------- PNG text from AI tools ----------
function textSignals(text) {
  const out = [];
  const keys = Object.keys(text);
  const val = (k) => text[k] || '';
  if (val('parameters')) {
    const v = val('parameters');
    const model = v.match(/\bModel:\s*([^,\n]+)/)?.[1];
    const isSd = /Steps:\s*\d+/.test(v) && /(Sampler|CFG scale|Seed):/.test(v);
    if (isSd || /Negative prompt:/.test(v)) {
      out.push({ strength: 'strong', ai: 'full', title: 'Stable Diffusion settings found', detail: `The file has a "parameters" text block with a prompt and generation settings (steps, sampler, seed)${model ? `, model ${model}` : ''}. AUTOMATIC1111, Forge and similar apps write this.`, where: 'PNG text: parameters', prompt: v.split(/\nNegative prompt:|\nSteps:/)[0].trim() });
    } else if (/fooocus/i.test(v)) out.push({ strength: 'strong', ai: 'full', title: 'Fooocus settings found', detail: 'The "parameters" text block was written by Fooocus, a Stable Diffusion app.', where: 'PNG text: parameters' });
  }
  if (val('workflow') || (val('prompt') && /class_type/.test(val('prompt')))) {
    out.push({ strength: 'strong', ai: 'full', title: 'ComfyUI workflow found', detail: 'The file has the ComfyUI node graph ("prompt" / "workflow" text blocks) that generated it.', where: 'PNG text: prompt, workflow' });
  }
  if (val('invokeai_metadata') || val('sd-metadata') || val('invokeai_graph')) out.push({ strength: 'strong', ai: 'full', title: 'InvokeAI settings found', detail: 'The file has InvokeAI generation settings.', where: 'PNG text: invokeai_metadata' });
  if (val('Dream')) out.push({ strength: 'strong', ai: 'full', title: 'Stable Diffusion (Dream) settings found', detail: 'An older Stable Diffusion "Dream" settings block.', where: 'PNG text: Dream' });
  if (/novelai/i.test(val('Software')) || (/novelai/i.test(val('Source')))) out.push({ strength: 'strong', ai: 'full', title: 'NovelAI image', detail: 'The text blocks name NovelAI as the software.', where: 'PNG text: Software / Source' });
  for (const k of keys) {
    if (['parameters', 'workflow', 'prompt', 'Software', 'Source'].includes(k)) continue;
    const name = aiToolName(`${k} ${val(k).slice(0, 300)}`);
    if (name && /^(Comment|Description|Title|Author|Generator|Source|Software|AI|aigc)/i.test(k)) {
      out.push({ strength: 'medium', ai: 'full', title: `${name} named in the file`, detail: `The "${k}" text block mentions ${name}.`, where: `PNG text: ${k}` });
    }
  }
  return out;
}

// ---------- main ----------
/**
 * Read an image file. bytes: Uint8Array | ArrayBuffer.
 * Returns { format, width, height, exif, xmp, xmpRaw, text, c2pa, signals, verdict }.
 */
export async function scanImage(bytes) {
  const b = u8(bytes);
  const r = { format: sniff(b), width: 0, height: 0, exif: {}, xmp: [], text: {}, c2pa: null };
  try {
    if (r.format === 'JPEG') readJpeg(b, r);
    else if (r.format === 'PNG') await readPng(b, r);
    else if (r.format === 'WebP') readWebp(b, r);
    else if (r.format === 'AVIF' || r.format === 'HEIC' || r.format === 'ISO BMFF') readBmff(b, r);
    else if (r.format === 'TIFF') r.exif = readExif(b);
  } catch (e) {
    r.error = String(e.message || e);
  }
  // XMP can sit anywhere (HEIC, AVIF, GIF, TIFF): fall back to a plain search.
  if (!r.xmp.length) {
    const s = indexOf(b, '<x:xmpmeta');
    if (s >= 0) {
      const e = indexOf(b, '</x:xmpmeta>', s);
      if (e > s) r.xmp.push(str(b, s, e + 12));
    }
  }
  const xmpRaw = r.xmp.join('\n');
  const xmp = xmpRaw ? readXmp(xmpRaw) : {};
  const out = { format: r.format, width: r.width, height: r.height, exif: r.exif, xmp, xmpRaw, text: r.text, c2pa: r.c2pa, error: r.error };
  out.signals = signals(out);
  out.verdict = verdict(out);
  return out;
}

export function signals(r) {
  const s = [];
  // 1. C2PA Content Credentials
  if (r.c2pa) {
    const a = r.c2pa.active;
    const signer = a.signer?.subject?.O || a.signer?.subject?.CN || '';
    const aiActs = a.actions.filter((x) => x.sourceType && x.sourceType.ai !== 'none' && x.sourceType.ai !== 'unknown');
    const camActs = a.actions.filter((x) => x.sourceType && x.sourceType.ai === 'none');
    const ingAi = r.c2pa.manifests.slice(0, -1).some((m) => m.actions.some((x) => x.sourceType && ['full', 'part'].includes(x.sourceType.ai)));
    const by = [a.generator && `made with ${a.generator}`, signer && `signed by ${signer}`].filter(Boolean).join(', ');
    for (const x of aiActs) {
      s.push({
        strength: x.sourceType.ai === 'touch' ? 'medium' : 'strong',
        ai: x.sourceType.ai,
        title: `Content Credentials: ${x.sourceType.label}`,
        detail: `The file's Content Credentials say “${x.sourceType.label}”${x.agent ? `, using ${x.agent}` : ''}.${by ? ` It was ${by}.` : ''}`,
        where: 'C2PA manifest',
      });
    }
    if (!aiActs.length && ingAi) s.push({ strength: 'strong', ai: 'part', title: 'Content Credentials: an earlier version was made with AI', detail: 'The newest manifest has no AI action, but an ingredient (an earlier version of this image) was recorded as AI-generated.', where: 'C2PA manifest (ingredient)' });
    if (!aiActs.length && !ingAi) {
      const gName = aiToolName(`${a.generator} ${a.actions.map((x) => x.agent).join(' ')} ${signer}`);
      if (gName) s.push({ strength: 'strong', ai: 'full', title: `Content Credentials from ${gName}`, detail: `The C2PA manifest was made by an AI tool (${by || gName}) but does not state the source type.`, where: 'C2PA manifest' });
      else if (camActs.length) s.push({ strength: 'info', ai: 'none', title: `Content Credentials: ${camActs[0].sourceType.label}`, detail: `The C2PA manifest says this image was ${camActs[0].sourceType.label.toLowerCase()}${by ? ` (${by})` : ''}.`, where: 'C2PA manifest' });
      else s.push({ strength: 'info', ai: 'none', title: 'Content Credentials found, no AI recorded', detail: `The C2PA manifest${by ? ` (${by})` : ''} ${a.actions.length ? 'lists edits, and none of them is marked as AI' : 'records no AI step'}.`, where: 'C2PA manifest' });
    }
  }
  // 2. IPTC digital source type in XMP
  for (const v of r.xmp.DigitalSourceType || []) {
    const t = sourceType(v);
    if (!t) continue;
    if (t.ai === 'full' || t.ai === 'part') s.push({ strength: 'strong', ai: t.ai, title: `IPTC label: ${t.label}`, detail: `The XMP metadata has Iptc4xmpExt:DigitalSourceType = "${t.key}", the industry tag for ${t.ai === 'full' ? 'AI-generated' : 'partly AI-generated'} images.`, where: 'XMP (IPTC)' });
    else if (t.ai === 'touch') s.push({ strength: 'medium', ai: 'touch', title: `IPTC label: ${t.label}`, detail: `DigitalSourceType = "${t.key}".`, where: 'XMP (IPTC)' });
    else s.push({ strength: 'info', ai: 'none', title: `IPTC label: ${t.label}`, detail: `DigitalSourceType = "${t.key}".`, where: 'XMP (IPTC)' });
  }
  for (const v of r.xmp['AI system used'] || []) s.push({ strength: 'strong', ai: 'full', title: `IPTC: AI system used: ${v}`, detail: `The XMP field Iptc4xmpExt:AISystemUsed names ${v}.`, where: 'XMP (IPTC)' });
  // 3. AI tool names in EXIF / XMP software fields
  const fields = [
    ['EXIF Software', r.exif.Software],
    ['EXIF Artist', r.exif.Artist],
    ['EXIF ImageDescription', r.exif.ImageDescription],
    ['EXIF UserComment', r.exif.UserComment],
    ['EXIF Make', r.exif.Make],
    ['XMP CreatorTool', (r.xmp.CreatorTool || []).join(', ')],
    ['XMP Credit', (r.xmp.Credit || []).join(', ')],
    ['XMP Creator', (r.xmp.Creator || []).join(', ')],
    ['XMP Software agent', (r.xmp['Software agent'] || []).join(', ')],
    ['JPEG comment', r.text.Comment],
  ];
  const named = new Set(s.map((x) => x.title));
  for (const [where, v] of fields) {
    const name = aiToolName(v);
    if (!name) continue;
    const title = `${name} named in the file`;
    if (named.has(title)) continue;
    named.add(title);
    s.push({ strength: 'medium', ai: 'full', title, detail: `${where} = "${String(v).slice(0, 160)}".`, where });
  }
  // 4. PNG text blocks (AUTOMATIC1111 puts the same block in EXIF UserComment for JPEG/WebP)
  s.push(...textSignals(r.text));
  if (!r.text.parameters && r.exif.UserComment) s.push(...textSignals({ parameters: r.exif.UserComment }).map((x) => ({ ...x, where: 'EXIF UserComment' })));
  // Midjourney puts the prompt and a Job ID in the description
  const desc = [...(r.xmp.Description || []), r.exif.ImageDescription || ''].join(' ');
  if (/Job ID:\s*[0-9a-f-]{8,}/i.test(desc) && !named.has('Midjourney named in the file')) s.push({ strength: 'medium', ai: 'full', title: 'Midjourney job ID found', detail: 'The description has a prompt followed by a "Job ID", the way Midjourney writes it.', where: 'XMP / EXIF description' });
  // 5. camera info (weak, easy to fake, but worth showing)
  if (r.exif.Make || r.exif.Model) s.push({ strength: 'info', ai: 'none', title: `Camera info: ${[r.exif.Make, r.exif.Model].filter(Boolean).join(' ')}`, detail: `EXIF names a camera or phone${r.exif.DateTimeOriginal ? `, taken ${r.exif.DateTimeOriginal}` : ''}${r.exif.ExposureTime ? `, exposure ${r.exif.ExposureTime < 1 ? `1/${Math.round(1 / r.exif.ExposureTime)}` : r.exif.ExposureTime} s` : ''}. Camera info can be copied or edited, so it is a hint, not proof.`, where: 'EXIF' });
  return s;
}

export function verdict(r) {
  const s = r.signals;
  const has = (ai, strength) => s.some((x) => x.ai === ai && (!strength || x.strength === strength));
  const anyMeta = Object.keys(r.exif).length || r.xmpRaw || Object.keys(r.text).length || r.c2pa;
  if (has('full', 'strong')) return { level: 'ai', title: 'Labeled as AI-generated', text: 'This file carries a clear AI label. Labels can be added by anyone, but real photos rarely have them.' };
  if (has('part', 'strong')) return { level: 'part', title: 'Labeled as partly AI', text: 'The file says part of the image was made or changed with generative AI, for example with generative fill.' };
  if (has('full', 'medium')) return { level: 'likely', title: 'An AI tool is named in the file', text: 'An AI image tool is named in the metadata, but there is no formal AI label.' };
  if (has('touch')) return { level: 'touch', title: 'Made or enhanced by software', text: 'The file says software made or enhanced it (for example upscaling or a 3D render), but not generative AI.' };
  if (r.c2pa) return { level: 'cred', title: 'Content Credentials, no AI recorded', text: 'The file has Content Credentials and none of its recorded steps is marked as AI. We read the label but do not check its signature.' };
  if (anyMeta) return { level: 'none', title: 'No AI label found', text: 'We found metadata, but no AI label. That does not prove the image is real: many AI tools add no label, and labels are easy to remove.' };
  return { level: 'empty', title: 'No metadata at all', text: 'This file has no metadata, so it carries no AI label and no camera info. Screenshots, social media apps and messaging apps strip metadata, so this tells you nothing either way.' };
}

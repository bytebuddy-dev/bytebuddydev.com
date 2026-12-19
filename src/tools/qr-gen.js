// QR code generator: what goes inside each kind of code, and drawing it (bytebuddydev.com/tools/qr-code-generator/).
// Pure functions: tested with Node. Every code is static: the content is in the code itself, so it never expires
// and nothing tracks who scans it.
import QRCode from 'qrcode';

export const TYPES = {
  link: { label: 'Link', icon: '🔗' },
  text: { label: 'Text', icon: '📝' },
  wifi: { label: 'Wi-Fi', icon: '📶' },
  whatsapp: { label: 'WhatsApp', icon: '💬' },
  email: { label: 'Email', icon: '✉️' },
  phone: { label: 'Phone', icon: '📞' },
  sms: { label: 'SMS', icon: '📱' },
  contact: { label: 'Contact', icon: '👤' },
};

const digits = (s) => String(s || '').replace(/[^\d+]/g, '');
// Wi-Fi and MECARD-style fields: backslash-escape \ ; , : "
const wifiEsc = (s) => String(s || '').replace(/([\\;,:"])/g, '\\$1');
// vCard 3.0 text values: escape \ , ; and new lines
const vEsc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** Add https:// when someone types "example.com". */
export function normalizeUrl(u) {
  const s = String(u || '').trim();
  if (!s) return '';
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return s;
  return 'https://' + s;
}

/** The text that goes inside the QR code for each type. Returns '' when there's nothing to encode yet. */
export function payload(type, f = {}) {
  switch (type) {
    case 'link':
      return normalizeUrl(f.url);
    case 'text':
      return String(f.text || '');
    case 'wifi': {
      if (!f.ssid) return '';
      const auth = f.auth === 'nopass' ? 'nopass' : f.auth === 'WEP' ? 'WEP' : 'WPA';
      return `WIFI:T:${auth};S:${wifiEsc(f.ssid)};${auth === 'nopass' ? '' : `P:${wifiEsc(f.password)};`}${f.hidden ? 'H:true;' : ''};`;
    }
    case 'whatsapp': {
      // WhatsApp click-to-chat: full international number, digits only, no +, spaces or dashes
      const n = digits(f.phone).replace(/^\+/, '').replace(/^00/, '');
      if (!n) return '';
      return `https://wa.me/${n}${f.message ? `?text=${encodeURIComponent(f.message)}` : ''}`;
    }
    case 'email': {
      if (!f.to) return '';
      const q = [f.subject && `subject=${encodeURIComponent(f.subject)}`, f.body && `body=${encodeURIComponent(f.body)}`].filter(Boolean).join('&');
      return `mailto:${String(f.to).trim()}${q ? '?' + q : ''}`;
    }
    case 'phone':
      return f.phone ? `tel:${digits(f.phone)}` : '';
    case 'sms':
      return f.phone ? `SMSTO:${digits(f.phone)}:${f.message || ''}` : '';
    case 'contact': {
      const first = (f.first || '').trim();
      const last = (f.last || '').trim();
      if (!first && !last && !f.phone && !f.email) return '';
      const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(last)};${vEsc(first)};;;`, `FN:${vEsc([first, last].filter(Boolean).join(' ') || f.org || f.phone || f.email)}`];
      if (f.org) lines.push(`ORG:${vEsc(f.org)}`);
      if (f.title) lines.push(`TITLE:${vEsc(f.title)}`);
      if (f.phone) lines.push(`TEL;TYPE=CELL:${digits(f.phone)}`);
      if (f.email) lines.push(`EMAIL:${vEsc(f.email.trim())}`);
      if (f.website) lines.push(`URL:${vEsc(normalizeUrl(f.website))}`);
      lines.push('END:VCARD');
      return lines.join('\r\n');
    }
    default:
      return '';
  }
}

/** QR matrix for a payload: { size, dark(x, y) }. Throws if the text is too long to fit. */
export function matrix(text, ecc = 'M') {
  const q = QRCode.create(text, { errorCorrectionLevel: ecc });
  const { size, data } = q.modules;
  return { size, version: q.version, dark: (x, y) => !!data[y * size + x] };
}

// The three big squares in the corners are drawn as one shape each, so "dots" style still scans well.
const inFinder = (x, y, n) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);

/** Draw as SVG. o = { fg, bg, margin (modules), style: 'square' | 'rounded' | 'dots', px (output size) } */
export function toSvg(m, o = {}) {
  const fg = o.fg || '#000000';
  const bg = o.bg || '#ffffff';
  const margin = o.margin ?? 4;
  const style = o.style || 'square';
  const n = m.size;
  const full = n + margin * 2;
  const px = o.px || 1024;
  let body = '';
  if (style === 'square') {
    // one path for all modules: rows of runs
    let d = '';
    for (let y = 0; y < n; y++) {
      let x = 0;
      while (x < n) {
        if (!m.dark(x, y)) { x++; continue; }
        let r = x;
        while (r < n && m.dark(r, y)) r++;
        d += `M${x + margin} ${y + margin}h${r - x}v1h${x - r}z`;
        x = r;
      }
    }
    body = `<path fill="${fg}" d="${d}"/>`;
  } else {
    let shapes = '';
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        if (!m.dark(x, y) || inFinder(x, y, n)) continue;
        shapes += style === 'dots' ? `<circle cx="${x + margin + 0.5}" cy="${y + margin + 0.5}" r="0.5"/>` : `<rect x="${x + margin + 0.05}" y="${y + margin + 0.05}" width="0.9" height="0.9" rx="0.3"/>`;
      }
    const finder = (fx, fy) => {
      const r = style === 'dots' ? 2 : 1.5;
      return `<rect x="${fx + margin + 0.5}" y="${fy + margin + 0.5}" width="6" height="6" rx="${r}" fill="none" stroke="${fg}" stroke-width="1"/><rect x="${fx + margin + 2}" y="${fy + margin + 2}" width="3" height="3" rx="${r / 2}"/>`;
    };
    body = `<g fill="${fg}">${shapes}${finder(0, 0)}${finder(n - 7, 0)}${finder(0, n - 7)}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" width="${px}" height="${px}" shape-rendering="${style === 'square' ? 'crispEdges' : 'geometricPrecision'}"><rect width="${full}" height="${full}" fill="${bg}"/>${body}</svg>`;
}

/** WCAG contrast ratio of two #rrggbb colors. Scanners need a dark code on a light background with strong contrast. */
export function contrast(a, b) {
  const lum = (hex) => {
    const v = hex.replace('#', '');
    const c = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const [l1, l2] = [lum(a), lum(b)];
  return { ratio: (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05), inverted: l1 > l2 };
}

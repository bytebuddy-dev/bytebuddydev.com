// Screenshot beautifier: layout + drawing. Layout is pure (testable in Node); draw() needs a 2D canvas context.

export const BACKGROUNDS = {
  sunset: { label: 'Sunset', stops: ['#ff7a59', '#ff3d8b', '#8b5cf6'] },
  ocean: { label: 'Ocean', stops: ['#22d3ee', '#3b82f6', '#6366f1'] },
  mint: { label: 'Mint', stops: ['#a7f3d0', '#34d399', '#0ea5e9'] },
  peach: { label: 'Peach', stops: ['#fde68a', '#fca5a5', '#f9a8d4'] },
  candy: { label: 'Candy', stops: ['#f0abfc', '#c084fc', '#818cf8'] },
  forest: { label: 'Forest', stops: ['#14532d', '#15803d', '#65a30d'] },
  night: { label: 'Night', stops: ['#0f172a', '#312e81', '#6d28d9'] },
  byte: { label: 'Byte Buddy', stops: ['#ffd400', '#ff9f1c', '#ff5d5d'] },
  mono: { label: 'Soft grey', stops: ['#e5e7eb', '#d1d5db'] },
  black: { label: 'Black', stops: ['#0b0b0f', '#1f2230'] },
  match: { label: 'Match image', stops: null },
  none: { label: 'Transparent', stops: null },
};

export const RATIOS = { auto: 'Auto', '16:9': '16:9 · X, YouTube', '1:1': '1:1 · Square', '4:5': '4:5 · Instagram', '9:16': '9:16 · Stories' };
export const FRAMES = { none: 'None', mac: 'Mac window', browser: 'Browser' };

export const DEFAULTS = { bg: 'ocean', padding: 8, radius: 12, shadow: 50, frame: 'mac', theme: 'light', ratio: 'auto', url: '', angle: 135, watermark: false };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Returns every size in output pixels. img = { w, h }.
export function layout(img, o) {
  const w = Math.max(1, Math.round(img.w));
  const h = Math.max(1, Math.round(img.h));
  const bar = o.frame === 'none' ? 0 : Math.round(clamp(w * 0.045, 28, 72));
  const boxW = w;
  const boxH = h + bar;
  const pad = Math.round((Math.max(boxW, boxH) * clamp(o.padding, 0, 25)) / 100);
  let cw = boxW + pad * 2;
  let ch = boxH + pad * 2;
  const r = RATIOS[o.ratio] && o.ratio !== 'auto' ? o.ratio.split(':').map(Number) : null;
  if (r) {
    const want = r[0] / r[1];
    if (cw / ch < want) cw = Math.round(ch * want);
    else ch = Math.round(cw / want);
  }
  const radius = Math.round((Math.min(boxW, boxH) * clamp(o.radius, 0, 40)) / 400); // 0–10% of the short side
  return { cw, ch, bar, pad, radius, box: { x: Math.round((cw - boxW) / 2), y: Math.round((ch - boxH) / 2), w: boxW, h: boxH } };
}

// Average colour of an image (for the "Match image" background). data = RGBA array.
export function averageColor(data) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 16) { if (data[i + 3] < 128) continue; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
  if (!n) return [128, 128, 128];
  return [r / n, g / n, b / n].map(Math.round);
}

export function matchStops([r, g, b]) {
  const mix = (t, k) => [r, g, b].map((c) => Math.round(c + (t - c) * k));
  const hex = (c) => '#' + c.map((x) => x.toString(16).padStart(2, '0')).join('');
  return [hex(mix(255, 0.35)), hex([r, g, b]), hex(mix(0, 0.45))];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ctx: CanvasRenderingContext2D sized to layout().cw × ch. image: anything drawImage accepts.
export function draw(ctx, image, img, o, avg) {
  const L = layout(img, o);
  const { cw, ch, bar, radius, box } = L;
  ctx.clearRect(0, 0, cw, ch);
  const preset = BACKGROUNDS[o.bg] ?? BACKGROUNDS.ocean;
  const stops = o.bg === 'match' ? matchStops(avg ?? [128, 128, 128]) : preset.stops;
  if (stops) {
    const a = ((o.angle ?? 135) * Math.PI) / 180;
    const len = Math.abs(cw * Math.sin(a)) + Math.abs(ch * Math.cos(a));
    const dx = (Math.sin(a) * len) / 2, dy = (-Math.cos(a) * len) / 2;
    const grad = ctx.createLinearGradient(cw / 2 - dx, ch / 2 - dy, cw / 2 + dx, ch / 2 + dy);
    stops.forEach((c, i) => grad.addColorStop(stops.length === 1 ? 0 : i / (stops.length - 1), c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
  }
  const dark = o.theme === 'dark';
  // shadow
  if (o.shadow > 0) {
    ctx.save();
    const s = o.shadow / 100;
    ctx.shadowColor = `rgba(0,0,0,${0.15 + s * 0.4})`;
    ctx.shadowBlur = Math.round(Math.max(box.w, box.h) * 0.06 * s);
    ctx.shadowOffsetY = Math.round(Math.max(box.w, box.h) * 0.02 * s);
    roundRect(ctx, box.x, box.y, box.w, box.h, radius);
    ctx.fillStyle = dark ? '#1e1e24' : '#ffffff';
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, radius);
  ctx.clip();
  if (bar) {
    ctx.fillStyle = dark ? '#2a2a32' : '#ececf0';
    ctx.fillRect(box.x, box.y, box.w, bar);
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(box.x, box.y + bar - 1, box.w, 1);
    const d = bar * 0.26, gap = bar * 0.36, cy = box.y + bar / 2;
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.beginPath(); ctx.arc(box.x + bar * 0.5 + i * (d * 2 + gap * 0.6), cy, d, 0, Math.PI * 2); ctx.fillStyle = c; ctx.fill();
    });
    if (o.frame === 'browser') {
      const px = box.x + bar * 2.6, pw = Math.max(0, box.w - bar * 3.4), ph = bar * 0.58;
      if (pw > bar) {
        roundRect(ctx, px, cy - ph / 2, pw, ph, ph / 2);
        ctx.fillStyle = dark ? '#1b1b21' : '#ffffff';
        ctx.fill();
        if (o.url) {
          ctx.fillStyle = dark ? '#b8b8c4' : '#55555f';
          ctx.font = `500 ${Math.round(ph * 0.5)}px system-ui, -apple-system, Segoe UI, sans-serif`;
          ctx.textBaseline = 'middle';
          ctx.textAlign = 'center';
          ctx.fillText(fit(ctx, o.url, pw - ph), px + pw / 2, cy + 1);
        }
      }
    }
  }
  ctx.drawImage(image, box.x, box.y + bar, img.w, img.h);
  ctx.restore();
  if (o.watermark) {
    const fs = Math.round(clamp(Math.min(cw, ch) * 0.022, 11, 28));
    ctx.font = `700 ${fs}px system-ui, -apple-system, Segoe UI, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = fs / 3;
    ctx.fillText('bytebuddydev.com', cw - fs, ch - fs * 0.7);
    ctx.shadowBlur = 0;
  }
  return L;
}

function fit(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 4 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t + '…';
}

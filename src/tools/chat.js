// WhatsApp chat analyzer: parse an exported chat and work out the stats (bytebuddydev.com/tools/whatsapp-chat-analyzer/).
// Pure functions, no DOM: tested with Node. Parsing of the many export formats (iPhone/Android, 12/24-hour,
// day-first/month-first, every date separator) is done by whatsapp-chat-parser (MIT).
import { parseString } from 'whatsapp-chat-parser';

const MEDIA = /^(?:<Media omitted>|<attached: [^>]+>|(?:image|video|audio|sticker|GIF|document|Contact card) omitted|[\w-]+\.\w{2,5} \(file attached\))$/i;
const DELETED = /^(?:This message was deleted\.?|You deleted this message\.?|Ce message a été supprimé|Mensaje eliminado|Se eliminó este mensaje\.?)$/i;
const EDITED = /\s*<This message was edited>$/i;
const LAUGH = /(?:\b(?:a?ha(?:ha)+h?|he(?:he)+|lo+l+|lmf?ao+|rofl|xd+)\b|😂|🤣|😆|😹)/gi;
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’]*/gu;
const PICTO = /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}/u;
const SKIN = /[\u{1F3FB}-\u{1F3FF}]/gu;
const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

// Common words that say nothing about a chat: English plus romanized Urdu/Hindi (a big part of our audience).
const STOP = new Set(`a an the and or but if so to of in on at by for with from up out as is am are was were be been being do does did done have has had i me my mine you your yours he him his she her it its we us our they them their this that these those what which who whom whose when where why how all any both each few more most other some such no nor not only own same than too very can will just don should now ok okay yes yeah yep no nah oh ah um hmm im i'm it's that's don't i'll you're i've can't didn't doesn't isn't wasn't there here then also get got go going gonna wanna like one would could about into over just really u ur r k ya yea lol haha hahaha hehe omg pls plz thx thanks thank
hai hain ha ho hoon hun tha thi the ka ki ke ko se mein main mai me na nahi nhi nahin to tu tum ap aap kya kia kyun kyu bhi ye yeh wo woh vo bas ab acha accha achha han haan jee ji or aur kar karo kr krna karna raha rahi rahe hua hui hue gaya gayi gaye tha jo koi kuch sab ek do par pe tak liye lye wala wali wale apna apni apne mera meri mere tera teri tere hum hm ham unka unki uska uski iska iski isko usko`.split(/\s+/));

const DAY = 86400000;
export const START_GAP = 6 * 3600000; // a message after 6 hours of silence starts a new conversation
export const MAX_REPLY = 12 * 3600000; // replies slower than 12 hours don't count as replies

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const top = (map, n) => [...map].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n);
const bump = (map, k, by = 1) => map.set(k, (map.get(k) || 0) + by);
const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Emoji in a string, whole (a family or a flag counts once), skin tones folded into the base emoji. */
export function emojis(text) {
  if (!seg || !PICTO.test(text)) return [];
  const out = [];
  for (const { segment } of seg.segment(text)) {
    if (!PICTO.test(segment)) continue;
    const base = segment.replace(SKIN, '').replace(/\uFE0F/g, '');
    out.push([...base].length === 1 && base.codePointAt(0) < 0x1f000 ? base + '\uFE0F' : base); // ❤ and ❤️ count as one, shown as emoji
  }
  return out;
}

/** Parse export text → [{ date, author, text, kind: 'text' | 'media' | 'deleted' }] (system lines dropped). */
export function parseChat(raw) {
  const text = String(raw || '').replace(/^\uFEFF/, '');
  let msgs;
  try {
    msgs = parseString(text);
  } catch {
    return [];
  }
  const out = [];
  for (const m of msgs) {
    if (!m.author || !(m.date instanceof Date) || isNaN(m.date)) continue;
    const author = m.author.replace(/[\u200E\u200F\u202A-\u202E]/g, '').replace(/^~\s*/, '').trim();
    const t = String(m.message || '').replace(/[\u200E\u200F]/g, '').replace(EDITED, '').trim();
    if (!author) continue;
    const kind = MEDIA.test(t) ? 'media' : DELETED.test(t) ? 'deleted' : 'text';
    out.push({ date: m.date, author, text: kind === 'text' ? t : '', kind });
  }
  return out;
}

/** Every stat the page shows. */
export function analyze(msgs) {
  const people = new Map();
  const person = (name) => {
    if (!people.has(name)) people.set(name, { name, messages: 0, words: 0, chars: 0, media: 0, deleted: 0, emoji: 0, laughs: 0, starts: 0, night: 0, replies: [], emojiMap: new Map(), longest: 0 });
    return people.get(name);
  };
  const hours = Array(24).fill(0);
  const weekdays = Array(7).fill(0);
  const days = new Map();
  const months = new Map();
  const words = new Map();
  const emojiMap = new Map();
  let prev = null;
  let laughs = 0;
  for (const m of msgs) {
    const p = person(m.author);
    p.messages++;
    const h = m.date.getHours();
    hours[h]++;
    weekdays[m.date.getDay()]++;
    bump(days, dayKey(m.date));
    bump(months, monthKey(m.date));
    if (h < 5) p.night++;
    if (m.kind === 'media') p.media++;
    if (m.kind === 'deleted') p.deleted++;
    if (m.text) {
      const ws = m.text.match(WORD) || [];
      p.words += ws.length;
      p.chars += m.text.length;
      p.longest = Math.max(p.longest, ws.length);
      for (const w of ws) {
        const lw = w.toLowerCase().replace(/’/g, "'");
        if (lw.length > 2 && !STOP.has(lw) && !/^\d+$/.test(lw) && !/^https?$|^www$/.test(lw)) bump(words, lw);
      }
      for (const e of emojis(m.text)) {
        p.emoji++;
        bump(p.emojiMap, e);
        bump(emojiMap, e);
      }
      const l = (m.text.match(LAUGH) || []).length;
      p.laughs += l;
      laughs += l;
    }
    const gap = prev ? m.date - prev.date : Infinity;
    if (gap >= START_GAP) p.starts++;
    else if (prev.author !== m.author && gap >= 0 && gap <= MAX_REPLY) p.replies.push(gap);
    prev = m;
  }

  // streak: most days in a row with at least one message
  const dayList = [...days.keys()].sort();
  let streak = 0;
  let run = 0;
  let last = null;
  let streakEnd = null;
  for (const k of dayList) {
    const t = Date.parse(k + 'T12:00:00Z');
    run = last !== null && Math.round((t - last) / DAY) === 1 ? run + 1 : 1;
    if (run > streak) { streak = run; streakEnd = k; }
    last = t;
  }
  const first = msgs[0]?.date || null;
  const lastD = msgs[msgs.length - 1]?.date || null;
  const span = first ? Math.max(1, Math.round((new Date(dayKey(lastD)) - new Date(dayKey(first))) / DAY) + 1) : 0;
  const list = [...people.values()]
    .map((p) => ({
      name: p.name,
      messages: p.messages,
      words: p.words,
      media: p.media,
      deleted: p.deleted,
      emoji: p.emoji,
      laughs: p.laughs,
      starts: p.starts,
      night: p.night,
      longest: p.longest,
      avgWords: p.messages - p.media - p.deleted > 0 ? p.words / (p.messages - p.media - p.deleted) : 0,
      replyCount: p.replies.length,
      replyMedian: median(p.replies),
      topEmoji: top(p.emojiMap, 5),
    }))
    .sort((a, b) => b.messages - a.messages);
  const busiest = top(days, 1)[0] || null;
  return {
    total: msgs.length,
    people: list,
    first,
    last: lastD,
    span,
    activeDays: days.size,
    perDay: span ? msgs.length / span : 0,
    streak,
    streakEnd,
    busiest: busiest ? { day: busiest[0], count: busiest[1] } : null,
    hours,
    weekdays,
    months: [...months].sort((a, b) => (a[0] < b[0] ? -1 : 1)),
    topWords: top(words, 15),
    topEmoji: top(emojiMap, 10),
    laughs,
    awards: awards(list),
  };
}

/** Fun titles. Each needs enough data to mean something; ties go to whoever comes first. */
export function awards(list) {
  if (list.length < 2) return [];
  const out = [];
  const best = (key, score, min = () => true, low = false) => {
    const c = list.filter(min);
    if (c.length < 2) return null;
    const s = [...c].sort((a, b) => (low ? score(a) - score(b) : score(b) - score(a)));
    if (score(s[0]) === score(s[1]) || (!low && score(s[0]) <= 0)) return null;
    return s[0];
  };
  const add = (id, icon, title, p, line) => p && out.push({ id, icon, title, name: p.name, line });
  const chatty = best('messages', (p) => p.messages);
  add('chatty', '💬', 'Chatterbox', chatty, chatty && `${chatty.messages.toLocaleString('en-US')} messages`);
  const starter = best('starts', (p) => p.starts, (p) => p.messages >= 10);
  add('starter', '👋', 'Conversation starter', starter, starter && `started ${starter.starts.toLocaleString('en-US')} conversations`);
  const fast = best('reply', (p) => p.replyMedian, (p) => p.replyCount >= 10, true);
  add('fast', '⚡', 'Fastest replier', fast, fast && `usually replies in ${duration(fast.replyMedian)}`);
  const owl = best('night', (p) => p.night / p.messages, (p) => p.messages >= 20);
  add('owl', '🦉', 'Night owl', owl, owl && `${Math.round((owl.night / owl.messages) * 100)}% of messages after midnight`);
  const emo = best('emoji', (p) => p.emoji / p.messages, (p) => p.messages >= 20);
  add('emoji', '😍', 'Emoji champion', emo, emo && `${emo.emoji.toLocaleString('en-US')} emoji${emo.topEmoji[0] ? `, mostly ${emo.topEmoji[0][0]}` : ''}`);
  const novel = best('words', (p) => p.avgWords, (p) => p.messages >= 20);
  add('novel', '📜', 'Novelist', novel, novel && `${novel.avgWords.toFixed(1)} words per message`);
  const laugh = best('laughs', (p) => p.laughs / p.messages, (p) => p.messages >= 20);
  add('laugh', '😂', 'Laugh machine', laugh, laugh && `laughed ${laugh.laughs.toLocaleString('en-US')} times`);
  const pics = best('media', (p) => p.media, (p) => p.messages >= 10);
  add('media', '📸', 'Photo dumper', pics, pics && `${pics.media.toLocaleString('en-US')} photos, videos and files`);
  return out;
}

/** 45 seconds · 3 minutes · 2.5 hours */
export function duration(ms) {
  if (ms == null) return '–';
  const s = ms / 1000;
  if (s < 60) return `${Math.max(1, Math.round(s))} second${Math.round(s) === 1 ? '' : 's'}`;
  const m = s / 60;
  if (m < 60) return `${Math.round(m)} minute${Math.round(m) === 1 ? '' : 's'}`;
  const h = m / 60;
  return `${+h.toFixed(1)} hour${h === 1 ? '' : 's'}`;
}

// ---------------------------------------------------------------- zip (iPhone exports are always a .zip)
/** Find the chat text inside a WhatsApp .zip export. Returns a string, or null if there's no .txt inside. */
export async function textFromZip(buf) {
  const b = new Uint8Array(buf);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not a zip');
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const entries = [];
  const dec = new TextDecoder();
  for (let i = 0; i < count && p + 46 <= b.length && v.getUint32(p, true) === 0x02014b50; i++) {
    const method = v.getUint16(p + 10, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true);
    const extra = v.getUint16(p + 30, true);
    const comment = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const name = dec.decode(b.subarray(p + 46, p + 46 + nameLen));
    entries.push({ name, method, size, local });
    p += 46 + nameLen + extra + comment;
  }
  const txt = entries.filter((e) => /\.txt$/i.test(e.name) && !/(^|\/)__MACOSX\//.test(e.name));
  const e = txt.find((x) => /(^|\/)_chat\.txt$/i.test(x.name)) || txt.sort((a, c) => c.size - a.size)[0];
  if (!e) return null;
  const lp = e.local;
  const start = lp + 30 + v.getUint16(lp + 26, true) + v.getUint16(lp + 28, true);
  const data = b.subarray(start, start + e.size);
  if (e.method === 0) return dec.decode(data);
  if (e.method !== 8) throw new Error('unsupported zip compression');
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return dec.decode(await new Response(stream).arrayBuffer());
}

// ---------------------------------------------------------------- sample chat for the "Try a sample" button
/** A made-up chat between two friends, built the same way every time. Format: Android, day-first, 24-hour. */
export function sampleChat() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const A = ['hey are you up?', 'did you see the new episode 😂', 'running 10 min late sorry', 'coffee tomorrow?', 'ok that is hilarious 😂😂', 'send me the photos pls', 'happy birthday!!! 🎉🎂', 'I just finished the book you recommended, the ending was wild', 'good morning ☀️', 'lol no way', 'I miss our road trips 🚗', 'what time is the match', 'can you call me when you are free', 'haha same', 'that pizza place is closed now 😭'];
  const B = ['yes!! wanted to talk about it', 'hahaha I knew you would say that', 'no worries', 'sure, 10am?', '😂😂😂', '<Media omitted>', 'thank you!! ❤️', 'right?? I did not see that coming at all', 'morning! ☕', 'I am serious', 'next summer for sure', '8pm I think', 'calling in 5', 'ok', 'noooo'];
  const lines = [];
  let t = Date.UTC(2025, 11, 12, 9, 0);
  for (let i = 0; i < 420; i++) {
    const who = rnd() < 0.54 ? 'Sam' : 'Alex';
    // Alex replies fast and stays up late; Sam takes their time and starts most conversations
    t += rnd() < (who === 'Sam' ? 0.3 : 0.12) ? Math.floor((4 + rnd() * 30) * 3600000) : Math.floor((who === 'Alex' ? 0.1 + rnd() * 6 : 1 + rnd() * 40) * 60000);
    const d = new Date(t);
    if (d.getUTCHours() >= 2 && d.getUTCHours() < 7 && (who === 'Sam' || rnd() < 0.5)) { t += 5 * 3600000; continue; }
    const text = who === 'Sam' ? pick(A) : pick(B);
    const f = (n) => String(n).padStart(2, '0');
    lines.push(`${f(d.getUTCDate())}/${f(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}, ${f(d.getUTCHours())}:${f(d.getUTCMinutes())} - ${who}: ${text}`);
  }
  return '12/12/2025, 09:00 - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.\n' + lines.join('\n');
}

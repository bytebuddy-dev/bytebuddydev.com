// A tiny zip reader for exports people upload (WhatsApp, Netflix). Reads the central directory, then inflates one
// file with the browser's DecompressionStream. No dependencies.

/** List the files in a zip: [{ name, method, size, local }]. Throws if it isn't a zip. */
export function zipEntries(buf) {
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
    const nameLen = v.getUint16(p + 28, true);
    entries.push({
      name: dec.decode(b.subarray(p + 46, p + 46 + nameLen)),
      method: v.getUint16(p + 10, true),
      size: v.getUint32(p + 20, true),
      local: v.getUint32(p + 42, true),
    });
    p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return entries.filter((e) => !/(^|\/)__MACOSX\//.test(e.name));
}

/** Read one entry (from zipEntries) as text. */
export async function zipText(buf, e) {
  const b = new Uint8Array(buf);
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const start = e.local + 30 + v.getUint16(e.local + 26, true) + v.getUint16(e.local + 28, true);
  const data = b.subarray(start, start + e.size);
  const dec = new TextDecoder();
  if (e.method === 0) return dec.decode(data);
  if (e.method !== 8) throw new Error('unsupported zip compression');
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return dec.decode(await new Response(stream).arrayBuffer());
}

export const isZip = (buf) => {
  const b = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
  return b[0] === 0x50 && b[1] === 0x4b;
};

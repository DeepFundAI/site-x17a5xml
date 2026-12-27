// X17A5XML Local v1.0.1 — Pure-JS Zero-Dependency PKZIP Writer (Store Method 0 + IEEE 802.3 CRC-32 + UTF-8 Flag).

const CRC_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    tbl[n] = c >>> 0;
  }
  return tbl;
})();

export function crc32(bytes) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function dosTimeDate(date = new Date()) {
  const yr = Math.max(1980, date.getUTCFullYear());
  const dosTime = ((date.getUTCHours() & 0x1F) << 11) | ((date.getUTCMinutes() & 0x3F) << 5) | ((date.getUTCSeconds() >> 1) & 0x1F);
  const dosDate = (((yr - 1980) & 0x7F) << 9) | (((date.getUTCMonth() + 1) & 0x0F) << 5) | (date.getUTCDate() & 0x1F);
  return { dosTime, dosDate };
}

function u16(view, off, val) { view.setUint16(off, val & 0xFFFF, true); }
function u32(view, off, val) { view.setUint32(off, val >>> 0, true); }

// entries: Array<{ name: string, data: Uint8Array | string }>
export function buildZipArchive(entries, date = new Date()) {
  const enc = new TextEncoder();
  const { dosTime, dosDate } = dosTimeDate(date);
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(String(entry.name || 'file.txt').replace(/^\/+/, ''));
    const dataBytes = entry.data instanceof Uint8Array ? entry.data : enc.encode(String(entry.data ?? ''));
    const crc = crc32(dataBytes);
    const size = dataBytes.length;

    const lfh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lfh.buffer);
    u32(lv, 0, 0x04034b50); // Local file header signature
    u16(lv, 4, 20);         // Version needed (2.0)
    u16(lv, 6, 0x0800);     // UTF-8 filename flag
    u16(lv, 8, 0);          // Method: 0 (STORE)
    u16(lv, 10, dosTime);
    u16(lv, 12, dosDate);
    u32(lv, 14, crc);
    u32(lv, 18, size);
    u32(lv, 22, size);
    u16(lv, 26, nameBytes.length);
    u16(lv, 28, 0);
    lfh.set(nameBytes, 30);

    const cdh = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdh.buffer);
    u32(cv, 0, 0x02014b50); // Central directory header signature
    u16(cv, 4, 20);         // Version made by
    u16(cv, 6, 20);         // Version needed
    u16(cv, 8, 0x0800);     // UTF-8 flag
    u16(cv, 10, 0);         // STORE
    u16(cv, 12, dosTime);
    u16(cv, 14, dosDate);
    u32(cv, 16, crc);
    u32(cv, 20, size);
    u32(cv, 24, size);
    u16(cv, 28, nameBytes.length);
    u16(cv, 30, 0);
    u16(cv, 32, 0);
    u16(cv, 34, 0);
    u16(cv, 36, 0);
    u32(cv, 38, 0);
    u32(cv, 42, offset);
    cdh.set(nameBytes, 46);

    locals.push(lfh, dataBytes);
    centrals.push(cdh);
    offset += lfh.length + dataBytes.length;
  }

  const cdOffset = offset;
  const cdSize = centrals.reduce((a, b) => a + b.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  u32(ev, 0, 0x06054b50);
  u16(ev, 4, 0);
  u16(ev, 6, 0);
  u16(ev, 8, entries.length);
  u16(ev, 10, entries.length);
  u32(ev, 12, cdSize);
  u32(ev, 16, cdOffset);
  u16(ev, 20, 0);

  const totalLen = offset + cdSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const part of [...locals, ...centrals, eocd]) {
    out.set(part, pos);
    pos += part.length;
  }
  return out;
}

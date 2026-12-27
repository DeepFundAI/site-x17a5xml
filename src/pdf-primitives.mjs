// X17A5XML Local v1.0.1 — Pure-JS %PDF-1.4 A4 Vector Primitives (595.28 x 841.89 pt, 0 dependencies).
// Exact Adobe Standard 14 Type1 AFM glyph widths guaranteeing maxX1 <= 571.0 pt.

export const PAGE_W = 595.28;
export const PAGE_H = 841.89;

export function sanitizeAscii(str) {
  return String(str ?? '')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u00A7/g, 'Sec. ')
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function pdfEsc(str) {
  return sanitizeAscii(str).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

export function fmt(n) { return Number(n).toFixed(2); }
export function yPdf(yTop) { return PAGE_H - yTop; }
export function lineCmd(x1, y1, x2, y2) { return `${fmt(x1)} ${fmt(yPdf(y1))} m ${fmt(x2)} ${fmt(yPdf(y2))} l S`; }
export function rectCmd(x, yTop, w, h, fill = false) { return `${fmt(x)} ${fmt(yPdf(yTop + h))} ${fmt(w)} ${fmt(h)} re ${fill ? 'f' : 'S'}`; }
export function txtCmd(font, size, x, yTop, str) { return `BT /${font} ${fmt(size)} Tf 1 0 0 1 ${fmt(x)} ${fmt(yPdf(yTop))} Tm (${pdfEsc(str)}) Tj ET`; }

const HELV_W = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584
];
const HEBO_W = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584
];

export function estimateTextWidth(font, size, str) {
  const s = sanitizeAscii(str);
  if (font === 'F3' || font === 'F4') return s.length * size * 0.60;
  const tbl = font === 'F2' ? HEBO_W : HELV_W;
  let units = 0;
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    units += code >= 32 && code <= 126 ? tbl[code - 32] : 556;
  }
  return (units / 1000) * size;
}

export function clipTextToWidth(font, size, str, maxWidth) {
  const s = sanitizeAscii(str);
  if (estimateTextWidth(font, size, s) <= maxWidth) return s;
  let lo = 0, hi = s.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (estimateTextWidth(font, size, `${s.slice(0, mid)}...`) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo > 0 ? `${s.slice(0, lo)}...` : '';
}

export function rightTxtCmd(font, size, rightX, yTop, str) {
  const s = sanitizeAscii(str);
  return txtCmd(font, size, Math.max(24, rightX - estimateTextWidth(font, size, s)), yTop, s);
}

export function diagonalWatermarkCmd(x, yTop, size, str) {
  return `q /GS1 gs 0.72 0.08 0.12 rg BT /F2 ${fmt(size)} Tf 0.8480 0.5299 -0.5299 0.8480 ${fmt(x)} ${fmt(yPdf(yTop))} Tm (${pdfEsc(str)}) Tj ET Q`;
}

export function wrapTextToWidth(font, size, str, maxWidth) {
  const s = sanitizeAscii(str);
  if (!s) return [''];
  if (estimateTextWidth(font, size, s) <= maxWidth) return [s];
  const tokens = s.split(/(?<=_)| +/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const tok of tokens) {
    const sep = cur && !cur.endsWith('_') ? ' ' : '';
    const cand = cur + sep + tok;
    if (estimateTextWidth(font, size, cand) <= maxWidth) {
      cur = cand;
    } else {
      if (cur) { lines.push(cur); cur = ''; }
      if (estimateTextWidth(font, size, tok) <= maxWidth) {
        cur = tok;
      } else {
        let chunk = '';
        for (let i = 0; i < tok.length; i += 1) {
          const ch = tok[i];
          if (chunk && estimateTextWidth(font, size, chunk + ch) > maxWidth) {
            lines.push(chunk);
            chunk = ch;
          } else chunk += ch;
        }
        cur = chunk;
      }
    }
  }
  if (cur) lines.push(cur);
  return lines.length > 0 ? lines : [''];
}

export function assemblePdf(streams) {
  const objs = [];
  const add = (b) => { objs.push(b); return objs.length; };
  const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const f3 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');
  const f4 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>');
  const gs1 = add('<< /Type /ExtGState /ca 0.10 /CA 0.10 >>');
  const fonts = `<< /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R /F4 ${f4} 0 R >>`;
  const extGState = `<< /GS1 ${gs1} 0 R >>`;

  const pagesNum = objs.length + 1;
  objs.push('');
  const pageIds = [];
  for (const s of streams) {
    const len = new TextEncoder().encode(s).length;
    const cid = add(`<< /Length ${len} >>\nstream\n${s}\nendstream`);
    pageIds.push(add(
      `<< /Type /Page /Parent ${pagesNum} 0 R /MediaBox [0 0 ${fmt(PAGE_W)} ${fmt(PAGE_H)}] /Resources << /Font ${fonts} /ExtGState ${extGState} >> /Contents ${cid} 0 R >>`
    ));
  }
  objs[pagesNum - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  const catId = add(`<< /Type /Catalog /Pages ${pagesNum} 0 R >>`);

  const enc = new TextEncoder();
  const chunks = [];
  let off = 0;
  const push = (s) => { const b = enc.encode(s); chunks.push(b); off += b.length; };
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  const xrefs = [0];
  for (let i = 0; i < objs.length; i += 1) { xrefs.push(off); push(`${i + 1} 0 obj\n${objs[i]}\nendobj\n`); }
  const xStart = off;
  push(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i < xrefs.length; i += 1) push(`${String(xrefs[i]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${objs.length + 1} /Root ${catId} 0 R >>\nstartxref\n${xStart}\n%%EOF\n`);

  const out = new Uint8Array(off);
  let cur = 0;
  for (const ch of chunks) { out.set(ch, cur); cur += ch.length; }
  return out;
}

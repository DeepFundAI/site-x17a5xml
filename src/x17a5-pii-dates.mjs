// X17A5XML Local v1.0.1 — MM-DD-YYYY Calendar Dates, 60-Day Rule 17a-5 Deadline, Unicode Auto-Rescue, PII/CCC Redaction & CSV Safety.
import { SUBMISSION_TYPES, LIVE_TEST_FLAGS, XSD_PATTERNS } from './sec-x17a5-spec.mjs';

export function isRealCalendarDate(y, m, d, minYear = 1970, maxYear = 2100) {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < minYear || y > maxYear || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function parseEdgarDateStrict(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return { ok: false, reason: 'EMPTY' };
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(s);
  if (!m) return { ok: false, reason: 'FORMAT' };
  const mo = Number(m[1]), da = Number(m[2]), yr = Number(m[3]);
  if (!isRealCalendarDate(yr, mo, da)) return { ok: false, reason: 'CALENDAR' };
  return { ok: true, canonical: s, utcMs: Date.UTC(yr, mo - 1, da), y: yr, m: mo, d: da };
}

export function tryRescueEdgarDate(raw) {
  const original = String(raw ?? '');
  const s = original.trim();
  if (!s) return { ok: false, reason: 'EMPTY' };
  const us = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(s);
  if (us) {
    const mo = Number(us[1]), da = Number(us[2]), yr = Number(us[3]);
    if (!isRealCalendarDate(yr, mo, da)) return { ok: false, reason: 'CALENDAR' };
    const canonical = `${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}-${String(yr).padStart(4, '0')}`;
    return { ok: true, canonical, changed: canonical !== original, utcMs: Date.UTC(yr, mo - 1, da) };
  }
  const iso = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (iso) {
    const yr = Number(iso[1]), mo = Number(iso[2]), da = Number(iso[3]);
    if (!isRealCalendarDate(yr, mo, da)) return { ok: false, reason: 'CALENDAR' };
    const canonical = `${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}-${String(yr).padStart(4, '0')}`;
    return { ok: true, canonical, changed: canonical !== original, utcMs: Date.UTC(yr, mo - 1, da) };
  }
  return { ok: false, reason: 'FORMAT' };
}

export function computeRule17a5Deadline(periodEndStr) {
  const p = parseEdgarDateStrict(periodEndStr);
  if (!p.ok) return { ok: false, deadline: 'INVALID', note: '' };
  // Rule 17a-5(d)(5): annual reports must be filed not more than 60 calendar days after fiscal year end.
  const dt = new Date(p.utcMs + 60 * 86400000);
  const dow = dt.getUTCDay();
  let adjusted = dt;
  let note = '60 calendar days after FYE';
  if (dow === 6) { adjusted = new Date(dt.getTime() + 2 * 86400000); note = 'Next business day (60d fell on Saturday)'; }
  else if (dow === 0) { adjusted = new Date(dt.getTime() + 86400000); note = 'Next business day (60d fell on Sunday)'; }
  const fmtDate = (d) => `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}-${d.getUTCFullYear()}`;
  return { ok: true, raw60d: fmtDate(dt), deadline: fmtDate(adjusted), note };
}

export function rescueAsciiText(raw, { allowNewlines = false } = {}) {
  const before = String(raw ?? '');
  let after = before
    .replace(/\uFEFF/g, '')
    .replace(/[\u200B-\u200D\u2060]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A7/g, 'Sec. ');
  if (!allowNewlines) after = after.replace(/[\r\n\t]+/g, ' ');
  after = after.trim();
  const residualRe = allowNewlines ? /[^\x09\x0A\x0D\x20-\x7E]/ : /[^\x20-\x7E]/;
  const hasResidual = residualRe.test(after);
  return { before, after, changed: after !== before, hasResidual };
}

export function maskCcc(raw) {
  return String(raw ?? '').trim() ? '********' : '';
}

export function redactPiiInText(input, opts = {}) {
  let s = String(input ?? '');
  if (!s) return s;
  s = s.replace(/(<filerCcc>)([\s\S]*?)(<\/filerCcc>)/gi, '$1********$3');
  s = s.replace(/(&lt;filerCcc&gt;)([\s\S]*?)(&lt;\/filerCcc&gt;)/gi, '$1********$3');
  for (const sec of (opts.secrets || []).map((x) => String(x || '').trim()).filter((x) => x.length >= 4)) {
    s = s.replace(new RegExp(sec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '********');
  }

  const preserveExact = new Set([
    ...(opts.preserveCiks || []),
    ...(opts.preserveCrds || []),
    ...(opts.preservePcaobIds || []),
    ...(opts.preserveFileNos || []),
    ...(opts.preserveDates || [])
  ].map((x) => String(x ?? '').trim()).filter(Boolean));
  const preserveDigits = new Set(Array.from(preserveExact).map((x) => x.replace(/\D/g, '')).filter(Boolean));

  // Protect SEC 008-/026- file numbers and official report dates explicitly
  const stashed = [];
  const stash = (m) => { const k = `\u0001X17KEEP_${stashed.length}_\u0002`; stashed.push(m); return k; };
  s = s.replace(/\b(?:008|8|026|26)-\d{1,8}(?:-[A-Za-z0-9]{1,4})?\b/g, stash);
  for (const dt of (opts.preserveDates || [])) {
    const d = String(dt ?? '').trim();
    if (d) s = s.replace(new RegExp(d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), stash);
  }

  // Redact free-text emails (trailing sentence period is excluded by \b)
  s = s.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[EMAIL-REDACTED]');
  // Redact SSN (dashed/spaced) — trailing lookahead (?![A-Za-z\d]|\.\d) catches sentence-ending period while protecting decimals
  s = s.replace(/(?<!\d)\d{3}[-\s]\d{2}[-\s]\d{4}(?![A-Za-z\d]|\.\d)/g, '***-**-****');
  // Redact raw DOB patterns (labeled DOB or non-report dates like 04/15/1982, 1982-04-15)
  s = s.replace(/\b(?:DOB|Date of Birth)\s*[:=-]?\s*(?:\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{4}[-/]\d{1,2}[-/]\d{1,2})(?![A-Za-z\d]|\.\d)/gi, 'DOB: [DOB-REDACTED]');
  s = s.replace(/(?<!\d)(?:19\d{2}|20[0-2]\d)[-/](?:0?[1-9]|1[0-2])[-/](?:0?[1-9]|[12]\d|3[01])(?![A-Za-z\d]|\.\d)/g, (m) => (preserveExact.has(m) ? m : '[DOB-REDACTED]'));
  s = s.replace(/(?<!\d)(?:0?[1-9]|1[0-2])\/(?:0?[1-9]|[12]\d|3[01])\/(?:19\d{2}|20[0-2]\d)(?![A-Za-z\d]|\.\d)/g, (m) => (preserveExact.has(m) ? m : '[DOB-REDACTED]'));
  // Redact no-separator E.164 international phones with leading + or 00 (e.g. +442079460958, 00442079460958, +493012345678, 00493012345678)
  s = s.replace(/(?<![A-Za-z\d.])(?:\+|00)[1-9]\d{8,15}(?![A-Za-z\d]|\.\d)/g, (m) => {
    const digits = m.replace(/\D/g, '');
    return (preserveExact.has(m) || preserveDigits.has(digits)) ? m : '[PHONE-REDACTED]';
  });
  // Redact delimited international phones with leading + (1-6 groups, separators [\s./_-], e.g. +44 20 7946 0958, +44 2079460958, +49/30/901820)
  s = s.replace(/(?<![A-Za-z\d.])\+[1-9]\d{0,2}(?:[\s./_-]?\(0\)[\s./_-]?\d{1,10}|[\s./_-]\(?\d{1,12}\)?){1,6}(?![A-Za-z\d]|\.\d)/g, (m) => {
    const digits = m.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 16) return m;
    return (preserveExact.has(m) || preserveDigits.has(digits)) ? m : '[PHONE-REDACTED]';
  });
  // Redact delimited international phones with leading 00 (including EDGAR-rescued 0044/0049/0033 numbers)
  s = s.replace(/(?<![A-Za-z\d.])00[1-9]\d{0,2}(?:[\s./_-]?\(0\)[\s./_-]?\d{1,10}|[\s./_-]\(?\d{1,12}\)?){1,6}(?![A-Za-z\d]|\.\d)/g, (m) => {
    const digits = m.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 17) return m;
    return (preserveExact.has(m) || preserveDigits.has(digits)) ? m : '[PHONE-REDACTED]';
  });
  // Redact delimited major international country-code phones without +/00 (e.g. 44-20-7946-0192, 44 2079460958, 49/30/901820)
  s = s.replace(/(?<![A-Za-z\d.])(?:44|49|33|41|31|32|34|39|61|65|81|852)(?:[\s./_-]?\(0\)[\s./_-]?\d{1,10}|[\s./_-]\(?\d{1,12}\)?){1,5}(?![A-Za-z\d]|\.\d)/g, (m) => {
    const digits = m.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) return m;
    return (preserveExact.has(m) || preserveDigits.has(digits)) ? m : '[PHONE-REDACTED]';
  });
  // Redact US NANP phone numbers unless matching preserved CIK/CRD/PCAOB digits
  s = s.replace(/(?<![A-Za-z\d.])(?:\+?1[\s.-]?)?\(?[2-9]\d{2}\)?[\s.-]?[2-9]\d{2}[\s.-]?\d{4}(?![A-Za-z\d]|\.\d)/g, (m) => {
    const digits = m.replace(/\D/g, '');
    return (preserveExact.has(m) || preserveDigits.has(digits)) ? m : '[PHONE-REDACTED]';
  });
  // Redact bare 9-digit SSNs unless matching preserved CIK/CRD/PCAOB
  s = s.replace(/(?<![A-Za-z\d.])\d{9}(?![A-Za-z\d]|\.\d)/g, (m) => (preserveExact.has(m) || preserveDigits.has(m) ? m : '***-**-****'));

  for (let i = 0; i < stashed.length; i += 1) s = s.replace(`\u0001X17KEEP_${i}_\u0002`, () => stashed[i]);
  return s;
}

export function csvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function wrapBase64(b64, lineLen = 76) {
  const clean = String(b64 ?? '').replace(/\s+/g, '');
  if (!clean) return '';
  const out = [];
  for (let i = 0; i < clean.length; i += lineLen) out.push(clean.slice(i, i + lineLen));
  return out.join('\n');
}

export function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(String(str ?? ''));
  return bytesToBase64(bytes);
}

export function bytesToBase64(bytes) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const out = [];
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b1 = has1 ? bytes[i + 1] : 0;
    const b2 = has2 ? bytes[i + 2] : 0;
    out.push(alphabet[b0 >> 2]);
    out.push(alphabet[((b0 & 3) << 4) | (b1 >> 4)]);
    out.push(has1 ? alphabet[((b1 & 15) << 2) | (b2 >> 6)] : '=');
    out.push(has2 ? alphabet[b2 & 63] : '=');
  }
  return out.join('');
}

export function safeSubTypeDisplay(v) { return SUBMISSION_TYPES.includes(v) ? v : (String(v ?? '').trim() ? 'INVALID' : 'MISSING'); }
export function safeLiveTestDisplay(v) { return LIVE_TEST_FLAGS.includes(v) ? v : (String(v ?? '').trim() ? 'INVALID' : 'MISSING'); }
export function safeCikDisplay(v) { const s = String(v ?? '').trim(); return !s ? 'MISSING' : (XSD_PATTERNS.cik.test(s) ? s.padStart(10, '0') : 'INVALID'); }
export function safeEdgarDateDisplay(v) { const s = String(v ?? '').trim(); return !s ? 'MISSING' : (parseEdgarDateStrict(s).ok ? s : 'INVALID'); }
export function safeFilenameTag(v, fallback = 'draft') { return String(v ?? '').trim().replace(/\//g, '_').replace(/[^A-Za-z0-9_-]/g, '') || fallback; }

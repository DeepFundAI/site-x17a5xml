// X17A5XML Local v1.0.1 — Field, Address, Oath & Rule 17a-5(e)(3) Exhibit Validation Helpers.
import {
  XSD_PATTERNS, ALLOWED_DOC_EXTS, ALLOWED_DOC_TYPES, NOTARIZED_VALUES,
  classifyEdgarStateCode
} from './sec-x17a5-spec.mjs';
import { parseEdgarDateStrict, tryRescueEdgarDate, rescueAsciiText } from './x17a5-pii-dates.mjs';

export function checkAsciiField(ctx, scope, field, rawVal, opts = {}) {
  const { required = false, maxLen = 150, minLen = 1, allowNewlines = false, pattern = null, patternMsg = '' } = opts;
  const r = rescueAsciiText(rawVal, { allowNewlines });
  if (r.changed) {
    ctx.rescues.push({ code: 'UNICODE_ASCII_RESCUE', scope, field, before: r.before.slice(0, 60), after: r.after.slice(0, 60), note: 'Normalized smart quotes/dashes/NBSP/BOM to EDGAR ASCII' });
  }
  const val = r.after;
  if (!val) {
    if (required) ctx.fatal(scope, field, 'REQUIRED_FIELD_EMPTY', `${field} is required by eis_Form_17A_Filer.xsd.`);
    return '';
  }
  if (r.hasResidual) {
    ctx.fatal(scope, field, 'NON_ASCII_RESIDUAL', `${field} still contains non-ASCII or control characters after auto-rescue; EDGAR XML requires ASCII.`);
  }
  if (val.length < minLen || val.length > maxLen) {
    ctx.fatal(scope, field, 'LENGTH_OUT_OF_RANGE', `${field} length (${val.length}) must be between ${minLen} and ${maxLen} chars.`);
  }
  if (pattern && !pattern.test(val)) {
    ctx.fatal(scope, field, 'XSD_PATTERN_MISMATCH', patternMsg || `${field} does not match official XSD pattern.`);
  }
  return val;
}

export function checkPhoneField(ctx, scope, field, rawVal, opts = {}) {
  const { required = true, maxLen = 20, enforceEdgarPattern = true } = opts;
  const r = rescueAsciiText(rawVal, { allowNewlines: false });
  if (r.changed) {
    ctx.rescues.push({ code: 'UNICODE_ASCII_RESCUE', scope, field, before: r.before.slice(0, 60), after: r.after.slice(0, 60), note: 'Normalized smart quotes/dashes/NBSP/BOM to EDGAR ASCII' });
  }
  let val = r.after;
  if (!val) {
    if (required) ctx.fatal(scope, field, 'REQUIRED_FIELD_EMPTY', `${field} is required by eis_Form_17A_Filer.xsd.`);
    return '';
  }
  if (/^\+\d/.test(val)) {
    const beforePlus = val;
    val = `00${val.slice(1)}`;
    ctx.rescues.push({
      code: 'PHONE_INTL_PLUS_RESCUE',
      scope,
      field,
      before: beforePlus.slice(0, 60),
      after: val.slice(0, 60),
      note: 'Replaced leading "+" with "00" for eis_Common.xsd EDGAR_PHONE_TYPE compatibility'
    });
  }
  if (r.hasResidual) {
    ctx.fatal(scope, field, 'NON_ASCII_RESIDUAL', `${field} still contains non-ASCII or control characters after auto-rescue; EDGAR XML requires ASCII.`);
  }
  if (val.length < 1 || val.length > maxLen) {
    ctx.fatal(scope, field, 'LENGTH_OUT_OF_RANGE', `${field} length (${val.length}) must be between 1 and ${maxLen} chars.`);
  }
  if (enforceEdgarPattern && !XSD_PATTERNS.phone.test(val)) {
    ctx.fatal(scope, field, 'XSD_PATTERN_MISMATCH', `${field} must match EDGAR_PHONE_TYPE (1-20 chars: letters, digits, space, #(),.-; leading "+" is auto-rescued to "00").`);
  }
  return val;
}

export function checkDateField(ctx, scope, field, rawVal, required = true) {
  const s = String(rawVal ?? '').trim();
  if (!s) {
    if (required) ctx.fatal(scope, field, 'DATE_REQUIRED', `${field} (MM-DD-YYYY) is required.`);
    return { ok: false, canonical: '' };
  }
  const strict = parseEdgarDateStrict(s);
  if (strict.ok) return strict;
  const rescued = tryRescueEdgarDate(s);
  if (rescued.ok) {
    ctx.rescues.push({ code: 'DATE_FORMAT_RESCUE', scope, field, before: s, after: rescued.canonical, note: 'Normalized date to EDGAR MM-DD-YYYY' });
    return rescued;
  }
  ctx.fatal(scope, field, 'INVALID_EDGAR_DATE', `${field} ("${s}") must be a valid calendar date in MM-DD-YYYY format.`);
  return { ok: false, canonical: s };
}

export function validateAddress(ctx, scope, addr) {
  const out = { street1: '', street2: '', city: '', stateOrCountry: '', zipCode: '' };
  out.street1 = checkAsciiField(ctx, scope, 'street1', addr?.street1, { required: true, maxLen: 40 });
  out.street2 = checkAsciiField(ctx, scope, 'street2', addr?.street2, { required: false, maxLen: 40 });
  out.city = checkAsciiField(ctx, scope, 'city', addr?.city, { required: true, maxLen: 30 });
  const stRaw = String(addr?.stateOrCountry ?? '').trim().toUpperCase();
  const st = classifyEdgarStateCode(stRaw);
  if (st.kind === 'ACTIVE') {
    out.stateOrCountry = st.code;
  } else if (st.kind === 'UNKNOWN_XX') {
    out.stateOrCountry = 'XX';
    ctx.warn(scope, 'stateOrCountry', 'STATE_CODE_UNKNOWN_XX', 'EDGAR stateOrCountry is "XX" (Unknown). Replace with actual 2-char EDGAR state/country code if known.');
  } else if (st.kind === 'ISO_US_PREFIX') {
    out.stateOrCountry = stRaw;
    ctx.fatal(scope, 'stateOrCountry', 'STATE_CODE_ISO_PREFIX_INVALID', `"${stRaw}" is an ISO code; eis_stateCodes.xsd requires 2-char EDGAR code "${st.suggested}".`);
  } else if (st.kind === 'OBSOLETE') {
    out.stateOrCountry = stRaw;
    ctx.fatal(scope, 'stateOrCountry', 'STATE_CODE_OBSOLETE', `EDGAR state/country code "${stRaw}" is obsolete/rejected. Select an active 2-char EDGAR code.`);
  } else {
    out.stateOrCountry = stRaw;
    ctx.fatal(scope, 'stateOrCountry', 'STATE_CODE_INVALID', `stateOrCountry "${stRaw || '(empty)'}" is not an active 2-char EDGAR code in eis_stateCodes.xsd.`);
  }
  out.zipCode = checkAsciiField(ctx, scope, 'zipCode', addr?.zipCode, {
    required: true, maxLen: 10, pattern: XSD_PATTERNS.zip,
    patternMsg: 'zipCode must be 1-10 chars matching [0-9A-Za-z #-].'
  });
  return out;
}

export function validateOath(ctx, rawOath, isSubCompliance) {
  const inc = Boolean(rawOath?.includeOathSignature);
  if (!inc) {
    if (!isSubCompliance) {
      ctx.fatal('oath', 'includeOathSignature', 'OATH_REQUIRED_UNLESS_SUB_COMPLIANCE', 'oathSignature is mandatory (PDF m#1) unless filing pursuant to a Commission substituted compliance order.');
    }
    return { includeOathSignature: false, signPersonName: '', entityName: '', signDate: '', explanation: '', signature: '', oathTitle: '', confirmNotarizedFlag: '' };
  }
  const out = { includeOathSignature: true };
  out.signPersonName = checkAsciiField(ctx, 'oath', 'signPersonName', rawOath?.signPersonName, { required: true, maxLen: 150 });
  out.entityName = checkAsciiField(ctx, 'oath', 'entityName', rawOath?.entityName, { required: true, maxLen: 150 });
  const sd = checkDateField(ctx, 'oath', 'signDate', rawOath?.signDate, true);
  out.signDate = sd.canonical;
  out.explanation = checkAsciiField(ctx, 'oath', 'explanation', rawOath?.explanation, { required: false, maxLen: 1000, allowNewlines: true });
  out.signature = checkAsciiField(ctx, 'oath', 'signature', rawOath?.signature, { required: true, maxLen: 150 });
  out.oathTitle = checkAsciiField(ctx, 'oath', 'oathTitle', rawOath?.oathTitle, { required: true, maxLen: 100 });
  const nf = String(rawOath?.confirmNotarizedFlag ?? '').trim().toUpperCase();
  if (!NOTARIZED_VALUES.includes(nf)) {
    ctx.fatal('oath', 'confirmNotarizedFlag', 'INVALID_NOTARIZED_FLAG', 'confirmNotarizedFlag must be omitted (""), "Y", or "N" (EDGAR Release 26.1).');
    out.confirmNotarizedFlag = nf;
  } else {
    out.confirmNotarizedFlag = nf;
  }
  return out;
}

export function validateExhibits(ctx, includeDocuments, rawDocs) {
  if (!includeDocuments || !Array.isArray(rawDocs) || rawDocs.length === 0) {
    ctx.warn('documents', 'documents', 'NO_EXHIBITS_ATTACHED', 'No <documents> exhibits attached. Standard Form X-17A-5 Part III filings require at least a public Statement of Financial Condition (Rule 17a-5(e)(3)).');
    return { docs: [], publicCount: 0, confidentialCount: 0 };
  }
  const seenNames = new Set();
  const docs = [];
  let publicCount = 0;
  let confidentialCount = 0;

  rawDocs.forEach((doc, idx) => {
    const scope = `documents[${idx + 1}]`;
    const name = checkAsciiField(ctx, scope, 'conformedName', doc?.conformedName, { required: true, maxLen: 32 });
    if (name) {
      const extMatch = /\.([a-zA-Z0-9]+)$/.exec(name);
      const ext = extMatch ? extMatch[1].toLowerCase() : '';
      const dotCount = (name.match(/\./g) || []).length;
      const dashCount = (name.match(/-/g) || []).length;
      const underCount = (name.match(/_/g) || []).length;
      if (!ALLOWED_DOC_EXTS.includes(ext)) {
        ctx.fatal(scope, 'conformedName', 'DOC_EXT_NOT_ALLOWED', `conformedName "${name}" must end in .pdf, .txt, .htm, or .xml per X-17A-5 spec §5.2.1.`);
      } else if (!/^[a-z]/.test(name) || /[A-Z\s]/.test(name) || !XSD_PATTERNS.xsdDocName.test(name) || !XSD_PATTERNS.strictDocName.test(name)) {
        ctx.fatal(scope, 'conformedName', 'DOC_NAME_FORMAT_INVALID', `conformedName "${name}" must be <=32 chars, lowercase, start with a-z, contain no spaces, and use only a-z, 0-9, "_", "-", ".".`);
      } else if (dotCount > 1 || dashCount > 1 || underCount > 1) {
        ctx.fatal(scope, 'conformedName', 'DOC_NAME_PUNCTUATION_LIMIT', `conformedName "${name}" exceeds EDGAR filename rule (at most 1 ".", 1 "-", and 1 "_").`);
      }
      const lower = name.toLowerCase();
      if (seenNames.has(lower)) {
        ctx.fatal(scope, 'conformedName', 'DOC_NAME_DUPLICATE', `Duplicate exhibit conformedName "${name}" in the same filing.`);
      }
      seenNames.add(lower);
    }

    const docType = String(doc?.conformedDocumentType ?? '').trim().toUpperCase();
    if (!ALLOWED_DOC_TYPES.includes(docType)) {
      ctx.fatal(scope, 'conformedDocumentType', 'DOC_TYPE_MUST_BE_FULL', `conformedDocumentType "${docType || '(empty)'}" must be "FULL" per SEC X-17A-5 §4.8.`);
    }
    const description = checkAsciiField(ctx, scope, 'description', doc?.description, {
      required: false, maxLen: 255, pattern: XSD_PATTERNS.docDescType,
      patternMsg: 'description contains disallowed characters or exceeds 255 chars.'
    });
    const b64 = String(doc?.contentsBase64 ?? '').replace(/\s+/g, '');
    const isPlaceholder = Boolean(doc?.isPlaceholder);
    const isSyntheticDemo = Boolean(doc?.isSyntheticDemo);
    if (isPlaceholder && !b64) {
      ctx.fatal(scope, 'contents', 'DOC_PLACEHOLDER_NOT_ATTACHED', `CSV exhibit placeholder "${name || '(unnamed)'}" has no local file attached. Attach the actual local PDF/TXT/HTM/XML in Tab 2 (or remove the placeholder) before export.`);
    } else if (!b64) {
      ctx.fatal(scope, 'contents', 'DOC_CONTENTS_EMPTY', 'Exhibit Base64 payload is empty. Attach a local file or load synthetic demo payload.');
    } else if (b64.length % 4 !== 0 || !XSD_PATTERNS.base64Clean.test(b64)) {
      ctx.fatal(scope, 'contents', 'DOC_CONTENTS_INVALID_BASE64', 'Exhibit contents is not valid Base64.');
    }
    const conf = Boolean(doc?.confidentiality);
    if (conf) confidentialCount += 1;
    else publicCount += 1;
    // Preserve exact docType (never fallback to 'FULL') so repeated validation stays idempotently BLOCKED.
    docs.push({
      conformedName: name,
      conformedDocumentType: docType,
      description,
      contentsBase64: b64,
      confidentiality: conf,
      sourceByteSize: Math.floor((b64.length * 3) / 4),
      isPlaceholder: isPlaceholder && !b64,
      isSyntheticDemo
    });
  });

  if (confidentialCount > 0 && publicCount === 0) {
    ctx.warn('documents', 'confidentiality', 'RULE_17A5_E3_NO_PUBLIC_EXHIBIT', 'All exhibits are marked CONFIDENTIAL (true). Under SEC Rule 17a-5(e)(3), a public Statement of Financial Condition (confidentiality=false) is normally required alongside confidential schedules.');
  }
  return { docs, publicCount, confidentialCount };
}

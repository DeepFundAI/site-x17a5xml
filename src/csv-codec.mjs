// X17A5XML Local v1.0.1 — Multi-BD RFC-4180 CSV Importer, Starter Template & Redacted Batch Audit Summary CSV Exporter.
import {
  csvCell, redactPiiInText, safeCikDisplay, safeSubTypeDisplay, safeLiveTestDisplay, safeEdgarDateDisplay
} from './x17a5-pii-dates.mjs';
import { createEmptyFiling, createEmptyExhibit } from './x17a5-state.mjs';
import { ACCOUNTANT_TYPES } from './sec-x17a5-spec.mjs';

export function parseCsvRows(text) {
  // RFC-4180 strict: strip leading UTF-8 BOM only; NEVER convert curly quotes before splitting so Auto-Rescue audits them.
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', inQuotes = false, fieldQuoted = false, justClosedQuote = false, lineNum = 1, quoteStartLine = 1;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { cell += '"'; i += 1; }
        else { inQuotes = false; justClosedQuote = true; }
      } else {
        if (ch === '\n') lineNum += 1;
        else if (ch === '\r' && clean[i + 1] !== '\n') lineNum += 1;
        cell += ch;
      }
    } else if (justClosedQuote) {
      if (ch === ',') {
        row.push(cell); cell = ''; fieldQuoted = false; justClosedQuote = false;
      } else if (ch === '\r') {
        if (clean[i + 1] === '\n') i += 1;
        lineNum += 1;
        row.push(cell); rows.push(row); row = []; cell = ''; fieldQuoted = false; justClosedQuote = false;
      } else if (ch === '\n') {
        lineNum += 1;
        row.push(cell); rows.push(row); row = []; cell = ''; fieldQuoted = false; justClosedQuote = false;
      } else {
        return { ok: false, error: `Malformed CSV (RFC-4180): unexpected character after closing double quote at line ${lineNum}.` };
      }
    } else if (ch === '"') {
      if (cell.length === 0 && !fieldQuoted) {
        inQuotes = true;
        fieldQuoted = true;
        quoteStartLine = lineNum;
      } else {
        return { ok: false, error: `Malformed CSV (RFC-4180): unexpected bare double quote inside unquoted field at line ${lineNum}.` };
      }
    } else if (ch === ',') {
      row.push(cell); cell = ''; fieldQuoted = false;
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') i += 1;
      lineNum += 1;
      row.push(cell); rows.push(row); row = []; cell = ''; fieldQuoted = false;
    } else if (ch === '\n') {
      lineNum += 1;
      row.push(cell); rows.push(row); row = []; cell = ''; fieldQuoted = false;
    } else {
      cell += ch;
    }
  }
  if (inQuotes) {
    return { ok: false, error: `Malformed CSV: unclosed double quote starting at line ${quoteStartLine}.` };
  }
  if (cell.length > 0 || row.length > 0 || fieldQuoted) { row.push(cell); rows.push(row); }
  return { ok: true, rows: rows.filter((r) => r.some((c) => String(c).trim() !== '')) };
}

function normKey(s) {
  return String(s ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function parseBoolStrict(v, fallback, rowNum, colName) {
  const s = String(v ?? '').trim().toLowerCase();
  if (!s) return { ok: true, value: fallback };
  if (s === 'true' || s === '1' || s === 'y' || s === 'yes') return { ok: true, value: true };
  if (s === 'false' || s === '0' || s === 'n' || s === 'no') return { ok: true, value: false };
  return {
    ok: false,
    error: `Malformed CSV at row ${rowNum}, column "${colName}": invalid boolean "${String(v).trim()}" (expected true/false/1/0/yes/no/y/n).`
  };
}

const ALIASES = {
  clientRef: ['client_ref', 'client_id', 'ref'],
  crdNumber: ['crd_number', 'crd', 'finra_crd'],
  pcaobFirmId: ['pcaob_firm_id', 'pcaob_id', 'pcaob'],
  submissionType: ['submission_type', 'form_type', 'sub_type'],
  filerCik: ['filer_cik', 'cik'],
  filerCcc: ['filer_ccc', 'ccc'],
  liveTestFlag: ['live_test_flag', 'live_test', 'mode'],
  returnCopyFlag: ['return_copy_flag', 'return_copy'],
  confirmingCopyFlag: ['confirming_copy_flag', 'confirming_copy'],
  confirming008CopyNumber: ['confirming_008_copy_number', 'file_008', 'confirming008'],
  confirming026CopyNumber: ['confirming_026_copy_number', 'file_026', 'confirming026'],
  overrideInternetFlag: ['override_internet_flag', 'override_internet'],
  contactName: ['contact_name', 'edgar_contact_name'],
  contactPhone: ['contact_phone', 'edgar_contact_phone'],
  contactEmail: ['contact_email', 'edgar_contact_email'],
  notificationEmails: ['notification_emails', 'notifications'],
  periodBegin: ['period_begin', 'fy_begin'],
  periodEnd: ['period_end', 'fy_end', 'fye'],
  isBD: ['is_bd', 'broker_dealer'],
  sdType: ['sd_type', 'type_of_sd_registrant'],
  isOtcDerivatives: ['is_otc_derivatives', 'otc_derivatives'],
  isSubstitutedCompliance: ['is_substituted_compliance', 'substituted_compliance'],
  rawSubTypeOfSDText: ['sub_type_of_sd_text', 'sub_type_of_sd_registrant'],
  materialWeakness: ['material_weakness', 'mw'],
  amendmentDescription: ['amendment_description', 'amendment_desc'],
  brokerDealerName: ['broker_dealer_name', 'registrant_name', 'bd_name'],
  bdStreet1: ['bd_street1', 'street1', 'business_street1'],
  bdStreet2: ['bd_street2', 'street2', 'business_street2'],
  bdCity: ['bd_city', 'city', 'business_city'],
  bdState: ['bd_state_or_country', 'bd_state', 'state_or_country'],
  bdZip: ['bd_zip_code', 'bd_zip', 'zip_code'],
  contactPersonName: ['contact_person_name', 'finop_name'],
  contactPersonPhoneNumber: ['contact_person_phone', 'contact_person_phone_number', 'finop_phone'],
  accountantName: ['accountant_name', 'cpa_firm', 'auditor_name'],
  acctStreet1: ['acct_street1', 'cpa_street1'],
  acctStreet2: ['acct_street2', 'cpa_street2'],
  acctCity: ['acct_city', 'cpa_city'],
  acctState: ['acct_state_or_country', 'acct_state', 'cpa_state'],
  acctZip: ['acct_zip_code', 'acct_zip', 'cpa_zip'],
  accountantType: ['accountant_type', 'cpa_type'],
  includeOath: ['include_oath', 'include_oath_signature'],
  signPersonName: ['sign_person_name', 'signer_name'],
  entityName: ['entity_name', 'oath_entity_name'],
  signDate: ['sign_date', 'oath_sign_date'],
  explanation: ['oath_explanation', 'explanation'],
  signature: ['signature', 'oath_signature'],
  oathTitle: ['oath_title', 'signer_title'],
  confirmNotarizedFlag: ['confirm_notarized_flag', 'notarized'],
  publicExhibitName: ['public_exhibit_name', 'public_pdf'],
  confidentialExhibitName: ['confidential_exhibit_name', 'confidential_pdf']
};

const ALIAS_TO_CANONICAL = (() => {
  const map = new Map();
  for (const [canon, list] of Object.entries(ALIASES)) {
    for (const a of list) map.set(a, canon);
  }
  return map;
})();

export function importBatchCsv(csvText) {
  const parsed = parseCsvRows(csvText);
  if (!parsed.ok) return parsed;
  const rows = parsed.rows;
  if (rows.length < 2) return { ok: false, error: 'CSV requires a header row and at least 1 broker-dealer row.' };
  const rawHeaders = rows[0];
  const headers = rawHeaders.map(normKey);
  const unknownCols = [];
  const duplicateCols = [];
  const seenCanonical = new Map();
  headers.forEach((h, idx) => {
    const rawLabel = String(rawHeaders[idx] ?? '').trim() || `(column ${idx + 1})`;
    if (!h || !ALIAS_TO_CANONICAL.has(h)) {
      unknownCols.push(rawLabel);
      return;
    }
    const canon = ALIAS_TO_CANONICAL.get(h);
    if (seenCanonical.has(canon)) {
      duplicateCols.push(`${rawLabel} (duplicate of ${seenCanonical.get(canon)})`);
    } else {
      seenCanonical.set(canon, rawLabel);
    }
  });
  if (unknownCols.length > 0 || duplicateCols.length > 0) {
    const parts = [];
    if (unknownCols.length > 0) parts.push(`Unknown CSV column(s): ${unknownCols.join(', ')}`);
    if (duplicateCols.length > 0) parts.push(`Duplicate CSV column(s): ${duplicateCols.join(', ')}`);
    return { ok: false, error: `${parts.join('; ')}. Use only official X17A5XML CSV column headers.` };
  }
  const idxOf = (key) => {
    for (const a of ALIASES[key] || [key]) {
      const i = headers.indexOf(a);
      if (i !== -1) return i;
    }
    return -1;
  };
  const get = (r, k) => { const i = idxOf(k); return i >= 0 ? String(r[i] ?? '').trim() : ''; };
  const filings = [];
  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    const rowNum = i + 1;
    const rawSubSd = get(r, 'rawSubTypeOfSDText');
    const bRet = parseBoolStrict(get(r, 'returnCopyFlag'), false, rowNum, 'return_copy_flag');
    if (!bRet.ok) return bRet;
    const bConf = parseBoolStrict(get(r, 'confirmingCopyFlag'), false, rowNum, 'confirming_copy_flag');
    if (!bConf.ok) return bConf;
    const bOvr = parseBoolStrict(get(r, 'overrideInternetFlag'), false, rowNum, 'override_internet_flag');
    if (!bOvr.ok) return bOvr;
    const bIsBd = parseBoolStrict(get(r, 'isBD'), true, rowNum, 'is_bd');
    if (!bIsBd.ok) return bIsBd;
    const bIsOtc = parseBoolStrict(get(r, 'isOtcDerivatives'), false, rowNum, 'is_otc_derivatives');
    if (!bIsOtc.ok) return bIsOtc;
    const bIsSub = parseBoolStrict(get(r, 'isSubstitutedCompliance'), Boolean(rawSubSd), rowNum, 'is_substituted_compliance');
    if (!bIsSub.ok) return bIsSub;
    const bOath = parseBoolStrict(get(r, 'includeOath'), true, rowNum, 'include_oath');
    if (!bOath.ok) return bOath;

    const notifs = get(r, 'notificationEmails').split(';').map((x) => x.trim()).filter(Boolean);
    const pubName = get(r, 'publicExhibitName');
    const confName = get(r, 'confidentialExhibitName');
    const docs = [];
    // Never auto-inject synthetic PDFs on CSV import: create unattached placeholders that FATAL until real local files are attached.
    if (pubName) {
      docs.push(createEmptyExhibit({
        conformedName: pubName,
        description: 'Public Statement of Financial Condition (CSV placeholder — attach local PDF in Tab 2)',
        contentsBase64: '',
        confidentiality: false,
        sourceByteSize: 0,
        isPlaceholder: true,
        isSyntheticDemo: false
      }));
    }
    if (confName) {
      docs.push(createEmptyExhibit({
        conformedName: confName,
        description: 'Confidential Full Annual Report (CSV placeholder — attach local PDF in Tab 2)',
        contentsBase64: '',
        confidentiality: true,
        sourceByteSize: 0,
        isPlaceholder: true,
        isSyntheticDemo: false
      }));
    }
    const f = createEmptyFiling({
      meta: { clientRef: get(r, 'clientRef') || `BD-${String(i).padStart(3, '0')}`, crdNumber: get(r, 'crdNumber'), pcaobFirmId: get(r, 'pcaobFirmId') },
      header: {
        submissionType: get(r, 'submissionType') || 'X-17A-5',
        filerCik: get(r, 'filerCik'),
        filerCcc: get(r, 'filerCcc'),
        liveTestFlag: get(r, 'liveTestFlag') || 'TEST',
        returnCopyFlag: bRet.value,
        confirmingCopyFlag: bConf.value,
        confirming008CopyNumber: get(r, 'confirming008CopyNumber'),
        confirming026CopyNumber: get(r, 'confirming026CopyNumber'),
        overrideInternetFlag: bOvr.value,
        contactName: get(r, 'contactName'),
        contactPhone: get(r, 'contactPhone'),
        contactEmail: get(r, 'contactEmail'),
        includeNotifications: notifs.length > 0,
        notificationEmails: notifs
      },
      submission: {
        periodBegin: get(r, 'periodBegin'),
        periodEnd: get(r, 'periodEnd'),
        isBD: bIsBd.value,
        sdType: get(r, 'sdType'),
        isOtcDerivatives: bIsOtc.value,
        isSubstitutedCompliance: bIsSub.value,
        rawSubTypeOfSDText: rawSubSd,
        materialWeakness: get(r, 'materialWeakness') || 'N',
        amendmentDescription: get(r, 'amendmentDescription')
      },
      registrant: {
        brokerDealerName: get(r, 'brokerDealerName'),
        businessAddress: { street1: get(r, 'bdStreet1'), street2: get(r, 'bdStreet2'), city: get(r, 'bdCity'), stateOrCountry: get(r, 'bdState'), zipCode: get(r, 'bdZip') },
        contactPersonName: get(r, 'contactPersonName'),
        contactPersonPhoneNumber: get(r, 'contactPersonPhoneNumber')
      },
      accountant: {
        accountantName: get(r, 'accountantName'),
        accountantAddress: { street1: get(r, 'acctStreet1'), street2: get(r, 'acctStreet2'), city: get(r, 'acctCity'), stateOrCountry: get(r, 'acctState'), zipCode: get(r, 'acctZip') },
        accountantType: get(r, 'accountantType') || ACCOUNTANT_TYPES[0]
      },
      oath: {
        includeOathSignature: bOath.value,
        signPersonName: get(r, 'signPersonName'),
        entityName: get(r, 'entityName'),
        signDate: get(r, 'signDate'),
        explanation: get(r, 'explanation'),
        signature: get(r, 'signature'),
        oathTitle: get(r, 'oathTitle'),
        confirmNotarizedFlag: get(r, 'confirmNotarizedFlag')
      },
      includeDocuments: docs.length > 0,
      documents: docs
    });
    filings.push(f);
  }
  return { ok: true, filings, importedRows: filings.length };
}

export const STARTER_BATCH_CSV = [
  'client_ref,crd_number,pcaob_firm_id,submission_type,filer_cik,filer_ccc,live_test_flag,confirming_copy_flag,confirming_008_copy_number,confirming_026_copy_number,contact_name,contact_phone,contact_email,notification_emails,period_begin,period_end,is_bd,sd_type,is_otc_derivatives,is_substituted_compliance,material_weakness,amendment_description,broker_dealer_name,bd_street1,bd_street2,bd_city,bd_state_or_country,bd_zip_code,contact_person_name,contact_person_phone,accountant_name,acct_street1,acct_city,acct_state_or_country,acct_zip_code,accountant_type,include_oath,sign_person_name,entity_name,sign_date,signature,oath_title,confirm_notarized_flag,public_exhibit_name,confidential_exhibit_name',
  'BD-2025-ALPHA,148290,3412,X-17A-5,0001842105,ab12#cd9,TEST,false,,,Hannah Mercer,212-555-0140,finop-desk@example.com,audit-notify@example.com,01-01-2025,12-31-2025,true,,false,false,N,,Harborline Institutional Securities LLC,125 Broad Street,Floor 18,New York,NY,10004,Hannah Mercer,212-555-0140,Alder & Vance PCAOB Assurance LLP,200 Park Avenue,New York,NY,10166,Certified Public Accountant,true,Hannah Mercer,Harborline Institutional Securities LLC,02-26-2026,/s/ Hannah Mercer,Financial and Operations Principal,Y,public_sfc2025.pdf,conf_full2025.pdf',
  'BD-2025-AMEND,295104,3412,X-17A-5/A,0001920451,zx98@kp4,TEST,false,,,David Park,312-555-0188,compliance-mw@example.com,cpa-partner@example.com,01-01-2025,12-31-2025,true,,false,false,Y,"Amending Schedule I net capital haircut classification under Rule 17a-5(d).",Lakefront Clearing & Execution Corp,155 N Wacker Drive,Suite 2400,Chicago,IL,60606,David Park,312-555-0188,Midwest Broker-Dealer Audit LLP,1 South Dearborn Street,Chicago,IL,60603,Certified Public Accountant,true,David Park,Lakefront Clearing & Execution Corp,03-18-2026,/s/ David Park,Chief Financial Officer,,amend_pubsfc.pdf,amend_conffull.pdf'
].join('\r\n') + '\r\n';

export function buildRedactedBatchAuditCsv(batchVal) {
  const b = batchVal || {};
  const batchRo = b.redactOpts || {};
  const lines = [
    ['Section', 'ClientRef', 'Status', 'SubType', 'FilerCIK', 'CCC_Masked', 'CRD_OffXML', 'PCAOB_OffXML', 'BrokerDealerName', 'PeriodEnd', 'Rule17a5_60dDeadline', 'PubExhibits', 'ConfExhibits', 'Details'].map(csvCell).join(',')
  ];
  const pushRedactedRow = (cells, ro) => {
    const mergedRo = {
      ...ro,
      secrets: Array.from(new Set([...(batchRo.secrets || []), ...(ro?.secrets || [])]))
    };
    lines.push(cells.map((v) => csvCell(redactPiiInText(v, mergedRo))).join(','));
  };
  (b.results || []).forEach((r) => {
    const f = r.filing;
    const ro = r.redactOpts || batchRo;
    pushRedactedRow([
      'Filing', r.clientRef, r.status, safeSubTypeDisplay(f.header.submissionType),
      safeCikDisplay(f.header.filerCik), '********',
      f.meta.crdNumber || '', f.meta.pcaobFirmId || '',
      f.registrant.brokerDealerName, safeEdgarDateDisplay(f.submission.periodEnd),
      r.deadlineInfo?.deadline || 'INVALID', r.publicExhibits, r.confidentialExhibits,
      `Mode:${safeLiveTestDisplay(f.header.liveTestFlag)} MW:${f.submission.materialWeakness} Oath:${f.oath.includeOathSignature ? 'Y' : 'Omitted'} Notary:${f.oath.confirmNotarizedFlag || 'Omitted'} FATAL:${r.fatalCount} WARN:${r.warnCount}`
    ], ro);
  });
  (b.rescues || []).forEach((rc) => {
    pushRedactedRow([
      'Rescue', rc.clientRef, 'AUTO_RESCUE', rc.code, '', '********', '', '',
      `${rc.scope}.${rc.field}`, '', '', '', '',
      `"${rc.before}" -> "${rc.after}" (${rc.note})`
    ], batchRo);
  });
  (b.findings || []).forEach((item) => {
    pushRedactedRow([
      'Finding', item.clientRef, item.severity, item.code, '', '********', '', '',
      `${item.scope}.${item.field}`, '', '', '', '', item.message
    ], batchRo);
  });
  return lines.join('\r\n') + '\r\n';
}

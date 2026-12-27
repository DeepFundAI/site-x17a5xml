// X17A5XML Local v1.0.1 — Single-BD & Multi-BD Batch 3-XSD Structural Validator (Version 10 · EDGAR Release 26.1).
import {
  SUBMISSION_TYPES, LIVE_TEST_FLAGS, YES_NO_VALUES, REGISTRANT_SD_VALUES,
  ACCOUNTANT_TYPES, SUB_REGISTRANT_SD_VALUE, PDF_ERRATUM_SUB_SD_WITH_PERIOD,
  PDF_ERRATUM_ACCOUNTANT, XSD_PATTERNS
} from './sec-x17a5-spec.mjs';
import { computeRule17a5Deadline, redactPiiInText, safeCikDisplay } from './x17a5-pii-dates.mjs';
import { checkAsciiField, checkPhoneField, checkDateField, validateAddress, validateOath, validateExhibits } from './x17a5-validator-fields.mjs';

export function validateFiling(rawFiling, rowIndex = 0) {
  const f = rawFiling || {};
  const findings = [];
  const rescues = [];
  const clientRef = String(f.meta?.clientRef ?? '').trim() || `BD-${String(rowIndex + 1).padStart(3, '0')}`;
  const rawCcc = String(f.header?.filerCcc ?? '');
  const rawCik = String(f.header?.filerCik ?? '').trim();

  const ctx = {
    rescues,
    fatal: (scope, field, code, message) => findings.push({ severity: 'FATAL', clientRef, rowIndex, scope, field, code, message }),
    warn: (scope, field, code, message) => findings.push({ severity: 'WARN', clientRef, rowIndex, scope, field, code, message })
  };

  // Header
  const subType = String(f.header?.submissionType ?? '').trim();
  if (!SUBMISSION_TYPES.includes(subType)) {
    ctx.fatal('header', 'submissionType', 'INVALID_SUBMISSION_TYPE', `submissionType "${subType}" must be X-17A-5 or X-17A-5/A.`);
  }
  let filerCik = rawCik;
  if (!XSD_PATTERNS.cik.test(rawCik)) {
    ctx.fatal('header', 'filerCik', 'INVALID_CIK', 'filerCik must be 1 to 10 digits (zero-padded to 10 digits in XML).');
  } else {
    filerCik = rawCik.padStart(10, '0');
    if (filerCik !== rawCik) rescues.push({ code: 'CIK_ZERO_PAD', scope: 'header', field: 'filerCik', before: rawCik, after: filerCik, note: 'Left-padded CIK to 10 digits' });
  }
  if (!XSD_PATTERNS.cccLen.test(rawCcc) || !XSD_PATTERNS.cccHasDigit.test(rawCcc) || !XSD_PATTERNS.cccHasSpecial.test(rawCcc)) {
    ctx.fatal('header', 'filerCcc', 'INVALID_CCC', 'filerCcc must be exact 8 non-whitespace characters containing >=1 digit and >=1 special char (@, #, $, *).');
  }
  const liveTestFlag = String(f.header?.liveTestFlag ?? '').trim().toUpperCase();
  if (!LIVE_TEST_FLAGS.includes(liveTestFlag)) {
    ctx.fatal('header', 'liveTestFlag', 'INVALID_LIVE_TEST_FLAG', 'liveTestFlag must be TEST or LIVE.');
  } else if (liveTestFlag === 'LIVE') {
    ctx.warn('header', 'liveTestFlag', 'LIVE_MODE_SELECTED', 'liveTestFlag is LIVE. Run an EDGAR TEST submission first before LIVE filing.');
  }

  const returnCopyFlag = Boolean(f.header?.returnCopyFlag);
  const confirmingCopyFlag = Boolean(f.header?.confirmingCopyFlag);
  const overrideInternetFlag = Boolean(f.header?.overrideInternetFlag);
  const c008 = String(f.header?.confirming008CopyNumber ?? '').trim();
  const c026 = String(f.header?.confirming026CopyNumber ?? '').trim();

  // Submission registrant flags (check early so confirmingCopyNumber can verify BD/SD match)
  const isBD = Boolean(f.submission?.isBD);
  const sdType = String(f.submission?.sdType ?? '').trim();
  if (!REGISTRANT_SD_VALUES.includes(sdType)) {
    ctx.fatal('submission', 'typeOfSDRegistrant', 'INVALID_SD_TYPE', `Invalid typeOfSDRegistrant "${sdType}".`);
  }
  if (!isBD && !sdType) {
    ctx.fatal('submission', 'typeOfRegistrant', 'REGISTRANT_TYPE_REQUIRED', 'Select at least one registrant type: Broker-dealer or SBSD/MSBSP.');
  }
  const isOtc = Boolean(f.submission?.isOtcDerivatives);
  if (isOtc && !isBD) {
    ctx.fatal('submission', 'subTypeOfBDRegistrant', 'OTC_REQUIRES_BD', 'OTC derivatives dealer subtype is only allowed when Broker-dealer is selected.');
  }
  let isSubComp = Boolean(f.submission?.isSubstitutedCompliance);
  const rawSubSd = String(f.submission?.rawSubTypeOfSDText ?? '').trim();
  if (rawSubSd === PDF_ERRATUM_SUB_SD_WITH_PERIOD) {
    ctx.fatal('submission', 'subTypeOfSDRegistrant', 'SEC_PDF_ERRATUM_4_6_TRAILING_PERIOD', `SEC PDF §4.6 erratum detected (trailing period). eis_Form_17A_Filer.xsd requires exact string without period: "${SUB_REGISTRANT_SD_VALUE}".`);
    isSubComp = true;
  } else if (rawSubSd && rawSubSd !== SUB_REGISTRANT_SD_VALUE) {
    ctx.fatal('submission', 'subTypeOfSDRegistrant', 'INVALID_SUB_SD_TEXT', `subTypeOfSDRegistrant must be exact XSD string "${SUB_REGISTRANT_SD_VALUE}" (no trailing period).`);
  } else if (rawSubSd === SUB_REGISTRANT_SD_VALUE) {
    isSubComp = true;
  }
  if (isSubComp && (isBD || !sdType)) {
    ctx.fatal('submission', 'subTypeOfSDRegistrant', 'SUB_SD_CONFLICTS_WITH_BD', 'Substituted compliance order is only allowed when Broker-dealer is NOT selected and SBSD/MSBSP is selected.');
  }

  if (confirmingCopyFlag) {
    if (!c008 && !c026) {
      ctx.fatal('header', 'confirmingCopyFlag', 'CONFIRMING_COPY_NUMBER_REQUIRED', 'confirmingCopyFlag=true requires confirming008CopyNumber (008-...) and/or confirming026CopyNumber (026-...).');
    }
    if (c008 && (!XSD_PATTERNS.fileNumber.test(c008) || !XSD_PATTERNS.file008.test(c008))) {
      ctx.fatal('header', 'confirming008CopyNumber', 'INVALID_008_FILE_NUMBER', `confirming008CopyNumber "${c008}" must match SEC 008-xxxxx FILE_NUMBER_TYPE.`);
    }
    if (c026 && (!XSD_PATTERNS.fileNumber.test(c026) || !XSD_PATTERNS.file026.test(c026))) {
      ctx.fatal('header', 'confirming026CopyNumber', 'INVALID_026_FILE_NUMBER', `confirming026CopyNumber "${c026}" must match SEC 026-xxxxx FILE_NUMBER_TYPE.`);
    }
    if (isBD && !c008) ctx.warn('header', 'confirming008CopyNumber', 'BD_CONFIRMING_MISSING_008', 'Broker-dealer confirming copy normally provides a 008- file number.');
    if (sdType && !c026) ctx.warn('header', 'confirming026CopyNumber', 'SD_CONFIRMING_MISSING_026', 'SBSD/MSBSP confirming copy normally provides a 026- file number.');
  } else if (c008 || c026) {
    ctx.fatal('header', 'confirmingCopyFlag', 'RESIDUAL_CONFIRMING_COPY_NUMBER', 'Confirming copy file numbers must be empty when confirmingCopyFlag is false.');
  }

  const contactName = checkAsciiField(ctx, 'header', 'contactName', f.header?.contactName, { required: true, maxLen: 30, pattern: XSD_PATTERNS.nameType });
  const contactPhone = checkPhoneField(ctx, 'header', 'contactPhone', f.header?.contactPhone, { required: true, maxLen: 20, enforceEdgarPattern: true });
  const contactEmail = checkAsciiField(ctx, 'header', 'contactEmail', f.header?.contactEmail, { required: true, minLen: 4, maxLen: 80, pattern: XSD_PATTERNS.email, patternMsg: 'contactEmail must match INTERNET_ADDRESS_TYPE_X17A.' });

  const includeNotifications = Boolean(f.header?.includeNotifications);
  const rawNotifs = Array.isArray(f.header?.notificationEmails) ? f.header.notificationEmails.map((x) => String(x ?? '').trim()).filter(Boolean) : [];
  const notificationEmails = [];
  if (includeNotifications) {
    if (rawNotifs.length > 3) ctx.fatal('header', 'notificationEmails', 'NOTIFICATIONS_MAX_3', `EDGAR allows at most 3 notificationEmail entries (found ${rawNotifs.length}).`);
    const seenNotif = new Set();
    // Validate and retain ALL rawNotifs (never slice(0, 3)) so repeated validation remains idempotently BLOCKED.
    rawNotifs.forEach((em, idx) => {
      const cleanEm = checkAsciiField(ctx, 'header', `notificationEmail[${idx + 1}]`, em, { required: true, minLen: 4, maxLen: 80, pattern: XSD_PATTERNS.email, patternMsg: 'notificationEmail must match INTERNET_ADDRESS_TYPE_X17A.' });
      const kept = cleanEm || em;
      if (kept) {
        if (seenNotif.has(kept.toLowerCase())) ctx.warn('header', 'notificationEmails', 'DUPLICATE_NOTIFICATION_EMAIL', `Duplicate notificationEmail "${kept}".`);
        seenNotif.add(kept.toLowerCase());
        notificationEmails.push(kept);
      }
    });
  }

  // Period dates & 60-day Rule 17a-5 deadline
  const pBegin = checkDateField(ctx, 'submission', 'periodBegin', f.submission?.periodBegin, true);
  const pEnd = checkDateField(ctx, 'submission', 'periodEnd', f.submission?.periodEnd, true);
  if (pBegin.ok && pEnd.ok && pBegin.utcMs > pEnd.utcMs) {
    ctx.fatal('submission', 'periodEnd', 'PERIOD_RANGE_INVERTED', `periodBegin (${pBegin.canonical}) cannot be after periodEnd (${pEnd.canonical}).`);
  }
  const deadlineInfo = pEnd.ok ? computeRule17a5Deadline(pEnd.canonical) : { ok: false, deadline: 'INVALID', note: '' };

  const materialWeakness = String(f.submission?.materialWeakness ?? '').trim().toUpperCase();
  if (!YES_NO_VALUES.includes(materialWeakness)) {
    ctx.fatal('submission', 'materialWeakness', 'INVALID_MATERIAL_WEAKNESS', 'materialWeakness must be Y or N.');
  }
  const rawAmendDesc = String(f.submission?.amendmentDescription ?? '');
  let amendmentDescription = '';
  if (subType === 'X-17A-5/A') {
    amendmentDescription = checkAsciiField(ctx, 'submission', 'amendmentDescription', rawAmendDesc, { required: true, maxLen: 1000, allowNewlines: true });
  } else if (rawAmendDesc.trim()) {
    ctx.fatal('submission', 'amendmentDescription', 'AMENDMENT_DESC_FORBIDDEN_ON_ANNUAL', 'amendmentDescription is NA on annual X-17A-5 filings (allowed only on X-17A-5/A).');
  }

  // Registrant & Accountant
  const brokerDealerName = checkAsciiField(ctx, 'registrant', 'brokerDealerName', f.registrant?.brokerDealerName, { required: true, maxLen: 150 });
  const businessAddress = validateAddress(ctx, 'registrant.businessAddress', f.registrant?.businessAddress);
  const contactPersonName = checkAsciiField(ctx, 'registrant', 'contactPersonName', f.registrant?.contactPersonName, { required: true, maxLen: 100 });
  const contactPersonPhoneNumber = checkPhoneField(ctx, 'registrant', 'contactPersonPhoneNumber', f.registrant?.contactPersonPhoneNumber, { required: true, maxLen: 20, enforceEdgarPattern: false });

  const accountantName = checkAsciiField(ctx, 'accountant', 'accountantName', f.accountant?.accountantName, { required: true, maxLen: 150 });
  const accountantAddress = validateAddress(ctx, 'accountant.accountantAddress', f.accountant?.accountantAddress);
  const accountantType = String(f.accountant?.accountantType ?? '').trim();
  if (accountantType === PDF_ERRATUM_ACCOUNTANT) {
    ctx.fatal('accountant', 'accountantType', 'SEC_PDF_ERRATUM_4_7_ACCOUNTANT_ENUM', `SEC PDF §4.7 typo detected ("${PDF_ERRATUM_ACCOUNTANT}"). Use exact XSD enum: "${ACCOUNTANT_TYPES[1]}".`);
  } else if (!ACCOUNTANT_TYPES.includes(accountantType)) {
    ctx.fatal('accountant', 'accountantType', 'INVALID_ACCOUNTANT_TYPE', `accountantType must be one of the 2 exact eis_Form_17A_Filer.xsd enumerations.`);
  }

  const oath = validateOath(ctx, f.oath, isSubComp);
  const exhibitRes = validateExhibits(ctx, Boolean(f.includeDocuments), f.documents);

  const normalized = {
    meta: { clientRef, crdNumber: String(f.meta?.crdNumber ?? '').trim(), pcaobFirmId: String(f.meta?.pcaobFirmId ?? '').trim() },
    header: {
      submissionType: subType, filerCik, filerCcc: rawCcc, liveTestFlag,
      returnCopyFlag, confirmingCopyFlag,
      confirming008CopyNumber: c008,
      confirming026CopyNumber: c026,
      overrideInternetFlag, contactName, contactPhone, contactEmail,
      includeNotifications: includeNotifications && notificationEmails.length > 0,
      notificationEmails: includeNotifications ? notificationEmails : []
    },
    submission: {
      periodBegin: pBegin.canonical, periodEnd: pEnd.canonical, isBD, sdType,
      isOtcDerivatives: isOtc, isSubstitutedCompliance: isSubComp,
      rawSubTypeOfSDText: rawSubSd, materialWeakness,
      amendmentDescription: subType === 'X-17A-5/A' ? amendmentDescription : rawAmendDesc.trim()
    },
    registrant: { brokerDealerName, businessAddress, contactPersonName, contactPersonPhoneNumber },
    accountant: { accountantName, accountantAddress, accountantType },
    oath,
    includeDocuments: Boolean(f.includeDocuments) && exhibitRes.docs.length > 0,
    documents: exhibitRes.docs
  };

  const redactOpts = {
    secrets: rawCcc ? [rawCcc] : [],
    preserveCiks: [filerCik, safeCikDisplay(rawCik)].filter((x) => /^\d{10}$/.test(x)),
    preserveCrds: /^\d{1,8}$/.test(normalized.meta.crdNumber) ? [normalized.meta.crdNumber] : [],
    preservePcaobIds: /^\d{1,7}$/.test(normalized.meta.pcaobFirmId) ? [normalized.meta.pcaobFirmId] : [],
    preserveFileNos: [c008, c026].filter((x) => x && XSD_PATTERNS.fileNumber.test(x)),
    preserveDates: [pBegin.canonical, pEnd.canonical, oath.signDate, deadlineInfo.deadline, deadlineInfo.raw60d].filter((x) => x && XSD_PATTERNS.dateMmDdYyyy.test(x))
  };
  const maskRescueVal = (rc, rawText) => {
    const out = redactPiiInText(rawText, redactOpts);
    if (rc.code === 'PHONE_INTL_PLUS_RESCUE' && /\d{7,}/.test(out.replace(/\D/g, ''))) {
      return '[PHONE-REDACTED]';
    }
    return out;
  };
  const safeClientRef = redactPiiInText(clientRef, redactOpts);
  const cleanFindings = findings.map((item) => ({
    ...item,
    clientRef: safeClientRef,
    message: redactPiiInText(item.message, redactOpts)
  }));
  const cleanRescues = rescues.map((rc) => ({
    ...rc,
    clientRef: safeClientRef,
    before: maskRescueVal(rc, rc.before),
    after: maskRescueVal(rc, rc.after),
    note: redactPiiInText(rc.note, redactOpts)
  }));
  const fatalCount = cleanFindings.filter((x) => x.severity === 'FATAL').length;
  const warnCount = cleanFindings.filter((x) => x.severity === 'WARN').length;

  return {
    clientRef, rowIndex, filing: normalized, redactOpts, deadlineInfo,
    findings: cleanFindings, rescues: cleanRescues, fatalCount, warnCount,
    publicExhibits: exhibitRes.publicCount, confidentialExhibits: exhibitRes.confidentialCount,
    status: fatalCount === 0 ? 'READY' : 'BLOCKED'
  };
}

export function validateBatch(filings) {
  const list = Array.isArray(filings) ? filings : [];
  if (list.length === 0) {
    return {
      status: 'BLOCKED', results: [], findings: [{ severity: 'FATAL', clientRef: 'BATCH', rowIndex: -1, scope: 'batch', field: 'filings', code: 'BATCH_EMPTY', message: 'Batch contains 0 broker-dealer filings. Import a CSV or load a preset.' }],
      rescues: [], fatalCount: 1, warnCount: 0, readyCount: 0, blockedCount: 0,
      totalPublicExhibits: 0, totalConfidentialExhibits: 0, redactOpts: { secrets: [], preserveCiks: [], preserveCrds: [], preservePcaobIds: [], preserveFileNos: [], preserveDates: [] }
    };
  }
  const results = list.map((f, idx) => validateFiling(f, idx));
  const redactOpts = {
    secrets: Array.from(new Set(results.flatMap((r) => r.redactOpts.secrets))),
    preserveCiks: Array.from(new Set(results.flatMap((r) => r.redactOpts.preserveCiks))),
    preserveCrds: Array.from(new Set(results.flatMap((r) => r.redactOpts.preserveCrds))),
    preservePcaobIds: Array.from(new Set(results.flatMap((r) => r.redactOpts.preservePcaobIds))),
    preserveFileNos: Array.from(new Set(results.flatMap((r) => r.redactOpts.preserveFileNos))),
    preserveDates: Array.from(new Set(results.flatMap((r) => r.redactOpts.preserveDates)))
  };
  // Second-pass batch-wide redaction: ensures cross-BD CCC secrets (e.g. BD #2 CCC inside BD #1 fields) are masked everywhere.
  const seenRefs = new Map();
  const batchWarns = [];
  for (const r of results) {
    r.redactOpts = { ...r.redactOpts, secrets: redactOpts.secrets };
    r.findings = r.findings.map((item) => ({
      ...item,
      clientRef: redactPiiInText(item.clientRef, redactOpts),
      message: redactPiiInText(item.message, redactOpts)
    }));
    r.rescues = r.rescues.map((rc) => {
      const cleanBefore = redactPiiInText(rc.before, redactOpts);
      const cleanAfter = redactPiiInText(rc.after, redactOpts);
      return {
        ...rc,
        clientRef: redactPiiInText(rc.clientRef || r.clientRef, redactOpts),
        before: rc.code === 'PHONE_INTL_PLUS_RESCUE' && /\d{7,}/.test(cleanBefore.replace(/\D/g, '')) ? '[PHONE-REDACTED]' : cleanBefore,
        after: rc.code === 'PHONE_INTL_PLUS_RESCUE' && /\d{7,}/.test(cleanAfter.replace(/\D/g, '')) ? '[PHONE-REDACTED]' : cleanAfter,
        note: redactPiiInText(rc.note, redactOpts)
      };
    });
    const refKey = String(r.clientRef || '').trim().toLowerCase();
    if (refKey) {
      if (seenRefs.has(refKey)) {
        const w = {
          severity: 'WARN',
          clientRef: redactPiiInText(r.clientRef, redactOpts),
          rowIndex: r.rowIndex,
          scope: 'batch',
          field: 'clientRef',
          code: 'DUPLICATE_CLIENT_REF',
          message: `Duplicate clientRef "${redactPiiInText(r.clientRef, redactOpts)}" in batch; ZIP export will auto-suffix duplicate XML filenames (_2, _3).`
        };
        r.findings.push(w);
        r.warnCount += 1;
        batchWarns.push(w);
      } else {
        seenRefs.set(refKey, r.rowIndex);
      }
    }
  }
  const findings = results.flatMap((r) => r.findings);
  const rescues = results.flatMap((r) => r.rescues);
  const fatalCount = findings.filter((x) => x.severity === 'FATAL').length;
  const warnCount = findings.filter((x) => x.severity === 'WARN').length;
  const readyCount = results.filter((r) => r.status === 'READY').length;
  return {
    status: fatalCount === 0 && list.length > 0 ? 'READY' : 'BLOCKED',
    results, findings, rescues, fatalCount, warnCount,
    readyCount, blockedCount: list.length - readyCount,
    totalPublicExhibits: results.reduce((a, r) => a + r.publicExhibits, 0),
    totalConfidentialExhibits: results.reduce((a, r) => a + r.confidentialExhibits, 0),
    redactOpts
  };
}

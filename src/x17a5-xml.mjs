// X17A5XML Local v1.0.1 — Strict SEC Form X-17A-5 Part III XML v10 Generator (eis_Form_17A_Filer.xsd + eis_Common.xsd).
import {
  SPEC_META, REGISTRANT_BD_VALUE, SUB_REGISTRANT_BD_VALUE, SUB_REGISTRANT_SD_VALUE
} from './sec-x17a5-spec.mjs';
import { wrapBase64, maskCcc, redactPiiInText, safeCikDisplay } from './x17a5-pii-dates.mjs';

export function xmlEsc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tag(indent, name, val) {
  return `${indent}<${name}>${xmlEsc(val)}</${name}>`;
}

function emitAddress(lines, indent, wrapperTag, addr, pv) {
  lines.push(`${indent}<${wrapperTag}>`);
  lines.push(tag(`${indent}  `, 'com:street1', pv(addr.street1)));
  if (addr.street2) lines.push(tag(`${indent}  `, 'com:street2', pv(addr.street2)));
  lines.push(tag(`${indent}  `, 'com:city', pv(addr.city)));
  lines.push(tag(`${indent}  `, 'com:stateOrCountry', addr.stateOrCountry));
  lines.push(tag(`${indent}  `, 'com:zipCode', addr.zipCode));
  lines.push(`${indent}</${wrapperTag}>`);
}

// maskForPreview=true masks filerCcc as ********, redacts PII/phones/emails in preview, and truncates large Base64 payloads.
// Downloaded XML uses maskForPreview=false so EDGAR receives real filerCcc, full contact fields, and complete Base64 payloads.
export function buildX17a5Xml(filing, { maskForPreview = false, redactOpts = null } = {}) {
  const f = filing;
  const ro = redactOpts || {
    secrets: f.header?.filerCcc ? [f.header.filerCcc] : [],
    preserveCiks: [safeCikDisplay(f.header?.filerCik)].filter((x) => /^\d{10}$/.test(x)),
    preserveFileNos: [f.header?.confirming008CopyNumber, f.header?.confirming026CopyNumber].filter(Boolean),
    preserveDates: [f.submission?.periodBegin, f.submission?.periodEnd, f.oath?.signDate].filter(Boolean)
  };
  const pv = (v) => (maskForPreview ? redactPiiInText(v, ro) : v);
  const pvPhone = (v) => (maskForPreview ? (String(v ?? '').trim() ? '[PHONE-REDACTED]' : '') : v);
  const pvEmail = (v) => (maskForPreview ? (String(v ?? '').trim() ? '[EMAIL-REDACTED]' : '') : v);

  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<edgarSubmission xmlns="${SPEC_META.nsFiler}" xmlns:com="${SPEC_META.nsCommon}">`,
    '  <headerData>',
    tag('    ', 'submissionType', f.header.submissionType),
    '    <filerInfo>',
    '      <filer>',
    '        <filerCredentials>',
    tag('          ', 'filerCik', f.header.filerCik),
    tag('          ', 'filerCcc', maskForPreview ? maskCcc(f.header.filerCcc) : f.header.filerCcc),
    '        </filerCredentials>'
  ];

  if (f.header.confirmingCopyFlag) {
    if (f.header.confirming008CopyNumber) lines.push(tag('        ', 'confirming008CopyNumber', f.header.confirming008CopyNumber));
    if (f.header.confirming026CopyNumber) lines.push(tag('        ', 'confirming026CopyNumber', f.header.confirming026CopyNumber));
  }
  lines.push('      </filer>');
  lines.push(tag('      ', 'liveTestFlag', f.header.liveTestFlag));
  lines.push('      <flags>');
  lines.push(tag('        ', 'returnCopyFlag', f.header.returnCopyFlag ? 'true' : 'false'));
  lines.push(tag('        ', 'confirmingCopyFlag', f.header.confirmingCopyFlag ? 'true' : 'false'));
  lines.push(tag('        ', 'overrideInternetFlag', f.header.overrideInternetFlag ? 'true' : 'false'));
  lines.push('      </flags>');

  lines.push('      <contact>');
  lines.push(tag('        ', 'contactName', pv(f.header.contactName)));
  lines.push(tag('        ', 'contactPhone', pvPhone(f.header.contactPhone)));
  lines.push(tag('        ', 'contactEmail', pvEmail(f.header.contactEmail)));
  lines.push('      </contact>');

  if (f.header.includeNotifications && Array.isArray(f.header.notificationEmails) && f.header.notificationEmails.length > 0) {
    lines.push('      <notifications>');
    for (const em of f.header.notificationEmails.slice(0, 3)) {
      lines.push(tag('        ', 'notificationEmail', pvEmail(em)));
    }
    lines.push('      </notifications>');
  }

  lines.push('    </filerInfo>');
  lines.push('  </headerData>');
  lines.push('  <formData>');
  lines.push('    <submissionInformation>');
  lines.push(tag('      ', 'periodBegin', f.submission.periodBegin));
  lines.push(tag('      ', 'periodEnd', f.submission.periodEnd));
  lines.push('      <typeOfRegistrant>');
  if (f.submission.isBD) lines.push(tag('        ', 'typeOfBDRegistrant', REGISTRANT_BD_VALUE));
  if (f.submission.sdType) lines.push(tag('        ', 'typeOfSDRegistrant', f.submission.sdType));
  lines.push('      </typeOfRegistrant>');
  if (f.submission.isBD && f.submission.isOtcDerivatives) {
    lines.push(tag('      ', 'subTypeOfBDRegistrant', SUB_REGISTRANT_BD_VALUE));
  }
  if (!f.submission.isBD && f.submission.sdType && f.submission.isSubstitutedCompliance) {
    lines.push(tag('      ', 'subTypeOfSDRegistrant', SUB_REGISTRANT_SD_VALUE));
  }
  lines.push(tag('      ', 'materialWeakness', f.submission.materialWeakness));
  if (f.header.submissionType === 'X-17A-5/A' && f.submission.amendmentDescription) {
    lines.push(tag('      ', 'amendmentDescription', pv(f.submission.amendmentDescription)));
  }
  lines.push('    </submissionInformation>');

  lines.push('    <registrantIdentification>');
  lines.push(tag('      ', 'brokerDealerName', pv(f.registrant.brokerDealerName)));
  emitAddress(lines, '      ', 'businessAddress', f.registrant.businessAddress, pv);
  lines.push(tag('      ', 'contactPersonName', pv(f.registrant.contactPersonName)));
  lines.push(tag('      ', 'contactPersonPhoneNumber', pvPhone(f.registrant.contactPersonPhoneNumber)));
  lines.push('    </registrantIdentification>');

  lines.push('    <accountantIdentification>');
  lines.push(tag('      ', 'accountantName', pv(f.accountant.accountantName)));
  emitAddress(lines, '      ', 'accountantAddress', f.accountant.accountantAddress, pv);
  lines.push(tag('      ', 'accountantType', f.accountant.accountantType));
  lines.push('    </accountantIdentification>');

  if (f.oath.includeOathSignature) {
    lines.push('    <oathSignature>');
    lines.push(tag('      ', 'signPersonName', pv(f.oath.signPersonName)));
    lines.push(tag('      ', 'entityName', pv(f.oath.entityName)));
    lines.push(tag('      ', 'signDate', f.oath.signDate));
    if (f.oath.explanation) lines.push(tag('      ', 'explanation', pv(f.oath.explanation)));
    lines.push(tag('      ', 'signature', pv(f.oath.signature)));
    lines.push(tag('      ', 'oathTitle', pv(f.oath.oathTitle)));
    if (f.oath.confirmNotarizedFlag === 'Y' || f.oath.confirmNotarizedFlag === 'N') {
      lines.push(tag('      ', 'confirmNotarizedFlag', f.oath.confirmNotarizedFlag));
    }
    lines.push('    </oathSignature>');
  }
  lines.push('  </formData>');

  if (f.includeDocuments && Array.isArray(f.documents) && f.documents.length > 0) {
    lines.push('  <documents>');
    for (const doc of f.documents) {
      lines.push('    <com:document>');
      lines.push(tag('      ', 'com:conformedName', doc.conformedName));
      lines.push(tag('      ', 'com:conformedDocumentType', doc.conformedDocumentType));
      if (doc.description) lines.push(tag('      ', 'com:description', pv(doc.description)));
      const payload = maskForPreview && doc.contentsBase64.length > 120
        ? `${doc.contentsBase64.slice(0, 88)}... [Base64 truncated for UI preview; ${doc.contentsBase64.length} chars intact in download]`
        : wrapBase64(doc.contentsBase64, 76);
      lines.push(`      <com:contents>${payload}</com:contents>`);
      lines.push(tag('      ', 'com:confidentiality', doc.confidentiality ? 'true' : 'false'));
      lines.push('    </com:document>');
    }
    lines.push('  </documents>');
  }

  lines.push('</edgarSubmission>');
  return `${lines.join('\n')}\n`;
}

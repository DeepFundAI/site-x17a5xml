// X17A5XML Local v1.0.1 — Single-Boolean Filing State Model, Normalizer (Zero UI Deadlock) & Exhibit Factories.
import { ACCOUNTANT_TYPES } from './sec-x17a5-spec.mjs';
import { utf8ToBase64 } from './x17a5-pii-dates.mjs';

export function createEmptyAddress() {
  return { street1: '', street2: '', city: '', stateOrCountry: 'NY', zipCode: '' };
}

export function createEmptyExhibit(overrides = {}) {
  return {
    conformedName: 'public_sfc2025.pdf',
    conformedDocumentType: 'FULL',
    description: 'Public Statement of Financial Condition (Rule 17a-5(e)(3))',
    contentsBase64: '',
    confidentiality: false,
    sourceByteSize: 0,
    isPlaceholder: false,
    isSyntheticDemo: false,
    ...overrides
  };
}

export function makeSyntheticPdfBase64(title = 'Synthetic Statement of Financial Condition') {
  const safe = String(title).replace(/[()\\]/g, '');
  const stream = `BT /F1 10 Tf 40 760 Td (${safe} - Synthetic Demo Payload) Tj ET`;
  const pdf = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    'trailer << /Root 1 0 R >>\n%%EOF\n'
  ].join('\n');
  return utf8ToBase64(pdf);
}

export function createEmptyFiling(overrides = {}) {
  const base = {
    meta: {
      clientRef: 'BD-001',
      crdNumber: '',
      pcaobFirmId: ''
    },
    header: {
      submissionType: 'X-17A-5',
      filerCik: '',
      filerCcc: '',
      liveTestFlag: 'TEST',
      returnCopyFlag: false,
      confirmingCopyFlag: false,
      confirming008CopyNumber: '',
      confirming026CopyNumber: '',
      overrideInternetFlag: false,
      contactName: '',
      contactPhone: '',
      contactEmail: '',
      includeNotifications: false,
      notificationEmails: []
    },
    submission: {
      periodBegin: '01-01-2025',
      periodEnd: '12-31-2025',
      isBD: true,
      sdType: '',
      isOtcDerivatives: false,
      isSubstitutedCompliance: false,
      rawSubTypeOfSDText: '',
      materialWeakness: 'N',
      amendmentDescription: ''
    },
    registrant: {
      brokerDealerName: '',
      businessAddress: createEmptyAddress(),
      contactPersonName: '',
      contactPersonPhoneNumber: ''
    },
    accountant: {
      accountantName: '',
      accountantAddress: createEmptyAddress(),
      accountantType: ACCOUNTANT_TYPES[0]
    },
    oath: {
      includeOathSignature: true,
      signPersonName: '',
      entityName: '',
      signDate: '02-26-2026',
      explanation: '',
      signature: '',
      oathTitle: '',
      confirmNotarizedFlag: ''
    },
    includeDocuments: true,
    documents: []
  };
  return mergeDeep(base, overrides);
}

function mergeDeep(target, src) {
  if (!src || typeof src !== 'object') return target;
  for (const key of Object.keys(src)) {
    const val = src[key];
    if (Array.isArray(val)) target[key] = val.map((x) => (x && typeof x === 'object' ? { ...x } : x));
    else if (val && typeof val === 'object' && target[key] && typeof target[key] === 'object' && !Array.isArray(target[key])) {
      mergeDeep(target[key], val);
    } else if (val !== undefined) {
      target[key] = val;
    }
  }
  return target;
}

export function cloneFiling(f) {
  return JSON.parse(JSON.stringify(f));
}

// Single-boolean UI normalizer: clears mutually exclusive child values immediately when a parent switch turns off.
export function normalizeFilingInPlace(f) {
  if (!f) return f;
  if (f.header.submissionType !== 'X-17A-5/A') {
    f.submission.amendmentDescription = '';
  }
  if (!f.header.confirmingCopyFlag) {
    f.header.confirming008CopyNumber = '';
    f.header.confirming026CopyNumber = '';
  }
  if (!f.header.includeNotifications) {
    f.header.notificationEmails = [];
  } else if (!Array.isArray(f.header.notificationEmails)) {
    f.header.notificationEmails = [];
  }
  if (!f.submission.isBD) {
    f.submission.isOtcDerivatives = false;
  }
  if (f.submission.isBD || !f.submission.sdType) {
    f.submission.isSubstitutedCompliance = false;
    f.submission.rawSubTypeOfSDText = '';
  }
  if (!f.submission.isSubstitutedCompliance) {
    f.submission.rawSubTypeOfSDText = '';
    f.oath.includeOathSignature = true;
  }
  if (!f.oath.includeOathSignature) {
    f.oath.signPersonName = '';
    f.oath.entityName = '';
    f.oath.signDate = '';
    f.oath.explanation = '';
    f.oath.signature = '';
    f.oath.oathTitle = '';
    f.oath.confirmNotarizedFlag = '';
  }
  if (!f.includeDocuments) {
    f.documents = [];
  } else if (!Array.isArray(f.documents)) {
    f.documents = [];
  }
  return f;
}

export function createBatchState(filings = []) {
  return {
    filings: filings.map(cloneFiling),
    activeIndex: 0
  };
}

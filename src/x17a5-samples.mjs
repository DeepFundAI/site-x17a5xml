// X17A5XML Local v1.0.1 — 4 Compliant Synthetic Presets (All Pass .NET 3-XSD & Release 26.1, RFC 2606 @example.com emails).
import { ACCOUNTANT_TYPES } from './sec-x17a5-spec.mjs';
import { createEmptyFiling, createEmptyExhibit, makeSyntheticPdfBase64 } from './x17a5-state.mjs';

const DEMO_PUB_B64 = makeSyntheticPdfBase64('Statement of Financial Condition (Public Rule 17a-5(e)(3))');
const DEMO_CONF_B64 = makeSyntheticPdfBase64('Full Audited Annual Report & Net Capital Schedules (Confidential)');
const DEMO_AMEND_B64 = makeSyntheticPdfBase64('Amended Annual Report & Material Weakness Supplemental Schedule');
const DEMO_SUB_B64 = makeSyntheticPdfBase64('Substituted Compliance Home-Country Audited Annual Report');

function preset1StandardBd() {
  return createEmptyFiling({
    meta: { clientRef: 'BD-2025-ALPHA', crdNumber: '148290', pcaobFirmId: '3412' },
    header: {
      submissionType: 'X-17A-5',
      filerCik: '0001842105',
      filerCcc: 'ab12#cd9',
      liveTestFlag: 'TEST',
      returnCopyFlag: false,
      confirmingCopyFlag: false,
      overrideInternetFlag: false,
      contactName: 'Hannah Mercer',
      contactPhone: '212-555-0140',
      contactEmail: 'finop-desk@example.com',
      includeNotifications: true,
      notificationEmails: ['audit-notify@example.com']
    },
    submission: {
      periodBegin: '01-01-2025',
      periodEnd: '12-31-2025',
      isBD: true,
      sdType: '',
      isOtcDerivatives: false,
      isSubstitutedCompliance: false,
      materialWeakness: 'N'
    },
    registrant: {
      brokerDealerName: 'Harborline Institutional Securities LLC',
      businessAddress: { street1: '125 Broad Street', street2: 'Floor 18', city: 'New York', stateOrCountry: 'NY', zipCode: '10004' },
      contactPersonName: 'Hannah Mercer, FINOP',
      contactPersonPhoneNumber: '212-555-0140'
    },
    accountant: {
      accountantName: 'Alder & Vance PCAOB Assurance LLP',
      accountantAddress: { street1: '200 Park Avenue', street2: 'Suite 3100', city: 'New York', stateOrCountry: 'NY', zipCode: '10166' },
      accountantType: ACCOUNTANT_TYPES[0]
    },
    oath: {
      includeOathSignature: true,
      signPersonName: 'Hannah Mercer',
      entityName: 'Harborline Institutional Securities LLC',
      signDate: '02-26-2026',
      explanation: '',
      signature: '/s/ Hannah Mercer',
      oathTitle: 'Financial and Operations Principal',
      confirmNotarizedFlag: 'Y'
    },
    includeDocuments: true,
    documents: [
      createEmptyExhibit({ conformedName: 'public_sfc2025.pdf', description: 'Public Statement of Financial Condition', contentsBase64: DEMO_PUB_B64, confidentiality: false, isSyntheticDemo: true }),
      createEmptyExhibit({ conformedName: 'conf_full2025.pdf', description: 'Confidential Full Annual Report & Exemption Report', contentsBase64: DEMO_CONF_B64, confidentiality: true, isSyntheticDemo: true })
    ]
  });
}

function preset2AmendmentRel261() {
  return createEmptyFiling({
    meta: { clientRef: 'BD-2025-AMEND', crdNumber: '295104', pcaobFirmId: '3412' },
    header: {
      submissionType: 'X-17A-5/A',
      filerCik: '0001920451',
      filerCcc: 'zx98@kp4',
      liveTestFlag: 'TEST',
      returnCopyFlag: true,
      confirmingCopyFlag: false,
      overrideInternetFlag: false,
      contactName: 'David Park',
      contactPhone: '312-555-0188',
      contactEmail: 'compliance-mw@example.com',
      includeNotifications: true,
      notificationEmails: ['cpa-partner@example.com', 'finop-backup@example.com']
    },
    submission: {
      periodBegin: '01-01-2025',
      periodEnd: '12-31-2025',
      isBD: true,
      sdType: '',
      isOtcDerivatives: false,
      isSubstitutedCompliance: false,
      materialWeakness: 'Y',
      amendmentDescription: 'Amending Part III Schedule I net capital haircut classification and attaching updated PCAOB compliance report remediation note under Rule 17a-5(d).'
    },
    registrant: {
      brokerDealerName: 'Lakefront Clearing & Execution Corp',
      businessAddress: { street1: '155 N Wacker Drive', street2: 'Suite 2400', city: 'Chicago', stateOrCountry: 'IL', zipCode: '60606' },
      contactPersonName: 'David Park',
      contactPersonPhoneNumber: '312-555-0188'
    },
    accountant: {
      accountantName: 'Midwest Broker-Dealer Audit LLP',
      accountantAddress: { street1: '1 South Dearborn Street', street2: '', city: 'Chicago', stateOrCountry: 'IL', zipCode: '60603' },
      accountantType: ACCOUNTANT_TYPES[0]
    },
    oath: {
      includeOathSignature: true,
      signPersonName: 'David Park',
      entityName: 'Lakefront Clearing & Execution Corp',
      signDate: '03-18-2026',
      explanation: 'Release 26.1 oath filed without notarization flag per updated SEC Rule 17a-5(e)(2) guidance.',
      signature: '/s/ David Park',
      oathTitle: 'Chief Financial Officer',
      confirmNotarizedFlag: ''
    },
    includeDocuments: true,
    documents: [
      createEmptyExhibit({ conformedName: 'amend_pubsfc.pdf', description: 'Amended Public Statement of Financial Condition', contentsBase64: DEMO_PUB_B64, confidentiality: false, isSyntheticDemo: true }),
      createEmptyExhibit({ conformedName: 'amend_conffull.pdf', description: 'Amended Confidential Full Report & Material Weakness Note', contentsBase64: DEMO_AMEND_B64, confidentiality: true, isSyntheticDemo: true })
    ]
  });
}

function preset3ForeignSbsdSubCompliance() {
  return createEmptyFiling({
    meta: { clientRef: 'SBSD-UK-2025', crdNumber: 'N/A', pcaobFirmId: '8821' },
    header: {
      submissionType: 'X-17A-5',
      filerCik: '0001775310',
      filerCcc: 'uk77$mn2',
      liveTestFlag: 'TEST',
      returnCopyFlag: false,
      confirmingCopyFlag: false,
      overrideInternetFlag: false,
      contactName: 'Claire Sterling',
      contactPhone: '44-20-7946-0192',
      contactEmail: 'london-sbsd@example.com',
      includeNotifications: false,
      notificationEmails: []
    },
    submission: {
      periodBegin: '01-01-2025',
      periodEnd: '12-31-2025',
      isBD: false,
      sdType: 'Security-based swap dealer',
      isOtcDerivatives: false,
      isSubstitutedCompliance: true,
      materialWeakness: 'N'
    },
    registrant: {
      brokerDealerName: 'Thames Valley Derivatives PLC',
      businessAddress: { street1: '25 Cabot Square', street2: 'Canary Wharf', city: 'London', stateOrCountry: 'X0', zipCode: 'E14 4QA' },
      contactPersonName: 'Claire Sterling',
      contactPersonPhoneNumber: '44-20-7946-0192'
    },
    accountant: {
      accountantName: 'Bishopsgate Chartered Assurance LLP',
      accountantAddress: { street1: '100 Bishopsgate', street2: '', city: 'London', stateOrCountry: 'X0', zipCode: 'EC2N 4AG' },
      accountantType: ACCOUNTANT_TYPES[1]
    },
    oath: { includeOathSignature: false, signPersonName: '', entityName: '', signDate: '', explanation: '', signature: '', oathTitle: '', confirmNotarizedFlag: '' },
    includeDocuments: true,
    documents: [
      createEmptyExhibit({ conformedName: 'uk_subcomp.pdf', description: 'UK Substituted Compliance Public Financial Statement', contentsBase64: DEMO_SUB_B64, confidentiality: false, isSyntheticDemo: true })
    ]
  });
}

function preset4DualBdOtcConfirming() {
  return createEmptyFiling({
    meta: { clientRef: 'BD-OTC-DUAL03', crdNumber: '164002', pcaobFirmId: '3412' },
    header: {
      submissionType: 'X-17A-5',
      filerCik: '0001654321',
      filerCcc: 'otc4*qx8',
      liveTestFlag: 'TEST',
      returnCopyFlag: false,
      confirmingCopyFlag: true,
      confirming008CopyNumber: '008-69142',
      confirming026CopyNumber: '026-00419',
      overrideInternetFlag: false,
      contactName: 'Marcus Chen',
      contactPhone: '415-555-0177',
      contactEmail: 'dual-reg-finop@example.com',
      includeNotifications: true,
      notificationEmails: ['pcaob-batch@example.com']
    },
    submission: {
      periodBegin: '01-01-2025',
      periodEnd: '12-31-2025',
      isBD: true,
      sdType: 'Major security-based swap participant',
      isOtcDerivatives: true,
      isSubstitutedCompliance: false,
      materialWeakness: 'N'
    },
    registrant: {
      brokerDealerName: 'Pacific Ridge OTC & Securities LLC',
      businessAddress: { street1: '555 California Street', street2: 'Suite 4100', city: 'San Francisco', stateOrCountry: 'CA', zipCode: '94104' },
      contactPersonName: 'Marcus Chen',
      contactPersonPhoneNumber: '415-555-0177'
    },
    accountant: {
      accountantName: 'Alder & Vance PCAOB Assurance LLP',
      accountantAddress: { street1: '200 Park Avenue', street2: 'Suite 3100', city: 'New York', stateOrCountry: 'NY', zipCode: '10166' },
      accountantType: ACCOUNTANT_TYPES[0]
    },
    oath: {
      includeOathSignature: true,
      signPersonName: 'Marcus Chen',
      entityName: 'Pacific Ridge OTC & Securities LLC',
      signDate: '02-27-2026',
      explanation: '',
      signature: '/s/ Marcus Chen',
      oathTitle: 'Managing Director & FINOP',
      confirmNotarizedFlag: 'Y'
    },
    includeDocuments: true,
    documents: [
      createEmptyExhibit({ conformedName: 'otc_pubsfc.pdf', description: 'Public Statement of Financial Condition', contentsBase64: DEMO_PUB_B64, confidentiality: false, isSyntheticDemo: true }),
      createEmptyExhibit({ conformedName: 'otc_conffull.pdf', description: 'Confidential Annual Audit & OTC Risk Schedules', contentsBase64: DEMO_CONF_B64, confidentiality: true, isSyntheticDemo: true })
    ]
  });
}

export const PRESET_CATALOG = Object.freeze([
  { id: 'multi-bd-cpa-batch', label: '4. Multi-BD CPA Firm Batch (3 BDs: Annual + Amendment + Dual OTC Confirming)', build: () => [preset1StandardBd(), preset2AmendmentRel261(), preset4DualBdOtcConfirming()] },
  { id: 'standard-bd', label: '1. Standard BD Annual (X-17A-5 · Public SFC + Confidential Full)', build: () => [preset1StandardBd()] },
  { id: 'amendment-rel261', label: '2. BD Amendment w/ Material Weakness (X-17A-5/A · Rel 26.1 Omitted Notary)', build: () => [preset2AmendmentRel261()] },
  { id: 'foreign-sbsd', label: '3. Foreign SBSD Substituted Compliance (X0 UK · Non-US CPA · No Oath)', build: () => [preset3ForeignSbsdSubCompliance()] }
]);

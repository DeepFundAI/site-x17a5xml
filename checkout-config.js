// X17A5XML Local v1.0.1 Free Preview configuration.
// Hard-locked to free_preview: checkoutEnabled/salesEnabled/paymentsEnabled = false, zero external network calls.
window.X17A5XML_CHECKOUT_CONFIG = Object.freeze({
  productSlug: 'x17a5xml-local',
  productName: 'X17A5XML Local',
  version: '1.0.1',
  specVersion: 'Version 10 (March 2026 · EDGAR Release 26.1)',
  launchPhase: 'free_preview',
  checkoutEnabled: false,
  salesEnabled: false,
  paymentsEnabled: false,
  checkoutUrl: '',
  domain: 'https://x17a5xml.deepfundai.com',
  supportEmail: 'support@deepfundai.com',
  relatedUtilities: Object.freeze([
    Object.freeze({
      slug: 'edgar24f2-local',
      name: 'EDGAR24F2 Local',
      url: 'https://edgar24f2.deepfundai.com/',
      summary: 'Offline SEC Form 24F-2NT & 24F-2NT/A multi-series XML v2.2 compiler & BigInt fee reconciler.'
    }),
    Object.freeze({
      slug: 'npxsheet-local',
      name: 'NPXSheet Local',
      url: 'https://npxsheet.deepfundai.com/',
      summary: 'Offline SEC Form N-PX XML v3.1 dual-XSD primary & proxy voting table validator.'
    })
  ]),
  plans: Object.freeze([
    Object.freeze({
      id: 'solo',
      name: 'Solo Broker-Dealer',
      priceUsd: 49,
      billing: 'one-time',
      checkoutUrl: '',
      anchorNote: 'One-time offline preflight & XML packager vs. $149-$300+ per-filing EDGAR agent fees.',
      summary: 'One-time browser-local license for individual SEC-registered broker-dealers, OTC derivatives dealers, or SBSDs preparing annual Form X-17A-5 Part III XML v10 filings offline.',
      includes: Object.freeze([
        'Both SEC Form X-17A-5 Part III submission types: X-17A-5 (Annual) & X-17A-5/A (Amendment)',
        'Full 3-XSD schema & Release 26.1 checks (optional confirmNotarizedFlag, MM-DD-YYYY dates, 8-char CCC)',
        'Rule 17a-5(e)(3) Public vs. Confidential attachment manifest & 32-char conformedName validation',
        'Zero external uploads enforced by CSP connect-src none + CCC-masked A4 Vector Audit PDF'
      ])
    }),
    Object.freeze({
      id: 'pcaob-cpa-batch',
      name: 'PCAOB CPA Firm Batch',
      priceUsd: 69,
      billing: 'one-time',
      seats: 'unlimited-clients',
      checkoutUrl: '',
      anchorNote: 'Flat one-time offline license vs. $2,000-$10,000+/yr commercial EDGAR suites.',
      summary: 'Unlimited broker-dealer clients for PCAOB-registered CPA firms and FinOp compliance consultants compiling multi-BD CSV batches offline before EDGAR submission.',
      includes: Object.freeze([
        'Multi-BD CSV batch import & per-client XML v10 compilation (eliminating single-BD OnlineForms re-keying)',
        'Strict Public vs. Confidential Rule 17a-5(e)(3) split audit & MIME/Base64 attachment preflight',
        'Full CCC masking (********) + free-text PII redaction across UI, Audit CSV & A4 Vector PDF',
        'Auditable Unicode Auto-Rescue ledger & residual non-ASCII FATAL gate before EDGAR TEST filing'
      ])
    })
  ]),
  inquiryTemplate:
    'Subject: X17A5XML Local v1.0.1 License Inquiry\n\nPlan Interest: [Solo Broker-Dealer ($49 one-time) / PCAOB CPA Firm Batch ($69 one-time)]\nTeam Role: [PCAOB CPA Audit Firm / FinOp Consultant / Broker-Dealer Compliance / Legal Counsel]\nBroker-Dealer Clients per Year: [e.g., 1-50 BDs]\nNotes: ',
  legalDisclaimer:
    'Independent offline utility — not affiliated with, endorsed by, or operated by the U.S. Securities and Exchange Commission (SEC), EDGAR, FINRA, or the Public Company Accounting Oversight Board (PCAOB). Single broker-dealers may file one report at a time for free via SEC EDGAR OnlineForms; X17A5XML Local focuses on offline multi-BD CSV batch compilation and Rule 17a-5(e)(3) preflight. Always run an EDGAR TEST submission before LIVE filing.'
});

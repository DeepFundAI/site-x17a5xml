// X17A5XML Local v1.0.1 — Tab 2: Single-BD Facing Page, Single-Boolean Conditionals, Release 26.1 Oath & Exhibits.
import { el, clearEl, makeField, makeCheckbox, makeSelect } from './ui-helpers.mjs';
import {
  SUBMISSION_TYPES, LIVE_TEST_FLAGS, REGISTRANT_SD_VALUES, ACCOUNTANT_TYPES,
  COMMON_STATE_OPTIONS, YES_NO_VALUES, SUB_REGISTRANT_SD_VALUE, PDF_ERRATUM_SUB_SD_WITH_PERIOD
} from './sec-x17a5-spec.mjs';
import { computeRule17a5Deadline } from './x17a5-pii-dates.mjs';
import { normalizeFilingInPlace } from './x17a5-state.mjs';
import { buildExhibitsCard } from './ui-exhibits-panel.mjs';

function txtIn(val, onInput, attrs = {}) {
  const inp = el('input', { type: 'text', value: val ?? '', ...attrs });
  inp.addEventListener('input', () => onInput(inp.value));
  return inp;
}

function buildAddressGrid(prefix, addr, actions) {
  const stateListId = `dl_${prefix}_states`;
  const dl = el('datalist', { id: stateListId }, COMMON_STATE_OPTIONS.map(([c, lbl]) => el('option', { value: c, textContent: lbl })));
  return el('div', { className: 'form-grid mt-12' },
    makeField('Street 1 * (<=40)', txtIn(addr.street1, (v) => { addr.street1 = v; actions.markDirty(); }, { maxlength: 40 })),
    makeField('Street 2 (opt, <=40)', txtIn(addr.street2, (v) => { addr.street2 = v; actions.markDirty(); }, { maxlength: 40 })),
    makeField('City * (<=30)', txtIn(addr.city, (v) => { addr.city = v; actions.markDirty(); }, { maxlength: 30 })),
    makeField('EDGAR State/Country * (2-char)', el('div', {}, txtIn(addr.stateOrCountry, (v) => { addr.stateOrCountry = v; actions.markDirty(); }, { maxlength: 6, list: stateListId }), dl), 'Use EDGAR codes (NY, DC, X0=UK, 2M=DE) — NOT ISO US-NY.'),
    makeField('ZIP / Postal * (<=10)', txtIn(addr.zipCode, (v) => { addr.zipCode = v; actions.markDirty(); }, { maxlength: 10 }))
  );
}

export function renderFilingTab(container, state, actions) {
  clearEl(container);
  if (!state.filings.length) {
    container.appendChild(el('div', { className: 'card' }, el('div', { className: 'notice notice-warn', textContent: 'No active broker-dealer in RAM. Load a preset or add a row in Tab 1.' })));
    return;
  }
  const idx = Math.max(0, Math.min(state.activeIndex, state.filings.length - 1));
  state.activeIndex = idx;
  const f = state.filings[idx];
  const dl = computeRule17a5Deadline(f.submission.periodEnd);

  // Active BD switcher bar + Off-XML audit tracking
  const switcher = makeSelect(
    state.filings.map((item, i) => [String(i), `#${i + 1} ${item.meta.clientRef || 'BD'} — ${item.registrant.brokerDealerName || '(Untitled)'}`]),
    String(idx),
    (val) => { state.activeIndex = Number(val); actions.renderAll(); },
    'activeBdSelect'
  );
  container.appendChild(el('div', { className: 'card' },
    el('div', { className: 'card-head' },
      el('h2', { textContent: `Editing Broker-Dealer #${idx + 1} of ${state.filings.length}` }),
      el('div', { className: 'toolbar' }, switcher)
    ),
    el('div', { className: 'form-grid' },
      makeField('Client Ref (Off-XML Audit)', txtIn(f.meta.clientRef, (v) => { f.meta.clientRef = v; actions.markDirty(); })),
      makeField('FINRA CRD # (Off-XML Audit)', txtIn(f.meta.crdNumber, (v) => { f.meta.crdNumber = v; actions.markDirty(); })),
      makeField('PCAOB Firm ID (Off-XML Audit)', txtIn(f.meta.pcaobFirmId, (v) => { f.meta.pcaobFirmId = v; actions.markDirty(); }), 'Never emitted into XML (no tag in eis_Form_17A_Filer.xsd).')
    )
  ));

  // Header Data card
  const headerCard = el('div', { className: 'card' },
    el('div', { className: 'card-head' }, el('h2', { textContent: 'EDGAR Header (<headerData>) & Credentials' })),
    el('div', { className: 'form-grid-4' },
      makeField('Submission Type *', makeSelect(SUBMISSION_TYPES, f.header.submissionType, (v) => {
        f.header.submissionType = v; normalizeFilingInPlace(f); actions.markDirty(); actions.renderAll();
      }, 'selSubmissionType')),
      makeField('Filer CIK * (10 digits)', txtIn(f.header.filerCik, (v) => { f.header.filerCik = v; actions.markDirty(); }, { maxlength: 10, id: 'inFilerCik' })),
      makeField('Filer CCC * (8 chars, masked in UI)', txtIn(f.header.filerCcc, (v) => { f.header.filerCcc = v; actions.markDirty(); }, { type: 'password', maxlength: 12, id: 'inFilerCcc', autocomplete: 'off' }), 'Included in downloaded .xml only; masked ******** in UI/CSV/PDF.'),
      makeField('Live / Test Flag *', makeSelect(LIVE_TEST_FLAGS, f.header.liveTestFlag, (v) => { f.header.liveTestFlag = v; actions.markDirty(); }, 'selLiveTest'))
    ),
    el('div', { className: 'toolbar mt-12' },
      makeCheckbox('Return Copy', f.header.returnCopyFlag, (v) => { f.header.returnCopyFlag = v; actions.markDirty(); }),
      makeCheckbox('Confirming Copy (008-/026-)', f.header.confirmingCopyFlag, (v) => {
        f.header.confirmingCopyFlag = v; normalizeFilingInPlace(f); actions.markDirty(); actions.renderAll();
      }, 'cbConfirmingCopy'),
      makeCheckbox('Override Internet', f.header.overrideInternetFlag, (v) => { f.header.overrideInternetFlag = v; actions.markDirty(); }),
      makeCheckbox('Notifications (0-3 emails)', f.header.includeNotifications, (v) => {
        f.header.includeNotifications = v; normalizeFilingInPlace(f); actions.markDirty(); actions.renderAll();
      }, 'cbNotifications')
    )
  );
  if (f.header.confirmingCopyFlag || f.header.confirming008CopyNumber || f.header.confirming026CopyNumber) {
    headerCard.appendChild(el('div', { className: 'form-grid-2 mt-12' },
      makeField('Confirming 008 File # (BD)', txtIn(f.header.confirming008CopyNumber, (v) => { f.header.confirming008CopyNumber = v; actions.markDirty(); }, { placeholder: '008-69142', id: 'inConfirm008' })),
      makeField('Confirming 026 File # (SD)', txtIn(f.header.confirming026CopyNumber, (v) => { f.header.confirming026CopyNumber = v; actions.markDirty(); }, { placeholder: '026-00419', id: 'inConfirm026' }))
    ));
  }
  headerCard.appendChild(el('div', { className: 'form-grid mt-12' },
    makeField('EDGAR Contact Name * (<=30)', txtIn(f.header.contactName, (v) => { f.header.contactName = v; actions.markDirty(); }, { maxlength: 30, id: 'inContactName' })),
    makeField('EDGAR Contact Phone * (<=20)', txtIn(f.header.contactPhone, (v) => { f.header.contactPhone = v; actions.markDirty(); }, { maxlength: 20, id: 'inContactPhone' }), 'Leading "+" is auto-rescued to "00" for EDGAR_PHONE_TYPE.'),
    makeField('EDGAR Contact Email *', txtIn(f.header.contactEmail, (v) => { f.header.contactEmail = v; actions.markDirty(); }, { maxlength: 80, id: 'inContactEmail' }))
  ));
  if (f.header.includeNotifications || (Array.isArray(f.header.notificationEmails) && f.header.notificationEmails.length > 0)) {
    headerCard.appendChild(el('div', { className: 'mt-12' },
      makeField('Notification Emails (semicolon-separated, max 3)', txtIn((f.header.notificationEmails || []).join('; '), (v) => {
        f.header.notificationEmails = v.split(';').map((x) => x.trim()).filter(Boolean);
        actions.markDirty();
      }, { placeholder: 'audit@example.com; finop@example.com', id: 'inNotifEmails' }))
    ));
  }
  container.appendChild(headerCard);

  // Submission Information & Registrant / Accountant
  const subCard = el('div', { className: 'card' },
    el('div', { className: 'card-head' },
      el('h2', { textContent: 'Submission Info (<submissionInformation>)' }),
      el('span', { className: 'pill pill-ok', textContent: dl.ok ? `60-Day Rule 17a-5 Due: ${dl.deadline}` : '60-Day Due: Invalid Date' })
    ),
    el('div', { className: 'form-grid-4' },
      makeField('Period Begin * (MM-DD-YYYY)', txtIn(f.submission.periodBegin, (v) => { f.submission.periodBegin = v; actions.markDirty(); }, { placeholder: '01-01-2025' })),
      makeField('Period End * (MM-DD-YYYY)', txtIn(f.submission.periodEnd, (v) => { f.submission.periodEnd = v; actions.markDirty(); }, { placeholder: '12-31-2025' })),
      makeField('SD / MSBSP Type (opt)', makeSelect(REGISTRANT_SD_VALUES.map((x) => [x, x || 'None']), f.submission.sdType, (v) => {
        f.submission.sdType = v; normalizeFilingInPlace(f); actions.markDirty(); actions.renderAll();
      }, 'selSdType')),
      makeField('Material Weakness *', makeSelect(YES_NO_VALUES, f.submission.materialWeakness, (v) => { f.submission.materialWeakness = v; actions.markDirty(); }, 'selMw'))
    ),
    el('div', { className: 'toolbar mt-12' },
      makeCheckbox('Broker-dealer', f.submission.isBD, (v) => {
        f.submission.isBD = v; normalizeFilingInPlace(f); actions.markDirty(); actions.renderAll();
      }, 'cbIsBD'),
      (f.submission.isBD || f.submission.isOtcDerivatives) ? makeCheckbox('OTC derivatives dealer', f.submission.isOtcDerivatives, (v) => { f.submission.isOtcDerivatives = v; actions.markDirty(); }, 'cbIsOtc') : null,
      ((!f.submission.isBD && f.submission.sdType) || f.submission.isSubstitutedCompliance || Boolean(f.submission.rawSubTypeOfSDText)) ? makeCheckbox('Substituted compliance order (exact no-period XSD)', f.submission.isSubstitutedCompliance, (v) => {
        f.submission.isSubstitutedCompliance = v; normalizeFilingInPlace(f); actions.markDirty(); actions.renderAll();
      }, 'cbSubComp') : null
    )
  );
  if (f.submission.isSubstitutedCompliance || Boolean(f.submission.rawSubTypeOfSDText)) {
    const rawSubVal = f.submission.rawSubTypeOfSDText || (f.submission.isSubstitutedCompliance ? SUB_REGISTRANT_SD_VALUE : '');
    const subTextWrap = el('div', { className: 'mt-12' },
      makeField(
        'Substituted Compliance Exact XSD String (<subTypeOfSDRegistrant>)',
        txtIn(rawSubVal, (v) => { f.submission.rawSubTypeOfSDText = v; actions.markDirty(); }, { id: 'inRawSubTypeOfSDText' }),
        `Exact XSD string has NO trailing period: "${SUB_REGISTRANT_SD_VALUE}".`
      )
    );
    if (String(f.submission.rawSubTypeOfSDText || '').trim() === PDF_ERRATUM_SUB_SD_WITH_PERIOD) {
      subTextWrap.appendChild(el('div', { className: 'toolbar mt-12' },
        el('button', {
          type: 'button', className: 'btn btn-sm btn-primary', id: 'btnFixSubSdPeriod',
          textContent: 'Fix SEC PDF §4.6 Trailing Period',
          onClick: () => {
            f.submission.rawSubTypeOfSDText = SUB_REGISTRANT_SD_VALUE;
            actions.markDirty('Removed SEC PDF §4.6 trailing period from subTypeOfSDRegistrant. Re-validate to verify READY.');
            actions.renderAll();
          }
        })
      ));
    }
    subCard.appendChild(subTextWrap);
  }
  if (f.header.submissionType === 'X-17A-5/A' || Boolean(String(f.submission.amendmentDescription || '').trim())) {
    const ta = el('textarea', { maxlength: 1000, id: 'taAmendDesc' }, f.submission.amendmentDescription || '');
    ta.value = f.submission.amendmentDescription || '';
    ta.addEventListener('input', () => { f.submission.amendmentDescription = ta.value; actions.markDirty(); });
    subCard.appendChild(el('div', { className: 'mt-12' }, makeField('Amendment Description * (X-17A-5/A only, <=1000)', ta)));
  }
  container.appendChild(subCard);

  // Registrant + Accountant
  container.appendChild(el('div', { className: 'card' },
    el('div', { className: 'card-head' }, el('h2', { textContent: 'Registrant (<registrantIdentification>) & PCAOB Accountant (<accountantIdentification>)' })),
    el('div', { className: 'form-grid' },
      makeField('Broker-Dealer Legal Name * (<=150)', txtIn(f.registrant.brokerDealerName, (v) => { f.registrant.brokerDealerName = v; actions.markDirty(); }, { maxlength: 150 })),
      makeField('Contact Person Name * (<=100)', txtIn(f.registrant.contactPersonName, (v) => { f.registrant.contactPersonName = v; actions.markDirty(); }, { maxlength: 100 })),
      makeField('Contact Person Phone * (<=20)', txtIn(f.registrant.contactPersonPhoneNumber, (v) => { f.registrant.contactPersonPhoneNumber = v; actions.markDirty(); }, { maxlength: 20 }))
    ),
    buildAddressGrid('bd', f.registrant.businessAddress, actions),
    el('div', { className: 'form-grid-2 mt-12' },
      makeField('Independent Accountant Name * (<=150)', txtIn(f.accountant.accountantName, (v) => { f.accountant.accountantName = v; actions.markDirty(); }, { maxlength: 150 })),
      makeField('Accountant Type * (Exact XSD Enum)', makeSelect(ACCOUNTANT_TYPES, f.accountant.accountantType, (v) => { f.accountant.accountantType = v; actions.markDirty(); }, 'selAcctType'))
    ),
    buildAddressGrid('acct', f.accountant.accountantAddress, actions)
  ));

  // Oath / Affirmation (Release 26.1)
  const oathCard = el('div', { className: 'card' },
    el('div', { className: 'card-head' },
      el('h2', { textContent: 'Oath or Affirmation (<oathSignature> · EDGAR Release 26.1)' }),
      makeCheckbox('Include Oath / Affirmation', f.oath.includeOathSignature, (v) => {
        f.oath.includeOathSignature = v; normalizeFilingInPlace(f); actions.markDirty(); actions.renderAll();
      }, 'cbIncludeOath')
    )
  );
  if (f.oath.includeOathSignature) {
    const expTa = el('textarea', { maxlength: 1000, id: 'taOathExplanation' });
    expTa.value = f.oath.explanation || '';
    expTa.addEventListener('input', () => { f.oath.explanation = expTa.value; actions.markDirty(); });
    oathCard.appendChild(el('div', { className: 'form-grid-4' },
      makeField('Sign Person Name * (<=150)', txtIn(f.oath.signPersonName, (v) => { f.oath.signPersonName = v; actions.markDirty(); }, { maxlength: 150 })),
      makeField('Entity Name * (<=150)', txtIn(f.oath.entityName, (v) => { f.oath.entityName = v; actions.markDirty(); }, { maxlength: 150 })),
      makeField('Sign Date * (MM-DD-YYYY)', txtIn(f.oath.signDate, (v) => { f.oath.signDate = v; actions.markDirty(); }, { placeholder: '02-26-2026' })),
      makeField('Confirm Notarized (Rel 26.1 Optional)', makeSelect([['', 'Omit tag (Rel 26.1)'], ['Y', 'Y (Notarized)'], ['N', 'N (Not notarized)']], f.oath.confirmNotarizedFlag, (v) => { f.oath.confirmNotarizedFlag = v; actions.markDirty(); }, 'selNotary'))
    ));
    oathCard.appendChild(el('div', { className: 'form-grid-2 mt-12' },
      makeField('Signature * (<=150)', txtIn(f.oath.signature, (v) => { f.oath.signature = v; actions.markDirty(); }, { maxlength: 150 })),
      makeField('Oath Title * (<=100)', txtIn(f.oath.oathTitle, (v) => { f.oath.oathTitle = v; actions.markDirty(); }, { maxlength: 100 }))
    ));
    oathCard.appendChild(el('div', { className: 'mt-12' }, makeField('Explanation (opt, <=1000)', expTa)));
  } else {
    oathCard.appendChild(el('p', { className: 'field-hint', textContent: 'Oath omitted — permitted ONLY when filing pursuant to a Commission substituted compliance order.' }));
  }
  container.appendChild(oathCard);
  container.appendChild(buildExhibitsCard(f, actions));
}

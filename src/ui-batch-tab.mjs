// X17A5XML Local v1.0.1 — Tab 1: Multi-BD Batch CSV Importer & Filer Roster (Off-XML ClientRef / CRD / PCAOB Tracking).
import { el, clearEl, downloadBlob } from './ui-helpers.mjs';
import { importBatchCsv, STARTER_BATCH_CSV } from './csv-codec.mjs';
import { computeRule17a5Deadline, safeCikDisplay } from './x17a5-pii-dates.mjs';
import { createEmptyFiling, cloneFiling } from './x17a5-state.mjs';

export function renderBatchTab(container, state, actions) {
  clearEl(container);
  const filings = state.filings;
  const valMap = new Map((state.validation?.results || []).map((r) => [r.rowIndex, r]));

  const csvInput = el('input', { type: 'file', accept: '.csv,text/csv', className: 'sr-only', id: 'batchCsvFileInput' });
  csvInput.addEventListener('change', async () => {
    const file = csvInput.files && csvInput.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBatchCsv(text);
      if (!res.ok) {
        actions.notify(res.error, 'err');
      } else {
        state.filings = res.filings;
        state.activeIndex = 0;
        actions.markDirty(`Imported ${res.importedRows} broker-dealer row(s) from ${file.name}. Click Validate Batch & Auto-Rescue to run 3-XSD checks.`, 'ok');
        actions.renderAll();
      }
    } catch (err) {
      actions.notify(`CSV import failed: ${err.message}`, 'err');
    } finally {
      csvInput.value = '';
    }
  });

  const importCard = el('div', { className: 'card' },
    el('div', { className: 'card-head' },
      el('h2', { textContent: 'Multi-BD CSV Batch Import & CPA Roster Controls' }),
      el('div', { className: 'toolbar' },
        el('label', { className: 'btn btn-primary file-label', for: 'batchCsvFileInput', textContent: 'Import Multi-BD CSV' }),
        csvInput,
        el('button', {
          type: 'button', className: 'btn btn-sm', id: 'btnDownloadStarterCsv',
          textContent: 'Download Starter CSV',
          onClick: () => downloadBlob('x17a5-multi-bd-starter.csv', STARTER_BATCH_CSV, 'text/csv;charset=utf-8')
        }),
        el('button', {
          type: 'button', className: 'btn btn-sm', id: 'btnAddBdRow',
          textContent: '+ Add Broker-Dealer',
          onClick: () => {
            state.filings.push(createEmptyFiling({ meta: { clientRef: `BD-${String(state.filings.length + 1).padStart(3, '0')}` } }));
            state.activeIndex = state.filings.length - 1;
            actions.markDirty('Added blank broker-dealer row. Complete required fields in Tab 2 and validate.');
            actions.renderAll();
          }
        })
      )
    ),
    el('p', {
      className: 'field-hint',
      textContent: 'Excel UTF-8 BOM & curly-quote safe. Off-XML columns (Client Ref, FINRA CRD, PCAOB Firm ID) track CPA audit engagements in the Roster, Redacted Audit CSV, and A4 PDF — strictly excluded from EDGAR XML per eis_Form_17A_Filer.xsd.'
    })
  );
  container.appendChild(importCard);

  const rosterCard = el('div', { className: 'card' },
    el('div', { className: 'card-head' },
      el('h2', { textContent: `Active Batch Roster (${filings.length} Broker-Dealer${filings.length === 1 ? '' : 's'})` }),
      el('span', { className: 'field-hint', textContent: 'Click Edit in Tab 2 to inspect facing page, Release 26.1 oath, or attach local Rule 17a-5(e)(3) PDFs.' })
    )
  );

  if (filings.length === 0) {
    rosterCard.appendChild(el('div', { className: 'notice notice-warn', textContent: 'Batch is empty (0 broker-dealers). Load a built-in compliant preset, import a CSV, or click "+ Add Broker-Dealer".' }));
    container.appendChild(rosterCard);
    return;
  }

  const tbody = el('tbody');
  filings.forEach((f, idx) => {
    const r = valMap.get(idx);
    const dl = computeRule17a5Deadline(f.submission.periodEnd);
    const pubCnt = (f.includeDocuments ? f.documents : []).filter((d) => !d.confidentiality).length;
    const confCnt = (f.includeDocuments ? f.documents : []).filter((d) => d.confidentiality).length;
    const statusText = state.dirty || !r ? 'DIRTY' : r.status;
    const statusCls = statusText === 'READY' ? 'pill pill-ok' : (statusText === 'BLOCKED' ? 'pill pill-err' : 'pill pill-warn');

    const tr = el('tr', { className: idx === state.activeIndex ? 'active-row' : '' },
      el('td', { 'data-label': 'Client Ref', className: 'mono', textContent: f.meta.clientRef || `BD-${idx + 1}` }),
      el('td', { 'data-label': 'Form / Mode', className: 'mono', textContent: `${f.header.submissionType} (${f.header.liveTestFlag})` }),
      el('td', { 'data-label': 'CIK / CCC', className: 'mono', textContent: `${safeCikDisplay(f.header.filerCik)} / ********` }),
      el('td', { 'data-label': 'CRD / PCAOB', className: 'mono', textContent: `${f.meta.crdNumber || '-'} / ${f.meta.pcaobFirmId || '-'}` }),
      el('td', { 'data-label': 'Broker-Dealer', textContent: f.registrant.brokerDealerName || '(Untitled)' }),
      el('td', { 'data-label': 'FYE / 60d Due', className: 'mono', textContent: `${f.submission.periodEnd || '-'} -> ${dl.ok ? dl.deadline : 'INVALID'}` }),
      el('td', { 'data-label': '17a-5(e)(3)', textContent: `${pubCnt} Pub / ${confCnt} Conf` }),
      el('td', { 'data-label': 'Status' }, el('span', { className: statusCls, textContent: statusText })),
      el('td', { 'data-label': 'Actions' },
        el('div', { className: 'toolbar' },
          el('button', {
            type: 'button', className: idx === state.activeIndex ? 'btn btn-sm btn-primary' : 'btn btn-sm',
            textContent: idx === state.activeIndex ? 'Editing' : 'Edit in Tab 2',
            onClick: () => { state.activeIndex = idx; actions.switchTab('filing'); }
          }),
          el('button', {
            type: 'button', className: 'btn btn-sm',
            textContent: 'Clone',
            onClick: () => {
              const copy = cloneFiling(f);
              copy.meta.clientRef = `${f.meta.clientRef || 'BD'}-COPY`;
              state.filings.splice(idx + 1, 0, copy);
              state.activeIndex = idx + 1;
              actions.markDirty(`Cloned ${f.meta.clientRef} into new roster row.`);
              actions.renderAll();
            }
          }),
          el('button', {
            type: 'button', className: 'btn btn-sm btn-danger',
            textContent: 'Remove',
            onClick: () => {
              state.filings.splice(idx, 1);
              state.activeIndex = Math.max(0, Math.min(state.activeIndex, state.filings.length - 1));
              actions.markDirty('Removed broker-dealer row from batch.');
              actions.renderAll();
            }
          })
        )
      )
    );
    tbody.appendChild(tr);
  });

  const tbl = el('table', { className: 'stack-mobile' },
    el('thead', {}, el('tr', {},
      el('th', { textContent: 'Client Ref (Off-XML)' }),
      el('th', { textContent: 'Form / Mode' }),
      el('th', { textContent: 'CIK / CCC' }),
      el('th', { textContent: 'CRD / PCAOB' }),
      el('th', { textContent: 'Broker-Dealer Name' }),
      el('th', { textContent: 'FYE -> 60d Due' }),
      el('th', { textContent: '17a-5(e)(3)' }),
      el('th', { textContent: 'Status' }),
      el('th', { textContent: 'Actions' })
    )),
    tbody
  );

  rosterCard.appendChild(el('div', { className: 'table-wrap' }, tbl));
  container.appendChild(rosterCard);
}

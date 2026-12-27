// X17A5XML Local v1.0.1 — Rule 17a-5(e)(3) Public vs Confidential Base64 Exhibit Manager Panel (Zero Network I/O).
import { el, makeCheckbox, makeSelect, formatBytes, readFileAsBase64, sanitizeConformedFilename } from './ui-helpers.mjs';
import { ALLOWED_DOC_TYPES } from './sec-x17a5-spec.mjs';
import { createEmptyExhibit, makeSyntheticPdfBase64, normalizeFilingInPlace } from './x17a5-state.mjs';

export function buildExhibitsCard(f, actions) {
  const card = el('div', { className: 'card' });
  const pubCount = (f.documents || []).filter((d) => !d.confidentiality).length;
  const confCount = (f.documents || []).filter((d) => d.confidentiality).length;

  const fileInput = el('input', { type: 'file', accept: '.pdf,.txt,.htm,.xml', multiple: true, className: 'sr-only', id: 'localExhibitFileInput' });
  fileInput.addEventListener('change', async () => {
    const files = Array.from(fileInput.files || []);
    if (!files.length) return;
    try {
      f.includeDocuments = true;
      for (const file of files) {
        const { base64, byteSize } = await readFileAsBase64(file);
        const safeName = sanitizeConformedFilename(file.name);
        const isConf = /conf|full|exempt|internal|netcap/i.test(file.name);
        f.documents.push(createEmptyExhibit({
          conformedName: safeName,
          conformedDocumentType: 'FULL',
          description: `${isConf ? 'Confidential' : 'Public'} Exhibit (${file.name.slice(0, 80)})`,
          contentsBase64: base64,
          confidentiality: isConf,
          sourceByteSize: byteSize,
          isPlaceholder: false,
          isSyntheticDemo: false
        }));
      }
      actions.markDirty(`Encoded ${files.length} local exhibit file(s) to Base64 strictly inside browser RAM.`);
      actions.renderAll();
    } catch (err) {
      actions.notify(`Exhibit encoding failed: ${err.message}`, 'err');
    } finally {
      fileInput.value = '';
    }
  });

  card.appendChild(el('div', { className: 'card-head' },
    el('h2', { textContent: `Rule 17a-5(e)(3) Public vs. Confidential Exhibits (${pubCount} Public / ${confCount} Confidential)` }),
    el('div', { className: 'toolbar' },
      makeCheckbox('Include <documents> Block', f.includeDocuments, (v) => {
        f.includeDocuments = v;
        normalizeFilingInPlace(f);
        actions.markDirty();
        actions.renderAll();
      }, 'cbIncludeDocs'),
      el('label', { className: 'btn btn-primary file-label', for: 'localExhibitFileInput', textContent: '+ Attach Local PDF/TXT/HTM/XML' }),
      fileInput,
      el('button', {
        type: 'button', className: 'btn btn-sm', id: 'btnAddDemoPub',
        textContent: '+ Demo Public SFC',
        onClick: () => {
          f.includeDocuments = true;
          f.documents.push(createEmptyExhibit({
            conformedName: `public_sfc${f.documents.length + 1}.pdf`,
            description: 'Public Statement of Financial Condition (Rule 17a-5(e)(3))',
            contentsBase64: makeSyntheticPdfBase64('Public Statement of Financial Condition'),
            confidentiality: false,
            isPlaceholder: false,
            isSyntheticDemo: true
          }));
          actions.markDirty();
          actions.renderAll();
        }
      }),
      el('button', {
        type: 'button', className: 'btn btn-sm', id: 'btnAddDemoConf',
        textContent: '+ Demo Confidential Full',
        onClick: () => {
          f.includeDocuments = true;
          f.documents.push(createEmptyExhibit({
            conformedName: `conf_full${f.documents.length + 1}.pdf`,
            description: 'Confidential Full Audited Annual Report & Net Capital Schedules',
            contentsBase64: makeSyntheticPdfBase64('Confidential Full Audited Annual Report'),
            confidentiality: true,
            isPlaceholder: false,
            isSyntheticDemo: true
          }));
          actions.markDirty();
          actions.renderAll();
        }
      })
    )
  ));

  card.appendChild(el('p', {
    className: 'field-hint',
    textContent: 'EDGAR X-17A-5 §4.8 & §5.2.1: conformedName <=32 chars, lowercase, start with letter, <=1 ".", <=1 "-", <=1 "_", ext in .pdf/.txt/.htm/.xml; conformedDocumentType = FULL. Under Rule 17a-5(e)(3), attach at least one PUBLIC (confidentiality=false) Statement of Financial Condition if filing confidential schedules.'
  }));

  if (!f.includeDocuments || f.documents.length === 0) {
    card.appendChild(el('div', { className: 'notice notice-warn mt-12', textContent: 'No exhibits attached. Attach local .pdf/.txt/.htm/.xml files or add a demo exhibit.' }));
    return card;
  }

  const tbody = el('tbody');
  f.documents.forEach((doc, idx) => {
    const nameIn = el('input', { type: 'text', value: doc.conformedName, maxlength: 32, 'aria-label': `Exhibit ${idx + 1} conformedName` });
    nameIn.addEventListener('input', () => { doc.conformedName = nameIn.value; actions.markDirty(); });

    const descIn = el('input', { type: 'text', value: doc.description || '', maxlength: 255, 'aria-label': `Exhibit ${idx + 1} description` });
    descIn.addEventListener('input', () => { doc.description = descIn.value; actions.markDirty(); });

    const docTypeSel = makeSelect(ALLOWED_DOC_TYPES, doc.conformedDocumentType ?? '', (val) => {
      doc.conformedDocumentType = val;
      actions.markDirty();
    });
    docTypeSel.setAttribute('aria-label', `Exhibit ${idx + 1} conformedDocumentType`);

    const confSel = makeSelect([['false', 'PUBLIC (false)'], ['true', 'CONFIDENTIAL (true)']], doc.confidentiality ? 'true' : 'false', (val) => {
      doc.confidentiality = val === 'true';
      actions.markDirty();
      actions.renderAll();
    });

    const approxBytes = Math.floor((String(doc.contentsBase64 || '').length * 3) / 4);
    const payloadLabel = (doc.isPlaceholder && approxBytes === 0)
      ? 'PLACEHOLDER (ATTACH PDF)'
      : (approxBytes > 0 ? (doc.isSyntheticDemo ? `${formatBytes(approxBytes)} · SYNTHETIC DEMO` : formatBytes(approxBytes)) : 'EMPTY');
    const payloadCls = (doc.isPlaceholder && approxBytes === 0) ? 'mono sev-err' : (doc.isSyntheticDemo ? 'mono sev-warn' : 'mono');
    tbody.appendChild(el('tr', {},
      el('td', { 'data-label': 'Split' }, el('span', { className: doc.confidentiality ? 'badge-conf' : 'badge-pub', textContent: doc.confidentiality ? 'CONFIDENTIAL' : 'PUBLIC' })),
      el('td', { 'data-label': 'conformedName' }, nameIn),
      el('td', { 'data-label': 'Doc Type' }, docTypeSel),
      el('td', { 'data-label': 'Confidentiality' }, confSel),
      el('td', { 'data-label': 'Description' }, descIn),
      el('td', { 'data-label': 'Base64 Size', className: payloadCls, textContent: payloadLabel }),
      el('td', { 'data-label': 'Action' }, el('button', {
        type: 'button', className: 'btn btn-sm btn-danger', textContent: 'Remove',
        onClick: () => { f.documents.splice(idx, 1); actions.markDirty(); actions.renderAll(); }
      }))
    ));
  });

  card.appendChild(el('div', { className: 'table-wrap mt-12' },
    el('table', { className: 'stack-mobile' },
      el('thead', {}, el('tr', {},
        el('th', { textContent: 'Split' }),
        el('th', { textContent: 'conformedName (<=32)' }),
        el('th', { textContent: 'Type' }),
        el('th', { textContent: 'Rule 17a-5(e)(3)' }),
        el('th', { textContent: 'Description (opt)' }),
        el('th', { textContent: 'Payload' }),
        el('th', { textContent: 'Action' })
      )),
      tbody
    )
  ));
  return card;
}

// X17A5XML Local v1.0.1 — Tab 3: Batch 3-XSD Preflight, CCC-Masked XML Preview, Single XML / Multi-BD ZIP / CSV / A4 PDF Exports.
import { el, clearEl, downloadBlob, makeSelect } from './ui-helpers.mjs';
import { buildX17a5Xml } from './x17a5-xml.mjs';
import { buildRedactedBatchAuditCsv } from './csv-codec.mjs';
import { buildX17a5AuditPdfBytes } from './pdf-x17a5.mjs';
import { buildZipArchive } from './zip-writer.mjs';
import { safeFilenameTag, safeCikDisplay, redactPiiInText } from './x17a5-pii-dates.mjs';

export function buildBatchZipBytes(batchVal) {
  const entries = [];
  const seenLower = new Set();
  for (const r of (batchVal.results || [])) {
    const f = r.filing;
    const cik = safeCikDisplay(f.header.filerCik);
    const st = safeFilenameTag(f.header.submissionType, 'X-17A-5');
    const ref = safeFilenameTag(r.clientRef, `BD${r.rowIndex + 1}`);
    const stem = `xml/${ref}_${cik}_${st}`;
    let entryName = `${stem}.xml`;
    let suffix = 2;
    while (seenLower.has(entryName.toLowerCase())) {
      entryName = `${stem}_${suffix}.xml`;
      suffix += 1;
    }
    seenLower.add(entryName.toLowerCase());
    entries.push({ name: entryName, data: buildX17a5Xml(f, { maskForPreview: false }) });
  }
  entries.push({ name: 'audit/x17a5-batch-redacted-summary.csv', data: buildRedactedBatchAuditCsv(batchVal) });
  entries.push({ name: 'audit/x17a5-batch-redacted-workpaper.pdf', data: buildX17a5AuditPdfBytes(batchVal) });
  entries.push({
    name: 'README-EDGAR-TEST-FIRST.txt',
    data: [
      'X17A5XML Local v1.0.1 — Offline SEC Form X-17A-5 Part III XML v10 (Release 26.1) Batch Bundle',
      'UNOFFICIAL INDEPENDENT UTILITY — Not affiliated with U.S. SEC, EDGAR, FINRA, or PCAOB.',
      '1. xml/*.xml files contain real <filerCcc> and intact Base64 exhibits for direct EDGAR upload.',
      '2. audit/*.csv and audit/*.pdf have all CCCs masked (********) and free-text PII redacted.',
      '3. Always verify each XML in EDGAR TEST mode before submitting LIVE.'
    ].join('\r\n') + '\r\n'
  });
  return buildZipArchive(entries);
}

export function renderAuditTab(container, state, actions) {
  clearEl(container);
  const v = state.validation;
  const ready = Boolean(!state.dirty && v && v.status === 'READY');
  const results = v?.results || [];
  const activeIdx = Math.max(0, Math.min(state.activeIndex, Math.max(0, results.length - 1)));
  const activeRes = results[activeIdx] || null;

  const kpiGrid = el('div', { className: 'kpi-grid' },
    el('div', { className: 'kpi' }, el('div', { className: 'kpi-label', textContent: 'Batch Status' }), el('div', { className: 'kpi-val', textContent: state.dirty ? 'DIRTY · LOCKED' : (v ? v.status : 'UNVALIDATED') })),
    el('div', { className: 'kpi' }, el('div', { className: 'kpi-label', textContent: 'READY / BLOCKED' }), el('div', { className: 'kpi-val', textContent: v ? `${v.readyCount} / ${v.blockedCount}` : `${state.filings.length} / 0` })),
    el('div', { className: 'kpi' }, el('div', { className: 'kpi-label', textContent: '17a-5(e)(3) Split' }), el('div', { className: 'kpi-val', textContent: v ? `${v.totalPublicExhibits} Pub / ${v.totalConfidentialExhibits} Conf` : '-' })),
    el('div', { className: 'kpi' }, el('div', { className: 'kpi-label', textContent: 'FATAL / WARN' }), el('div', { className: 'kpi-val', textContent: v ? `${v.fatalCount} / ${v.warnCount}` : '-' })),
    el('div', { className: 'kpi' }, el('div', { className: 'kpi-label', textContent: 'Auto-Rescues' }), el('div', { className: 'kpi-val', textContent: v ? String(v.rescues.length) : '0' }))
  );

  const exportCard = el('div', { className: 'card' },
    el('div', { className: 'card-head' },
      el('h2', { textContent: '3-XSD Preflight & Offline Exports (Locked Until READY)' }),
      el('div', { className: 'toolbar' },
        el('button', { type: 'button', className: 'btn btn-primary', id: 'btnValidateTab3', textContent: 'Validate Batch & Auto-Rescue', onClick: () => actions.runValidation() }),
        el('button', {
          type: 'button', className: 'btn', id: 'btnDownloadXml', disabled: !ready || !activeRes,
          textContent: 'Download Active .xml',
          onClick: () => {
            const f = activeRes.filing;
            const fn = `x17a5_${safeFilenameTag(activeRes.clientRef, 'bd')}_${safeCikDisplay(f.header.filerCik)}_${safeFilenameTag(f.header.submissionType)}.xml`;
            downloadBlob(fn, buildX17a5Xml(f, { maskForPreview: false }), 'application/xml;charset=utf-8');
          }
        }),
        el('button', {
          type: 'button', className: 'btn', id: 'btnDownloadZip', disabled: !ready,
          textContent: `Download Batch .zip (${results.length} XML + Audit)`,
          onClick: () => downloadBlob(`x17a5-batch-${results.length}bd-v10.zip`, buildBatchZipBytes(v), 'application/zip')
        }),
        el('button', {
          type: 'button', className: 'btn', id: 'btnDownloadAuditCsv', disabled: !ready,
          textContent: 'Download Redacted Audit .csv',
          onClick: () => downloadBlob('x17a5-batch-redacted-audit.csv', buildRedactedBatchAuditCsv(v), 'text/csv;charset=utf-8')
        }),
        el('button', {
          type: 'button', className: 'btn', id: 'btnDownloadPdf', disabled: !ready,
          textContent: 'Download Redacted A4 .pdf',
          onClick: () => downloadBlob('x17a5-batch-redacted-workpaper.pdf', buildX17a5AuditPdfBytes(v), 'application/pdf')
        })
      )
    ),
    kpiGrid,
    el('div', {
      className: ready ? 'notice notice-ok' : 'notice notice-warn',
      textContent: ready
        ? `READY: All ${results.length} broker-dealer filing(s) passed 3-XSD Version 10 (Rel 26.1) checks with 0 FATAL errors. Downloaded XML/ZIP retains real filerCcc for EDGAR; UI preview, Audit CSV & A4 PDF mask CCC as ********.`
        : 'Exports are locked while batch is unvalidated, modified (DIRTY), empty, or has FATAL findings. Click "Validate Batch & Auto-Rescue".'
    })
  );
  container.appendChild(exportCard);

  // Findings table
  const findingsCard = el('div', { className: 'card' },
    el('div', { className: 'card-head' }, el('h2', { textContent: `Validation Findings (${v ? v.findings.length : 0})` }))
  );
  if (!v) {
    findingsCard.appendChild(el('p', { className: 'field-hint', textContent: 'Run validation to inspect 3-XSD structural, SEC PDF errata, and Rule 17a-5(e)(3) findings.' }));
  } else if (v.findings.length === 0) {
    findingsCard.appendChild(el('div', { className: 'notice notice-ok', textContent: '0 FATAL / 0 WARN — Ready for EDGAR TEST submission.' }));
  } else {
    const ftb = el('tbody');
    const ro = v.redactOpts || {};
    for (const item of v.findings) {
      ftb.appendChild(el('tr', {},
        el('td', { 'data-label': 'Severity', className: item.severity === 'FATAL' ? 'sev-err' : 'sev-warn', textContent: item.severity }),
        el('td', { 'data-label': 'Client', className: 'mono', textContent: redactPiiInText(item.clientRef, ro) }),
        el('td', { 'data-label': 'Rule', className: 'mono', textContent: item.code }),
        el('td', { 'data-label': 'Field', className: 'mono', textContent: `${item.scope}.${item.field}` }),
        el('td', { 'data-label': 'Message', textContent: redactPiiInText(item.message, ro) })
      ));
    }
    findingsCard.appendChild(el('div', { className: 'table-wrap' },
      el('table', { className: 'stack-mobile' },
        el('thead', {}, el('tr', {}, el('th', { textContent: 'Severity' }), el('th', { textContent: 'Client' }), el('th', { textContent: 'Rule' }), el('th', { textContent: 'Field' }), el('th', { textContent: 'Message' }))),
        ftb
      )
    ));
  }
  container.appendChild(findingsCard);

  // Auditable Auto-Rescue Ledger card (redacted)
  if (v && Array.isArray(v.rescues) && v.rescues.length > 0) {
    const ro = v.redactOpts || {};
    const rtb = el('tbody');
    for (const rc of v.rescues) {
      rtb.appendChild(el('tr', {},
        el('td', { 'data-label': 'Client', className: 'mono', textContent: redactPiiInText(rc.clientRef, ro) }),
        el('td', { 'data-label': 'Code', className: 'mono', textContent: rc.code }),
        el('td', { 'data-label': 'Field', className: 'mono', textContent: `${rc.scope}.${rc.field}` }),
        el('td', { 'data-label': 'Before', className: 'mono', textContent: redactPiiInText(rc.before, ro) }),
        el('td', { 'data-label': 'After', className: 'mono', textContent: redactPiiInText(rc.after, ro) }),
        el('td', { 'data-label': 'Note', textContent: redactPiiInText(rc.note, ro) })
      ));
    }
    container.appendChild(el('div', { className: 'card', id: 'rescueLedgerCard' },
      el('div', { className: 'card-head' }, el('h2', { textContent: `Auditable Auto-Rescue Ledger (${v.rescues.length} · PII Redacted)` })),
      el('div', { className: 'table-wrap' },
        el('table', { className: 'stack-mobile' },
          el('thead', {}, el('tr', {},
            el('th', { textContent: 'Client' }), el('th', { textContent: 'Code' }),
            el('th', { textContent: 'Field' }), el('th', { textContent: 'Before' }),
            el('th', { textContent: 'After' }), el('th', { textContent: 'Note' })
          )),
          rtb
        )
      )
    ));
  }

  // XML Preview Card (CCC masked ******** + PII/phones/emails redacted + Base64 safely truncated)
  const previewCard = el('div', { className: 'card' },
    el('div', { className: 'card-head' },
      el('h2', { textContent: 'Redacted EDGAR XML v10 Preview (CCC Masked ******** · PII Redacted)' }),
      results.length > 0 ? makeSelect(
        results.map((r, i) => [String(i), `#${i + 1} ${redactPiiInText(r.clientRef, v?.redactOpts || {})} (${r.status})`]),
        String(activeIdx),
        (val) => { state.activeIndex = Number(val); actions.renderAll(); },
        'selPreviewBd'
      ) : null
    )
  );
  if (activeRes) {
    const previewRo = v?.redactOpts || activeRes.redactOpts;
    previewCard.appendChild(el('pre', { className: 'code-preview', id: 'xmlPreviewCode', textContent: buildX17a5Xml(activeRes.filing, { maskForPreview: true, redactOpts: previewRo }) }));
  } else {
    previewCard.appendChild(el('p', { className: 'field-hint', textContent: 'Validate batch to preview generated EDGAR XML v10.' }));
  }
  container.appendChild(previewCard);
}

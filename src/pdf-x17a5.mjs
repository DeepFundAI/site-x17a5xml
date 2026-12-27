// X17A5XML Local v1.0.1 — Pure-JS A4 Redacted Vector Audit Workpaper PDF (maxX1 <= 571.0 pt, CCC ********, PII redacted).
import {
  lineCmd, rectCmd, txtCmd, rightTxtCmd, clipTextToWidth, diagonalWatermarkCmd, wrapTextToWidth, assemblePdf
} from './pdf-primitives.mjs';
import {
  redactPiiInText, safeSubTypeDisplay, safeLiveTestDisplay, safeCikDisplay, safeEdgarDateDisplay
} from './x17a5-pii-dates.mjs';

const MARGIN_L = 24;
const CONTENT_W = 547;
const WRAP_W = 535;
const MAX_Y = 780;
export const PDF_MAX_FILINGS = 16;
export const PDF_MAX_RESCUES = 18;
export const PDF_MAX_FINDINGS = 26;

function createPageCtx(metaLine, statusLabel) {
  const pages = [];
  let cmds = [], y = 86;

  function startPage() {
    cmds = [];
    cmds.push(diagonalWatermarkCmd(34, 540, 17, 'UNOFFICIAL SEC FORM X-17A-5 AUDIT WORKPAPER'));
    cmds.push('0.76 0.11 0.14 rg', rectCmd(MARGIN_L, 20, CONTENT_W, 18, true), '1 1 1 rg');
    cmds.push(txtCmd('F2', 6.0, MARGIN_L + 8, 32, 'UNOFFICIAL SEC FORM X-17A-5 PART III AUDIT PACK - NOT AFFILIATED WITH SEC, EDGAR, FINRA OR PCAOB'));
    cmds.push('0.06 0.17 0.31 rg', rectCmd(MARGIN_L, 42, CONTENT_W, 28, true), '1 1 1 rg');
    cmds.push(txtCmd('F2', 8.6, MARGIN_L + 10, 56, 'X17A5XML Local v1.0.1 - Form X-17A-5 Part III XML v10 (Rel 26.1) Redacted Workpaper'));
    cmds.push(txtCmd('F1', 6.3, MARGIN_L + 10, 66, clipTextToWidth('F1', 6.3, metaLine, 425)));
    cmds.push(rightTxtCmd('F2', 7.1, MARGIN_L + CONTENT_W - 10, 56, `STATUS: ${statusLabel}`), '0 0 0 rg');
    pages.push({ cmds });
    y = 86;
  }

  function ensureSpace(needH) { if (y + needH > MAX_Y) startPage(); }

  function sectionHeader(title, keepNextH = 34) {
    ensureSpace(22 + keepNextH);
    cmds.push('0.90 0.94 0.99 rg', rectCmd(MARGIN_L, y, CONTENT_W, 17, true), '0.07 0.22 0.40 rg');
    cmds.push(txtCmd('F2', 7.6, MARGIN_L + 6, y + 12, clipTextToWidth('F2', 7.6, title, CONTENT_W - 12)), '0 0 0 rg');
    y += 21;
  }

  function drawOverflowBox(text) {
    const wrapped = wrapTextToWidth('F2', 6.5, text, WRAP_W);
    const boxH = wrapped.length * 9.5 + 8;
    ensureSpace(boxH + 4);
    cmds.push('0.99 0.96 0.88 rg', rectCmd(MARGIN_L, y, CONTENT_W, boxH, true));
    cmds.push('0.78 0.45 0.06 RG 0.6 w', rectCmd(MARGIN_L, y, CONTENT_W, boxH, false), '0.48 0.22 0.02 rg');
    for (let i = 0; i < wrapped.length; i += 1) {
      cmds.push(txtCmd('F2', 6.5, MARGIN_L + 6, y + 10 + i * 9.5, clipTextToWidth('F2', 6.5, wrapped[i], WRAP_W)));
    }
    cmds.push('0 0 0 rg');
    y += boxH + 5;
  }

  function drawWrappedLines(font, size, text, colorCmd = '0 0 0 rg') {
    const lines = wrapTextToWidth(font, size, text, WRAP_W);
    cmds.push(colorCmd);
    for (const ln of lines) {
      if (y + 10.5 > MAX_Y) {
        startPage();
        cmds.push(colorCmd);
      }
      cmds.push(txtCmd(font, size, MARGIN_L + 6, y + 8, clipTextToWidth(font, size, ln, WRAP_W)));
      y += 9.5;
    }
    cmds.push('0 0 0 rg');
    y += 2;
  }

  function finalize() {
    const total = pages.length;
    return pages.map((p, idx) => {
      const c = p.cmds;
      c.push('1 1 1 rg', rightTxtCmd('F1', 6.8, MARGIN_L + CONTENT_W - 10, 66, `Page ${idx + 1} of ${total}`));
      c.push('0.70 0.75 0.82 RG 0.6 w', lineCmd(MARGIN_L, 794, MARGIN_L + CONTENT_W, 794), '0.28 0.34 0.42 rg');
      c.push(txtCmd('F1', 6.0, MARGIN_L, 805, clipTextToWidth('F1', 6.0, 'Independent browser-local tool (SEC v10 / Release 26.1). Single BDs may file free via SEC OnlineForms. Run EDGAR TEST check before LIVE.', CONTENT_W)));
      c.push(txtCmd('F1', 6.0, MARGIN_L, 814, clipTextToWidth('F1', 6.0, 'All CCCs masked (********) and free-text PII redacted; valid CIK, CRD, PCAOB ID, 008-/026- file numbers & MM-DD-YYYY report dates preserved.', CONTENT_W)));
      return c.join('\n');
    });
  }

  startPage();
  return { get cmds() { return cmds; }, get y() { return y; }, set y(v) { y = v; }, ensureSpace, sectionHeader, drawOverflowBox, drawWrappedLines, finalize };
}

export function buildX17a5AuditPdfBytes(batchVal) {
  const b = batchVal || {};
  const results = b.results || [];
  const ro = b.redactOpts || {};
  const metaLine = `Batch: ${results.length} BD(s) | READY: ${b.readyCount || 0} | BLOCKED: ${b.blockedCount || 0} | Public Exhibits: ${b.totalPublicExhibits || 0} | Conf Exhibits: ${b.totalConfidentialExhibits || 0} | CCC: ********`;
  const ctx = createPageCtx(metaLine, b.status || 'EMPTY');
  let secNo = 1;

  ctx.sectionHeader(`${secNo++}. Multi-BD Batch Preflight Summary & Rule 17a-5(e)(3) Split Overview`, 76);
  const kpis = [
    ['Spec & Release Gate', 'SEC Form X-17A-5 Part III XML v10 (March 2026 / EDGAR Rel 26.1 · 3-XSD)'],
    ['Batch Readiness', `Filings: ${results.length} | READY: ${b.readyCount || 0} | BLOCKED: ${b.blockedCount || 0} | Status: ${b.status || 'BLOCKED'}`],
    ['Rule 17a-5(e)(3) Split', `Public Exhibits (false): ${b.totalPublicExhibits || 0} | Confidential Exhibits (true): ${b.totalConfidentialExhibits || 0}`],
    ['Audit & Redaction Gate', `FATAL: ${b.fatalCount || 0} | WARN: ${b.warnCount || 0} | Rescues: ${(b.rescues || []).length} | CCC: ********`]
  ];
  for (let i = 0; i < kpis.length; i += 2) {
    ctx.ensureSpace(24);
    for (let col = 0; col < 2 && i + col < kpis.length; col += 1) {
      const [label, val] = kpis[i + col];
      const bx = MARGIN_L + col * 276;
      ctx.cmds.push('0.96 0.97 0.99 rg', rectCmd(bx, ctx.y, 270, 21, true), '0.82 0.86 0.92 RG 0.4 w', rectCmd(bx, ctx.y, 270, 21, false));
      ctx.cmds.push('0.30 0.36 0.46 rg', txtCmd('F2', 6.1, bx + 5, ctx.y + 8, label));
      ctx.cmds.push('0.05 0.08 0.14 rg', txtCmd('F1', 6.7, bx + 5, ctx.y + 17, clipTextToWidth('F1', 6.7, val, 260)));
    }
    ctx.y += 24;
  }

  ctx.sectionHeader(`${secNo++}. Broker-Dealer Batch Roster & Off-XML CPA Tracking (${results.length} total)`, 34);
  for (const [idx, r] of results.slice(0, PDF_MAX_FILINGS).entries()) {
    const f = r.filing;
    const fRo = {
      ...(r.redactOpts || ro),
      secrets: Array.from(new Set([...(ro.secrets || []), ...(r.redactOpts?.secrets || [])]))
    };
    const regLine = redactPiiInText(
      `#${idx + 1} [${r.status}] ${r.clientRef} | ${safeSubTypeDisplay(f.header.submissionType)} (${safeLiveTestDisplay(f.header.liveTestFlag)}) | CIK ${safeCikDisplay(f.header.filerCik)} | CCC ******** | CRD:${f.meta.crdNumber || '-'} | PCAOB:${f.meta.pcaobFirmId || '-'} | ${f.registrant.brokerDealerName || 'MISSING'}`,
      fRo
    );
    const detLine = redactPiiInText(
      `   Period: ${safeEdgarDateDisplay(f.submission.periodBegin)} to ${safeEdgarDateDisplay(f.submission.periodEnd)} (60d Due: ${r.deadlineInfo?.deadline || 'INVALID'}) | MW:${f.submission.materialWeakness} | CPA: ${f.accountant.accountantName || '-'} (${f.accountant.accountantAddress?.stateOrCountry || '-'}) | Oath:${f.oath.includeOathSignature ? `Y (Notary:${f.oath.confirmNotarizedFlag || 'Omitted'})` : 'Omitted (SubComp)'}`,
      fRo
    );
    ctx.drawWrappedLines('F2', 6.4, regLine);
    ctx.drawWrappedLines('F1', 6.2, detLine, '0.18 0.24 0.32 rg');
    if (f.submission.amendmentDescription) {
      ctx.drawWrappedLines('F1', 6.1, `   Amendment: ${redactPiiInText(f.submission.amendmentDescription, fRo)}`, '0.25 0.30 0.38 rg');
    }
    if (f.oath && f.oath.includeOathSignature && f.oath.explanation) {
      ctx.drawWrappedLines('F1', 6.1, `   Oath Explanation: ${redactPiiInText(f.oath.explanation, fRo)}`, '0.25 0.30 0.38 rg');
    }
    if (f.documents && f.documents.length > 0) {
      const exStr = f.documents.map((d) => {
        const tag = d.isPlaceholder && !d.contentsBase64 ? ':PLACEHOLDER' : (d.isSyntheticDemo ? ':SYNTHETIC DEMO' : '');
        return `${d.conformedName}[${d.confidentiality ? 'CONFIDENTIAL' : 'PUBLIC'}:${d.conformedDocumentType || 'MISSING'}${tag}]`;
      }).join('; ');
      ctx.drawWrappedLines('F1', 6.1, `   Exhibits (${r.publicExhibits} Pub / ${r.confidentialExhibits} Conf): ${redactPiiInText(exStr, fRo)}`, '0.07 0.30 0.45 rg');
    }
  }
  if (results.length > PDF_MAX_FILINGS) {
    ctx.drawOverflowBox(`Truncated ${results.length - PDF_MAX_FILINGS} additional broker-dealer filings in PDF summary; download the Redacted Batch Audit CSV for the complete client roster.`);
  }

  if ((b.rescues || []).length > 0) {
    ctx.sectionHeader(`${secNo++}. Auditable Unicode & Format Auto-Rescue Ledger (${b.rescues.length})`, 24);
    for (const rc of b.rescues.slice(0, PDF_MAX_RESCUES)) {
      ctx.drawWrappedLines('F1', 6.3, `[${redactPiiInText(rc.clientRef, ro)}] ${rc.code} (${rc.scope}.${rc.field}): "${redactPiiInText(rc.before, ro)}" -> "${redactPiiInText(rc.after, ro)}" (${redactPiiInText(rc.note, ro)})`);
    }
    if (b.rescues.length > PDF_MAX_RESCUES) {
      ctx.drawOverflowBox(`Truncated ${b.rescues.length - PDF_MAX_RESCUES} additional auto-rescue entries.`);
    }
  }

  ctx.sectionHeader(`${secNo++}. 3-XSD & Rule 17a-5(e)(3) Validation Findings (${b.fatalCount || 0} FATAL / ${b.warnCount || 0} WARN)`, 24);
  if ((b.findings || []).length === 0) {
    ctx.drawWrappedLines('F2', 6.8, 'PASS: 0 FATAL / 0 WARN across SEC Form X-17A-5 Part III XML v10 (Release 26.1) 3-XSD and Rule 17a-5(e)(3) checks.', '0.04 0.45 0.25 rg');
  } else {
    for (const item of b.findings.slice(0, PDF_MAX_FINDINGS)) {
      const col = item.severity === 'FATAL' ? '0.70 0.08 0.14 rg' : '0.58 0.34 0.02 rg';
      ctx.drawWrappedLines('F1', 6.4, `[${item.severity}] [${redactPiiInText(item.clientRef, ro)}] ${item.code} (${item.scope}.${item.field}): ${redactPiiInText(item.message, ro)}`, col);
    }
    if (b.findings.length > PDF_MAX_FINDINGS) {
      ctx.drawOverflowBox(`Truncated ${b.findings.length - PDF_MAX_FINDINGS} additional findings; download the Redacted Batch Audit CSV for the complete findings log.`);
    }
  }
  return assemblePdf(ctx.finalize());
}

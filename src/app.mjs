// X17A5XML Local v1.0.1 — Main SPA Controller, Dirty-State Locking, Clear RAM Purge & Free Preview Pricing Modal.
import { PRESET_CATALOG } from './x17a5-samples.mjs';
import { validateBatch } from './x17a5-validator.mjs';
import { renderBatchTab } from './ui-batch-tab.mjs';
import { renderFilingTab } from './ui-filing-tab.mjs';
import { renderAuditTab } from './ui-audit-tab.mjs';
import { downloadBlob } from './ui-helpers.mjs';
import { STARTER_BATCH_CSV } from './csv-codec.mjs';

const state = {
  filings: PRESET_CATALOG[0].build(),
  activeIndex: 0,
  activeTab: 'batch',
  dirty: true,
  validation: null
};

const dom = {
  statusPill: document.getElementById('statusPill'),
  presetSelect: document.getElementById('presetSelect'),
  btnLoadPreset: document.getElementById('btnLoadPreset'),
  btnDownloadTemplateTop: document.getElementById('btnDownloadTemplateTop'),
  btnValidateTop: document.getElementById('btnValidateTop'),
  btnClearRam: document.getElementById('btnClearRam'),
  btnPricing: document.getElementById('btnPricing'),
  pricingModal: document.getElementById('pricingModal'),
  btnClosePricing: document.getElementById('btnClosePricing'),
  btnCopyInquiry: document.getElementById('btnCopyInquiry'),
  copyInquiryStatus: document.getElementById('copyInquiryStatus'),
  globalNotice: document.getElementById('globalNotice'),
  tabBtns: Array.from(document.querySelectorAll('.tab-btn')),
  panels: {
    batch: document.getElementById('panelBatch'),
    filing: document.getElementById('panelFiling'),
    audit: document.getElementById('panelAudit')
  }
};

function notify(msg, kind = 'info') {
  if (!dom.globalNotice) return;
  if (!msg) { dom.globalNotice.hidden = true; return; }
  dom.globalNotice.hidden = false;
  dom.globalNotice.className = kind === 'err' ? 'notice notice-err' : (kind === 'ok' ? 'notice notice-ok' : (kind === 'warn' ? 'notice notice-warn' : 'notice'));
  dom.globalNotice.textContent = msg;
}

function updateStatusPill() {
  if (!dom.statusPill) return;
  if (state.filings.length === 0) {
    dom.statusPill.className = 'pill pill-err';
    dom.statusPill.textContent = 'EMPTY · LOCKED';
  } else if (state.dirty || !state.validation) {
    dom.statusPill.className = 'pill pill-warn';
    dom.statusPill.textContent = 'DIRTY · LOCKED';
  } else if (state.validation.status === 'READY') {
    dom.statusPill.className = 'pill pill-ok';
    dom.statusPill.textContent = `READY · ${state.validation.readyCount} BD`;
  } else {
    dom.statusPill.className = 'pill pill-err';
    dom.statusPill.textContent = `BLOCKED · ${state.validation.fatalCount} FATAL`;
  }
}

function markDirty(msg = '', kind = 'warn') {
  state.dirty = true;
  state.validation = null;
  updateStatusPill();
  if (msg) notify(msg, kind);
  // Immediately lock Tab 3 export buttons if visible
  for (const id of ['btnDownloadXml', 'btnDownloadZip', 'btnDownloadAuditCsv', 'btnDownloadPdf']) {
    const b = document.getElementById(id);
    if (b) b.disabled = true;
  }
}

function switchTab(tabName) {
  state.activeTab = tabName;
  for (const btn of dom.tabBtns) {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
  }
  for (const [k, panel] of Object.entries(dom.panels)) {
    if (panel) panel.hidden = k !== tabName;
  }
  renderAll();
}

function runValidation() {
  try {
    const res = validateBatch(state.filings);
    // Sync normalized/rescued values back into active RAM batch
    if (res.results.length === state.filings.length) {
      state.filings = res.results.map((r) => r.filing);
    }
    state.validation = res;
    state.dirty = false;
    updateStatusPill();
    if (res.status === 'READY') {
      notify(`Validation READY: ${res.readyCount} BD(s) passed 3-XSD checks (0 FATAL, ${res.warnCount} WARN, ${res.rescues.length} auto-rescue). Exports unlocked.`, 'ok');
    } else {
      notify(`Validation BLOCKED: ${res.fatalCount} FATAL and ${res.warnCount} WARN finding(s) across ${state.filings.length} BD(s). Fix FATAL items before export.`, 'err');
    }
    renderAll();
  } catch (err) {
    notify(`Validation engine error: ${err.message}`, 'err');
  }
}

function clearRam() {
  state.filings = [];
  state.activeIndex = 0;
  state.validation = null;
  state.dirty = true;
  const csvIn = document.getElementById('batchCsvFileInput');
  if (csvIn) csvIn.value = '';
  const exIn = document.getElementById('localExhibitFileInput');
  if (exIn) exIn.value = '';
  updateStatusPill();
  notify('RAM cleared: all broker-dealer records, CCC credentials, and Base64 exhibits wiped from memory. Exports locked.', 'warn');
  renderAll();
}

const actions = { notify, markDirty, switchTab, runValidation, renderAll };

function renderAll() {
  try {
    updateStatusPill();
    if (dom.panels.batch) renderBatchTab(dom.panels.batch, state, actions);
    if (dom.panels.filing) renderFilingTab(dom.panels.filing, state, actions);
    if (dom.panels.audit) renderAuditTab(dom.panels.audit, state, actions);
  } catch (err) {
    notify(`UI render error: ${err.message}`, 'err');
  }
}

function init() {
  try {
    if (dom.presetSelect) {
      for (const p of PRESET_CATALOG) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = p.label;
        dom.presetSelect.appendChild(opt);
      }
    }
    dom.btnLoadPreset?.addEventListener('click', () => {
      const found = PRESET_CATALOG.find((p) => p.id === dom.presetSelect.value) || PRESET_CATALOG[0];
      state.filings = found.build();
      state.activeIndex = 0;
      markDirty(`Loaded preset: ${found.label}. Click Validate Batch & Auto-Rescue to unlock exports.`, 'info');
      renderAll();
    });
    dom.btnDownloadTemplateTop?.addEventListener('click', () => {
      downloadBlob('x17a5-multi-bd-starter.csv', STARTER_BATCH_CSV, 'text/csv;charset=utf-8');
    });
    dom.btnValidateTop?.addEventListener('click', () => {
      runValidation();
      switchTab('audit');
    });
    dom.btnClearRam?.addEventListener('click', clearRam);
    dom.tabBtns.forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

    const closePricing = () => { if (dom.pricingModal) dom.pricingModal.hidden = true; };
    dom.btnPricing?.addEventListener('click', () => { if (dom.pricingModal) dom.pricingModal.hidden = false; });
    dom.btnClosePricing?.addEventListener('click', closePricing);
    dom.pricingModal?.addEventListener('click', (e) => { if (e.target === dom.pricingModal) closePricing(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dom.pricingModal && !dom.pricingModal.hidden) closePricing(); });
    dom.btnCopyInquiry?.addEventListener('click', async () => {
      const tpl = window.X17A5XML_CHECKOUT_CONFIG?.inquiryTemplate || 'Subject: X17A5XML Local v1.0.1 License Inquiry';
      try {
        await navigator.clipboard.writeText(tpl);
        if (dom.copyInquiryStatus) dom.copyInquiryStatus.textContent = 'License inquiry template copied to clipboard.';
      } catch {
        if (dom.copyInquiryStatus) dom.copyInquiryStatus.textContent = 'Clipboard unavailable; use Email License Inquiry button above.';
      }
    });

    // Run initial validation on default Multi-BD CPA Firm Batch so user sees live metrics immediately
    runValidation();
  } catch (err) {
    notify(`Initialization failed: ${err.message}`, 'err');
  }
}

init();

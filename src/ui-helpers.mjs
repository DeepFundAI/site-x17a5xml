// X17A5XML Local v1.0.1 — Safe DOM Construction, Blob Download & Offline File-to-Base64 Helpers.
import { bytesToBase64 } from './x17a5-pii-dates.mjs';

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'textContent') node.textContent = String(v);
    else if (k === 'checked') node.checked = Boolean(v);
    else if (k === 'disabled') node.disabled = Boolean(v);
    else if (k === 'value') node.value = String(v);
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const ch of children.flat()) {
    if (ch === undefined || ch === null || ch === false) continue;
    node.appendChild(typeof ch === 'string' || typeof ch === 'number' ? document.createTextNode(String(ch)) : ch);
  }
  return node;
}

export function clearEl(node) {
  while (node && node.firstChild) node.removeChild(node.firstChild);
}

export function makeField(labelText, inputEl, hintText = '') {
  const id = inputEl.id || `fld_${Math.random().toString(36).slice(2, 9)}`;
  inputEl.id = id;
  const wrap = el('div', { className: 'field' }, el('label', { for: id, textContent: labelText }), inputEl);
  if (hintText) wrap.appendChild(el('span', { className: 'field-hint', textContent: hintText }));
  return wrap;
}

export function makeCheckbox(labelText, checked, onChange, id = '') {
  const cb = el('input', { type: 'checkbox', checked: Boolean(checked), id: id || undefined });
  cb.addEventListener('change', () => onChange(cb.checked));
  return el('label', { className: 'toggle-label' }, cb, el('span', { textContent: labelText }));
}

export function makeSelect(options, value, onChange, id = '', disabled = false) {
  const sel = el('select', { id: id || undefined, disabled });
  const curVal = String(value ?? '');
  const normalizedOpts = options.map((opt) => {
    const [val, lbl] = Array.isArray(opt) ? opt : [opt, opt];
    return [String(val), String(lbl)];
  });
  const hasMatch = normalizedOpts.some(([val]) => val === curVal);
  if (!hasMatch) {
    const invalidOpt = el('option', {
      value: curVal,
      textContent: curVal ? `[INVALID: ${curVal}]` : '[MISSING]'
    });
    invalidOpt.selected = true;
    sel.appendChild(invalidOpt);
  }
  for (const [val, lbl] of normalizedOpts) {
    const o = el('option', { value: val, textContent: lbl });
    if (val === curVal) o.selected = true;
    sel.appendChild(o);
  }
  sel.addEventListener('change', () => onChange(sel.value));
  return sel;
}

export function downloadBlob(filename, data, mime = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function formatBytes(n) {
  const v = Number(n) || 0;
  if (v < 1024) return `${v} B`;
  if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
  return `${(v / (1024 * 1024)).toFixed(2)} MB`;
}

export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const bytes = new Uint8Array(reader.result);
        resolve({ base64: bytesToBase64(bytes), byteSize: bytes.length });
      } catch (err) { reject(err); }
    };
    reader.onerror = () => reject(new Error('Failed to read local file in browser RAM.'));
    reader.readAsArrayBuffer(file);
  });
}

export function sanitizeConformedFilename(rawName) {
  const base = String(rawName || 'exhibit.pdf').toLowerCase().trim();
  const extMatch = /\.([a-z0-9]+)$/.exec(base);
  const ext = extMatch && ['pdf', 'txt', 'htm', 'xml'].includes(extMatch[1]) ? extMatch[1] : 'pdf';
  let stem = base.replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/g, '_').replace(/^[^a-z]+/, '');
  if (!stem) stem = 'exhibit';
  // Allow at most 1 underscore and 1 dash per strict EDGAR filename rule
  let uSeen = false, dSeen = false;
  stem = stem.split('').map((c) => {
    if (c === '_') { if (uSeen) return ''; uSeen = true; return c; }
    if (c === '-') { if (dSeen) return ''; dSeen = true; return c; }
    return c;
  }).join('');
  const maxStem = 32 - ext.length - 1;
  return `${stem.slice(0, maxStem)}.${ext}`;
}

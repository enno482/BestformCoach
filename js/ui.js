// Gemeinsamer Zustand und UI-Hilfen für alle Ansichten.
import * as store from './store.js';

export const app = { state: store.load(), main: null, rerender: () => {} };

export function commit() {
  store.save(app.state);
}

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const num = (v) => (v === '' || v == null ? '' : String(v).replace('.', ','));
// Dezimalzahl mit Komma oder Punkt, z. B. „82,5“ oder „3000“; leer → ''
export const parseNum = (v) => {
  const n = parseFloat(String(v ?? '').trim().replace(',', '.'));
  return Number.isFinite(n) ? n : '';
};

export function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 2400);
}

export function params() {
  return new URLSearchParams(location.hash.split('?')[1] || '');
}

export function $(sel) { return app.main.querySelector(sel); }
export function $$(sel) { return [...app.main.querySelectorAll(sel)]; }

export function goalById(id) {
  return app.state.goals.find((g) => g.id === id);
}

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

/** Kleiner Funken-Effekt an einem Element – Belohnung fürs Abhaken. Respektiert „weniger Bewegung“. */
export function burst(el, big = false) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = el.getBoundingClientRect();
  const wrap = document.createElement('div');
  wrap.className = 'burst';
  wrap.style.left = `${r.left + r.width / 2}px`;
  wrap.style.top = `${r.top + r.height / 2}px`;
  const n = big ? 18 : 10;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    const a = (i / n) * Math.PI * 2;
    const d = (big ? 70 : 38) + Math.random() * (big ? 40 : 14);
    s.style.setProperty('--x', `${Math.cos(a) * d}px`);
    s.style.setProperty('--y', `${Math.sin(a) * d}px`);
    s.style.setProperty('--c', `var(--area-${['gesundheit', 'gefuehle', 'beruf', 'finanzen', 'persoenlich'][i % 5]})`);
    wrap.appendChild(s);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 800);
}

export function params() {
  return new URLSearchParams(location.hash.split('?')[1] || '');
}

export function $(sel) { return app.main.querySelector(sel); }
export function $$(sel) { return [...app.main.querySelectorAll(sel)]; }

export function goalById(id) {
  return app.state.goals.find((g) => g.id === id);
}

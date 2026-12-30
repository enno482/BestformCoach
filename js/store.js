// Lokale Datenhaltung (localStorage). Keine Server, keine Analytics.
import { SEED_CHECKINS } from './plan.js';

const KEY = 'bestform.v1';
const VERSION = 1;

function empty() {
  return {
    version: VERSION,
    checkins: structuredClone(SEED_CHECKINS),
    sessions: [],
    habits: [],
    learning: {},     // weekKey (Montag) -> { days: [0, 2], done: { 0: true } }
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    return migrate(JSON.parse(raw));
  } catch (e) {
    console.error('Daten konnten nicht gelesen werden', e);
    return empty();
  }
}

function migrate(s) {
  const base = empty();
  return {
    version: VERSION,
    checkins: Array.isArray(s.checkins) ? s.checkins : base.checkins,
    sessions: Array.isArray(s.sessions) ? s.sessions : [],
    habits: Array.isArray(s.habits) ? s.habits : [],
    learning: s.learning && typeof s.learning === 'object' ? s.learning : {},
  };
}

export function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function exportJson(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  const d = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `bestform-backup-${d.toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function importJson(file) {
  const text = await file.text();
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || !('checkins' in parsed)) {
    throw new Error('Das ist keine BestformCoach-Sicherung.');
  }
  return migrate(parsed);
}

export function reset() {
  localStorage.removeItem(KEY);
  return empty();
}

/** Bittet den Browser, die Daten nicht automatisch zu löschen. */
export async function requestPersistence() {
  if (navigator.storage?.persist) {
    try { return await navigator.storage.persist(); } catch { /* egal */ }
  }
  return false;
}

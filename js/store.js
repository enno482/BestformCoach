// Lokale Datenhaltung (localStorage). Keine Server, keine Analytics.
import { habitToGoal } from './goals.js';

const KEY = 'bestform.v1';   // Schlüssel bleibt, damit vorhandene Daten erhalten bleiben
const VERSION = 2;

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function empty() {
  return {
    version: VERSION,
    goals: [],
    sessions: [],          // Trainings-Log (Sport-Modul)
    legacyCheckins: [],    // Check-ins aus Version 1 (Schlaf/Gym/Boxen), nur noch Anzeige
    journal: {},           // Stimmung pro Tag: { dateKey: { mood: 1..5, note } }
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

/** Bringt Daten jeder Version auf den aktuellen Stand. Verliert nichts. */
export function migrate(s) {
  if (!s || typeof s !== 'object') return empty();
  const out = empty();
  out.sessions = Array.isArray(s.sessions) ? s.sessions : [];
  if ((s.version || 1) < 2) {
    out.goals = (Array.isArray(s.habits) ? s.habits : []).map((h) => habitToGoal(h, uid));
    out.legacyCheckins = (Array.isArray(s.checkins) ? s.checkins : []).filter((c) => !String(c.id).startsWith('seed-'));
  } else {
    out.goals = Array.isArray(s.goals) ? s.goals : [];
    out.legacyCheckins = Array.isArray(s.legacyCheckins) ? s.legacyCheckins : [];
  }
  out.journal = s.journal && typeof s.journal === 'object' && !Array.isArray(s.journal) ? s.journal : {};
  return out;
}

export function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function exportJson(state) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `bestform-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function importJson(file) {
  const parsed = JSON.parse(await file.text());
  if (!parsed || typeof parsed !== 'object' || !('goals' in parsed || 'checkins' in parsed || 'habits' in parsed)) {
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

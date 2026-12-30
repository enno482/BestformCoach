// Logik des Trainings-Logs (Sport-Modul) – ohne DOM, testbar über tests.html.
import { WEEK_PLAN } from './plan.js';
import { weekdayIndex } from './dates.js';

/** Bester Satz einer Einheit für eine Übung (höchstes Gewicht, dann Wdh.). */
export function bestSet(sets = []) {
  let best = null;
  for (const s of sets) {
    const w = Number(s.w), r = Number(s.r);
    if (!r) continue;
    if (!best || w > best.w || (w === best.w && r > best.r)) best = { w: w || 0, r };
  }
  return best;
}

export function volume(sets = []) {
  return sets.reduce((sum, s) => sum + (Number(s.w) || 0) * (Number(s.r) || 0), 0);
}

/** Verlauf einer Übung über alle Einheiten, älteste zuerst. */
export function exerciseHistory(sessions, exId) {
  return sessions
    .filter((s) => s.status === 'done' && s.sets?.[exId])
    .map((s) => ({ date: s.date, best: bestSet(s.sets[exId]), volume: volume(s.sets[exId]) }))
    .filter((h) => h.best)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Letzte Werte einer Übung vor einem Datum – als Vorgabe beim Loggen. */
export function lastSets(sessions, exId, beforeKey) {
  const prev = sessions
    .filter((s) => s.status === 'done' && s.sets?.[exId]?.some((x) => x.r) && s.date < beforeKey)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return prev ? prev.sets[exId] : null;
}

/** Plan-Einheit für ein Datum. */
export function plannedUnit(date) {
  return WEEK_PLAN[weekdayIndex(date)];
}

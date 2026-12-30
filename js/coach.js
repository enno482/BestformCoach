// Reine Logik ohne DOM – testbar über tests.html.
import { WEEK_PLAN, UNITS, LEARNING_BLOCK, LEARNING_BUFFER_MIN, RECOMMENDATIONS } from './plan.js';
import { toKey, fromKey, addDays, mondayOf, minutes, weekdayIndex } from './dates.js';

/**
 * Schlägt 2 Lernblöcke für die Woche vor: nur Schultage (Mo–Fr), keine
 * Überschneidung mit Training (inkl. Puffer), Gym-Tage zuerst (Empfehlung 3:
 * „Lernblock vor das Gym“), mindestens 2 Tage Abstand.
 */
export function suggestLearningDays(plan = WEEK_PLAN, block = LEARNING_BLOCK) {
  const candidates = [0, 1, 2, 3, 4].filter((i) => isFree(i, plan, block));
  const isGym = (i) => plan[i].unit && UNITS[plan[i].unit].kind === 'gym';
  const ordered = [...candidates.filter(isGym), ...candidates.filter((i) => !isGym(i))];
  for (let a = 0; a < ordered.length; a++) {
    for (let b = a + 1; b < ordered.length; b++) {
      if (Math.abs(ordered[a] - ordered[b]) >= 2) return [ordered[a], ordered[b]].sort((x, y) => x - y);
    }
  }
  return candidates.slice(0, 2);
}

/** True, wenn der Lernblock an Tag i mit dem Training kollidiert. */
export function learningConflicts(i, plan = WEEK_PLAN, block = LEARNING_BLOCK) {
  return !isFree(i, plan, block);
}

/** Training belegt [Start, Start + 2 h]; der Lernblock braucht davor 30 min Puffer. */
function isFree(i, plan, block) {
  const p = plan[i];
  if (!p.unit || !p.time) return true;
  const t = minutes(p.time);
  return minutes(block.end) + LEARNING_BUFFER_MIN <= t || minutes(block.start) >= t + 120;
}

export function getLearningWeek(state, weekKey) {
  return state.learning[weekKey] || { days: suggestLearningDays(), done: {} };
}

/** Zählt erledigte Einheiten (Gym/Boxen getrennt) in der Woche ab Montag weekKey. */
export function countSessions(sessions, weekKey) {
  const start = fromKey(weekKey);
  const end = addDays(start, 7);
  let gym = 0, boxing = 0;
  for (const s of sessions) {
    const d = fromKey(s.date);
    if (d < start || d >= end || s.status !== 'done') continue;
    if (UNITS[s.unit]?.kind === 'boxing') boxing++; else gym++;
  }
  return { gym, boxing };
}

export function previousWeekKey(date) {
  return toKey(addDays(mondayOf(date), -7));
}

/** Montag-Schlüssel der Woche, in der das Datum liegt. */
export function weekKeyOf(dateOrKey) {
  const d = typeof dateOrKey === 'string' ? fromKey(dateOrKey) : dateOrKey;
  return toKey(mondayOf(d));
}

/** Check-in dieser Woche schon gemacht? (Check-in zählt für die Woche, in der er stattfand.) */
export function checkinForWeek(checkins, weekKey) {
  return checkins.find((c) => weekKeyOf(c.date) === weekKey) || null;
}

/**
 * Aktuelle Serie: aufeinanderfolgende Tage mit Haken bis heute.
 * Ist heute noch nicht abgehakt, zählt die Serie bis gestern (der Tag läuft noch).
 */
export function streak(log, todayDate) {
  let d = todayDate;
  if (!log[toKey(d)]) d = addDays(d, -1);
  let n = 0;
  while (log[toKey(d)]) { n++; d = addDays(d, -1); }
  return n;
}

export function bestStreak(log) {
  const keys = Object.keys(log).filter((k) => log[k]).sort();
  let best = 0, cur = 0, prev = null;
  for (const k of keys) {
    cur = prev && toKey(addDays(fromKey(prev), 1)) === k ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = k;
  }
  return best;
}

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

/** Verlauf einer Übung über alle Einheiten, älteste zuerst. */
export function exerciseHistory(sessions, exId) {
  return sessions
    .filter((s) => s.status === 'done' && s.sets?.[exId])
    .map((s) => ({ date: s.date, best: bestSet(s.sets[exId]), volume: volume(s.sets[exId]) }))
    .filter((h) => h.best)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function volume(sets = []) {
  return sets.reduce((sum, s) => sum + (Number(s.w) || 0) * (Number(s.r) || 0), 0);
}

/** Letzte Werte einer Übung vor einem Datum – als Vorgabe beim Loggen. */
export function lastSets(sessions, exId, beforeKey) {
  const prev = sessions
    .filter((s) => s.status === 'done' && s.sets?.[exId]?.some((x) => x.r) && s.date < beforeKey)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return prev ? prev.sets[exId] : null;
}

/**
 * Regelbasiertes Feedback zum Check-in (Coaching-Regeln: Fundament zuerst,
 * ehrlich, Boxen zählt voll, bei anhaltenden Problemen ärztlich abklären).
 * checkins: alle Check-ins, ältester zuerst, der neue zuletzt.
 */
export function checkinFeedback(checkins) {
  const out = [];
  const c = checkins[checkins.length - 1];
  if (!c) return out;
  const total = (Number(c.gym) || 0) + (Number(c.boxing) || 0);
  const sleep = Number(c.sleep);

  if (sleep && sleep < 6.5) {
    out.push({ level: 'warn', text: `Ø ${fmtH(sleep)} Schlaf ist zu wenig für dein Volumen. Schlaf zuerst: feste Bettzeit 21:15, Booster am Nachmittag weglassen.` });
  } else if (sleep && sleep < 7.5) {
    out.push({ level: 'info', text: `Ø ${fmtH(sleep)} Schlaf – ok, aber für 5 Einheiten pro Woche eher knapp. 30 min früher ins Bett lohnt sich.` });
  } else if (sleep) {
    out.push({ level: 'good', text: `Ø ${fmtH(sleep)} Schlaf – genau die Basis, die du brauchst. Halten.` });
  }

  if (total >= 7) {
    out.push({ level: 'warn', text: `${total} Einheiten sind mehr als der Plan (6). Boxen zählt voll als Belastung – keine Extra-Einheiten dazupacken.` });
  } else if (total >= 5) {
    out.push({ level: 'good', text: `${total} Einheiten – Plan weitgehend durchgezogen.` });
  } else if (c.gym !== '' && c.gym != null) {
    out.push({ level: 'info', text: `${total} Einheiten. Nicht nachholen oder verdoppeln – diese Woche einfach den Plan treffen.` });
  }

  const recent = checkins.slice(-3);
  if (recent.length === 3 && recent.every((x) => Number(x.sleep) > 0 && Number(x.sleep) < 6)) {
    out.push({ level: 'alert', text: 'Drei Check-ins in Folge unter 6 h Schlaf. Das ist anhaltend – bitte ärztlich abklären lassen.' });
  }

  const last2 = checkins.slice(-2);
  if (last2.length === 2 && Number(last2[1].sleep) < Number(last2[0].sleep) - 0.75 && total >= 5) {
    out.push({ level: 'info', text: 'Schlaf sinkt bei vollem Programm. Wenn du dich zusätzlich platt fühlst: Deload-Woche einplanen (Volumen ~halbieren).' });
  }

  const notDone = RECOMMENDATIONS.filter((r) => c.recs?.[r.id] === 'not');
  if (notDone.length) {
    out.push({
      level: 'info',
      text: notDone.length === 1
        ? `1 Empfehlung nicht umgesetzt (Nr. ${notDone[0].id}). Nimm sie dir diese Woche vor.`
        : `${notDone.length} Empfehlungen nicht umgesetzt. Nimm dir genau eine davon für diese Woche vor, nicht alle.`,
    });
  }
  return out;
}

function fmtH(h) {
  return `${String(h).replace('.', ',')} h`;
}

/** Plan-Einheit für ein Datum. */
export function plannedUnit(date) {
  return WEEK_PLAN[weekdayIndex(date)];
}

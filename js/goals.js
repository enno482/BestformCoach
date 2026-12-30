// Reine Ziel-Logik ohne DOM – testbar über tests.html.
import { toKey, fromKey, addDays, mondayOf, weekdayIndex, daysBetween } from './dates.js';

export const MAX_ACTIVE_GOALS = 3;

// ---------- Etappen ----------

/** Rundet Zwischenwerte sinnvoll (Geld auf 50/10, kleine Zahlen auf 0,5). */
export function roundNice(v, span) {
  const a = Math.abs(span);
  const step = a >= 2000 ? 100 : a >= 500 ? 50 : a >= 50 ? 5 : a >= 10 ? 1 : 0.5;
  return Math.round(v / step) * step;
}

/**
 * Etappen für Zahlen-Ziele: 3–6 gleich große Schritte zwischen Start und Ziel.
 * totalWeeks: Wochen bis zum Zieldatum (oder null → 4 Etappen à 3 Wochen).
 */
export function numericMilestones(start, target, unit, totalWeeks) {
  const s = Number(start), t = Number(target);
  if (!Number.isFinite(s) || !Number.isFinite(t) || s === t) return [];
  const n = totalWeeks ? Math.min(6, Math.max(3, Math.round(totalWeeks / 4))) : 4;
  const weeks = totalWeeks ? Math.max(1, Math.round(totalWeeks / n)) : 3;
  const out = [];
  for (let i = 1; i <= n; i++) {
    const v = i === n ? t : roundNice(s + ((t - s) * i) / n, t - s);
    out.push({ title: `${fmtNum(v)} ${unit}`.trim(), target: v, weeks });
  }
  // Doppelte Werte durch Rundung entfernen
  return out.filter((m, i) => i === 0 || m.target !== out[i - 1].target);
}

export function genericProjectMilestones() {
  return [
    { title: 'Ersten kleinen Schritt festlegen und erledigen', weeks: 1 },
    { title: 'Die Hälfte geschafft', weeks: 3 },
    { title: 'Fertigstellen', weeks: 3 },
  ];
}

export function genericHabitMilestones() {
  return [
    { title: 'Einstieg: Mindestversion an den geplanten Tagen', weeks: 2 },
    { title: 'Volle Version an den geplanten Tagen', weeks: 4 },
    { title: 'Halten – nach einem Ausfall direkt weitermachen', weeks: 6 },
  ];
}

export function weeksUntil(fromDateKey, deadlineKey) {
  if (!deadlineKey) return null;
  const d = daysBetween(fromDateKey, deadlineKey);
  return d > 0 ? Math.max(1, Math.round(d / 7)) : null;
}

/** Index der aktuellen Etappe (erste nicht erledigte), -1 wenn alle erledigt. */
export function currentMilestoneIndex(goal) {
  return goal.milestones.findIndex((m) => !m.done);
}

/** Geplantes Enddatum je Etappe: Start + aufsummierte Wochen; erledigte Etappen verschieben den Startpunkt. */
export function milestoneDueDates(goal) {
  let cursor = fromKey(goal.created);
  return goal.milestones.map((m) => {
    if (m.done) { cursor = fromKey(m.done); return m.done; }
    cursor = addDays(cursor, 7 * (Number(m.weeks) || 1));
    return toKey(cursor);
  });
}

// ---------- Zahlenfortschritt ----------

export function currentValue(goal) {
  const v = goal.values?.length ? goal.values[goal.values.length - 1].value : goal.start;
  return Number(v);
}

/** Anteil 0..1 zwischen Start und Ziel (richtungsunabhängig). */
export function progressRatio(goal) {
  if (goal.type === 'target' || goal.type === 'skill') {
    const s = Number(goal.start), t = Number(goal.target);
    if (s === t) return 1;
    return clamp((currentValue(goal) - s) / (t - s), 0, 1);
  }
  const ms = goal.milestones || [];
  return ms.length ? ms.filter((m) => m.done).length / ms.length : 0;
}

/**
 * Plan-Vergleich für Zielwerte mit Datum: wo sollte man heute stehen?
 * Liefert { expected, diff, status: 'ahead'|'on'|'behind' } oder null.
 */
export function pace(goal, todayKey) {
  if (goal.type !== 'target' || !goal.deadline) return null;
  const total = daysBetween(goal.created, goal.deadline);
  if (total <= 0) return null;
  const elapsed = clamp(daysBetween(goal.created, todayKey), 0, total);
  const s = Number(goal.start), t = Number(goal.target);
  const expected = s + ((t - s) * elapsed) / total;
  const cur = currentValue(goal);
  const dir = Math.sign(t - s) || 1;
  const diff = (cur - expected) * dir;          // positiv = vor dem Plan
  const tolerance = Math.abs(t - s) * 0.03;
  const status = diff > tolerance ? 'ahead' : diff < -tolerance ? 'behind' : 'on';
  return { expected: roundNice(expected, t - s), diff: Math.abs(diff), status };
}

/** Erreicht ein neuer Wert Etappen? Gibt die Indizes der jetzt erreichten Etappen zurück. */
export function reachedMilestones(goal, value) {
  const dir = Math.sign(Number(goal.target) - Number(goal.start)) || 1;
  return goal.milestones
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => !m.done && m.target != null && (Number(value) - Number(m.target)) * dir >= 0)
    .map(({ i }) => i);
}

export function targetReached(goal) {
  if (goal.type !== 'target' && goal.type !== 'skill') return false;
  const dir = Math.sign(Number(goal.target) - Number(goal.start)) || 1;
  return (currentValue(goal) - Number(goal.target)) * dir >= 0;
}

// ---------- Wochenschritte ----------

/** Schritte, die an einem Datum fällig sind: [{ goal, step }] (nur aktive Ziele, ab Erstellungsdatum). */
export function stepsOn(goals, date) {
  const key = toKey(date);
  const wi = weekdayIndex(date);
  const weekKey = toKey(mondayOf(date));
  const out = [];
  for (const g of goals) {
    if (g.status !== 'active' || key < g.created) continue;
    for (const s of g.steps) {
      const mode = stepMode(s);
      if (mode === 'days' && s.days.includes(wi)) out.push({ goal: g, step: s });
      // flexibel: jeden Tag anbieten, solange das Wochensoll offen ist (oder heute schon abgehakt)
      if (mode === 'flex' && (isDone(g, s.id, key) || flexCount(g, s, weekKey) < flexPlanned(g, s, weekKey))) out.push({ goal: g, step: s });
    }
  }
  return out;
}

/** Schrittart: 'days' (feste Tage), 'flex' (x-mal pro Woche, egal wann), 'trigger' (wenn es passiert). */
export function stepMode(step) {
  return step.mode === 'flex' || step.mode === 'trigger' ? step.mode : 'days';
}

/** Auslöser-Schritte aktiver Ziele (für die Heute-Ansicht). */
export function triggerSteps(goals, date) {
  const key = toKey(date);
  return goals.filter((g) => g.status === 'active' && key >= g.created)
    .flatMap((g) => g.steps.filter((s) => stepMode(s) === 'trigger').map((s) => ({ goal: g, step: s })));
}

/** Wie oft wurde ein flexibler Schritt in der Woche ab weekKey erledigt? */
export function flexCount(goal, step, weekKey) {
  let n = 0;
  for (let i = 0; i < 7; i++) if (isDone(goal, step.id, toKey(addDays(fromKey(weekKey), i)))) n++;
  return n;
}

/** Wochensoll eines flexiblen Schritts – in der Startwoche anteilig, aber nie mehr als die verbleibenden Tage. */
export function flexPlanned(goal, step, weekKey) {
  const per = Math.max(1, Math.min(7, Number(step.perWeek) || 3));
  if (goal.created <= weekKey) return per;
  const daysLeft = 7 - weekdayIndex(fromKey(goal.created));
  return Math.max(1, Math.min(per, Math.round(per * daysLeft / 7)));
}

/** Auslöser-Einträge eines Tages: { ok, slip }. */
export function triggerDay(goal, stepId, key) {
  const t = goal.triggers?.[key]?.[stepId];
  return { ok: t?.ok || 0, slip: t?.slip || 0 };
}

/** Auslöser-Einträge eines Ziels im Zeitraum [fromKey, toKey]. */
export function triggerStats(goal, fromKeyStr, toKeyStr) {
  let ok = 0, slip = 0;
  for (const [k, day] of Object.entries(goal.triggers || {})) {
    if (k < fromKeyStr || k > toKeyStr) continue;
    for (const v of Object.values(day)) { ok += v.ok || 0; slip += v.slip || 0; }
  }
  return { ok, slip };
}

/** Ehrliches, wertfreies Feedback zu Auslöser-Momenten. */
export function triggerFeedback({ ok, slip }) {
  const n = ok + slip;
  if (!n) return 'Keine Momente eingetragen. Ruhige Woche – oder vergessen? Beides ist okay.';
  if (!slip) return `${ok}× den Plan genutzt, kein Mal nachgegeben – stark.`;
  if (ok >= slip) return `${ok} von ${n} Momenten nach Plan. Mindestens die Hälfte – das ist echter Fortschritt.`;
  if (ok) return `${ok} von ${n} Momenten nach Plan. Jeder davon zählt. Was war in den anderen Momenten anders?`;
  return `${n}× nachgegeben. Das ist kein Scheitern, sondern Information: Wann genau kam der Drang? Daran setzt die nächste Woche an.`;
}

export function isDone(goal, stepId, key) {
  return !!goal.log?.[key]?.[stepId];
}

/**
 * Wochenquote eines Ziels: geplant/erledigt in der Woche ab Montag weekKey,
 * bis einschließlich uptoKey (für die laufende Woche: heute).
 */
export function weekQuota(goal, weekKey, uptoKey) {
  let planned = 0, done = 0;
  const monday = fromKey(weekKey);
  for (let i = 0; i < 7; i++) {
    const d = addDays(monday, i);
    const k = toKey(d);
    if (k < goal.created || (uptoKey && k > uptoKey)) continue;
    for (const s of goal.steps) {
      if (stepMode(s) !== 'days' || !s.days.includes(i)) continue;
      planned++;
      if (isDone(goal, s.id, k)) done++;
    }
  }
  // flexibel: Wochensoll gilt für die ganze Woche (in der Startwoche anteilig)
  for (const s of goal.steps) {
    if (stepMode(s) !== 'flex') continue;
    if (toKey(addDays(monday, 6)) < goal.created) continue;
    const soll = flexPlanned(goal, s, weekKey);
    planned += soll;
    done += Math.min(flexCount(goal, s, weekKey), soll);
  }
  return { planned, done };
}

/** War der letzte geplante Termin dieses Schritts vor heute verpasst? → „nie zweimal hintereinander“. */
export function missedLastTime(goal, step, todayDate) {
  if (stepMode(step) !== 'days') return false;
  for (let i = 1; i <= 7; i++) {
    const d = addDays(todayDate, -i);
    const k = toKey(d);
    if (k < goal.created) return false;
    if (step.days.includes(weekdayIndex(d))) return !isDone(goal, step.id, k);
  }
  return false;
}

/** Wochen in Folge, in denen mindestens die Hälfte der Schritte geschafft wurde (ohne laufende Woche). */
export function goodWeeksInRow(goal, todayDate) {
  let n = 0;
  let monday = addDays(mondayOf(todayDate), -7);
  while (toKey(addDays(monday, 6)) >= goal.created) {
    const q = weekQuota(goal, toKey(monday));
    if (!q.planned || q.done / q.planned < 0.5) break;
    n++;
    monday = addDays(monday, -7);
  }
  return n;
}

// ---------- Check-in ----------

/** Aktive Ziele, die für die Woche weekKey noch keinen Rückblick haben (und vor dieser Woche angelegt wurden). */
export function goalsNeedingReview(goals, weekKey) {
  return goals.filter((g) => g.status === 'active' && g.created < weekKey && !g.reviews?.some((r) => r.weekKey === weekKey));
}

/** Kurzes, ehrliches Feedback zur Wochenquote. */
export function quotaFeedback({ planned, done }) {
  if (!planned) return 'Letzte Woche war nichts geplant.';
  const r = done / planned;
  if (r >= 0.85) return `${done} von ${planned} – stark. Nicht erhöhen, bevor es sich leicht anfühlt.`;
  if (r >= 0.5) return `${done} von ${planned} – solide. Was hat an den verpassten Tagen gefehlt?`;
  if (r > 0) return `${done} von ${planned}. Plan ist zu groß oder der Auslöser passt nicht – lieber kleiner machen als aufgeben.`;
  return `0 von ${planned}. Kein Drama – mach die Mindestversion zum Plan und starte neu. Montag ist ein guter Neuanfang.`;
}

// ---------- Formulierungen und Leitplanken ----------

const AVOID = /\b(nicht mehr|weniger|aufhören|aufhoeren|keine?n?|nie wieder|vermeiden|verzichten|stoppen|abgewöhnen)\b/i;

/** Vermeidungsziel? → Hinweis, es als Annäherungsziel zu formulieren. */
export function isAvoidanceGoal(text) {
  return AVOID.test(text || '');
}

const INVEST = /\b(aktie|aktien|etf|etfs|krypto|bitcoin|btc|invest\w*|trading|traden|fonds|anlage\w*|rendite|dividende\w*)\b/i;

/** Hinweise und Warnungen für ein Ziel-Entwurf. Gibt [{ level, text }] zurück. */
export function guardrails(draft, todayKey) {
  const out = [];
  const text = `${draft.title || ''} ${draft.why || ''}`;
  if (draft.area === 'finanzen' && INVEST.test(text)) {
    out.push({ level: 'info', text: 'BestformCoach hilft beim Sparen, Budget und Schuldenabbau – aber gibt keine Anlage- oder Produktempfehlungen (Aktien, ETFs, Krypto). Dafür eine unabhängige Beratung, z. B. die Verbraucherzentrale.' });
  }
  if (draft.templateId === 'schulden' || /\b(schulden|mahnung\w*|inkasso|pfändung|kredit\w*|ratenzahlung\w*)\b/i.test(text)) {
    out.push({ level: 'info', text: 'Bei Mahnungen, Inkasso oder wenn die Raten nicht mehr passen: Schuldnerberatungen (z. B. Caritas, Diakonie, Verbraucherzentrale, kommunale Stellen) helfen kostenlos und vertraulich – oft der wichtigste erste Schritt.' });
  }
  if (draft.type === 'target' && /^kg$/i.test((draft.unit || '').trim())) {
    const s = Number(draft.start), t = Number(draft.target);
    if (t < s) {
      const weeks = weeksUntil(todayKey, draft.deadline);
      const rate = weeks ? (s - t) / weeks : null;
      if (rate && rate > 1) {
        const safe = Math.ceil((s - t) / 0.75);
        out.push({ level: 'warn', text: `Das wären ${fmtNum(Math.round(rate * 10) / 10)} kg pro Woche. Gesund und nachhaltig sind 0,5–1 kg. Plane eher ${safe} Wochen ein.` });
      }
      out.push({ level: 'info', text: 'Keine Crash-Diät: genug essen, viel Eiweiß und Gemüse, Bewegung. Bei Vorerkrankungen vorher ärztlich abklären.' });
    }
  }
  if (draft.type === 'target' && draft.deadline && draft.deadline <= todayKey) {
    out.push({ level: 'warn', text: 'Das Zieldatum liegt nicht in der Zukunft.' });
  }
  return out;
}

// ---------- Anlegen ----------

/** Erstellt ein vollständiges Ziel aus einem Assistenten-Entwurf. */
export function createGoal(draft, todayKey, uid) {
  const steps = (draft.steps || []).filter((s) => s.action && (stepMode(s) !== 'days' || s.days?.length)).map((s) => normalizeStep(s, uid));
  const isNum = draft.type === 'target' || draft.type === 'skill';
  return {
    id: uid(),
    area: draft.area,
    type: draft.type,
    title: draft.title.trim(),
    why: (draft.why || '').trim(),
    obstacle: (draft.obstacle || '').trim(),
    unit: isNum || draft.type === 'habit' ? (draft.unit || '').trim() : '',
    start: isNum ? Number(draft.start) : null,
    target: isNum ? Number(draft.target) : null,
    deadline: draft.deadline || '',
    status: 'active',
    created: todayKey,
    milestones: (draft.milestones || []).filter((m) => m.title?.trim()).map((m) => ({
      id: m.id || uid(), title: m.title.trim(), weeks: Number(m.weeks) || 1,
      target: m.target != null && m.target !== '' ? Number(m.target) : null, done: null,
    })),
    steps,
    log: {},
    triggers: {},
    ladder: draft.ladder ? [] : undefined,
    alias: (draft.alias || '').trim(),
    values: isNum ? [{ date: todayKey, value: Number(draft.start) }] : [],
    reviews: [],
  };
}

// ---------- Migration aus Version 1 ----------

/** Alte Gewohnheiten (v1) werden zu Zielen vom Typ „Gewohnheit“. */
export function habitToGoal(h, uid) {
  const stepId = uid();
  const log = {};
  for (const [k, v] of Object.entries(h.log || {})) if (v) log[k] = { [stepId]: true };
  return {
    id: h.id || uid(),
    area: 'persoenlich',
    type: 'habit',
    title: h.name,
    why: '',
    obstacle: '',
    unit: '', start: null, target: null, deadline: '',
    status: h.archived ? 'paused' : 'active',
    created: h.created || Object.keys(log).sort()[0] || toKey(new Date()),
    milestones: genericHabitMilestones().map((m) => ({ ...m, id: uid(), target: null, done: null })),
    steps: [{ id: stepId, anchor: h.trigger || '', action: h.measure ? `${h.name} (${h.measure})` : h.name, minimum: h.minimum || '', days: [0, 1, 2, 3, 4, 5, 6] }],
    log,
    values: [],
    reviews: [],
  };
}

// ---------- Hilfen ----------

function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

export function fmtNum(v) {
  if (v === '' || v == null || Number.isNaN(Number(v))) return '';
  return Number(v).toLocaleString('de-DE', { maximumFractionDigits: 1 });
}

// ---------- Wohlbefinden ----------

/**
 * Braucht jemand mehr Unterstützung als die App? Bei emotionalen Zielen:
 * die letzten zwei Wochenrückblicke mit Wohlbefinden 1–2 (von 5).
 */
export function needsSupport(goal, emotionalAreas = ['gefuehle']) {
  if (!emotionalAreas.includes(goal.area)) return false;
  const last = (goal.reviews || []).slice(-2);
  return last.length === 2 && last.every((r) => Number(r.rating) <= 2);
}

/** „ich …“ am Anfang des Wenn-Teils und „dann …“ am Anfang des Dann-Teils weglassen – die App ergänzt das selbst. */
export function cleanAnchor(text) {
  return (text || '').trim().replace(/^wenn\s+/i, '').replace(/^ich\s+/i, '');
}
export function cleanAction(text) {
  return (text || '').trim().replace(/^dann\s+/i, '');
}

/** Einheitliche Schrittform: { id, mode, anchor, action, minimum, days, perWeek }. */
export function normalizeStep(s, uid) {
  const mode = stepMode(s);
  return {
    id: s.id || uid(), mode,
    anchor: cleanAnchor(s.anchor), action: cleanAction(s.action), minimum: (s.minimum || '').trim(),
    days: mode === 'days' ? [...(s.days || [])].sort((a, b) => a - b) : [],
    perWeek: mode === 'flex' ? Math.max(1, Math.min(7, Number(s.perWeek) || 3)) : null,
    time: mode !== 'trigger' && /^\d{2}:\d{2}$/.test(s.time || '') ? s.time : '',
  };
}

/** Name, der auf Startseite, Woche und Karten erscheint – auf Wunsch ein neutraler Anzeigename. */
export function displayTitle(goal) {
  return (goal.alias || '').trim() || goal.title;
}

/** Zwei zähe Wochen in Folge (Rückblick 1–2 von 5) – in jedem Bereich. */
export function struggling(goal) {
  const last = (goal.reviews || []).slice(-2);
  return last.length === 2 && last.every((r) => Number(r.rating) <= 2);
}

/**
 * Verteilt Etappen auf eine feste Gesamtdauer (z. B. bis zum Prüfungstermin):
 * Wochen werden anteilig skaliert, jede Etappe mindestens 1 Woche.
 */
export function fitMilestones(milestones, totalWeeks) {
  const ms = milestones.map((m) => ({ ...m }));
  if (!totalWeeks || !ms.length) return ms;
  const sum = ms.reduce((a, m) => a + (Number(m.weeks) || 1), 0);
  let left = Math.max(totalWeeks, ms.length);
  ms.forEach((m, i) => {
    const rest = ms.length - i - 1;
    const w = i === ms.length - 1 ? left : Math.max(1, Math.min(left - rest, Math.round((Number(m.weeks) || 1) * totalWeeks / sum)));
    m.weeks = w;
    left -= w;
  });
  return ms;
}

/**
 * Etappen für eigene Ziele ohne Vorlage – menschlich formuliert und je Bereich passend,
 * statt „Mindestversion an den geplanten Tagen“.
 */
export function genericMilestones(type, area) {
  if (area === 'gefuehle') {
    return [
      { title: 'Hinschauen: eine Woche lang notieren, wann es schwer ist und was dann hilft', weeks: 1 },
      { title: 'Den kleinen Schritt fest einbauen – an schlechten Tagen zählt die Mindestversion', weeks: 3 },
      { title: 'Mit jemandem darüber reden, dem du vertraust', weeks: 2 },
      { title: 'Rückblick: Was hat sich verändert? Was willst du beibehalten?', weeks: 2 },
    ];
  }
  if (type === 'project') {
    return [
      { title: 'Den allerersten Schritt machen (max. 30 Minuten)', weeks: 1 },
      { title: 'Alles Nötige sammeln und in kleine Aufgaben zerlegen', weeks: 1 },
      { title: 'Die Hälfte der Aufgaben erledigt', weeks: 3 },
      { title: 'Fertigstellen und feiern', weeks: 3 },
    ];
  }
  return [
    { title: 'Reinkommen: 2 Wochen dranbleiben, auch nur mit der Mindestversion', weeks: 2 },
    { title: 'Ausbauen: die volle Version an den meisten Tagen', weeks: 4 },
    { title: 'Festigen: nach einem Ausfall sofort weitermachen – nie zweimal hintereinander', weeks: 6 },
  ];
}

// Erinnerungen ohne Server: wiederkehrende Kalendertermine mit Alarm.
// Zwei Wege: .ics-Datei (Apple, Outlook, viele Android-Kalender) und Google-Kalender-Link.
import { stepMode, cleanAnchor, cleanAction, displayTitle } from './goals.js';

const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

/** Für flexible Schritte: Vorschlagstage gleichmäßig über die Woche verteilt. */
export function spreadDays(perWeek) {
  const n = Math.max(1, Math.min(7, Number(perWeek) || 3));
  return [...new Set([...Array(n)].map((_, i) => Math.floor((i * 7) / n)))];
}

/** Tage, an denen ein Schritt erinnert (Auslöser-Schritte: keine). */
export function reminderDays(step) {
  const mode = stepMode(step);
  if (mode === 'trigger') return [];
  return mode === 'flex' ? spreadDays(step.perWeek) : step.days;
}

/** Erinnerbare Schritte: mit Uhrzeit, nicht „wenn es passiert“. */
export function reminderSteps(goals) {
  return goals.filter((g) => g.status === 'active')
    .flatMap((g) => g.steps.filter((s) => s.time && reminderDays(s).length).map((s) => ({ goal: g, step: s })));
}

function icsText(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function stamp(dateKey, time) {
  return `${dateKey.replace(/-/g, '')}T${time.replace(':', '')}00`;
}

/** Text für die Erinnerung – kurz, als Wenn-dann-Satz. */
export function reminderText(goal, step) {
  return {
    title: `${displayTitle(goal)}: ${cleanAction(step.action)}`.slice(0, 120),
    body: `Wenn ich ${cleanAnchor(step.anchor) || '…'}, dann ${cleanAction(step.action)}.${step.minimum ? ` Mindestens: ${step.minimum}.` : ''} – BestformCoach`,
  };
}

/** iCalendar-Datei mit allen Schritten (und dem Montags-Check-in). */
export function buildIcs(goals, startKey, { checkin = true } = {}) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BestformCoach//DE', 'CALSCALE:GREGORIAN'];
  const add = (uid, title, body, time, days) => {
    lines.push('BEGIN:VEVENT', `UID:${uid}@bestformcoach`, `DTSTAMP:${stamp(startKey, '00:00')}`,
      `DTSTART:${stamp(startKey, time)}`, 'DURATION:PT15M',
      `RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => BYDAY[d]).join(',')}`,
      `SUMMARY:${icsText(title)}`, `DESCRIPTION:${icsText(body)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  };
  for (const { goal, step } of reminderSteps(goals)) {
    const t = reminderText(goal, step);
    add(`${goal.id}-${step.id}`, t.title, t.body, step.time, reminderDays(step));
  }
  if (checkin && goals.some((g) => g.status === 'active')) {
    add('checkin', 'Wochen-Check-in (2 Minuten)', 'Wie lief die Woche? Kurz reflektieren und die neue Woche planen. – BestformCoach', '08:00', [0]);
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/** Google-Kalender-Link für einen Schritt (öffnet „Termin anlegen“ mit Wiederholung). */
export function googleLink(goal, step, startKey) {
  const t = reminderText(goal, step);
  const [h, m] = step.time.split(':').map(Number);
  const end = `${String(h + Math.floor((m + 15) / 60)).padStart(2, '0')}${String((m + 15) % 60).padStart(2, '0')}00`;
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: t.title, details: t.body,
    dates: `${stamp(startKey, step.time)}/${startKey.replace(/-/g, '')}T${end}`,
    recur: `RRULE:FREQ=WEEKLY;BYDAY=${reminderDays(step).map((d) => BYDAY[d]).join(',')}`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function downloadIcs(text, name = 'bestform-erinnerungen.ics') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

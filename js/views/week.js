// Woche: alle Schritte der aktiven Ziele auf einen Blick, Woche vor/zurück.
import { app, esc, params } from '../ui.js';
import * as G from '../goals.js';
import { toKey, today, addDays, mondayOf, fmtDate } from '../dates.js';
import { WEEKDAYS_SHORT } from '../plan.js';
import { areaStyle } from './goals.js';

export function renderWeek() {
  const offset = Number(params().get('w') || 0);
  const monday = addDays(mondayOf(today()), offset * 7);
  const todayKey = toKey(today());
  const goals = app.state.goals;

  const rows = WEEKDAYS_SHORT.map((wd, i) => {
    const d = addDays(monday, i);
    const key = toKey(d);
    const items = G.stepsOn(goals, d);
    return `<li class="${key === todayKey ? 'today' : ''}">
      <div class="day"><b>${wd}</b><small>${fmtDate(d)}</small></div>
      <div class="what">${items.length ? items.map(({ goal, step }) => {
        const done = G.isDone(goal, step.id, key);
        const past = key < todayKey;
        return `<a href="#ziel?id=${goal.id}" ${areaStyle(goal.area)} class="wk-item ${done ? 'done' : past ? 'missed' : ''}">
          <span class="dot" aria-hidden="true"></span><span class="sr-only">${done ? 'erledigt: ' : past ? 'verpasst: ' : ''}</span> ${esc(step.action)}
          <small>${esc(goal.title)}</small></a>`;
      }).join('') : '<span class="muted">frei</span>'}</div>
    </li>`;
  }).join('');

  const totals = goals.filter((g) => g.status === 'active').map((g) => ({ g, q: G.weekQuota(g, toKey(monday), offset === 0 ? todayKey : null) }));

  app.main.innerHTML = `
    <div class="row between">
      <a class="btn small" href="#woche?w=${offset - 1}" aria-label="Vorige Woche">‹</a>
      <h1>Woche ab ${fmtDate(monday, true)}</h1>
      <a class="btn small" href="#woche?w=${offset + 1}" aria-label="Nächste Woche">›</a>
    </div>
    <ul class="week">${rows}</ul>
    ${totals.length ? `<section class="card"><h2>Wochenquote</h2><ul class="plain">${totals.map(({ g, q }) =>
      q.planned ? `<li>${esc(g.title)}: <b>${q.done} von ${q.planned}</b>${offset === 0 ? ' <span class="muted small">bis heute</span>' : ''}</li>` : `<li>${esc(g.title)}: <span class="muted">diese Woche noch nichts fällig</span></li>`).join('')}</ul>
      <p class="muted small">Es zählt die Woche, nicht der einzelne Tag. Schritte und Tage änderst du im Ziel unter „Bearbeiten“.</p></section>` : ''}
  `;
}

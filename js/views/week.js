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
    // Feste Tage: geplant; flexibel: nur an Tagen, an denen es erledigt wurde; Auslöser: eingetragene Momente
    const fixed = G.stepsOn(goals, d).filter(({ step }) => G.stepMode(step) === 'days');
    const flex = goals.filter((g) => g.status === 'active').flatMap((g) => g.steps
      .filter((s) => G.stepMode(s) === 'flex' && G.isDone(g, s.id, key)).map((s) => ({ goal: g, step: s })));
    const moments = goals.flatMap((g) => g.steps.filter((s) => G.stepMode(s) === 'trigger')
      .map((s) => ({ goal: g, step: s, t: G.triggerDay(g, s.id, key) })).filter(({ t }) => t.ok + t.slip));
    const item = ({ goal, step }) => {
      const done = G.isDone(goal, step.id, key);
      const past = key < todayKey;
      return `<a href="#ziel?id=${goal.id}" ${areaStyle(goal.area)} class="wk-item ${done ? 'done' : past ? 'missed' : ''}">
        <span class="dot" aria-hidden="true"></span><span class="sr-only">${done ? 'erledigt: ' : past ? 'verpasst: ' : ''}</span> ${esc(G.cleanAction(step.action))}
        <small>${esc(G.displayTitle(goal))}</small></a>`;
    };
    const moment = ({ goal, t }) => `<a href="#ziel?id=${goal.id}" ${areaStyle(goal.area)} class="wk-item">
        <span class="dot" aria-hidden="true"></span> ${t.ok ? `${t.ok}× nach Plan` : ''}${t.ok && t.slip ? ', ' : ''}${t.slip ? `${t.slip}× nachgegeben` : ''}
        <small>${esc(G.displayTitle(goal))}</small></a>`;
    const all = [...fixed.map(item), ...flex.map(item), ...moments.map(moment)];
    return `<li class="${key === todayKey ? 'today' : ''}">
      <div class="day"><b>${wd}</b><small>${fmtDate(d)}</small></div>
      <div class="what">${all.length ? all.join('') : '<span class="muted">frei</span>'}</div>
    </li>`;
  }).join('');

  const weekEnd = toKey(addDays(monday, 6));
  const totals = goals.filter((g) => g.status === 'active').map((g) => ({
    g, q: G.weekQuota(g, toKey(monday), offset === 0 ? todayKey : null),
    t: g.steps.some((s) => G.stepMode(s) === 'trigger') ? G.triggerStats(g, toKey(monday), weekEnd) : null,
  }));
  const line = ({ g, q, t }) => {
    const parts = [];
    if (q.planned) parts.push(`<b>${q.done} von ${q.planned}</b> Schritten${offset === 0 ? ' <span class="muted small">bis heute</span>' : ''}`);
    if (t) parts.push(t.ok + t.slip ? `<b>${t.ok} von ${t.ok + t.slip}</b> Momenten nach Plan` : '<span class="muted">noch keine Momente eingetragen</span>');
    return `<li>${esc(G.displayTitle(g))}: ${parts.length ? parts.join(' · ') : '<span class="muted">diese Woche noch nichts fällig</span>'}</li>`;
  };

  app.main.innerHTML = `
    <div class="row between">
      <a class="btn small" href="#woche?w=${offset - 1}" aria-label="Vorige Woche">‹</a>
      <h1>Woche ab ${fmtDate(monday, true)}</h1>
      <a class="btn small" href="#woche?w=${offset + 1}" aria-label="Nächste Woche">›</a>
    </div>
    <ul class="week">${rows}</ul>
    ${totals.length ? `<section class="card"><h2>Wochenquote</h2><ul class="plain">${totals.map(line).join('')}</ul>
      <p class="muted small">Es zählt die Woche, nicht der einzelne Tag. Schritte und Tage änderst du im Ziel unter „Bearbeiten“.</p></section>` : ''}
  `;
}

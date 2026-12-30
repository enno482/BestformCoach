// Heute: fällige Wochenschritte abhaken, offener Check-in, Ziele im Blick.
import { app, commit, esc, $$ } from '../ui.js';
import * as G from '../goals.js';
import { AREAS } from '../templates.js';
import { toKey, today, mondayOf, fmtDate } from '../dates.js';
import { WEEKDAYS } from '../plan.js';
import { ifThen, goalCard } from './goals.js';

export function renderToday() {
  const t = today();
  const key = toKey(t);
  const wk = toKey(mondayOf(t));
  const goals = app.state.goals;
  const active = goals.filter((g) => g.status === 'active');
  const due = G.stepsOn(goals, t);
  const review = G.goalsNeedingReview(goals, wk);
  const doneCount = due.filter(({ goal, step }) => G.isDone(goal, step.id, key)).length;

  if (!goals.length) {
    app.main.innerHTML = `
      <h1>Willkommen</h1>
      <section class="card">
        <p class="big">Was willst du erreichen?</p>
        <p>Grobes Ziel rein, konkreter Plan raus: Die App zerlegt dein Ziel in Etappen, legt kleine Schritte an feste Momente deines Tages und fragt jeden Montag nach, wie es läuft.</p>
        <div class="area-grid">${Object.entries(AREAS).map(([k, a]) =>
          `<a class="area-btn" href="#ziel-neu?area=${k}"><span>${a.icon}</span>${esc(a.label)}</a>`).join('')}</div>
      </section>
      <p class="muted small">Deine Daten bleiben auf diesem Gerät. Kein Konto, keine Werbung, kein Tracking.</p>`;
    return;
  }

  app.main.innerHTML = `
    <h1>${WEEKDAYS[(t.getDay() + 6) % 7]}, ${fmtDate(t, true)}</h1>
    ${review.length ? `
      <a class="card banner" href="#checkin">
        <b>Wochen-Check-in</b>
        <span>${review.length === 1 ? '1 Ziel wartet' : `${review.length} Ziele warten`} auf deinen Rückblick. Neue Woche, neuer Anlauf – 2 Minuten.</span>
      </a>` : ''}
    <section class="card">
      <h2>Heute dran ${due.length ? `<span class="muted small">${doneCount}/${due.length}</span>` : ''}</h2>
      ${due.length ? `<ul class="todo plain">${due.map(({ goal, step }) => {
        const done = G.isDone(goal, step.id, key);
        const missed = !done && G.missedLastTime(goal, step, t);
        return `<li class="${done ? 'done' : ''}">
          <label class="check">
            <input type="checkbox" data-goal="${goal.id}" data-step="${step.id}" ${done ? 'checked' : ''}>
            <span><span>${ifThen(step)}</span>
              <small>${esc(goal.title)}${step.minimum ? ` · Mindestens: ${esc(step.minimum)}` : ''}</small>
              ${missed ? '<small class="warn-text">Letztes Mal ausgefallen – heute nicht zweimal hintereinander. Die Mindestversion reicht.</small>' : ''}
            </span>
          </label></li>`;
      }).join('')}</ul>` : '<p class="muted">Heute steht nichts an. Erholung gehört dazu.</p>'}
    </section>
    ${active.map((g) => goalCard(g, wk)).join('')}
    ${active.length < G.MAX_ACTIVE_GOALS ? '<a class="btn ghost" href="#ziel-neu">+ Neues Ziel</a>' : ''}
  `;

  $$('input[data-step]').forEach((cb) => cb.addEventListener('change', () => {
    const g = goals.find((x) => x.id === cb.dataset.goal);
    g.log = g.log || {};
    g.log[key] = g.log[key] || {};
    if (cb.checked) g.log[key][cb.dataset.step] = true;
    else {
      delete g.log[key][cb.dataset.step];
      if (!Object.keys(g.log[key]).length) delete g.log[key];
    }
    commit();
    renderToday();
  }));
}

// Heute: fällige Wochenschritte abhaken, offener Check-in, Ziele im Blick.
import { app, commit, esc, toast, $$ } from '../ui.js';
import * as G from '../goals.js';
import { toKey, today, mondayOf, fmtDate } from '../dates.js';
import { WEEKDAYS } from '../plan.js';
import { quoteOfDay } from '../quotes.js';
import { icon } from '../icons.js';
import { ifThen, goalCard, areaGrid, areaStyle } from './goals.js';

export function renderToday() {
  const t = today();
  const key = toKey(t);
  const wk = toKey(mondayOf(t));
  const goals = app.state.goals;
  const active = goals.filter((g) => g.status === 'active');
  const due = G.stepsOn(goals, t);
  const moments = G.triggerSteps(goals, t);
  const review = G.goalsNeedingReview(goals, wk);
  const doneCount = due.filter(({ goal, step }) => G.isDone(goal, step.id, key)).length;

  const areas = [...new Set(active.map((g) => g.area))];
  const q = quoteOfDay(key, areas);
  const quote = `<figure class="quote"><blockquote>${esc(q.text)}</blockquote>
    <figcaption>— <b>${esc(q.author)}</b>, <cite>${esc(q.source)}</cite></figcaption></figure>`;

  if (!goals.length) {
    app.main.innerHTML = `
      <div class="hero"><p class="eyebrow">Willkommen</p><h1>Was willst du erreichen?</h1></div>
      ${quote}
      <section class="card">
        <p class="muted">Grobes Ziel rein, konkreter Plan raus: Die App zerlegt dein Ziel in Etappen, legt kleine Schritte an feste Momente deines Tages und fragt jeden Montag nach, wie es läuft.</p>
        ${areaGrid()}
      </section>
      <p class="muted small">Deine Daten bleiben auf diesem Gerät. Kein Konto, keine Werbung, kein Tracking.</p>`;
    return;
  }

  const hour = new Date().getHours();
  const hello = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend';
  app.main.innerHTML = `
    <div class="hero"><p class="eyebrow">${WEEKDAYS[(t.getDay() + 6) % 7]}, ${fmtDate(t, true)}</p><h1>${hello}</h1></div>
    ${review.length ? `
      <a class="card banner" href="#checkin">${icon('checkin', 26)}
        <span><b>Wochen-Check-in</b>
        <span>${review.length === 1 ? '1 Ziel wartet' : `${review.length} Ziele warten`} auf deinen Rückblick – 2 Minuten.</span></span>
      </a>` : ''}
    ${quote}
    <section class="card">
      <div class="section-head"><h2>Heute dran</h2>${due.length ? `<span class="count">${doneCount} von ${due.length}</span>` : ''}</div>
      ${due.length ? `<ul class="todo plain">${due.map(({ goal, step }) => {
        const done = G.isDone(goal, step.id, key);
        const missed = !done && G.missedLastTime(goal, step, t);
        return `<li class="${done ? 'done' : ''}">
          <label class="check">
            <input type="checkbox" data-goal="${goal.id}" data-step="${step.id}" ${done ? 'checked' : ''}>
            <span><span>${ifThen(step)}</span>
              <small>${esc(goal.title)}${G.stepMode(step) === 'flex' ? ` · diese Woche ${G.flexCount(goal, step, wk)} von ${G.flexPlanned(goal, step, wk)}` : ''}${step.minimum ? ` · Mindestens: ${esc(step.minimum)}` : ''}</small>
              ${missed ? '<small class="warn-text">Letztes Mal ausgefallen – heute nicht zweimal hintereinander. Die Mindestversion reicht.</small>' : ''}
            </span>
          </label></li>`;
      }).join('')}</ul>` : '<p class="muted">Heute steht nichts an. Erholung gehört dazu.</p>'}
    </section>
    ${moments.length ? `<section class="card">
      <div class="section-head"><h2>Wenn es passiert</h2></div>
      <p class="muted small">Kam heute so ein Moment? Trag ihn ein – ehrlich, ohne Bewertung. Beides ist wertvolle Information.</p>
      <ul class="plain moments">${moments.map(({ goal, step }) => {
        const d = G.triggerDay(goal, step.id, key);
        return `<li ${areaStyle(goal.area)}>
          <p>${ifThen(step)}</p>
          <p class="muted small">${esc(goal.title)}${step.minimum ? ` · Mindestens: ${esc(step.minimum)}` : ''}</p>
          <div class="row wrap moment-btns">
            <button type="button" class="btn small primary" data-moment="ok" data-goal="${goal.id}" data-step="${step.id}">Nach Plan gehandelt${d.ok ? ` · ${d.ok}` : ''}</button>
            <button type="button" class="btn small" data-moment="slip" data-goal="${goal.id}" data-step="${step.id}">Nachgegeben${d.slip ? ` · ${d.slip}` : ''}</button>
            ${d.ok + d.slip ? `<button type="button" class="btn small ghost" data-moment="undo" data-goal="${goal.id}" data-step="${step.id}" aria-label="Letzten Eintrag zurücknehmen">Rückgängig</button>` : ''}
          </div></li>`;
      }).join('')}</ul>
    </section>` : ''}
    <h2 class="section-title">Deine Ziele</h2>
    ${active.map((g) => goalCard(g, wk)).join('')}
    ${active.length < G.MAX_ACTIVE_GOALS ? `<a class="btn ghost" href="#ziel-neu">${icon('plus', 18)} Neues Ziel</a>` : ''}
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

  $$('[data-moment]').forEach((b) => b.addEventListener('click', () => {
    const g = goals.find((x) => x.id === b.dataset.goal);
    const sid = b.dataset.step;
    g.triggers = g.triggers || {};
    const day = (g.triggers[key] = g.triggers[key] || {});
    const v = (day[sid] = day[sid] || { ok: 0, slip: 0, last: [] });
    v.last = v.last || [];
    if (b.dataset.moment === 'undo') {
      const lastKind = v.last.pop() || (v.slip ? 'slip' : 'ok');
      v[lastKind] = Math.max(0, (v[lastKind] || 0) - 1);
    } else {
      v[b.dataset.moment]++;
      v.last.push(b.dataset.moment);
    }
    if (!v.ok && !v.slip) delete day[sid];
    if (!Object.keys(day).length) delete g.triggers[key];
    commit();
    toast(b.dataset.moment === 'ok' ? 'Stark – genau so baut sich Kontrolle auf.'
      : b.dataset.moment === 'slip' ? 'Eingetragen. Kein Drama – was war der Auslöser? Das hilft beim nächsten Mal.' : 'Zurückgenommen');
    renderToday();
  }));
}

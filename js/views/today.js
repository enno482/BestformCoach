// Heute: in Sekunden erfassbar. Erst Stimmung (1 Tap), dann die Schritte des Tages mit Ring,
// dann Auslöser-Momente, Zitat und Ziele. Ohne Ziele: Schnellwahl beliebter Vorlagen.
import { app, commit, esc, toast, burst, $, $$ } from '../ui.js';
import * as G from '../goals.js';
import { TEMPLATES } from '../templates.js';
import { toKey, today, mondayOf, fmtDate } from '../dates.js';
import { WEEKDAYS } from '../plan.js';
import { quoteOfDay } from '../quotes.js';
import { MOODS, moodReply, lowMoodPhase } from '../mood.js';
import { icon, ring, face } from '../icons.js';
import { ifThen, goalCard, areaGrid, areaStyle, areaIcon } from './goals.js';

/** Beliebte Einstiege – ein Tap führt direkt zur Vorschau der Vorlage. */
const QUICK_PICKS = [
  ['social-media', 'Weniger am Handy hängen'],
  ['training', 'Fitter werden'],
  ['liebeskummer', 'Über jemanden hinwegkommen'],
  ['angst', 'Eine Angst loswerden'],
  ['pruefung', 'Eine Prüfung schaffen'],
  ['notgroschen', 'Geld zur Seite legen'],
];

const PRAISE = [
  'Erledigt. Genau so entsteht eine Gewohnheit.',
  'Abgehakt – dein zukünftiges Ich sagt danke.',
  'Stark. Kleine Schritte, große Wirkung.',
  'Wieder ein Beweis, dass du es durchziehst.',
  'Gemacht ist besser als perfekt.',
];

export function renderToday() {
  const t = today();
  const key = toKey(t);
  const wk = toKey(mondayOf(t));
  const s = app.state;
  const goals = s.goals;
  const active = goals.filter((g) => g.status === 'active');
  const due = G.stepsOn(goals, t);
  const moments = G.triggerSteps(goals, t);
  const review = G.goalsNeedingReview(goals, wk);
  const doneCount = due.filter(({ goal, step }) => G.isDone(goal, step.id, key)).length;
  const mood = s.journal?.[key]?.mood;

  const areas = [...new Set(active.map((g) => g.area))];
  const q = quoteOfDay(key, areas);
  const quote = `<figure class="quote"><blockquote>${esc(q.text)}</blockquote>
    <figcaption>— <b>${esc(q.author)}</b>, <cite>${esc(q.source)}</cite></figcaption></figure>`;
  const sos = `<a class="sos" href="#hilfe">${icon('lifebuoy', 18)} Gerade schwer?</a>`;

  if (!goals.length) {
    app.main.innerHTML = `
      <div class="hero"><div class="hero-row"><p class="eyebrow">Willkommen</p>${sos}</div><h1>Was willst du ändern?</h1>
        <p class="lead">Tipp eins an. In 30 Sekunden hast du einen Plan.</p></div>
      <div class="picks">${QUICK_PICKS.map(([id, label]) => {
        const tp = TEMPLATES.find((x) => x.id === id);
        return tp ? `<a class="pick" href="#ziel-neu?tpl=${id}&s=q" ${areaStyle(tp.area)}>${areaIcon(tp.area, 20)}<span>${esc(label)}</span></a>` : '';
      }).join('')}</div>
      <h2 class="section-title">Oder such dir einen Bereich aus</h2>
      ${areaGrid()}
      ${quote}
      <p class="muted small">Kein Konto, keine Werbung, kein Tracking – deine Daten bleiben auf diesem Gerät.</p>`;
    return;
  }

  const hour = new Date().getHours();
  const hello = hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend';
  const started = app.justStarted && goals.find((g) => g.id === app.justStarted);
  app.justStarted = null;
  const allDone = due.length && doneCount === due.length;

  app.main.innerHTML = `
    <div class="hero"><div class="hero-row"><p class="eyebrow">${WEEKDAYS[(t.getDay() + 6) % 7]}, ${fmtDate(t, true)}</p>${sos}</div><h1>${hello}</h1></div>
    ${started ? `<section class="card banner start" ${areaStyle(started.area)}>${icon('spark', 26)}
      <span><b>„${esc(G.displayTitle(started))}“ läuft!</b>
      <span>${started.steps.every((x) => G.stepMode(x) === 'trigger') ? 'Wenn der Moment kommt, trag ihn unten ein – ehrlich, ohne Bewertung.' : 'Dein erster Schritt steht unten. Heute reicht schon die Mindestversion.'}</span></span></section>` : ''}
    ${review.length ? `
      <a class="card banner" href="#checkin">${icon('checkin', 26)}
        <span><b>Wochen-Check-in</b>
        <span>${review.length === 1 ? '1 Ziel wartet' : `${review.length} Ziele warten`} auf deinen Rückblick – 2 Minuten.</span></span>
      </a>` : ''}

    <section class="card mood-card">
      ${mood ? `<div class="mood-done"><span class="mood-face m${mood}">${face(mood, 34)}</span>
          <span><b>Heute: ${MOODS[mood - 1].label}</b><span class="muted small">${esc(moodReply(mood))}</span></span>
          <button type="button" class="btn small ghost" id="mood-edit">ändern</button></div>
        ${lowMoodPhase(s.journal, key) ? `<p class="fb alert small">Du hattest mehrere schwere Tage. Du musst das nicht allein tragen – <a href="#hilfe">hier findest du Hilfe</a>.</p>` : ''}`
      : `<h2>Wie geht's dir heute?</h2>
        <div class="moods" role="group" aria-label="Stimmung">${MOODS.map((m) => `<button type="button" class="mood-btn m${m.v}" data-mood="${m.v}" aria-label="${m.label}">${face(m.v, 34)}</button>`).join('')}</div>`}
    </section>

    ${!due.length && moments.length ? '' : `
    <section class="card today-card ${allDone ? 'all-done' : ''}">
      <div class="today-head">
        ${due.length ? ring(doneCount / due.length, 52) : ''}
        <div><h2>${allDone ? 'Alles geschafft für heute' : 'Heute dran'}</h2>
          <p class="muted small">${!due.length ? 'Heute steht nichts Festes an. Erholung gehört dazu.' : allDone ? 'Du hast geliefert. Genieß den Rest des Tages.' : `${doneCount} von ${due.length} erledigt – ${due.length - doneCount === 1 ? 'noch einer' : `noch ${due.length - doneCount}`}`}</p></div>
      </div>
      ${due.length ? `<ul class="todo plain">${due.map(({ goal, step }) => {
        const done = G.isDone(goal, step.id, key);
        const missed = !done && G.missedLastTime(goal, step, t);
        return `<li class="${done ? 'done' : ''}" ${areaStyle(goal.area)}>
          <label class="check">
            <input type="checkbox" data-goal="${goal.id}" data-step="${step.id}" ${done ? 'checked' : ''}>
            <span><span>${ifThen(step)}</span>
              <small>${esc(G.displayTitle(goal))}${G.stepMode(step) === 'flex' ? ` · diese Woche ${G.flexCount(goal, step, wk)} von ${G.flexPlanned(goal, step, wk)}` : ''}${step.minimum ? ` · Mindestens: ${esc(step.minimum)}` : ''}</small>
              ${missed ? '<small class="warn-text">Letztes Mal ausgefallen – heute nicht zweimal hintereinander. Die Mindestversion reicht.</small>' : ''}
            </span>
          </label></li>`;
      }).join('')}</ul>` : ''}
    </section>
    `}

    ${moments.length ? `<section class="card">
      <div class="section-head"><h2>Wenn es passiert</h2></div>
      <p class="muted small">Kam heute so ein Moment? Trag ihn ein – ehrlich, ohne Bewertung.</p>
      <ul class="plain moments">${moments.map(({ goal, step }) => {
        const d = G.triggerDay(goal, step.id, key);
        return `<li ${areaStyle(goal.area)}>
          <p>${ifThen(step)}</p>
          <p class="muted small">${esc(G.displayTitle(goal))}${step.minimum ? ` · Mindestens: ${esc(step.minimum)}` : ''}</p>
          <div class="row wrap moment-btns">
            <button type="button" class="btn small primary" data-moment="ok" data-goal="${goal.id}" data-step="${step.id}">Nach Plan gehandelt${d.ok ? ` · ${d.ok}` : ''}</button>
            <button type="button" class="btn small" data-moment="slip" data-goal="${goal.id}" data-step="${step.id}">Nachgegeben${d.slip ? ` · ${d.slip}` : ''}</button>
            ${d.ok + d.slip ? `<button type="button" class="btn small ghost" data-moment="undo" data-goal="${goal.id}" data-step="${step.id}" aria-label="Letzten Eintrag zurücknehmen">Rückgängig</button>` : ''}
          </div></li>`;
      }).join('')}</ul>
    </section>` : ''}

    ${quote}
    <h2 class="section-title">Deine Ziele</h2>
    ${active.map((g) => goalCard(g, wk)).join('')}
    ${active.length < G.MAX_ACTIVE_GOALS ? `<a class="btn ghost" href="#ziel-neu">${icon('plus', 18)} Neues Ziel</a>` : ''}
  `;

  // Stimmung: ein Tap, sofort Antwort
  $$('[data-mood]').forEach((b) => b.addEventListener('click', () => {
    s.journal = s.journal || {};
    s.journal[key] = { ...(s.journal[key] || {}), mood: Number(b.dataset.mood) };
    commit();
    renderToday();
  }));
  $('#mood-edit')?.addEventListener('click', () => {
    delete s.journal[key].mood;
    if (!Object.keys(s.journal[key]).length) delete s.journal[key];
    commit();
    renderToday();
  });

  $$('input[data-step]').forEach((cb) => cb.addEventListener('change', () => {
    const g = goals.find((x) => x.id === cb.dataset.goal);
    const firstEver = cb.checked && !goals.some((x) => Object.keys(x.log || {}).length);
    g.log = g.log || {};
    g.log[key] = g.log[key] || {};
    if (cb.checked) g.log[key][cb.dataset.step] = true;
    else {
      delete g.log[key][cb.dataset.step];
      if (!Object.keys(g.log[key]).length) delete g.log[key];
    }
    commit();
    const nowAll = cb.checked && G.stepsOn(goals, t).every(({ goal, step }) => G.isDone(goal, step.id, key));
    burst(cb, nowAll);
    if (cb.checked) toast(firstEver ? 'Erster Schritt geschafft – genau so fängt es an.' : nowAll ? 'Alles für heute erledigt. Stark!' : PRAISE[Math.floor(Math.random() * PRAISE.length)]);
    setTimeout(renderToday, cb.checked ? 350 : 0);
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
    if (b.dataset.moment === 'ok') burst(b);
    toast(b.dataset.moment === 'ok' ? 'Stark – genau so baut sich Kontrolle auf.'
      : b.dataset.moment === 'slip' ? 'Eingetragen. Kein Drama – was war der Auslöser? Das hilft beim nächsten Mal.' : 'Zurückgenommen');
    setTimeout(renderToday, b.dataset.moment === 'ok' ? 300 : 0);
  }));
}

import { EXERCISES, UNITS, WEEK_PLAN, WEEKDAYS, WEEKDAYS_SHORT, LEARNING_BLOCK, RECOMMENDATIONS, HABIT_TEMPLATES } from './plan.js';
import { toKey, fromKey, today, addDays, mondayOf, weekdayIndex, fmtDate } from './dates.js';
import * as store from './store.js';
import * as coach from './coach.js';
import { lineChart, groupedBars } from './charts.js';

let state = store.load();
const main = document.getElementById('main');
const MAX_HABITS = 3;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => (v === '' || v == null ? '' : String(v).replace('.', ','));
const parseNum = (v) => {
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : '';
};

function commit() {
  store.save(state);
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 2200);
}

// ---------- Routing ----------
const ROUTES = {
  heute: renderToday,
  woche: renderWeek,
  training: renderTraining,
  checkin: renderCheckin,
  gewohnheiten: renderHabits,
  daten: renderData,
};

function route() {
  const name = (location.hash.slice(1).split('?')[0]) || 'heute';
  const fn = ROUTES[name] || renderToday;
  document.querySelectorAll('nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === name));
  main.innerHTML = '';
  fn();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

function params() {
  return new URLSearchParams(location.hash.split('?')[1] || '');
}

// ---------- Heute ----------
function renderToday() {
  const t = today();
  const key = toKey(t);
  const wi = weekdayIndex(t);
  const plan = WEEK_PLAN[wi];
  const unit = plan.unit ? UNITS[plan.unit] : null;
  const weekKey = toKey(mondayOf(t));
  const session = state.sessions.find((s) => s.date === key && s.unit === plan.unit);
  const learning = coach.getLearningWeek(state, weekKey);
  const hasLearning = learning.days.includes(wi);
  const checkin = coach.checkinForWeek(state.checkins, weekKey);
  const habits = state.habits.filter((h) => !h.archived);

  let sessionStatus = '';
  if (session?.status === 'done') sessionStatus = '<span class="badge good">erledigt</span>';
  if (session?.status === 'cancelled') sessionStatus = '<span class="badge muted">ausgefallen</span>';

  main.innerHTML = `
    <h1>${WEEKDAYS[wi]}, ${fmtDate(t, true)}</h1>
    ${checkin ? '' : `
      <a class="card banner" href="#checkin">
        <b>Wochen-Check-in offen</b>
        <span>3 Fragen, 2 Minuten. ${wi === 0 ? 'Heute ist Montag.' : `Fällig seit Montag, ${fmtDate(weekKey)}`}</span>
      </a>`}
    <section class="card">
      <h2>Training ${sessionStatus}</h2>
      ${unit ? `
        <p class="big">${esc(unit.title)} <span class="muted">· ${plan.time}</span></p>
        <p class="muted">${esc(unit.focus)}</p>
        <a class="btn primary" href="#training?date=${key}&unit=${plan.unit}">${session ? 'Einheit ansehen' : 'Einheit loggen'}</a>
      ` : '<p class="big">Pause</p><p class="muted">Erholung ist Teil des Plans. Keine Extra-Einheit.</p>'}
    </section>
    ${hasLearning ? `
      <section class="card">
        <h2>Lernblock ${learning.done[wi] ? '<span class="badge good">erledigt</span>' : ''}</h2>
        <p class="big">${LEARNING_BLOCK.start}–${LEARNING_BLOCK.end}</p>
        <p class="muted">Vor dem Training, Handy in einen anderen Raum.</p>
        <button class="btn" data-act="learn-done" data-day="${wi}">${learning.done[wi] ? 'Rückgängig' : 'Erledigt'}</button>
      </section>` : ''}
    <section class="card">
      <h2>Gewohnheiten</h2>
      ${habits.length ? `<ul class="habit-quick">${habits.map((h) => habitQuick(h, key)).join('')}</ul>`
        : '<p class="muted">Noch keine Gewohnheit. <a href="#gewohnheiten">Eine anlegen</a> – maximal drei.</p>'}
    </section>
  `;
  main.querySelector('[data-act="learn-done"]')?.addEventListener('click', (e) => {
    toggleLearningDone(weekKey, Number(e.currentTarget.dataset.day));
    renderToday();
  });
  bindHabitChecks(renderToday);
}

function habitQuick(h, key) {
  const on = !!h.log[key];
  const s = coach.streak(h.log, today());
  return `<li>
    <label class="check">
      <input type="checkbox" data-habit="${h.id}" data-day="${key}" ${on ? 'checked' : ''}>
      <span><b>${esc(h.name)}</b><small>${esc(h.minimum)}</small></span>
    </label>
    <span class="streak" title="Serie">${s} ${s === 1 ? 'Tag' : 'Tage'}</span>
  </li>`;
}

function bindHabitChecks(rerender) {
  main.querySelectorAll('input[data-habit]').forEach((cb) => cb.addEventListener('change', () => {
    const h = state.habits.find((x) => x.id === cb.dataset.habit);
    if (cb.checked) h.log[cb.dataset.day] = true; else delete h.log[cb.dataset.day];
    commit();
    rerender();
  }));
}

function toggleLearningDone(weekKey, day) {
  const lw = structuredClone(coach.getLearningWeek(state, weekKey));
  lw.done[day] = !lw.done[day];
  state.learning[weekKey] = lw;
  commit();
}

// ---------- Woche ----------
function renderWeek() {
  const offset = Number(params().get('w') || 0);
  const monday = addDays(mondayOf(today()), offset * 7);
  const weekKey = toKey(monday);
  const lw = coach.getLearningWeek(state, weekKey);
  const todayKey = toKey(today());

  const rows = WEEK_PLAN.map((p, i) => {
    const d = addDays(monday, i);
    const key = toKey(d);
    const unit = p.unit ? UNITS[p.unit] : null;
    const s = state.sessions.find((x) => x.date === key && x.unit === p.unit);
    const status = s?.status === 'done' ? '<span class="badge good">erledigt</span>'
      : s?.status === 'cancelled' ? '<span class="badge muted">ausgefallen</span>' : '';
    const learn = lw.days.includes(i)
      ? `<div class="learn">📚 Lernblock ${LEARNING_BLOCK.start}–${LEARNING_BLOCK.end} ${lw.done[i] ? '<span class="badge good">erledigt</span>' : ''}</div>` : '';
    return `<li class="${key === todayKey ? 'today' : ''}">
      <div class="day"><b>${WEEKDAYS_SHORT[i]}</b><small>${fmtDate(d)}</small></div>
      <div class="what">
        ${unit ? `<a href="#training?date=${key}&unit=${p.unit}"><b>${esc(unit.title)}</b> <span class="muted">${p.time}</span></a> ${status}`
          : '<span class="muted">Pause</span>'}
        ${learn}
      </div>
    </li>`;
  }).join('');

  const dayOpts = (sel, other) => [0, 1, 2, 3, 4].map((i) => {
    const conflict = coach.learningConflicts(i);
    return `<option value="${i}" ${i === sel ? 'selected' : ''} ${i === other || conflict ? 'disabled' : ''}>${WEEKDAYS[i]}${conflict ? ' (Training)' : ''}</option>`;
  }).join('');

  main.innerHTML = `
    <div class="row between">
      <a class="btn small" href="#woche?w=${offset - 1}" aria-label="Vorige Woche">‹</a>
      <h1>Woche ab ${fmtDate(monday, true)}</h1>
      <a class="btn small" href="#woche?w=${offset + 1}" aria-label="Nächste Woche">›</a>
    </div>
    <ul class="week">${rows}</ul>
    <section class="card">
      <h2>Lernblöcke</h2>
      <p class="muted">2 Blöcke à ${LEARNING_BLOCK.minutes} min, nur Schultage, ohne Überschneidung mit dem Training.</p>
      <div class="row">
        <label>1. Block <select id="l1">${dayOpts(lw.days[0], lw.days[1])}</select></label>
        <label>2. Block <select id="l2">${dayOpts(lw.days[1], lw.days[0])}</select></label>
      </div>
      <p class="muted small">Termine aus dem Google-Kalender werden noch nicht berücksichtigt (kommt später).</p>
    </section>
  `;
  const change = () => {
    const days = [Number(main.querySelector('#l1').value), Number(main.querySelector('#l2').value)].sort((a, b) => a - b);
    state.learning[weekKey] = { days, done: {} };
    commit();
    renderWeek();
  };
  main.querySelector('#l1').addEventListener('change', change);
  main.querySelector('#l2').addEventListener('change', change);
}

// ---------- Training ----------
function renderTraining() {
  const p = params();
  const date = p.get('date') || toKey(today());
  const planned = coach.plannedUnit(fromKey(date)).unit;
  const unitId = p.get('unit') || planned || 'A';
  const unit = UNITS[unitId];
  const existing = state.sessions.find((s) => s.date === date && s.unit === unitId);
  const draft = existing ? structuredClone(existing)
    : { id: store.uid(), date, unit: unitId, status: 'done', sets: {}, done: {}, note: '' };

  const unitOpts = Object.entries(UNITS).map(([id, u]) =>
    `<option value="${id}" ${id === unitId ? 'selected' : ''}>${esc(u.title)}${id === planned ? ' (Plan)' : ''}</option>`).join('');

  const exHtml = unit.exercises.map((e) => {
    const last = coach.lastSets(state.sessions, e.id, date);
    const sets = draft.sets[e.id] || [];
    const rows = Array.from({ length: Math.max(e.sets, sets.length) }, (_, i) => {
      const s = sets[i] || {};
      const l = last?.[i];
      return `<div class="set">
        <span class="muted">${i + 1}</span>
        <input inputmode="decimal" data-ex="${e.id}" data-i="${i}" data-f="w" value="${num(s.w)}" placeholder="${l ? num(l.w) : 'kg'}" aria-label="Gewicht Satz ${i + 1}">
        <span class="muted">×</span>
        <input inputmode="numeric" data-ex="${e.id}" data-i="${i}" data-f="r" value="${num(s.r)}" placeholder="${l ? num(l.r) : 'Wdh.'}" aria-label="Wiederholungen Satz ${i + 1}">
      </div>`;
    }).join('');
    return `<details class="card ex" ${draft.done[e.id] ? '' : 'open'}>
      <summary>
        <label class="check" onclick="event.stopPropagation()">
          <input type="checkbox" data-done="${e.id}" ${draft.done[e.id] ? 'checked' : ''}>
          <span><b>${esc(EXERCISES[e.id].name)}</b><small>${e.sets} × ${e.reps}${last ? ` · zuletzt ${fmtSets(last)}` : ''}</small></span>
        </label>
      </summary>
      <div class="sets">${rows}</div>
      <button class="btn small ghost" data-addset="${e.id}">+ Satz</button>
    </details>`;
  }).join('');

  main.innerHTML = `
    <h1>Training loggen</h1>
    <div class="row">
      <label>Datum <input type="date" id="t-date" value="${date}"></label>
      <label>Einheit <select id="t-unit">${unitOpts}</select></label>
    </div>
    ${unit.kind === 'boxing' ? `
      <section class="card">
        <h2>Boxen</h2>
        <p class="muted">${esc(unit.focus)}. Belastet die Beine stark und zählt voll als Einheit.</p>
        <div class="seg">
          <button class="btn ${draft.status === 'done' && existing ? 'primary' : ''}" data-status="done">Training gemacht</button>
          <button class="btn ${draft.status === 'cancelled' ? 'primary' : ''}" data-status="cancelled">Ausgefallen</button>
        </div>
      </section>` : `
      ${exHtml}
      <label class="check card">
        <input type="checkbox" id="t-cancel" ${draft.status === 'cancelled' ? 'checked' : ''}>
        <span><b>Einheit ausgefallen</b><small>Nicht nachholen, nächste Einheit normal machen.</small></span>
      </label>`}
    <label class="block">Notiz <textarea id="t-note" rows="2" placeholder="z. B. Schulter müde, Muscle-Ups nach Bankdrücken eingebrochen">${esc(draft.note)}</textarea></label>
    <div class="row">
      ${unit.kind === 'boxing' ? '' : '<button class="btn primary" id="t-save">Speichern</button>'}
      ${existing ? '<button class="btn danger ghost" id="t-del">Löschen</button>' : ''}
    </div>
    ${unit.kind === 'gym' ? progressSection(unit) : ''}
    ${recentSessions()}
  `;

  const go = (d, u) => { location.hash = `training?date=${d}&unit=${u}`; };
  main.querySelector('#t-date').addEventListener('change', (e) => {
    const d = e.target.value;
    if (d) go(d, coach.plannedUnit(fromKey(d)).unit || unitId);
  });
  main.querySelector('#t-unit').addEventListener('change', (e) => go(date, e.target.value));

  const readForm = () => {
    main.querySelectorAll('input[data-ex]').forEach((inp) => {
      const { ex: id, i, f } = inp.dataset;
      draft.sets[id] = draft.sets[id] || [];
      draft.sets[id][i] = draft.sets[id][i] || {};
      draft.sets[id][i][f] = parseNum(inp.value);
    });
    for (const id of Object.keys(draft.sets)) {
      draft.sets[id] = draft.sets[id].filter((s) => s && (s.w !== '' || s.r !== ''));
      if (!draft.sets[id].length) delete draft.sets[id];
    }
    main.querySelectorAll('input[data-done]').forEach((cb) => { draft.done[cb.dataset.done] = cb.checked; });
    draft.note = main.querySelector('#t-note').value.trim();
    const cancel = main.querySelector('#t-cancel');
    if (cancel) draft.status = cancel.checked ? 'cancelled' : 'done';
  };
  const persist = (msg) => {
    state.sessions = state.sessions.filter((s) => !(s.date === draft.date && s.unit === draft.unit));
    state.sessions.push(draft);
    commit();
    toast(msg);
    renderTraining();
  };

  main.querySelectorAll('[data-addset]').forEach((b) => b.addEventListener('click', () => {
    readForm();
    const id = b.dataset.addset;
    const len = Math.max(unit.exercises.find((e) => e.id === id).sets, (draft.sets[id] || []).length);
    draft.sets[id] = draft.sets[id] || [];
    draft.sets[id][len] = { w: '', r: '' };
    // Neue Zeile direkt einfügen, ohne Speichern.
    const wrap = b.previousElementSibling;
    wrap.insertAdjacentHTML('beforeend', `<div class="set"><span class="muted">${len + 1}</span>
      <input inputmode="decimal" data-ex="${id}" data-i="${len}" data-f="w" placeholder="kg" aria-label="Gewicht Satz ${len + 1}"><span class="muted">×</span>
      <input inputmode="numeric" data-ex="${id}" data-i="${len}" data-f="r" placeholder="Wdh." aria-label="Wiederholungen Satz ${len + 1}"></div>`);
  }));
  // Wer Werte einträgt, hat die Übung gemacht.
  main.querySelectorAll('input[data-ex]').forEach((inp) => inp.addEventListener('change', () => {
    const cb = main.querySelector(`input[data-done="${inp.dataset.ex}"]`);
    if (cb && inp.value) cb.checked = true;
  }));
  main.querySelector('#t-save')?.addEventListener('click', () => {
    readForm();
    persist(draft.status === 'cancelled' ? 'Als ausgefallen gespeichert' : 'Einheit gespeichert');
  });
  main.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', () => {
    readForm();
    draft.status = b.dataset.status;
    persist(draft.status === 'done' ? 'Boxen gespeichert' : 'Als ausgefallen gespeichert');
  }));
  main.querySelector('#t-del')?.addEventListener('click', () => {
    if (!confirm('Diese Einheit löschen?')) return;
    state.sessions = state.sessions.filter((s) => s !== existing && s.id !== existing.id);
    commit();
    toast('Gelöscht');
    renderTraining();
  });

  const sel = main.querySelector('#p-ex');
  if (sel) {
    const draw = () => drawProgress(sel.value);
    sel.addEventListener('change', draw);
    draw();
  }
}

function fmtSets(sets) {
  const b = coach.bestSet(sets);
  return b ? `${num(b.w)} kg × ${b.r}` : '–';
}

function progressSection(unit) {
  const opts = unit.exercises.map((e) => `<option value="${e.id}">${esc(EXERCISES[e.id].name)}</option>`).join('');
  return `<section class="card">
    <h2>Fortschritt</h2>
    <select id="p-ex">${opts}</select>
    <div id="p-chart"></div>
    <div id="p-table"></div>
  </section>`;
}

function drawProgress(exId) {
  const hist = coach.exerciseHistory(state.sessions, exId);
  lineChart(main.querySelector('#p-chart'), hist.map((h) => ({
    label: fmtDate(h.date),
    value: h.best.w,
    tip: `<b>${fmtDate(h.date, true)}</b><br>Bester Satz: ${num(h.best.w)} kg × ${h.best.r}<br>Volumen: ${num(h.volume)} kg`,
  })), { unit: ' kg', yMin: 0 });
  main.querySelector('#p-table').innerHTML = hist.length ? `
    <table><thead><tr><th>Datum</th><th>Bester Satz</th><th>Volumen</th></tr></thead>
    <tbody>${hist.slice(-8).reverse().map((h) => `<tr><td>${fmtDate(h.date, true)}</td><td>${num(h.best.w)} kg × ${h.best.r}</td><td>${num(h.volume)} kg</td></tr>`).join('')}</tbody></table>` : '';
}

function recentSessions() {
  const list = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  if (!list.length) return '';
  return `<section class="card">
    <h2>Letzte Einheiten</h2>
    <ul class="plain">${list.map((s) => `<li><a href="#training?date=${s.date}&unit=${s.unit}">
      ${fmtDate(s.date, true)} · ${esc(UNITS[s.unit]?.title || s.unit)}</a>
      ${s.status === 'cancelled' ? '<span class="badge muted">ausgefallen</span>' : ''}</li>`).join('')}</ul>
  </section>`;
}

// ---------- Check-in ----------
function renderCheckin() {
  const t = today();
  const weekKey = toKey(mondayOf(t));
  const prevWeek = coach.previousWeekKey(t);
  const existing = coach.checkinForWeek(state.checkins, weekKey);
  const sorted = [...state.checkins].sort((a, b) => a.date.localeCompare(b.date));
  const lastRecs = [...sorted].reverse().find((c) => c.recs && Object.keys(c.recs).length)?.recs || {};
  const counted = coach.countSessions(state.sessions, prevWeek);
  const c = existing || { sleep: '', gym: counted.gym, boxing: counted.boxing, distraction: '', note: '', recs: { ...lastRecs } };
  const hasLogs = state.sessions.some((s) => coach.weekKeyOf(s.date) === prevWeek);

  const recRows = RECOMMENDATIONS.map((r) => {
    const v = c.recs?.[r.id] || '';
    return `<li>
      <p>${esc(r.text)}</p>
      <div class="seg">
        <label><input type="radio" name="rec-${r.id}" value="done" ${v === 'done' ? 'checked' : ''}><span>umgesetzt</span></label>
        <label><input type="radio" name="rec-${r.id}" value="not" ${v === 'not' ? 'checked' : ''}><span>nicht umgesetzt</span></label>
      </div>
    </li>`;
  }).join('');

  main.innerHTML = `
    <h1>Wochen-Check-in</h1>
    <p class="muted">Woche ${fmtDate(prevWeek)}–${fmtDate(addDays(fromKey(prevWeek), 6), true)}${existing ? ` · beantwortet am ${fmtDate(existing.date, true)}` : ''}</p>
    <form id="ci" class="card">
      <label class="block">1. Ø Schlaf pro Nacht (Stunden)
        <input id="ci-sleep" inputmode="decimal" required value="${num(c.sleep)}" placeholder="z. B. 7,0">
      </label>
      <fieldset>
        <legend>2. Trainingseinheiten letzte Woche ${hasLogs ? '<small class="muted">(aus deinem Log vorausgefüllt)</small>' : ''}</legend>
        <div class="row">
          <label>Gym <input id="ci-gym" type="number" min="0" max="14" required value="${c.gym}"></label>
          <label>Boxen <input id="ci-box" type="number" min="0" max="7" required value="${c.boxing}"></label>
        </div>
      </fieldset>
      <label class="block">3. Größte Ablenkung
        <input id="ci-dist" required value="${esc(c.distraction)}" placeholder="z. B. Social Media nach der Schule">
      </label>
      <label class="block">Notiz (optional)
        <textarea id="ci-note" rows="2">${esc(c.note)}</textarea>
      </label>
      <h2>Offene Empfehlungen</h2>
      <ul class="recs">${recRows}</ul>
      <button class="btn primary" type="submit">${existing ? 'Aktualisieren' : 'Check-in speichern'}</button>
    </form>
    ${existing ? feedbackHtml(sorted) : ''}
    <section class="card">
      <h2>Verlauf: Ø Schlaf</h2>
      <div id="ch-sleep"></div>
      <h2>Verlauf: Einheiten</h2>
      <div id="ch-sessions"></div>
      ${historyTable(sorted)}
    </section>
  `;

  main.querySelector('#ci').addEventListener('submit', (e) => {
    e.preventDefault();
    const recs = {};
    for (const r of RECOMMENDATIONS) {
      const v = main.querySelector(`input[name="rec-${r.id}"]:checked`)?.value;
      if (v) recs[r.id] = v;
    }
    const entry = {
      id: existing?.id || store.uid(),
      date: existing?.date || toKey(t),
      sleep: parseNum(main.querySelector('#ci-sleep').value),
      gym: Number(main.querySelector('#ci-gym').value) || 0,
      boxing: Number(main.querySelector('#ci-box').value) || 0,
      distraction: main.querySelector('#ci-dist').value.trim(),
      note: main.querySelector('#ci-note').value.trim(),
      recs,
    };
    if (entry.sleep === '' || entry.sleep < 0 || entry.sleep > 14) {
      toast('Schlaf bitte als Zahl in Stunden, z. B. 6,5');
      return;
    }
    state.checkins = state.checkins.filter((x) => x.id !== entry.id);
    state.checkins.push(entry);
    commit();
    toast('Check-in gespeichert');
    renderCheckin();
    main.querySelector('.feedback')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  lineChart(main.querySelector('#ch-sleep'), sorted.filter((x) => x.sleep !== '').map((x) => ({
    label: fmtDate(x.date), value: Number(x.sleep),
    tip: `<b>${fmtDate(x.date, true)}</b><br>Ø ${num(x.sleep)} h Schlaf`,
  })), { unit: ' h', yMin: 4, yMax: 9, ticks: 5 });
  groupedBars(main.querySelector('#ch-sessions'), sorted.map((x) => ({
    label: fmtDate(x.date), values: [Number(x.gym) || 0, Number(x.boxing) || 0],
  })), ['Gym', 'Boxen']);
}

function feedbackHtml(sorted) {
  const fb = coach.checkinFeedback(sorted);
  if (!fb.length) return '';
  const icon = { good: '✓', info: '→', warn: '!', alert: '⚠' };
  return `<section class="card feedback">
    <h2>Coach</h2>
    <ul class="plain">${fb.map((f) => `<li class="fb ${f.level}"><span aria-hidden="true">${icon[f.level]}</span> ${esc(f.text)}</li>`).join('')}</ul>
  </section>`;
}

function historyTable(sorted) {
  return `<details><summary>Tabelle</summary>
    <table><thead><tr><th>Datum</th><th>Schlaf</th><th>Gym</th><th>Boxen</th><th>Ablenkung</th></tr></thead>
    <tbody>${[...sorted].reverse().map((x) => `<tr><td>${fmtDate(x.date, true)}</td><td>${num(x.sleep)} h</td><td>${x.gym}</td><td>${x.boxing}</td><td>${esc(x.distraction)}</td></tr>`).join('')}</tbody></table>
  </details>`;
}

// ---------- Gewohnheiten ----------
function renderHabits() {
  const t = today();
  const active = state.habits.filter((h) => !h.archived);
  const archived = state.habits.filter((h) => h.archived);
  const full = active.length >= MAX_HABITS;
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));

  const card = (h) => `<section class="card habit">
    <div class="row between">
      <h2>${esc(h.name)}</h2>
      <span class="streak">${coach.streak(h.log, t)} Tage · Rekord ${coach.bestStreak(h.log)}</span>
    </div>
    <dl>
      <dt>Auslöser</dt><dd>${esc(h.trigger)}</dd>
      <dt>Mindestversion</dt><dd>${esc(h.minimum)}</dd>
      <dt>Messgröße</dt><dd>${esc(h.measure)}</dd>
    </dl>
    <div class="days">${days.map((d) => {
      const k = toKey(d);
      return `<label class="daybox"><input type="checkbox" data-habit="${h.id}" data-day="${k}" ${h.log[k] ? 'checked' : ''}>
        <span>${WEEKDAYS_SHORT[weekdayIndex(d)]}<small>${d.getDate()}.</small></span></label>`;
    }).join('')}</div>
    <button class="btn small ghost" data-archive="${h.id}">Beenden</button>
  </section>`;

  main.innerHTML = `
    <h1>Gewohnheiten <span class="muted">${active.length}/${MAX_HABITS}</span></h1>
    ${active.map(card).join('') || '<p class="muted">Klein anfangen: eine Gewohnheit, die du auch an schlechten Tagen schaffst.</p>'}
    ${full ? '<p class="card muted">Drei gleichzeitig sind das Maximum. Beende eine, bevor du eine neue anfängst.</p>' : `
      <form id="h-form" class="card">
        <h2>Neue Gewohnheit</h2>
        <div class="row wrap">${HABIT_TEMPLATES.filter((tp) => !active.some((h) => h.name === tp.name))
          .map((tp, i) => `<button type="button" class="btn small ghost" data-tpl="${HABIT_TEMPLATES.indexOf(tp)}">${esc(tp.name)}</button>`).join('')}</div>
        <label class="block">Name <input id="h-name" required maxlength="60"></label>
        <label class="block">Auslöser (wann/wo?) <input id="h-trigger" required maxlength="120"></label>
        <label class="block">Mindestversion (was zählt an schlechten Tagen?) <input id="h-min" required maxlength="120"></label>
        <label class="block">Messgröße <input id="h-measure" required maxlength="120"></label>
        <button class="btn primary" type="submit">Anlegen</button>
      </form>`}
    ${archived.length ? `<details class="card"><summary>Beendet (${archived.length})</summary>
      <ul class="plain">${archived.map((h) => `<li>${esc(h.name)} · Rekord ${coach.bestStreak(h.log)} Tage
        ${full ? '' : `<button class="btn small ghost" data-restore="${h.id}">Wieder aufnehmen</button>`}</li>`).join('')}</ul></details>` : ''}
  `;
  bindHabitChecks(renderHabits);
  main.querySelectorAll('[data-tpl]').forEach((b) => b.addEventListener('click', () => {
    const tp = HABIT_TEMPLATES[b.dataset.tpl];
    main.querySelector('#h-name').value = tp.name;
    main.querySelector('#h-trigger').value = tp.trigger;
    main.querySelector('#h-min').value = tp.minimum;
    main.querySelector('#h-measure').value = tp.measure;
  }));
  main.querySelector('#h-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.habits.filter((h) => !h.archived).length >= MAX_HABITS) return;
    state.habits.push({
      id: store.uid(),
      name: main.querySelector('#h-name').value.trim(),
      trigger: main.querySelector('#h-trigger').value.trim(),
      minimum: main.querySelector('#h-min').value.trim(),
      measure: main.querySelector('#h-measure').value.trim(),
      created: toKey(t),
      archived: false,
      log: {},
    });
    commit();
    toast('Gewohnheit angelegt');
    renderHabits();
  });
  main.querySelectorAll('[data-archive]').forEach((b) => b.addEventListener('click', () => {
    if (!confirm('Gewohnheit beenden? Der Verlauf bleibt erhalten.')) return;
    state.habits.find((h) => h.id === b.dataset.archive).archived = true;
    commit();
    renderHabits();
  }));
  main.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', () => {
    state.habits.find((h) => h.id === b.dataset.restore).archived = false;
    commit();
    renderHabits();
  }));
}

// ---------- Daten ----------
function renderData() {
  main.innerHTML = `
    <h1>Daten</h1>
    <section class="card">
      <h2>Wo liegen meine Daten?</h2>
      <p>Nur in diesem Browser auf diesem Gerät. Kein Server, kein Konto, keine Analytics.
      Wenn du Browserdaten löschst, ist alles weg – mach regelmäßig eine Sicherung.</p>
      <p class="muted small">${state.checkins.length} Check-ins · ${state.sessions.length} Einheiten · ${state.habits.length} Gewohnheiten</p>
    </section>
    <section class="card">
      <h2>Sicherung</h2>
      <div class="row wrap">
        <button class="btn primary" id="d-export">Als JSON exportieren</button>
        <label class="btn">JSON importieren<input type="file" id="d-import" accept="application/json,.json" hidden></label>
      </div>
      <p class="muted small">Import ersetzt alle aktuellen Daten. So bringst du deine Daten auch vom PC aufs Handy.</p>
    </section>
    <section class="card">
      <h2>Zurücksetzen</h2>
      <button class="btn danger ghost" id="d-reset">Alle Daten löschen</button>
    </section>
  `;
  main.querySelector('#d-export').addEventListener('click', () => store.exportJson(state));
  main.querySelector('#d-import').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const next = await store.importJson(f);
      if (!confirm('Alle aktuellen Daten durch die Sicherung ersetzen?')) return;
      state = next;
      commit();
      toast('Sicherung importiert');
      renderData();
    } catch (err) {
      toast(err.message || 'Import fehlgeschlagen');
    }
  });
  main.querySelector('#d-reset').addEventListener('click', () => {
    if (!confirm('Wirklich alle Daten löschen? Das lässt sich nicht rückgängig machen.')) return;
    state = store.reset();
    toast('Alles gelöscht');
    renderData();
  });
}

// ---------- Start ----------
route();
store.requestPersistence();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service Worker nicht registriert', e));
}

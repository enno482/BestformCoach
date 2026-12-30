// Trainings-Log (Sport-Modul, wird später zur Vorlage „Krafttraining nach Plan“ umgebaut).
import { app, commit, esc, num, parseNum, toast, params, $, $$ } from '../ui.js';
import { EXERCISES, UNITS } from '../plan.js';
import * as T from '../training.js';
import { uid } from '../store.js';
import { toKey, fromKey, today, fmtDate } from '../dates.js';
import { lineChart } from '../charts.js';

export function renderTraining() {
  const state = app.state;
  const p = params();
  const date = p.get('date') || toKey(today());
  const planned = T.plannedUnit(fromKey(date)).unit;
  const unitId = p.get('unit') || planned || 'A';
  const unit = UNITS[unitId];
  const existing = state.sessions.find((s) => s.date === date && s.unit === unitId);
  const draft = existing ? structuredClone(existing)
    : { id: uid(), date, unit: unitId, status: 'done', sets: {}, done: {}, note: '' };

  const unitOpts = Object.entries(UNITS).map(([id, u]) =>
    `<option value="${id}" ${id === unitId ? 'selected' : ''}>${esc(u.title)}${id === planned ? ' (Plan)' : ''}</option>`).join('');

  const setRow = (id, i, s = {}, l) => `<div class="set">
      <span class="muted">${i + 1}</span>
      <input inputmode="decimal" data-ex="${id}" data-i="${i}" data-f="w" value="${num(s.w)}" placeholder="${l ? num(l.w) : 'kg'}" aria-label="Gewicht Satz ${i + 1}">
      <span class="muted">×</span>
      <input inputmode="numeric" data-ex="${id}" data-i="${i}" data-f="r" value="${num(s.r)}" placeholder="${l ? num(l.r) : 'Wdh.'}" aria-label="Wiederholungen Satz ${i + 1}">
    </div>`;

  const exHtml = unit.exercises.map((e) => {
    const last = T.lastSets(state.sessions, e.id, date);
    const sets = draft.sets[e.id] || [];
    const rows = Array.from({ length: Math.max(e.sets, sets.length) }, (_, i) => setRow(e.id, i, sets[i], last?.[i])).join('');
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

  app.main.innerHTML = `
    <h1>Training loggen</h1>
    <p class="muted small">Vorlage: Oberkörper-Split + Boxen. Eigene Trainingspläne kommen in einem späteren Update.</p>
    <div class="row">
      <label>Datum <input type="date" id="t-date" value="${date}"></label>
      <label>Einheit <select id="t-unit">${unitOpts}</select></label>
    </div>
    ${unit.kind === 'boxing' ? `
      <section class="card">
        <h2>Boxen</h2>
        <p class="muted">${esc(unit.focus)}. Zählt voll als Belastung.</p>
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
    <label class="block">Notiz <textarea id="t-note" rows="2">${esc(draft.note)}</textarea></label>
    <div class="row">
      ${unit.kind === 'boxing' ? '' : '<button class="btn primary" id="t-save">Speichern</button>'}
      ${existing ? '<button class="btn danger ghost" id="t-del">Löschen</button>' : ''}
    </div>
    ${unit.kind === 'gym' ? `<section class="card"><h2>Fortschritt</h2>
      <select id="p-ex">${unit.exercises.map((e) => `<option value="${e.id}">${esc(EXERCISES[e.id].name)}</option>`).join('')}</select>
      <div id="p-chart"></div><div id="p-table"></div></section>` : ''}
    ${recentSessions(state.sessions)}
  `;

  const go = (d, u) => { location.hash = `training?date=${d}&unit=${u}`; };
  $('#t-date').addEventListener('change', (e) => {
    const d = e.target.value;
    if (d) go(d, T.plannedUnit(fromKey(d)).unit || unitId);
  });
  $('#t-unit').addEventListener('change', (e) => go(date, e.target.value));

  const readForm = () => {
    $$('input[data-ex]').forEach((inp) => {
      const { ex: id, i, f } = inp.dataset;
      draft.sets[id] = draft.sets[id] || [];
      draft.sets[id][i] = draft.sets[id][i] || {};
      draft.sets[id][i][f] = parseNum(inp.value);
    });
    for (const id of Object.keys(draft.sets)) {
      draft.sets[id] = draft.sets[id].filter((s) => s && (s.w !== '' || s.r !== ''));
      if (!draft.sets[id].length) delete draft.sets[id];
    }
    $$('input[data-done]').forEach((cb) => { draft.done[cb.dataset.done] = cb.checked; });
    draft.note = $('#t-note').value.trim();
    const cancel = $('#t-cancel');
    if (cancel) draft.status = cancel.checked ? 'cancelled' : 'done';
  };
  const persist = (msg) => {
    state.sessions = state.sessions.filter((s) => !(s.date === draft.date && s.unit === draft.unit));
    state.sessions.push(draft);
    commit();
    toast(msg);
    renderTraining();
  };

  $$('[data-addset]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.addset;
    const wrap = b.previousElementSibling;
    wrap.insertAdjacentHTML('beforeend', setRow(id, wrap.children.length));
  }));
  $$('input[data-ex]').forEach((inp) => inp.addEventListener('change', () => {
    const cb = $(`input[data-done="${inp.dataset.ex}"]`);
    if (cb && inp.value) cb.checked = true;
  }));
  $('#t-save')?.addEventListener('click', () => { readForm(); persist(draft.status === 'cancelled' ? 'Als ausgefallen gespeichert' : 'Einheit gespeichert'); });
  $$('[data-status]').forEach((b) => b.addEventListener('click', () => {
    readForm();
    draft.status = b.dataset.status;
    persist(draft.status === 'done' ? 'Boxen gespeichert' : 'Als ausgefallen gespeichert');
  }));
  $('#t-del')?.addEventListener('click', () => {
    if (!confirm('Diese Einheit löschen?')) return;
    state.sessions = state.sessions.filter((s) => s.id !== existing.id);
    commit();
    toast('Gelöscht');
    renderTraining();
  });

  const sel = $('#p-ex');
  if (sel) {
    const draw = () => drawProgress(state.sessions, sel.value);
    sel.addEventListener('change', draw);
    draw();
  }
}

function fmtSets(sets) {
  const b = T.bestSet(sets);
  return b ? `${num(b.w)} kg × ${b.r}` : '–';
}

function drawProgress(sessions, exId) {
  const hist = T.exerciseHistory(sessions, exId);
  lineChart($('#p-chart'), hist.map((h) => ({
    label: fmtDate(h.date), value: h.best.w,
    tip: `<b>${fmtDate(h.date, true)}</b><br>Bester Satz: ${num(h.best.w)} kg × ${h.best.r}<br>Volumen: ${num(h.volume)} kg`,
  })), { unit: ' kg' });
  $('#p-table').innerHTML = hist.length ? `
    <table><thead><tr><th>Datum</th><th>Bester Satz</th><th>Volumen</th></tr></thead>
    <tbody>${hist.slice(-8).reverse().map((h) => `<tr><td>${fmtDate(h.date, true)}</td><td>${num(h.best.w)} kg × ${h.best.r}</td><td>${num(h.volume)} kg</td></tr>`).join('')}</tbody></table>` : '';
}

function recentSessions(sessions) {
  const list = [...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  if (!list.length) return '';
  return `<section class="card"><h2>Letzte Einheiten</h2>
    <ul class="plain">${list.map((s) => `<li><a href="#training?date=${s.date}&unit=${s.unit}">
      ${fmtDate(s.date, true)} · ${esc(UNITS[s.unit]?.title || s.unit)}</a>
      ${s.status === 'cancelled' ? '<span class="badge muted">ausgefallen</span>' : ''}</li>`).join('')}</ul></section>`;
}

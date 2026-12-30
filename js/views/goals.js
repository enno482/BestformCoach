// Ziele: Liste, Assistent für neue Ziele, Detailansicht mit Bearbeiten.
import { app, commit, esc, num, parseNum, toast, params, $, $$, goalById } from '../ui.js';
import { AREAS, TYPES, TEMPLATES } from '../templates.js';
import * as G from '../goals.js';
import { uid } from '../store.js';
import { toKey, fromKey, addDays, today, mondayOf, fmtDate } from '../dates.js';
import { WEEKDAYS_SHORT } from '../plan.js';
import { lineChart } from '../charts.js';
import { icon, ring } from '../icons.js';
import { HELP, TOOLBOX } from '../support.js';
import { EMOTIONAL_AREAS, GROUPS } from '../templates.js';

const todayKey = () => toKey(today());
const activeGoals = () => app.state.goals.filter((g) => g.status === 'active');

// ---------- Gemeinsame Bausteine ----------

/** style-Attribut, das die Bereichsfarbe als --c setzt. */
export function areaStyle(area) {
  return `style="--c: var(--area-${AREAS[area] ? area : 'persoenlich'})"`;
}

export function areaIcon(area, size = 22) {
  const a = AREAS[area] || AREAS.persoenlich;
  return `<span class="area-ico" ${areaStyle(area)}>${icon(a.icon, size)}</span>`;
}

export function areaChip(area) {
  const a = AREAS[area] || AREAS.persoenlich;
  return `<span class="chip" ${areaStyle(area)}>${icon(a.icon, 16)} ${esc(a.label)}</span>`;
}

/** Hilfe-Karte mit Telefonnummern (Gefühle & Psyche, Daten-Seite, Check-in). */
export function helpCard(intro = HELP.intro) {
  return `<section class="card help">
    <h2>${icon('phone', 20)} Hilfe, wenn es schwer wird</h2>
    <p class="small">${esc(intro)}</p>
    <ul>${HELP.lines.map((l) => `<li><a class="tel" href="tel:${l.tel}">${icon('phone', 18)}<span><b>${l.display}</b><small>${esc(l.label)}</small></span></a></li>`).join('')}</ul>
    <p class="small"><b>${esc(HELP.emergency)}</b></p>
    <p class="small muted">${esc(HELP.disclaimer)}</p>
  </section>`;
}

export function toolboxCard() {
  return `<section class="card toolbox">
    <h2>${icon('wind', 20)} Sofort-Übungen</h2>
    ${TOOLBOX.map((t) => `<details><summary>${esc(t.title)}</summary><p>${esc(t.text)}</p></details>`).join('')}
  </section>`;
}

export function progressBar(ratio, label = '') {
  const pct = Math.round(ratio * 100);
  return `<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label || 'Fortschritt')}">
    <span style="width:${pct}%"></span></div>`;
}

export function ifThen(step) {
  return `<b>Wenn</b> ich ${esc(G.cleanAnchor(step.anchor) || '…')}, <b>dann</b> ${esc(G.cleanAction(step.action))}`;
}

/** Wann gilt ein Schritt? „Mo, Mi, Fr“ / „3× pro Woche, wann es passt“ / „immer, wenn es passiert“. */
export function stepWhen(step) {
  const mode = G.stepMode(step);
  if (mode === 'flex') return `${step.perWeek || 3}× pro Woche, wann es passt`;
  if (mode === 'trigger') return 'immer, wenn es passiert';
  return daysLabel(step.days);
}

const MODES = [
  ['days', 'Feste Tage'],
  ['flex', 'x-mal pro Woche'],
  ['trigger', 'Wenn es passiert'],
];

export function daysLabel(days) {
  if (days.length === 7) return 'täglich';
  if (days.join() === '0,1,2,3,4') return 'Mo–Fr';
  return days.map((d) => WEEKDAYS_SHORT[d]).join(', ');
}

function stepsEditor(steps) {
  const rows = steps.map((s, i) => `
    <fieldset class="step-edit" data-si="${i}">
      <legend>Schritt ${i + 1}</legend>
      <label class="block">Wenn ich … <input data-f="anchor" value="${esc(s.anchor)}" placeholder="nach dem Mittagessen am Schreibtisch sitze"></label>
      <label class="block">dann … <input data-f="action" value="${esc(s.action)}" placeholder="lerne ich 20 min, Handy im anderen Raum"></label>
      <label class="block">Mindestversion für schlechte Tage <input data-f="minimum" value="${esc(s.minimum)}" placeholder="5 min"></label>
      <div class="seg mode" role="radiogroup" aria-label="Wann?">${MODES.map(([k, l]) => `<label><input type="radio" name="mode-${i}" data-mode="${k}" ${G.stepMode(s) === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      ${G.stepMode(s) === 'days' ? `<div class="daypick" role="group" aria-label="Tage">
        ${WEEKDAYS_SHORT.map((d, di) => `<label><input type="checkbox" data-day="${di}" ${s.days?.includes(di) ? 'checked' : ''}><span>${d}</span></label>`).join('')}
      </div>` : ''}
      ${G.stepMode(s) === 'flex' ? `<label class="block">Wie oft pro Woche?
        <select data-f="perWeek">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<option value="${n}" ${Number(s.perWeek || 3) === n ? 'selected' : ''}>${n}×</option>`).join('')}</select></label>
        <p class="muted small">Du hakst ab, wann es in deinen Alltag passt – gut bei Schichtarbeit oder wechselnden Wochen.</p>` : ''}
      ${G.stepMode(s) === 'trigger' ? '<p class="muted small">Kein fester Termin: Unter „Heute“ trägst du ein, wenn der Moment kam – und ob du nach Plan gehandelt hast. Gut für Drang, Wut, Angst oder Grübeln.</p>' : ''}
      ${steps.length > 1 ? `<button type="button" class="btn small ghost" data-rmstep="${i}">Schritt entfernen</button>` : ''}
    </fieldset>`).join('');
  return `<div id="steps">${rows}</div>
    ${steps.length < 3 ? '<button type="button" class="btn small ghost" id="addstep">+ weiterer Schritt</button>' : ''}
    <p class="muted small">Höchstens 3 Schritte. Ein fester Moment („wenn …“) wirkt besser als nur eine Uhrzeit.</p>`;
}

function readSteps() {
  return $$('.step-edit').map((fs) => ({
    id: fs.dataset.id,
    anchor: fs.querySelector('[data-f="anchor"]').value.trim(),
    action: fs.querySelector('[data-f="action"]').value.trim(),
    minimum: fs.querySelector('[data-f="minimum"]').value.trim(),
    mode: fs.querySelector('[data-mode]:checked')?.dataset.mode || 'days',
    days: [...fs.querySelectorAll('[data-day]:checked')].map((c) => Number(c.dataset.day)),
    perWeek: Number(fs.querySelector('[data-f="perWeek"]')?.value) || 3,
  }));
}

/** Fehlertext, wenn ein Schritt unvollständig ist – sonst ''. */
function stepsError(steps) {
  if (!steps.some((s) => s.action)) return 'Beschreibe mindestens einen Schritt („dann …“).';
  if (steps.some((s) => s.action && G.stepMode(s) === 'days' && !s.days.length)) return 'Wähle für jeden Schritt mit festen Tagen mindestens einen Tag.';
  if (steps.some((s) => s.action && G.stepMode(s) === 'trigger' && !s.anchor)) return 'Bei „Wenn es passiert“ braucht es den Auslöser („Wenn ich …“).';
  return '';
}

function milestonesEditor(ms, numeric, unit) {
  const rows = ms.map((m, i) => `
    <li class="ms-edit" data-mi="${i}">
      <span class="muted">${i + 1}.</span>
      <input data-f="title" value="${esc(m.title)}" aria-label="Etappe ${i + 1}" placeholder="Etappe beschreiben">
      ${numeric ? `<input data-f="target" inputmode="decimal" value="${num(m.target)}" aria-label="Zielwert Etappe ${i + 1}" placeholder="${esc(unit)}" class="narrow">` : ''}
      <input data-f="weeks" type="number" min="1" max="52" value="${m.weeks}" aria-label="Wochen für Etappe ${i + 1}" class="narrow"><span class="muted small">Wo.</span>
      <button type="button" class="btn small ghost" data-rmms="${i}" aria-label="Etappe ${i + 1} entfernen">×</button>
    </li>`).join('');
  return `<ol class="ms-list plain" id="ms">${rows}</ol>
    <button type="button" class="btn small ghost" id="addms">+ Etappe</button>`;
}

function readMilestones(prev = []) {
  return $$('.ms-edit').map((li, i) => {
    const t = li.querySelector('[data-f="target"]');
    return {
      ...(prev[i] || {}),
      title: li.querySelector('[data-f="title"]').value.trim(),
      target: t ? (parseNum(t.value) === '' ? null : parseNum(t.value)) : null,
      weeks: Number(li.querySelector('[data-f="weeks"]').value) || 1,
    };
  });
}

function hints(list) {
  return list.map((h) => `<p class="fb ${h.level}">${esc(h.text)}</p>`).join('');
}

// ---------- Liste ----------

export function renderGoals() {
  const goals = app.state.goals;
  const active = goals.filter((g) => g.status === 'active');
  const paused = goals.filter((g) => g.status === 'paused');
  const done = goals.filter((g) => g.status === 'done');
  const full = active.length >= G.MAX_ACTIVE_GOALS;
  const wk = toKey(mondayOf(today()));

  app.main.innerHTML = `
    <div class="row between"><h1>Deine Ziele</h1>
      ${full ? '' : `<a class="btn primary small" href="#ziel-neu">${icon('plus', 18)} Neues Ziel</a>`}</div>
    ${active.length ? active.map((g) => goalCard(g, wk)).join('') : emptyState()}
    ${full ? '<p class="fb small">Drei aktive Ziele sind das Maximum – mehr verteilt die Kraft zu sehr. Pausiere oder schließe eins ab, um ein neues anzufangen.</p>' : ''}
    ${paused.length ? `<h2 class="section-title">Pausiert</h2>${paused.map((g) => goalCard(g, wk)).join('')}` : ''}
    ${done.length ? `<h2 class="section-title">Erreicht</h2><section class="card"><ul class="plain">${done.map((g) =>
      `<li><a href="#ziel?id=${g.id}">${esc(g.title)}</a> <span class="muted small">${g.finished ? fmtDate(g.finished, true) : ''}</span></li>`).join('')}</ul></section>` : ''}
  `;
}

export function areaGrid(selected = '', asLinks = true) {
  return `<div class="area-grid">${Object.entries(AREAS).map(([k, a]) => asLinks
    ? `<a class="area-btn" href="#ziel-neu?area=${k}" ${areaStyle(k)}>${areaIcon(k, 20)}${esc(a.label)}</a>`
    : `<button type="button" class="area-btn ${selected === k ? 'on' : ''}" data-area="${k}" ${areaStyle(k)}>${areaIcon(k, 20)}${esc(a.label)}</button>`).join('')}</div>`;
}

function emptyState() {
  return `<section class="card">
    <h2>Was willst du erreichen?</h2>
    <p class="muted">Wähle einen Bereich – du bekommst Vorlagen oder formulierst dein eigenes Ziel. Die App macht daraus Etappen und einen kleinen Wochenplan.</p>
    ${areaGrid()}
  </section>`;
}

/** Kompakte Zielkarte: Bereichs-Icon, Titel, eine Zeile Stand, Fortschrittsring. */
export function goalCard(g, weekKey) {
  const ci = G.currentMilestoneIndex(g);
  const cur = ci >= 0 ? g.milestones[ci] : null;
  const q = G.weekQuota(g, weekKey, todayKey());
  const isNum = g.type === 'target' || g.type === 'skill';
  const p = G.pace(g, todayKey());
  const line1 = isNum
    ? `${G.fmtNum(G.currentValue(g))} von ${G.fmtNum(g.target)} ${esc(g.unit)}${p ? ` · ${paceText(p, g.unit)}` : ''}`
    : cur ? `Jetzt: ${esc(cur.title)}` : 'Alle Etappen geschafft';
  const tr = g.steps.some((s) => G.stepMode(s) === 'trigger') ? G.triggerStats(g, weekKey, toKey(addDays(fromKey(weekKey), 6))) : null;
  const line2 = g.status === 'paused' ? 'pausiert'
    : [q.planned ? `Diese Woche ${q.done} von ${q.planned}` : '', tr && tr.ok + tr.slip ? `${tr.ok} von ${tr.ok + tr.slip} Momenten nach Plan` : '']
      .filter(Boolean).join(' · ');
  return `<a class="card goal-card" href="#ziel?id=${g.id}" ${areaStyle(g.area)}>
    ${areaIcon(g.area)}
    <span class="gc-main"><b>${esc(g.title)}</b><small>${line1}</small>${line2 ? `<small>${line2}</small>` : ''}</span>
    ${ring(G.progressRatio(g))}
  </a>`;
}

export function paceText(p, unit) {
  if (p.status === 'on') return 'im Plan';
  if (p.status === 'ahead') return `${G.fmtNum(Math.round(p.diff * 10) / 10)} ${unit} vor dem Plan`;
  return `${G.fmtNum(Math.round(p.diff * 10) / 10)} ${unit} hinter dem Plan`;
}

// ---------- Assistent ----------

let draft = null;

function newDraft(area) {
  return { area: area || '', templateId: '', type: 'habit', title: '', why: '', obstacle: '', unit: '', start: '', target: '', deadline: '', steps: [{ anchor: '', action: '', minimum: '', days: [0, 2, 4] }], milestones: [], msAuto: true };
}

function fromTemplate(t) {
  return {
    area: t.area, templateId: t.id, type: t.type, title: t.title, why: t.why || '', obstacle: t.obstacle || '',
    unit: t.unit || '', start: t.start ?? '', target: t.target ?? '', deadline: '',
    steps: [{ ...t.step, days: [...t.step.days] }],
    milestones: (t.milestones || []).map((m) => ({ ...m })), msAuto: !(t.milestones?.length),
  };
}

const WIZ_STEPS = ['Ziel', 'Warum', 'Messen', 'Plan', 'Etappen'];

export function renderWizard() {
  if (activeGoals().length >= G.MAX_ACTIVE_GOALS) {
    app.main.innerHTML = `<h1>Neues Ziel</h1><p class="card">Du hast schon ${G.MAX_ACTIVE_GOALS} aktive Ziele. Pausiere oder schließe eins ab – Fokus schlägt Menge.</p><a class="btn" href="#ziele">Zu den Zielen</a>`;
    return;
  }
  const p = params();
  const step = Number(p.get('s') || 0);
  if (!draft || step === 0 && p.get('area') && draft.area !== p.get('area') && !draft.title) draft = newDraft(p.get('area'));
  if (!draft) draft = newDraft();
  // Ohne Entwurf (z. B. nach Neuladen) zurück an den Anfang
  if (step > 0 && !draft.title) { location.replace('#ziel-neu'); return; }

  const head = `<h1>Neues Ziel</h1>
    <ol class="wiz-steps" aria-label="Schritte">${WIZ_STEPS.map((s, i) => `<li class="${i === step ? 'on' : i < step ? 'done' : ''}">${s}</li>`).join('')}</ol>`;
  const nav = (next = 'Weiter') => `<div class="row">
      ${step > 0 ? '<button type="button" class="btn" id="w-back">Zurück</button>' : '<a class="btn" href="#ziele" id="w-cancel">Abbrechen</a>'}
      <button type="submit" class="btn primary">${next}</button></div>`;

  let body = '';
  if (step === 0) {
    const tpls = TEMPLATES.filter((t) => t.area === draft.area);
    body = `
      <p>In welchem Bereich?</p>
      ${areaGrid(draft.area, false)}
      ${EMOTIONAL_AREAS.includes(draft.area) ? `<p class="fb small">Hier geht es um kleine, alltagstaugliche Schritte. Die App ersetzt keine Therapie – Hilfe-Nummern findest du in jedem Ziel dieses Bereichs.</p>` : ''}
      ${draft.area ? `
        <p>Vorlage wählen <span class="muted">– oder unten selbst formulieren</span></p>
        ${templateList(tpls)}
        <label class="block">Dein Ziel in eigenen Worten
          <input id="w-title" required maxlength="80" value="${esc(draft.title)}" placeholder="z. B. Fit für den Sommer, Notgroschen, Prüfung bestehen"></label>
        <div id="w-avoid">${avoidHint(draft.title)}</div>` : ''}`;
  } else if (step === 1) {
    body = `
      <p class="big">${esc(draft.title)}</p>
      <label class="block">Warum ist dir das wichtig? <span class="muted">Das zeigt dir die App, wenn es zäh wird.</span>
        <textarea id="w-why" rows="3" required placeholder="z. B. Ich will mich auf meinen Körper verlassen können.">${esc(draft.why)}</textarea></label>`;
  } else if (step === 2) {
    const isNum = draft.type === 'target' || draft.type === 'skill';
    body = `
      <p>Woran merkst du, dass du es geschafft hast?</p>
      <div class="type-grid">${Object.entries(TYPES).map(([k, t]) => `<label class="type ${draft.type === k ? 'on' : ''}">
        <input type="radio" name="w-type" value="${k}" ${draft.type === k ? 'checked' : ''}><b>${t.label}</b><small>${t.hint}</small></label>`).join('')}</div>
      ${isNum ? `
        <div class="row wrap">
          <label>Einheit <input id="w-unit" required maxlength="12" value="${esc(draft.unit)}" placeholder="kg, €, km, Wdh."></label>
          <label>Heute <input id="w-start" required inputmode="decimal" value="${num(draft.start)}"></label>
          <label>Ziel <input id="w-target" required inputmode="decimal" value="${num(draft.target)}"></label>
        </div>
        <label class="block">Bis wann? <span class="muted">(optional, hilft beim Planen)</span>
          <input id="w-deadline" type="date" value="${draft.deadline}" min="${todayKey()}"></label>` : ''}
      ${draft.type === 'habit' ? '<p class="muted small">Wie oft, legst du im nächsten Schritt über die Tage fest. Erfolg = Wochenquote, nicht ein perfekter Streak.</p>' : ''}
      ${draft.type === 'project' ? '<p class="muted small">Fortschritt = abgehakte Etappen. Die planst du gleich.</p>' : ''}
      <div id="w-guard">${hints(G.guardrails(draft, todayKey()))}</div>`;
  } else if (step === 3) {
    body = `
      <label class="block">Was wird dir am ehesten im Weg stehen?
        <input id="w-obstacle" value="${esc(draft.obstacle)}" placeholder="z. B. Nach der Arbeit bin ich zu müde."></label>
      <p>Dein Plan für jede Woche – als Wenn-dann-Satz an einem festen Moment deines Tages:</p>
      ${stepsEditor(draft.steps)}`;
  } else {
    if (draft.msAuto) draft.milestones = autoMilestones(draft);
    const isNum = draft.type === 'target' || draft.type === 'skill';
    body = `
      <p>So zerlegt die App dein Ziel. Passe Etappen und Wochen an deinen Alltag an.</p>
      ${milestonesEditor(draft.milestones, isNum, draft.unit)}
      <p class="muted small">Kleine Etappen von 1–4 Wochen halten dich dran. Rechne eher mit 2–3 Monaten als mit 21 Tagen, bis etwas zur Gewohnheit wird.</p>`;
  }

  app.main.innerHTML = `${head}<form id="wiz" class="card" novalidate>${body}${nav(step === 4 ? 'Ziel starten' : 'Weiter')}</form>`;
  bindWizard(step);
}

/** Vorlagen, nach Unterkategorie gegliedert, wenn der Bereich welche hat. */
function templateList(tpls) {
  const btn = (t) => `<button type="button" class="tpl ${draft.templateId === t.id ? 'on' : ''}" data-tpl="${t.id}">
    <b>${esc(t.title)}</b><small>${TYPES[t.type].label}</small></button>`;
  if (!tpls.some((t) => t.group)) return `<div class="tpl-list">${tpls.map(btn).join('')}</div>`;
  return Object.entries(GROUPS)
    .map(([k, label]) => [label, tpls.filter((t) => t.group === k)])
    .filter(([, list]) => list.length)
    .map(([label, list]) => `<p class="tpl-group">${esc(label)}</p><div class="tpl-list">${list.map(btn).join('')}</div>`)
    .join('');
}

function avoidHint(title) {
  return G.isAvoidanceGoal(title)
    ? '<p class="fb info">Tipp: Formuliere, was du <b>stattdessen</b> tust. „Weniger Handy“ → „Abends 1 Stunde lesen“. Solche Ziele werden häufiger erreicht.</p>' : '';
}

function autoMilestones(d) {
  if (d.type === 'target' || d.type === 'skill') {
    return G.numericMilestones(d.start, d.target, d.unit, G.weeksUntil(todayKey(), d.deadline));
  }
  if (d.milestones?.length) return d.milestones;
  return d.type === 'habit' ? G.genericHabitMilestones() : G.genericProjectMilestones();
}

function readWizard(step) {
  if (step === 0) {
    const t = $('#w-title');
    if (t) draft.title = t.value.trim();
  } else if (step === 1) {
    draft.why = $('#w-why').value.trim();
  } else if (step === 2) {
    const type = $('input[name="w-type"]:checked')?.value || draft.type;
    if (type !== draft.type) draft.msAuto = true;
    draft.type = type;
    if ($('#w-unit')) {
      draft.unit = $('#w-unit').value.trim();
      const s = parseNum($('#w-start').value), t = parseNum($('#w-target').value);
      if (s !== draft.start || t !== draft.target) draft.msAuto = true;
      draft.start = s; draft.target = t;
      draft.deadline = $('#w-deadline').value;
    }
  } else if (step === 3) {
    draft.obstacle = $('#w-obstacle').value.trim();
    draft.steps = readSteps();
  } else {
    draft.milestones = readMilestones(draft.milestones);
  }
}

function validate(step) {
  if (step === 0 && !draft.area) return 'Wähle einen Bereich.';
  if (step === 0 && !draft.title) return 'Gib deinem Ziel einen Namen.';
  if (step === 2 && (draft.type === 'target' || draft.type === 'skill')) {
    if (draft.start === '' || draft.target === '') return 'Trag Start- und Zielwert ein.';
    if (draft.start === draft.target) return 'Start- und Zielwert sind gleich.';
    if (draft.deadline && draft.deadline <= todayKey()) return 'Das Zieldatum muss in der Zukunft liegen.';
  }
  if (step === 3) {
    if (stepsError(draft.steps)) return stepsError(draft.steps);
  }
  if (step === 4 && !draft.milestones.some((m) => m.title)) return 'Mindestens eine Etappe.';
  return '';
}

function bindWizard(step) {
  const go = (s) => { location.hash = `ziel-neu?s=${s}`; };
  $('#wiz').addEventListener('submit', (e) => {
    e.preventDefault();
    readWizard(step);
    const err = validate(step);
    if (err) { toast(err); return; }
    if (step < 4) { go(step + 1); return; }
    const goal = G.createGoal(draft, todayKey(), uid);
    app.state.goals.push(goal);
    commit();
    draft = null;
    toast('Ziel gestartet – der erste Schritt steht unter „Heute“');
    location.hash = `ziel?id=${goal.id}`;
  });
  $('#w-back')?.addEventListener('click', () => { readWizard(step); go(step - 1); });
  $('#w-cancel')?.addEventListener('click', () => { draft = null; });

  if (step === 0) {
    $$('[data-area]').forEach((b) => b.addEventListener('click', () => {
      readWizard(0);
      draft = { ...newDraft(b.dataset.area), title: draft.templateId ? '' : draft.title };
      renderWizard();
    }));
    $$('[data-tpl]').forEach((b) => b.addEventListener('click', () => {
      draft = fromTemplate(TEMPLATES.find((t) => t.id === b.dataset.tpl));
      renderWizard();
    }));
    $('#w-title')?.addEventListener('input', (e) => { $('#w-avoid').innerHTML = avoidHint(e.target.value); });
  }
  if (step === 2) {
    $$('input[name="w-type"]').forEach((r) => r.addEventListener('change', () => { readWizard(2); renderWizard(); }));
    $$('#w-unit, #w-start, #w-target, #w-deadline').forEach((i) => i.addEventListener('change', () => {
      readWizard(2);
      $('#w-guard').innerHTML = hints(G.guardrails(draft, todayKey()));
    }));
  }
  if (step === 3) bindStepsEditor(() => draft.steps, (s) => { draft.steps = s; }, renderWizard);
  if (step === 4) bindMsEditor(() => draft.milestones, (m) => { draft.milestones = m; draft.msAuto = false; }, renderWizard);
}

function bindStepsEditor(get, set, rerender) {
  $$('[data-mode]').forEach((r) => r.addEventListener('change', () => { set(readSteps()); rerender(); }));
  $('#addstep')?.addEventListener('click', () => {
    const s = readSteps();
    s.push({ anchor: '', action: '', minimum: '', days: [] });
    set(s); rerender();
  });
  $$('[data-rmstep]').forEach((b) => b.addEventListener('click', () => {
    const s = readSteps();
    s.splice(Number(b.dataset.rmstep), 1);
    set(s); rerender();
  }));
}

function bindMsEditor(get, set, rerender) {
  $('#addms')?.addEventListener('click', () => {
    const m = readMilestones(get());
    m.push({ title: '', weeks: 2, target: null });
    set(m); rerender();
  });
  $$('[data-rmms]').forEach((b) => b.addEventListener('click', () => {
    const m = readMilestones(get());
    m.splice(Number(b.dataset.rmms), 1);
    set(m); rerender();
  }));
}

// ---------- Detail ----------

let editing = null; // Kopie des Ziels im Bearbeiten-Modus

export function renderGoal() {
  const g = goalById(params().get('id'));
  if (!g) { app.main.innerHTML = '<p>Ziel nicht gefunden.</p><a class="btn" href="#ziele">Zu den Zielen</a>'; return; }
  if (editing && editing.id !== g.id) editing = null;
  if (editing) { renderEdit(g); return; }

  const isNum = g.type === 'target' || g.type === 'skill';
  const due = G.milestoneDueDates(g);
  const ci = G.currentMilestoneIndex(g);
  const p = G.pace(g, todayKey());
  const wk = toKey(mondayOf(today()));
  const q = G.weekQuota(g, wk, todayKey());
  const good = G.goodWeeksInRow(g, today());

  const emotional = EMOTIONAL_AREAS.includes(g.area);
  app.main.innerHTML = `
    <div ${areaStyle(g.area)}>
    <a class="back" href="#ziele">${icon('back', 18)} Ziele</a>
    <div class="goal-head">${areaIcon(g.area, 24)}<div>${areaChip(g.area)}<h1>${esc(g.title)}</h1></div></div>
    ${g.status === 'paused' ? '<p><span class="badge">pausiert</span></p>' : g.status === 'done' ? '<p><span class="badge good">erreicht</span></p>' : ''}
    ${g.why ? `<blockquote class="why">${esc(g.why)}</blockquote>` : ''}
    ${emotional && G.needsSupport(g) ? `<p class="fb alert">Deine letzten Rückblicke klingen schwer. Das ist kein Versagen – aber ein Zeichen, dir Unterstützung zu holen. Sprich mit jemandem (Nummern unten) oder mit deiner Hausärztin.</p>` : ''}

    <section class="card">
      <div class="section-head"><h2>Fortschritt</h2><span class="count">${TYPES[g.type].label}</span></div>
      ${progressBar(G.progressRatio(g), g.title)}
      ${isNum ? `
        <div class="stat"><span class="big">${G.fmtNum(G.currentValue(g))} ${esc(g.unit)}</span> <span class="muted small">Start ${G.fmtNum(g.start)} → Ziel ${G.fmtNum(g.target)}${g.deadline ? ` bis ${fmtDate(g.deadline, true)}` : ''}</span></div>
        ${p ? `<p class="fb ${p.status === 'behind' ? 'warn' : 'good'}">${paceText(p, g.unit)} <span class="muted small">(Plan heute: ${G.fmtNum(p.expected)} ${esc(g.unit)})</span></p>` : ''}
        ${g.status === 'active' ? `<form id="val" class="row">
          <label>Neuer Wert (${esc(g.unit)}) <input id="val-in" inputmode="decimal" required></label>
          <button class="btn primary" type="submit">Eintragen</button></form>` : ''}
        <div id="val-chart"></div>` : `<p>${g.milestones.filter((m) => m.done).length} von ${g.milestones.length} Etappen</p>`}
      ${g.status === 'active' && q.planned ? `<p class="small">Diese Woche: <b>${q.done} von ${q.planned}</b> Schritten${good ? ` · ${good} gute ${good === 1 ? 'Woche' : 'Wochen'} in Folge` : ''}</p>` : ''}
    </section>

    <section class="card">
      <h2>Etappen</h2>
      <ol class="ms plain">${g.milestones.map((m, i) => `<li class="${m.done ? 'done' : i === ci ? 'current' : ''}">
        <label class="check"><input type="checkbox" data-ms="${i}" ${m.done ? 'checked' : ''} ${g.status !== 'active' ? 'disabled' : ''}>
        <span><b>${esc(m.title)}</b><small>${i === ci ? '<span class="tag-now">Jetzt dran</span> · ' : ''}${m.done ? `geschafft am ${fmtDate(m.done, true)}` : `${m.weeks} ${m.weeks === 1 ? 'Woche' : 'Wochen'} · bis ca. ${fmtDate(due[i], true)}`}</small></span></label>
      </li>`).join('')}</ol>
    </section>

    <section class="card">
      <h2>Wochenplan</h2>
      <ul class="plain">${g.steps.map((s) => `<li><p>${ifThen(s)}</p><p class="muted small">${stepWhen(s)}${s.minimum ? ` · Mindestens: ${esc(s.minimum)}` : ''}</p></li>`).join('')}</ul>
      ${g.obstacle ? `<p class="small"><span class="muted">Hindernis:</span> ${esc(g.obstacle)}</p>` : ''}
    </section>
    ${emotional ? toolboxCard() + helpCard() : ''}

    ${g.reviews?.length ? `<details class="card"><summary>Wochenrückblicke (${g.reviews.length})</summary>
      <ul class="plain">${[...g.reviews].reverse().map((r) => `<li><b>${fmtDate(r.date, true)}</b> · ${'★'.repeat(r.rating || 0)}${'☆'.repeat(5 - (r.rating || 0))}
        ${r.quota?.planned ? ` · ${r.quota.done}/${r.quota.planned}` : ''}${r.moments?.ok + r.moments?.slip ? ` · ${r.moments.ok}/${r.moments.ok + r.moments.slip} Momente nach Plan` : ''}${r.note ? `<br><span class="small">${esc(r.note)}</span>` : ''}${r.next ? `<br><span class="small muted">Nächster Schritt: ${esc(r.next)}</span>` : ''}</li>`).join('')}</ul></details>` : ''}

    <div class="row wrap">
      <button class="btn" id="g-edit">Bearbeiten</button>
      ${g.status === 'active' ? '<button class="btn" id="g-pause">Pausieren</button>' : ''}
      ${g.status === 'paused' ? '<button class="btn" id="g-resume">Fortsetzen</button>' : ''}
      ${g.status !== 'done' ? '<button class="btn" id="g-done">Ziel erreicht</button>' : ''}
      <button class="btn danger ghost" id="g-del">Löschen</button>
    </div>
    </div>
  `;

  if (isNum) {
    lineChart($('#val-chart'), g.values.map((v) => ({ label: fmtDate(v.date), value: Number(v.value),
      tip: `<b>${fmtDate(v.date, true)}</b><br>${G.fmtNum(v.value)} ${esc(g.unit)}` })),
      { unit: ` ${g.unit}`, ...yRange(g) });
    $('#val')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = parseNum($('#val-in').value);
      if (v === '') { toast('Bitte eine Zahl eintragen'); return; }
      addValue(g, v);
    });
  }
  $$('[data-ms]').forEach((cb) => cb.addEventListener('change', () => {
    const m = g.milestones[Number(cb.dataset.ms)];
    m.done = cb.checked ? todayKey() : null;
    commit();
    if (cb.checked) celebrate(g);
    renderGoal();
  }));
  $('#g-edit').addEventListener('click', () => { editing = structuredClone(g); renderGoal(); });
  $('#g-pause')?.addEventListener('click', () => { g.status = 'paused'; commit(); toast('Pausiert – kein schlechtes Gewissen, Pausen gehören dazu'); renderGoal(); });
  $('#g-resume')?.addEventListener('click', () => {
    if (activeGoals().length >= G.MAX_ACTIVE_GOALS) { toast(`Schon ${G.MAX_ACTIVE_GOALS} aktive Ziele – erst eins pausieren`); return; }
    g.status = 'active'; commit(); renderGoal();
  });
  $('#g-done')?.addEventListener('click', () => {
    if (!confirm(`„${g.title}“ als erreicht markieren?`)) return;
    g.status = 'done'; g.finished = todayKey(); commit();
    toast('Glückwunsch – Ziel erreicht!');
    renderGoal();
  });
  $('#g-del').addEventListener('click', () => {
    if (!confirm(`„${g.title}“ mit allem Verlauf löschen? Das lässt sich nicht rückgängig machen.`)) return;
    app.state.goals = app.state.goals.filter((x) => x.id !== g.id);
    commit();
    location.hash = 'ziele';
  });
}

/** Y-Achse: Start, Ziel und alle Werte sichtbar, auf runde Werte erweitert (4 Teilstriche). */
function yRange(g) {
  const all = [Number(g.start), Number(g.target), ...g.values.map((v) => Number(v.value))];
  let lo = Math.min(...all), hi = Math.max(...all);
  const span = hi - lo || 1;
  const step = 10 ** Math.floor(Math.log10(span / 4));
  const tick = [1, 2, 2.5, 5, 10].map((m) => m * step).find((s) => span / s <= 4) || step * 10;
  lo = Math.floor(lo / tick) * tick;
  hi = Math.ceil(hi / tick) * tick;
  if (lo < 0 && Math.min(...all) >= 0) lo = 0;
  return { yMin: lo, yMax: hi === lo ? lo + tick : hi, ticks: Math.round((hi - lo) / tick) || 4 };
}

/** Wert eintragen; erreichte Etappen werden automatisch abgehakt. */
export function addValue(g, v) {
  const k = todayKey();
  // Pro Tag ein Wert; der Startwert (erster Eintrag) bleibt immer erhalten
  g.values = g.values.filter((x, i) => i === 0 || x.date !== k);
  g.values.push({ date: k, value: v });
  g.values.sort((a, b) => a.date.localeCompare(b.date));
  const hit = G.reachedMilestones(g, v);
  hit.forEach((i) => { g.milestones[i].done = k; });
  commit();
  if (G.targetReached(g)) toast('Zielwert erreicht! Schließ das Ziel ab, wenn es sich richtig anfühlt.');
  else if (hit.length) celebrate(g);
  else toast('Eingetragen');
  app.rerender();
}

function celebrate(g) {
  const left = g.milestones.filter((m) => !m.done).length;
  toast(left ? `Etappe geschafft! Noch ${left} bis zum Ziel.` : 'Alle Etappen geschafft!');
}

function renderEdit(g) {
  const e = editing;
  const isNum = e.type === 'target' || e.type === 'skill';
  app.main.innerHTML = `
    <h1>Ziel bearbeiten</h1>
    <form id="edit" class="card" novalidate>
      <label class="block">Ziel <input id="e-title" required maxlength="80" value="${esc(e.title)}"></label>
      <label class="block">Warum <textarea id="e-why" rows="2">${esc(e.why)}</textarea></label>
      ${isNum ? `<div class="row wrap">
        <label>Einheit <input id="e-unit" value="${esc(e.unit)}"></label>
        <label>Ziel <input id="e-target" inputmode="decimal" value="${num(e.target)}"></label>
        <label>Bis <input id="e-deadline" type="date" value="${e.deadline}"></label></div>` : ''}
      <label class="block">Hindernis <input id="e-obstacle" value="${esc(e.obstacle)}"></label>
      <h2>Wochenplan</h2>
      ${stepsEditor(e.steps)}
      <h2>Etappen</h2>
      ${milestonesEditor(e.milestones, isNum, e.unit)}
      <div class="row"><button type="button" class="btn" id="e-cancel">Abbrechen</button><button class="btn primary" type="submit">Speichern</button></div>
    </form>`;
  // IDs der Schritte für readSteps erhalten
  $$('.step-edit').forEach((fs, i) => { if (e.steps[i]?.id) fs.dataset.id = e.steps[i].id; });

  const readAll = () => {
    e.title = $('#e-title').value.trim();
    e.why = $('#e-why').value.trim();
    e.obstacle = $('#e-obstacle').value.trim();
    if (isNum) {
      e.unit = $('#e-unit').value.trim();
      e.target = parseNum($('#e-target').value);
      e.deadline = $('#e-deadline').value;
    }
    e.steps = readSteps();
    e.milestones = readMilestones(e.milestones);
  };
  bindStepsEditor(() => e.steps, (s) => { readAll(); e.steps = s; }, () => renderEdit(g));
  bindMsEditor(() => e.milestones, (m) => { readAll(); e.milestones = m; }, () => renderEdit(g));
  $('#e-cancel').addEventListener('click', () => { editing = null; renderGoal(); });
  $('#edit').addEventListener('submit', (ev) => {
    ev.preventDefault();
    readAll();
    if (!e.title) { toast('Das Ziel braucht einen Namen'); return; }
    if (isNum && e.target === '') { toast('Zielwert fehlt'); return; }
    const steps = e.steps.filter((s) => s.action);
    if (stepsError(steps)) { toast(stepsError(steps)); return; }
    Object.assign(g, {
      title: e.title, why: e.why, obstacle: e.obstacle, unit: e.unit, target: e.target, deadline: e.deadline,
      steps: steps.map((s) => G.normalizeStep(s, uid)),
      milestones: e.milestones.filter((m) => m.title).map((m) => ({ id: m.id || uid(), done: m.done || null, ...m })),
    });
    commit();
    editing = null;
    toast('Gespeichert');
    renderGoal();
  });
}

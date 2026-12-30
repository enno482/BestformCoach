// Montags-Check-in: Rückblick pro Ziel, Hindernis, Etappe, nächster Schritt.
import { app, commit, esc, num, parseNum, toast, $, $$ } from '../ui.js';
import * as G from '../goals.js';
import { toKey, fromKey, today, addDays, mondayOf, fmtDate } from '../dates.js';
import { areaChip, paceText, addValue, helpCard } from './goals.js';
import { EMOTIONAL_AREAS } from '../templates.js';

export function renderCheckin() {
  const t = today();
  const key = toKey(t);
  const wk = toKey(mondayOf(t));
  const prevWk = toKey(addDays(mondayOf(t), -7));
  const active = app.state.goals.filter((g) => g.status === 'active');
  const open = G.goalsNeedingReview(app.state.goals, wk);
  const reviewed = active.filter((g) => g.reviews?.some((r) => r.weekKey === wk));
  const fresh = active.filter((g) => g.created >= wk);

  if (!active.length) {
    app.main.innerHTML = `<h1>Wochen-Check-in</h1><p class="card">Noch kein aktives Ziel. <a href="#ziel-neu">Leg eins an</a> – der Check-in kommt dann jeden Montag.</p>`;
    return;
  }

  app.main.innerHTML = `
    <h1>Wochen-Check-in</h1>
    <p class="muted">Rückblick auf die Woche ${fmtDate(prevWk)}–${fmtDate(addDays(mondayOf(t), -1), true)}. Ehrlich statt perfekt.</p>
    ${open.map((g) => reviewForm(g, prevWk, key)).join('')}
    ${!open.length ? '<p class="card">Alles reflektiert. Bis nächsten Montag – und jetzt: Heute zählt.</p>' : ''}
    ${reviewed.map((g) => {
      const r = g.reviews.find((x) => x.weekKey === wk);
      return `<a class="card goal-card" href="#ziel?id=${g.id}"><div class="row between">${areaChip(g.area)}<span class="badge good">reflektiert</span></div>
        <h2>${esc(G.displayTitle(g))}</h2>${r.next ? `<p class="small"><span class="muted">Nächster Schritt:</span> ${esc(r.next)}</p>` : ''}</a>`;
    }).join('')}
    ${fresh.length ? `<p class="muted small">Diese Woche neu gestartet (Rückblick ab nächstem Montag): ${fresh.map((g) => esc(G.displayTitle(g))).join(', ')}</p>` : ''}
  `;

  $$('form[data-review]').forEach((f) => f.addEventListener('submit', (e) => {
    e.preventDefault();
    saveReview(f, wk, prevWk, key);
  }));
}

function reviewForm(g, prevWk, key) {
  const q = G.weekQuota(g, prevWk);
  const tr = g.steps.some((s) => G.stepMode(s) === 'trigger') ? G.triggerStats(g, prevWk, toKey(addDays(fromKey(prevWk), 6))) : null;
  const isNum = g.type === 'target' || g.type === 'skill';
  const p = G.pace(g, key);
  const ci = G.currentMilestoneIndex(g);
  const ms = ci >= 0 ? g.milestones[ci] : null;
  const due = ci >= 0 ? G.milestoneDueDates(g)[ci] : null;
  const overdue = due && due < key;
  const id = g.id;
  const emotional = EMOTIONAL_AREAS.includes(g.area);
  return `<form class="card review" data-review="${id}" novalidate>
    <div class="row between">${areaChip(g.area)}<a class="small" href="#ziel?id=${id}">Ziel öffnen</a></div>
    <h2>${esc(G.displayTitle(g))}</h2>
    ${g.why ? `<blockquote class="why">${esc(g.why)}</blockquote>` : ''}
    ${q.planned || !tr ? `<p class="fb ${q.planned && q.done / q.planned >= 0.5 ? 'good' : 'info'}">${esc(G.quotaFeedback(q))}</p>` : ''}
    ${tr ? `<p class="fb ${tr.ok >= tr.slip && tr.ok ? 'good' : 'info'}">${esc(G.triggerFeedback(tr))}</p>` : ''}
    ${isNum ? `
      <p class="small">Stand: <b>${G.fmtNum(G.currentValue(g))} ${esc(g.unit)}</b> · Ziel ${G.fmtNum(g.target)} ${esc(g.unit)}${p ? ` · ${paceText(p, g.unit)}` : ''}</p>
      <label class="block">Aktueller Wert (${esc(g.unit)}) <span class="muted">optional</span>
        <input name="value" inputmode="decimal" placeholder="${num(G.currentValue(g))}"></label>` : ''}

    <fieldset><legend>${emotional ? 'Wie geht es dir diese Woche?' : 'Wie zufrieden bist du mit der Woche?'}</legend>
      <div class="seg stars">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="rating" value="${n}" required aria-label="${n} von 5"><span>${n}</span></label>`).join('')}</div>
      <div class="scale-labels"><span>${emotional ? 'sehr schlecht' : 'gar nicht'}</span><span>${emotional ? 'richtig gut' : 'sehr'}</span></div>
    </fieldset>
    ${emotional && G.needsSupport(g) ? helpCard('Seit einigen Wochen geht es dir schlecht. Hol dir bitte Unterstützung – du musst das nicht allein tragen:') : ''}
    ${!emotional && G.struggling(g) ? `<p class="fb warn small">Zwei zähe Wochen in Folge. Mach den Plan kleiner – und wenn dich gerade mehr belastet als dieses Ziel (Stress, Schlaf, Stimmung): <a href="#hilfe">hier gibt es Hilfe</a>.</p>` : ''}
    <label class="block">Was hat geholfen – was hat gebremst?
      <textarea name="note" rows="2" placeholder="z. B. Montags klappt's, freitags nie."></textarea></label>

    ${ms ? `<fieldset><legend>Etappe: <b>${esc(ms.title)}</b>${overdue ? ' <span class="warn-text">(Zeit ist um)</span>' : ''}</legend>
      <div class="seg">
        <label><input type="radio" name="ms" value="done"><span>geschafft</span></label>
        <label><input type="radio" name="ms" value="keep" checked><span>läuft noch</span></label>
        <label><input type="radio" name="ms" value="extend"><span>+1 Woche</span></label>
      </div></fieldset>` : ''}

    <label class="block">Was könnte dich diese Woche aufhalten?
      <input name="obstacle" value="${esc(g.obstacle)}"></label>
    <label class="block">Dein nächster kleiner Schritt
      <input name="next" placeholder="z. B. Sporttasche schon am Abend packen"></label>
    <p class="small muted">${q.planned && q.done / q.planned < 0.5 ? 'Zu viel vorgenommen? ' : ''}<a href="#ziel?id=${id}">Tage oder Schritte anpassen</a></p>
    <button class="btn primary" type="submit">Rückblick speichern</button>
  </form>`;
}

function saveReview(f, wk, prevWk, key) {
  const g = app.state.goals.find((x) => x.id === f.dataset.review);
  const fd = new FormData(f);
  const rating = Number(fd.get('rating'));
  if (!rating) { toast('Wie war die Woche? Wähle 1–5'); return; }
  const ci = G.currentMilestoneIndex(g);
  const msChoice = fd.get('ms');
  if (ci >= 0 && msChoice === 'done') g.milestones[ci].done = key;
  if (ci >= 0 && msChoice === 'extend') g.milestones[ci].weeks = (Number(g.milestones[ci].weeks) || 1) + 1;
  g.obstacle = String(fd.get('obstacle') || '').trim();
  g.reviews = g.reviews || [];
  g.reviews.push({
    weekKey: wk, date: key, rating,
    note: String(fd.get('note') || '').trim(),
    next: String(fd.get('next') || '').trim(),
    quota: G.weekQuota(g, prevWk),
    moments: g.steps.some((s) => G.stepMode(s) === 'trigger') ? G.triggerStats(g, prevWk, toKey(addDays(fromKey(prevWk), 6))) : null,
  });
  commit();
  const v = parseNum(fd.get('value'));
  if (v !== '' && v != null) { addValue(g, v); } else {
    toast(msChoice === 'done' ? 'Etappe geschafft – stark!' : 'Gespeichert. Neue Woche, neuer Anlauf.');
    app.rerender();
  }
}

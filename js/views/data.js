// Daten: Datenschutz-Info, Sicherung, Import, Zurücksetzen, alte Check-ins.
import { app, commit, esc, num, toast, $ } from '../ui.js';
import * as store from '../store.js';
import { fmtDate, toKey, today } from '../dates.js';
import { helpCard } from './goals.js';
import { buildIcs, downloadIcs } from '../reminders.js';

export function renderData() {
  const s = app.state;
  const legacy = [...(s.legacyCheckins || [])].sort((a, b) => b.date.localeCompare(a.date));
  app.main.innerHTML = `
    <h1>Daten</h1>
    <section class="card">
      <h2>Wo liegen meine Daten?</h2>
      <p>Nur in diesem Browser auf diesem Gerät. Kein Server, kein Konto, keine Analytics.
      Wenn du Browserdaten löschst, ist alles weg – mach regelmäßig eine Sicherung.</p>
      <p class="muted small">${s.goals.length} Ziele · ${s.sessions.length} Trainingseinheiten</p>
      <p class="small"><a href="#training">Trainingslog öffnen</a> <span class="muted">(Vorlage, wird später zu eigenen Plänen)</span></p>
    </section>
    <section class="card">
      <h2>Erinnerungen</h2>
      <p class="small muted">Alle Schritte mit Uhrzeit und der Montags-Check-in als wiederkehrende Kalendertermine – dein Kalender erinnert dich, ohne dass Daten das Gerät verlassen.</p>
      <button class="btn" id="d-ics">Erinnerungen exportieren (.ics)</button>
    </section>
    <section class="card">
      <h2>Sicherung</h2>
      <div class="row wrap">
        <button class="btn primary" id="d-export">Als JSON exportieren</button>
        <label class="btn">JSON importieren<input type="file" id="d-import" accept="application/json,.json" hidden></label>
      </div>
      <p class="muted small">Import ersetzt alle aktuellen Daten. So bringst du deine Daten auch vom PC aufs Handy.</p>
    </section>
    ${legacy.length ? `<details class="card"><summary>Frühere Check-ins (alte Version)</summary>
      <table><thead><tr><th>Datum</th><th>Schlaf</th><th>Gym</th><th>Boxen</th><th>Ablenkung</th></tr></thead>
      <tbody>${legacy.map((x) => `<tr><td>${fmtDate(x.date, true)}</td><td>${num(x.sleep)} h</td><td>${x.gym}</td><td>${x.boxing}</td><td>${esc(x.distraction)}</td></tr>`).join('')}</tbody></table>
    </details>` : ''}
    ${helpCard()}
    <section class="card">
      <h2>Zurücksetzen</h2>
      <button class="btn danger ghost" id="d-reset">Alle Daten löschen</button>
    </section>
    <p class="muted small">BestformCoach gibt keine Anlage-, Rechts- oder medizinische Beratung. Bei Schmerzen, anhaltenden Beschwerden oder wenn es dir länger schlecht geht: ärztliche bzw. professionelle Hilfe holen.</p>
  `;
  $('#d-export').addEventListener('click', () => store.exportJson(app.state));
  $('#d-ics').addEventListener('click', () => {
    downloadIcs(buildIcs(app.state.goals, toKey(today())));
    toast('Datei öffnen und im Kalender speichern');
  });
  $('#d-import').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const next = await store.importJson(f);
      if (!confirm('Alle aktuellen Daten durch die Sicherung ersetzen?')) return;
      app.state = next;
      commit();
      toast('Sicherung importiert');
      renderData();
    } catch (err) {
      toast(err.message || 'Import fehlgeschlagen');
    }
  });
  $('#d-reset').addEventListener('click', () => {
    if (!confirm('Wirklich alle Daten löschen? Das lässt sich nicht rückgängig machen.')) return;
    app.state = store.reset();
    toast('Alles gelöscht');
    renderData();
  });
}

// „Gerade schwer?“ – von der Startseite mit einem Tap erreichbar: erst eine Übung, dann Menschen.
import { app, esc } from '../ui.js';
import { icon } from '../icons.js';
import { TOOLBOX } from '../support.js';
import { helpCard } from './goals.js';

export function renderHelp() {
  app.main.innerHTML = `
    <a class="back" href="#heute">${icon('back', 18)} Heute</a>
    <div class="hero"><h1>Erst mal durchatmen.</h1>
      <p class="lead">Du musst jetzt nichts leisten. Such dir eine Übung aus – sie dauert 1–3 Minuten.</p></div>
    <section class="card toolbox">
      ${TOOLBOX.map((t, i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(t.title)}</summary><p>${esc(t.text)}</p></details>`).join('')}
    </section>
    ${helpCard('Wenn es nicht besser wird oder du an dir zweifelst: Ruf an. Anonym, kostenlos, rund um die Uhr – auch wenn du „nur“ reden willst.')}
  `;
}

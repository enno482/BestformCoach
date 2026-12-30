// Einstieg: Routing über den URL-Hash, Service Worker.
import { app, commit } from './ui.js';
import * as store from './store.js';
import { icon } from './icons.js';
import { renderToday } from './views/today.js';
import { renderWeek } from './views/week.js';
import { renderGoals, renderGoal, renderWizard } from './views/goals.js';
import { renderCheckin } from './views/checkin.js';
import { renderTraining } from './views/training.js';
import { renderData } from './views/data.js';
import { renderHelp } from './views/help.js';

app.main = document.getElementById('main');
document.querySelectorAll('[data-icon]').forEach((a) => a.insertAdjacentHTML('afterbegin', icon(a.dataset.icon)));

const ROUTES = {
  heute: renderToday,
  woche: renderWeek,
  ziele: renderGoals,
  ziel: renderGoal,
  'ziel-neu': renderWizard,
  checkin: renderCheckin,
  hilfe: renderHelp,
  training: renderTraining,
  daten: renderData,
};
// Navigationspunkt, der bei Unterseiten hervorgehoben wird
const NAV_OF = { ziel: 'ziele', 'ziel-neu': 'ziele' };

function route() {
  const name = location.hash.slice(1).split('?')[0] || 'heute';
  const fn = ROUTES[name] || renderToday;
  const nav = NAV_OF[name] || name;
  document.querySelectorAll('[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === nav));
  app.rerender = fn;
  app.main.innerHTML = '';
  fn();
  app.main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

// Daten aus älteren Versionen einmal im neuen Format speichern
commit();
route();
store.requestPersistence();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service Worker nicht registriert', e));
}

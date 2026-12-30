// Datumshilfen. Alle Schlüssel sind lokale Kalendertage im Format YYYY-MM-DD.

const pad = (n) => String(n).padStart(2, '0');

export function toKey(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** 0 = Montag … 6 = Sonntag */
export function weekdayIndex(d) {
  return (d.getDay() + 6) % 7;
}

export function mondayOf(d) {
  return addDays(d, -weekdayIndex(d));
}

export function fmtDate(key, withYear = false) {
  const d = typeof key === 'string' ? fromKey(key) : key;
  return withYear
    ? `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
    : `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
}

export function minutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function daysBetween(aKey, bKey) {
  return Math.round((fromKey(bKey) - fromKey(aKey)) / 86400000);
}

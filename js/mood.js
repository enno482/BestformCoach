// Stimmung pro Tag (1 = sehr schlecht … 5 = richtig gut). Reine Logik, keine Anzeige.
import { toKey, addDays, fromKey } from './dates.js';

export const MOODS = [
  { v: 1, label: 'sehr schlecht' },
  { v: 2, label: 'schlecht' },
  { v: 3, label: 'okay' },
  { v: 4, label: 'gut' },
  { v: 5, label: 'richtig gut' },
];

/** Kurze, ehrliche Antwort auf die Stimmung – kein Schönreden. */
export function moodReply(v) {
  return {
    1: 'Danke, dass du ehrlich bist. Heute zählt nur die Mindestversion – und Hilfe holen ist Stärke.',
    2: 'Zäher Tag. Mach es dir klein: ein Schritt, die Mindestversion reicht.',
    3: 'Okay ist ein guter Ausgangspunkt. Ein kleiner Schritt macht oft den Unterschied.',
    4: 'Schön! Nutz den Schwung für deinen Schritt heute.',
    5: 'Stark! Merk dir, was heute gut lief – das ist dein Rezept.',
  }[v] || '';
}

/** Durchschnittliche Stimmung der n Tage bis einschließlich endKey (null, wenn keine Einträge). */
export function moodAverage(journal, endKey, n = 7) {
  const vals = [];
  for (let i = 0; i < n; i++) {
    const m = journal?.[toKey(addDays(fromKey(endKey), -i))]?.mood;
    if (m) vals.push(m);
  }
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

/** Trend: diese 7 Tage gegen die 7 davor. → 'up' | 'down' | 'flat' | null */
export function moodTrend(journal, endKey) {
  const now = moodAverage(journal, endKey);
  const before = moodAverage(journal, toKey(addDays(fromKey(endKey), -7)));
  if (now == null || before == null) return null;
  if (now - before >= 0.5) return 'up';
  if (before - now >= 0.5) return 'down';
  return 'flat';
}

/** Mehrere schwere Tage: mindestens 4 der letzten 7 eingetragenen Tage mit Stimmung ≤ 2. */
export function lowMoodPhase(journal, endKey) {
  let low = 0;
  for (let i = 0; i < 7; i++) {
    const m = journal?.[toKey(addDays(fromKey(endKey), -i))]?.mood;
    if (m && m <= 2) low++;
  }
  return low >= 4;
}

/** Stimmungsverlauf als Punkte für das Liniendiagramm (letzte n Tage mit Eintrag). */
export function moodSeries(journal, endKey, n = 30) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = toKey(addDays(fromKey(endKey), -i));
    if (journal?.[k]?.mood) out.push({ date: k, value: journal[k].mood });
  }
  return out;
}

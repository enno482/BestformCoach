// Tageszitate. Nur Zitate mit belegbarer Quelle – viele „berühmte“ Sprüche im Netz sind falsch zugeordnet.
// Ältere Texte in sinngetreuer deutscher Übersetzung. areas: passende Lebensbereiche ('alle' = immer passend).

export const QUOTES = [
  { text: 'Nicht weil es schwer ist, wagen wir es nicht, sondern weil wir es nicht wagen, ist es schwer.', author: 'Seneca', source: 'Briefe an Lucilius 104', areas: ['alle', 'gefuehle'] },
  { text: 'Wir leiden öfter in der Vorstellung als in der Wirklichkeit.', author: 'Seneca', source: 'Briefe an Lucilius 13', areas: ['gefuehle'] },
  { text: 'Eine Reise von tausend Meilen beginnt mit dem ersten Schritt.', author: 'Laozi', source: 'Tao Te King 64', areas: ['alle'] },
  { text: 'Nicht die Dinge selbst beunruhigen die Menschen, sondern ihre Urteile über die Dinge.', author: 'Epiktet', source: 'Handbüchlein der Moral 5', areas: ['gefuehle'] },
  { text: 'Jede Gewohnheit und Fähigkeit wird durch die entsprechenden Handlungen gestärkt: das Gehen durch Gehen, das Laufen durch Laufen.', author: 'Epiktet', source: 'Lehrgespräche II 18', areas: ['alle', 'gesundheit'] },
  { text: 'Sage dir zuerst, was du sein willst, und dann tu, was du tun musst.', author: 'Epiktet', source: 'Lehrgespräche III 23', areas: ['alle', 'beruf'] },
  { text: 'Die Seele nimmt die Farbe ihrer Gedanken an.', author: 'Marc Aurel', source: 'Selbstbetrachtungen V 16', areas: ['gefuehle', 'persoenlich'] },
  { text: 'Wenn dich etwas Äußeres betrübt, so ist es nicht das Ding, das dich stört, sondern dein Urteil darüber – und das kannst du ändern.', author: 'Marc Aurel', source: 'Selbstbetrachtungen VIII 47', areas: ['gefuehle'] },
  { text: 'Es ist nicht genug, zu wissen, man muss auch anwenden; es ist nicht genug, zu wollen, man muss auch tun.', author: 'Johann Wolfgang von Goethe', source: 'Wilhelm Meisters Wanderjahre', areas: ['alle', 'beruf'] },
  { text: 'Das Leben kann nur rückwärts verstanden werden, aber es muss vorwärts gelebt werden.', author: 'Søren Kierkegaard', source: 'Tagebücher, 1843', areas: ['gefuehle', 'persoenlich'] },
  { text: 'Angst ist der Schwindel der Freiheit.', author: 'Søren Kierkegaard', source: 'Der Begriff Angst', areas: ['gefuehle'] },
  { text: 'Lass dir alles geschehn: Schönheit und Schrecken. Man muss nur gehn: Kein Gefühl ist das fernste.', author: 'Rainer Maria Rilke', source: 'Das Stunden-Buch', areas: ['gefuehle'] },
  { text: 'Hat man sein Warum des Lebens, so verträgt man sich fast mit jedem Wie.', author: 'Friedrich Nietzsche', source: 'Götzen-Dämmerung', areas: ['alle'] },
  { text: 'Dein Schmerz ist das Zerbrechen der Schale, die dein Verstehen umschließt.', author: 'Khalil Gibran', source: 'Der Prophet', areas: ['gefuehle'] },
  { text: 'Gerecht werden wir, indem wir gerecht handeln, besonnen, indem wir besonnen handeln, tapfer, indem wir tapfer handeln.', author: 'Aristoteles', source: 'Nikomachische Ethik II', areas: ['alle', 'gefuehle'] },
  { text: 'Ich lernte, dass Mut nicht die Abwesenheit von Angst ist, sondern der Triumph über sie.', author: 'Nelson Mandela', source: 'Der lange Weg zur Freiheit', areas: ['gefuehle'] },
  { text: 'Mit jeder Erfahrung, bei der du innehältst und der Angst ins Gesicht siehst, gewinnst du Kraft, Mut und Selbstvertrauen.', author: 'Eleanor Roosevelt', source: 'You Learn by Living', areas: ['gefuehle', 'persoenlich'] },
  { text: 'Wer andere kennt, ist klug. Wer sich selbst kennt, ist weise.', author: 'Laozi', source: 'Tao Te King 33', areas: ['persoenlich', 'gefuehle'] },
  { text: 'Wir haben nicht zu wenig Zeit, sondern wir verschwenden zu viel davon.', author: 'Seneca', source: 'Von der Kürze des Lebens 1', areas: ['beruf', 'alle'] },
  { text: 'Man muss lernen, solange man lebt, wie man leben soll.', author: 'Seneca', source: 'Briefe an Lucilius 76', areas: ['beruf', 'persoenlich'] },
  { text: 'Nicht wer wenig hat, sondern wer mehr begehrt, ist arm.', author: 'Seneca', source: 'Briefe an Lucilius 2', areas: ['finanzen'] },
  { text: 'Bedenke, dass Zeit Geld ist.', author: 'Benjamin Franklin', source: 'Ratschläge an einen jungen Handwerker, 1748', areas: ['finanzen', 'beruf'] },
];

/** Einfacher, stabiler Hash: gleiches Datum → gleiches Zitat. */
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * Zitat des Tages: bevorzugt Zitate zu den Bereichen der aktiven Ziele.
 * Wechselt täglich, ist aber für einen Tag stabil.
 */
export function quoteOfDay(dateKey, areas = []) {
  const pool = areas.length ? QUOTES.filter((q) => q.areas.some((a) => areas.includes(a))) : QUOTES;
  const list = pool.length ? pool : QUOTES;
  return list[hash(dateKey + areas.slice().sort().join()) % list.length];
}

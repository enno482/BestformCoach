// Fachliche Stammdaten aus data/stand.md (Stand 11.11.2026, übernommen 30.12.2026).
// Übungs-IDs sind über Einheiten hinweg gleich, damit z. B. Seitheben Mo/Mi/Fr
// einen gemeinsamen Fortschritt hat.

export const EXERCISES = {
  mu_prep:      { name: 'Muscle-Up Transition-Prep (optional)', unitHint: 'Wdh.' },
  schraegbank:  { name: 'Schrägbankdrücken (KH/LH)' },
  flachbank:    { name: 'Flachbankdrücken' },
  kabelrudern:  { name: 'Enges Kabelrudern' },
  shrugs:       { name: 'Schwere Hantel-Shrugs' },
  seitheben:    { name: 'KH-Seitheben' },
  trizeps:      { name: 'Trizepsdrücken am Kabel (oder Bar Dips)' },
  mu_skill:     { name: 'Muscle-Up Skill (Explosiv-Zug / Band)' },
  schulterdr:   { name: 'Schulterdrücken (KH/OHP)' },
  latzug:       { name: 'Breiter Latzug / Klimmzüge' },
  reverse_fly:  { name: 'Reverse Flys (KH/Kabel)' },
  breit_rudern: { name: 'Breites Rudern zur Brust' },
  brustpresse:  { name: 'Brustpresse' },
  lh_curls:     { name: 'Langhantel-Curls' },
  face_pulls:   { name: 'Face Pulls (Daumen außen)' },
  ab_wheel:     { name: 'Ab Wheel Rollouts' },
  russian:      { name: 'Russian Twists (pro Seite)' },
  kniebeuge:    { name: 'Kniebeugen' },
  beinpresse:   { name: 'Beinpresse 45°' },
  rdl:          { name: 'Rumänisches Kreuzheben / Beinbeuger' },
  beinstrecker: { name: 'Beinstrecker' },
  add_abd:      { name: 'Adduktoren & Abduktoren (Supersatz, je)' },
  beinheben:    { name: 'Beinheben im Hängen / Liegen' },
};

const ex = (id, sets, reps) => ({ id, sets, reps });

export const UNITS = {
  A: {
    title: 'Oberkörper A', focus: 'Brust-Masse & Rücken-Dichte', kind: 'gym',
    exercises: [
      ex('mu_prep', 3, '2–3'), ex('schraegbank', 3, '6–8'), ex('flachbank', 3, '8–10'),
      ex('kabelrudern', 3, '8–10'), ex('shrugs', 3, '10–12'), ex('seitheben', 4, '12–15'),
      ex('trizeps', 3, '10–12'),
    ],
  },
  B: {
    title: 'Oberkörper B', focus: 'Schultern, Lat, Nacken', kind: 'gym',
    exercises: [
      ex('mu_skill', 3, '2–3'), ex('schulterdr', 3, '6–8'), ex('latzug', 3, '8–10'),
      ex('seitheben', 4, '12–15'), ex('reverse_fly', 3, '12–15'), ex('breit_rudern', 3, '10–12'),
    ],
  },
  C: {
    title: 'Oberkörper C', focus: 'Brust, Bizeps, Trizeps, seitl. Schulter, Bauch', kind: 'gym',
    exercises: [
      ex('brustpresse', 4, '10–12'), ex('seitheben', 4, '12–15'), ex('trizeps', 3, '10–12'),
      ex('lh_curls', 3, '10–12'), ex('face_pulls', 3, '12–15'), ex('ab_wheel', 3, '10–12'),
      ex('russian', 3, '15–20'),
    ],
  },
  U: {
    title: 'Unterkörper & Rumpf', focus: 'Beine, Rumpf', kind: 'gym',
    exercises: [
      ex('kniebeuge', 3, '6–8'), ex('beinpresse', 3, '10–12'), ex('rdl', 3, '10–12'),
      ex('beinstrecker', 3, '12–15'), ex('add_abd', 2, '12–15'), ex('beinheben', 3, '12–15'),
    ],
  },
  BOX: {
    title: 'Boxen', focus: 'Vereinstraining: Technik, Ausdauer, Sparring', kind: 'boxing',
    exercises: [],
  },
};

// Wochentag 0 = Montag … 6 = Sonntag
export const WEEK_PLAN = [
  { unit: 'A',   time: '19:00' },
  { unit: 'BOX', time: '18:30' },
  { unit: 'B',   time: '19:00' },
  { unit: 'BOX', time: '18:30' },
  { unit: 'C',   time: '19:00' },
  { unit: null,  time: null },      // Pause
  { unit: 'U',   time: '19:00' },
];

export const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const WEEKDAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];


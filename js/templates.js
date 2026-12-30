// Lebensbereiche und Zielvorlagen. Vorlagen sind Startpunkte: alles bleibt im Assistenten änderbar.
// Zieltypen: habit (Gewohnheit), target (Zielwert bis Datum), skill (Können/Bestwert), project (Projekt).

// icon: Schlüssel aus js/icons.js; color: CSS-Variable --area-<key>
export const AREAS = {
  gesundheit: { label: 'Gesundheit & Sport', short: 'Gesundheit', icon: 'heartbeat' },
  gefuehle: { label: 'Gefühle & Psyche', short: 'Gefühle', icon: 'heart' },
  beruf: { label: 'Beruf & Lernen', short: 'Beruf', icon: 'book' },
  finanzen: { label: 'Finanzen', short: 'Finanzen', icon: 'wallet' },
  persoenlich: { label: 'Persönliches & Beziehungen', short: 'Persönlich', icon: 'leaf' },
};

/** Bereiche, in denen die App Hilfe-Hinweise zeigt und Wohlbefinden statt Zufriedenheit abfragt. */
export const EMOTIONAL_AREAS = ['gefuehle'];

/** Unterkategorien innerhalb eines Bereichs, in Anzeigereihenfolge. */
export const GROUPS = {
  kummer: 'Kummer, Verlust & Einsamkeit',
  angst: 'Angst & Sorgen',
  selbst: 'Gefühle, Stress & Selbstwert',
  impulse: 'Impulse & Selbstkontrolle',
};

export const TYPES = {
  habit: { label: 'Gewohnheit', hint: 'Etwas regelmäßig tun, z. B. 3× pro Woche trainieren' },
  target: { label: 'Zielwert', hint: 'Eine Zahl erreichen, z. B. 3.000 € gespart oder 80 kg' },
  skill: { label: 'Können', hint: 'Einen Bestwert steigern, z. B. 5 Klimmzüge oder 5 km laufen' },
  project: { label: 'Projekt', hint: 'Etwas fertigstellen, z. B. eine Bewerbung oder Prüfung' },
};

/**
 * step: der erste Wochenschritt als Wenn-dann-Plan.
 * step.mode: 'days' (feste Tage, Standard), 'flex' (perWeek-mal pro Woche, egal wann) oder 'trigger' (wenn der Auslöser eintritt; Zähler statt Haken).
 * milestones: nur für habit/project; bei target/skill rechnet die App Etappen aus Start- und Zielwert.
 */
export const TEMPLATES = [
  // Gesundheit & Sport
  {
    id: 'training', area: 'gesundheit', type: 'habit', title: 'Regelmäßig trainieren',
    why: 'Mehr Energie und ein Körper, auf den ich mich verlassen kann.',
    obstacle: 'Nach einem langen Tag fehlt mir die Lust.',
    step: { mode: 'flex', perWeek: 3, anchor: 'nach der Arbeit/Schule nach Hause komme', action: 'ziehe ich sofort die Sportsachen an und trainiere 30 min', minimum: '10 min Bewegung', days: [0, 2, 4] },
    milestones: [
      { title: 'Einstieg: an den geplanten Tagen erscheinen – Mindestversion zählt', weeks: 2 },
      { title: 'Volle Einheiten an den geplanten Tagen', weeks: 4 },
      { title: 'Halten, auch nach einem Ausfall direkt weitermachen', weeks: 6 },
    ],
  },
  {
    id: 'schlaf', area: 'gesundheit', type: 'habit', title: 'Besser schlafen',
    why: 'Ausgeschlafen bin ich konzentrierter und besser gelaunt.',
    obstacle: 'Abends hänge ich am Handy und es wird spät.',
    step: { anchor: 'es 30 min vor meiner Bettzeit ist', action: 'lade ich das Handy außerhalb des Schlafzimmers', minimum: 'Handy weg, Licht aus zur Bettzeit', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Feste Bettzeit an Wochentagen', weeks: 2 },
      { title: 'Feste Bettzeit auch am Wochenende (max. 1 h Abweichung)', weeks: 3 },
      { title: 'Halten – Gewohnheiten brauchen meist 2–3 Monate', weeks: 6 },
    ],
  },
  {
    id: 'abnehmen', area: 'gesundheit', type: 'target', title: 'Gesund abnehmen', unit: 'kg',
    why: 'Ich will mich in meinem Körper wohler fühlen.',
    obstacle: 'Abends snacke ich aus Langeweile.',
    step: { mode: 'trigger', anchor: 'ich abends Lust auf Snacks bekomme', action: 'trinke ich ein Glas Wasser und esse Obst oder Quark', minimum: 'ein Glas Wasser', days: [0, 1, 2, 3, 4, 5, 6] },
  },
  {
    id: 'laufen', area: 'gesundheit', type: 'skill', title: '5 km am Stück laufen', unit: 'km', start: 1, target: 5,
    why: 'Ich will zeigen, dass ich es durchziehe.',
    obstacle: 'Ich fange zu schnell an und gebe auf.',
    step: { anchor: 'ich samstags gefrühstückt habe', action: 'laufe ich in Plaudertempo, Gehpausen erlaubt', minimum: '10 min gehen und joggen im Wechsel', days: [1, 3, 5] },
  },
  {
    id: 'klimmzug', area: 'gesundheit', type: 'skill', title: 'Mehr Klimmzüge schaffen', unit: 'Wdh.', start: 0, target: 5,
    why: 'Ein Klimmzug ist für mich ein Zeichen echter Kraft.',
    obstacle: 'Ohne Fortschritt verliere ich die Motivation.',
    step: { anchor: 'ich ins Training gehe', action: 'mache ich als Erstes 3 Sätze negative Klimmzüge', minimum: '1 Satz Hängen an der Stange', days: [0, 2, 4] },
  },
  // Gefühle & Psyche – kleinschrittig, alltagsnah, ersetzt keine Therapie (Hinweise in der App)
  {
    id: 'liebeskummer', area: 'gefuehle', group: 'kummer', type: 'habit', title: 'Liebeskummer verarbeiten',
    why: 'Ich will wieder frei atmen und mich auf mein eigenes Leben freuen.',
    obstacle: 'Ich schaue immer wieder auf ihr/sein Profil und schreibe fast.',
    step: { mode: 'trigger', anchor: 'den Drang spüre, zu schreiben oder das Profil anzuschauen', action: 'schreibe ich es stattdessen in mein Notizbuch und lege das Handy 10 min weg', minimum: 'einen Satz aufschreiben', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Kontaktpause einrichten: Chat archivieren, Profile stummschalten, Fotos aus dem Blick', weeks: 1 },
      { title: 'Gefühle zulassen: täglich 10 min aufschreiben, was weh tut – ohne zu bewerten', weeks: 2 },
      { title: 'Alltag stabilisieren: Schlaf, Bewegung und ein Treffen mit Freunden pro Woche', weeks: 3 },
      { title: 'Etwas Eigenes beginnen, das nur dir gehört (Kurs, Sport, Projekt)', weeks: 4 },
    ],
  },
  {
    id: 'trauer', area: 'gefuehle', group: 'kummer', type: 'habit', title: 'Mit einem Verlust leben lernen',
    why: 'Ich will die Erinnerung behalten und trotzdem wieder Freude zulassen.',
    obstacle: 'An manchen Tagen komme ich kaum aus dem Bett.',
    step: { mode: 'flex', perWeek: 3, anchor: 'mich morgens fertig gemacht habe', action: 'gehe ich 20 Minuten nach draußen – allein oder mit jemandem', minimum: '5 Minuten ans Fenster oder auf den Balkon', days: [] },
    milestones: [
      { title: 'Trauer zulassen: täglich ein paar Minuten bewusst an den Menschen denken, Tränen dürfen sein', weeks: 2 },
      { title: 'Einen Ort der Erinnerung schaffen (Foto, Brief, Grabbesuch, Erinnerungsbuch)', weeks: 2 },
      { title: 'Einmal pro Woche mit jemandem reden – Familie, Freunde oder eine Trauergruppe', weeks: 4 },
      { title: 'Etwas Kleines tun, das dir früher Freude gemacht hat', weeks: 4 },
    ],
  },
  {
    id: 'einsamkeit', area: 'gefuehle', group: 'kummer', type: 'habit', title: 'Weniger allein sein',
    why: 'Ich will Menschen um mich haben, mit denen ich reden und lachen kann.',
    obstacle: 'Mich zu melden, kostet mich Überwindung – ich denke, ich störe.',
    step: { mode: 'flex', perWeek: 2, anchor: 'mich einsam fühle', action: 'schreibe oder rufe ich einer Person, die ich mag', minimum: 'eine kurze Nachricht: „Hab an dich gedacht“', days: [] },
    milestones: [
      { title: 'Liste: 5 Menschen, bei denen ich mich wieder melden könnte', weeks: 1 },
      { title: 'Jede Woche zwei Kontakte – Nachricht, Anruf oder Treffen', weeks: 3 },
      { title: 'Einen regelmäßigen Ort finden: Verein, Kurs, Ehrenamt, Sportgruppe', weeks: 4 },
      { title: 'Ein festes Treffen pro Woche im Kalender', weeks: 4 },
    ],
  },
  {
    id: 'angst', area: 'gefuehle', group: 'angst', type: 'project', title: 'Eine Angst Schritt für Schritt überwinden', ladder: true,
    why: 'Die Angst soll nicht mehr bestimmen, was ich mich traue.',
    obstacle: 'Kurz vorher will ich die Situation absagen.',
    step: { anchor: 'nach dem Abendessen 15 min Zeit habe', action: 'übe ich die aktuelle Stufe meiner Angstleiter und bleibe, bis die Angst spürbar sinkt', minimum: '2 min üben oder die Situation genau vorstellen', days: [0, 2, 4, 6] },
    milestones: [
      { title: 'Angstleiter bauen: 6–8 Situationen von leicht (Angst 2/10) bis schwer (9/10) aufschreiben', weeks: 1 },
      { title: 'Untere Stufen üben, bis die Angst jeweils um die Hälfte sinkt', weeks: 2 },
      { title: 'Mittlere Stufen üben – Vermeiden und Absichern schrittweise weglassen', weeks: 3 },
      { title: 'Obere Stufen üben', weeks: 3 },
      { title: 'Die schwerste Situation meistern und feiern', weeks: 2 },
    ],
  },
  {
    id: 'gefuehle-steuern', area: 'gefuehle', group: 'selbst', type: 'habit', title: 'Gefühle besser steuern',
    why: 'Ich will ruhig reagieren statt später etwas zu bereuen.',
    obstacle: 'Wenn ich wütend werde, ist es zu schnell zu spät.',
    step: { mode: 'trigger', anchor: 'merke, dass Wut, Stress oder Panik hochkommt', action: 'atme ich 5-mal 4 Sekunden ein und 6 Sekunden aus und benenne das Gefühl („Ich bin gerade …“)', minimum: 'einmal tief ausatmen', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Beobachten: abends 2 min notieren – welches Gefühl, welcher Auslöser, wie stark (0–10)?', weeks: 1 },
      { title: 'Pause-Technik (Atmen + Benennen) in mindestens 3 Situationen anwenden', weeks: 2 },
      { title: 'Gegenteilig handeln: bei Wut leise werden, bei Rückzug kurz rausgehen', weeks: 3 },
      { title: 'Rückblick: Was hat am besten geholfen? Das zur festen Routine machen', weeks: 2 },
    ],
  },
  {
    id: 'pruefungsangst', area: 'gefuehle', group: 'angst', type: 'project', title: 'Ruhig in die Prüfung gehen', ladder: true,
    why: 'Ich will zeigen können, was ich weiß – ohne Blackout.',
    obstacle: 'Wenn ich an die Prüfung denke, wird mir schlecht und ich lerne gar nicht mehr.',
    askDeadline: 'Wann ist die Prüfung?',
    step: { mode: 'flex', perWeek: 3, anchor: 'mit dem Lernen fertig bin', action: 'mache ich eine Probe-Aufgabe unter Zeitdruck und atme danach 5 Runden lang aus', minimum: 'eine Karteikarte unter Zeitdruck', days: [] },
    milestones: [
      { title: 'Angst aufschreiben: Was genau befürchte ich? Wie wahrscheinlich ist das wirklich?', weeks: 1 },
      { title: 'Atemübung täglich üben, damit sie in der Prüfung automatisch klappt', weeks: 2 },
      { title: 'Prüfung simulieren: alte Aufgaben, gleiche Zeit, gleicher Tisch', weeks: 2 },
      { title: 'Prüfungstag planen: Schlaf, Frühstück, Anfahrt, erste Aufgabe = leichteste', weeks: 1 },
    ],
  },
  {
    id: 'gruebeln', area: 'gefuehle', group: 'angst', type: 'habit', title: 'Feste Sorgenzeit statt Dauergrübeln',
    why: 'Ich will meinen Kopf auch mal frei haben.',
    obstacle: 'Abends im Bett fängt das Gedankenkarussell an.',
    step: { mode: 'trigger', anchor: 'mir tagsüber eine Sorge kommt', action: 'notiere ich sie kurz und verschiebe sie auf meine Sorgenzeit um 17 Uhr (15 min)', minimum: 'Sorge in einem Wort notieren', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Sorgenzeit festlegen (fester Ort, 15 min) und Sorgen tagsüber notieren', weeks: 1 },
      { title: 'In der Sorgenzeit: lösbar? → nächster Schritt. Nicht lösbar? → bewusst loslassen', weeks: 3 },
      { title: 'Abendroutine ohne Bildschirm, Gedanken vor dem Schlafen aufschreiben', weeks: 3 },
    ],
  },
  {
    id: 'selbstwert', area: 'gefuehle', group: 'selbst', type: 'habit', title: 'Freundlicher mit mir selbst sein',
    why: 'Ich will mir selbst ein guter Freund sein statt mein härtester Kritiker.',
    obstacle: 'Ich sehe vor allem, was nicht geklappt hat.',
    step: { anchor: 'abends im Bett liege', action: 'schreibe ich 3 Dinge auf, die heute gut liefen, und warum', minimum: 'ein gutes Ding', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Jeden Abend 3 gute Dinge aufschreiben', weeks: 2 },
      { title: 'Inneren Kritiker bemerken: Würde ich so mit einem Freund reden?', weeks: 3 },
      { title: 'Einmal pro Woche etwas nur für mich tun', weeks: 3 },
    ],
  },
  {
    id: 'stress', area: 'gefuehle', group: 'selbst', type: 'habit', title: 'Weniger gestresst sein',
    why: 'Ich will abends noch Energie für mich haben, statt nur zu funktionieren.',
    obstacle: 'Ich sage zu allem Ja und mache keine Pausen.',
    step: { anchor: 'mittags meinen Platz verlasse', action: 'mache ich 10 Minuten Pause ohne Handy – kurz raus oder ans Fenster', minimum: '2 Minuten tief durchatmen', days: [0, 1, 2, 3, 4] },
    milestones: [
      { title: 'Stressquellen notieren: Was kostet am meisten Kraft? Was davon kann ich ändern?', weeks: 1 },
      { title: 'Feste Pausen und ein klarer Feierabend (Laptop zu, Mails aus)', weeks: 2 },
      { title: 'Einmal pro Woche bewusst Nein sagen oder etwas abgeben', weeks: 3 },
      { title: 'Etwas Ausgleich fest einplanen: Bewegung, Freunde, Hobby', weeks: 3 },
    ],
  },
  // Impulse & Selbstkontrolle: nicht moralisieren – Ziel ist, selbst zu entscheiden statt vom Impuls gesteuert zu werden
  {
    id: 'social-media', area: 'gefuehle', group: 'impulse', type: 'habit', title: 'Social Media bewusst nutzen', unit: 'min/Tag',
    why: 'Ich will selbst entscheiden, wofür ich meine Zeit und Aufmerksamkeit hergebe.',
    obstacle: 'Ich greife automatisch zum Handy, sobald mir langweilig ist.',
    step: { mode: 'trigger', anchor: 'ich das Handy ohne bestimmten Grund in die Hand nehme', action: 'frage ich mich „Wofür?“ – ohne klare Antwort lege ich es wieder weg', minimum: 'einmal kurz innehalten', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Ehrlich messen: eine Woche Bildschirmzeit ansehen, Top-3-Apps und typische Auslöser notieren', weeks: 1 },
      { title: 'Hürden einbauen: Apps vom Startbildschirm, Push-Nachrichten aus, nach Nutzung ausloggen', weeks: 1 },
      { title: 'Zeitlimits pro App setzen, Handy nachts außerhalb des Schlafzimmers laden', weeks: 2 },
      { title: 'Feste Social-Media-Zeiten (z. B. 2× 20 min) statt ständig zwischendurch', weeks: 3 },
      { title: 'Die gewonnene Zeit bewusst füllen: Sport, Lesen, Freunde, ein Projekt', weeks: 3 },
    ],
  },
  {
    id: 'lust', area: 'gefuehle', group: 'impulse', type: 'habit', title: 'Lust und Pornokonsum selbst steuern', discreet: 'Mein Fokus',
    why: 'Lust ist normal – aber ich will selbst entscheiden, nicht die Gewohnheit.',
    obstacle: 'Abends allein im Bett mit dem Handy, vor allem wenn ich gestresst oder gelangweilt bin.',
    step: { mode: 'trigger', anchor: 'den Drang spüre', action: 'stehe ich auf, verlasse den Raum und lasse 15 Minuten verstreichen – der Drang flaut von selbst ab', minimum: '5 Minuten warten, Handy außer Reichweite', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Auslöser kennen: eine Woche notieren, wann der Drang kommt (Uhrzeit, Ort, Stimmung – oft Stress, Langeweile, Einsamkeit, Müdigkeit)', weeks: 1 },
      { title: 'Gelegenheiten verringern: Handy nachts aus dem Schlafzimmer, auf Wunsch Inhaltsfilter einrichten', weeks: 1 },
      { title: 'Drang aussurfen üben: 15 Minuten abwarten und etwas anderes tun (Bewegung, Dusche, rausgehen, jemandem schreiben)', weeks: 3 },
      { title: 'Die Auslöser selbst angehen: gegen Stress, Langeweile oder Einsamkeit gezielt etwas Gutes einplanen', weeks: 3 },
      { title: 'Rückblick: Ausrutscher sind Hinweise, kein Scheitern – Plan anpassen und weitermachen', weeks: 2 },
    ],
  },
  {
    id: 'impulse', area: 'gefuehle', group: 'impulse', type: 'habit', title: 'Impulsen nicht sofort nachgeben',
    why: 'Ich will Dinge tun, weil ich sie will – nicht weil der Impuls gerade laut ist.',
    obstacle: 'Frustessen, Spontankäufe oder „nur noch eine Runde“ zocken, wenn der Tag schlecht war.',
    step: { mode: 'trigger', anchor: 'ich den Impuls spüre (essen, kaufen, zocken …)', action: 'warte ich 10 Minuten und frage mich: Was brauche ich gerade wirklich?', minimum: '1 Minute warten und tief ausatmen', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Muster erkennen: Welcher Impuls, wann, in welcher Stimmung? Eine Woche lang notieren', weeks: 1 },
      { title: '10-Minuten-Regel einführen: erst warten, dann entscheiden', weeks: 2 },
      { title: 'Umgebung anpassen: Zahlungsdaten nicht speichern, keine Snacks in Reichweite, Spielzeit-Limit', weeks: 2 },
      { title: 'Für das eigentliche Bedürfnis sorgen (Pause, Bewegung, Gespräch, Schlaf)', weeks: 3 },
    ],
  },
  // Beruf & Lernen
  {
    id: 'pruefung', area: 'beruf', type: 'project', title: 'Prüfung bestehen',
    askDeadline: 'Wann ist die Prüfung?',
    why: 'Der Abschluss öffnet mir neue Türen.',
    obstacle: 'Ich schiebe das Lernen auf, bis es knapp wird.',
    step: { anchor: 'ich nach dem Mittagessen sitze', action: 'lerne ich 30 min, Handy in einem anderen Raum', minimum: '10 min ein Thema wiederholen', days: [0, 1, 2, 3] },
    milestones: [
      { title: 'Stoff sammeln und Themenliste erstellen', weeks: 1 },
      { title: 'Lernplan bis zur Prüfung festlegen', weeks: 1 },
      { title: 'Alle Themen einmal durcharbeiten', weeks: 4 },
      { title: 'Wiederholen mit Karteikarten (Abstände 1/3/7 Tage)', weeks: 2 },
      { title: 'Probeprüfung unter Zeitdruck', weeks: 1 },
    ],
  },
  {
    id: 'skill', area: 'beruf', type: 'habit', title: 'Eine neue Fähigkeit lernen',
    why: 'Ich will beruflich weiterkommen.',
    obstacle: 'Mir fehlt die Zeit unter der Woche.',
    step: { anchor: 'ich morgens meinen Kaffee trinke', action: 'lerne ich 20 min (Kurs, Buch oder Übung)', minimum: '5 min', days: [0, 1, 2, 3, 4] },
    milestones: [
      { title: 'Kurs/Buch auswählen und Lernzeit festlegen', weeks: 1 },
      { title: 'Täglich lernen, Mindestversion zählt', weeks: 3 },
      { title: 'Erstes kleines Projekt mit der Fähigkeit umsetzen', weeks: 4 },
    ],
  },
  {
    id: 'aufschieben', area: 'beruf', type: 'habit', title: 'Aufschieben überwinden',
    why: 'Ich will Dinge erledigen, bevor sie mich stressen.',
    obstacle: 'Ich fange nicht an, weil die Aufgabe zu groß wirkt – und lande am Handy.',
    step: { anchor: 'mich an den Schreibtisch setze', action: 'stelle ich einen Timer auf 10 Minuten und arbeite nur am ersten Mini-Schritt', minimum: '2 Minuten anfangen – danach darf ich aufhören', days: [0, 1, 2, 3, 4] },
    milestones: [
      { title: 'Die aufgeschobene Aufgabe in Mini-Schritte von 10 Minuten zerlegen', weeks: 1 },
      { title: 'Täglich den 10-Minuten-Start – Handy in einem anderen Raum', weeks: 2 },
      { title: 'Zwei feste Arbeitsblöcke pro Tag (z. B. 2× 25 Minuten)', weeks: 3 },
      { title: 'Rückblick: Wann fällt der Start leicht? Daraus die feste Routine machen', weeks: 2 },
    ],
  },
  {
    id: 'job', area: 'beruf', type: 'project', title: 'Neuen Job finden',
    askDeadline: 'Bis wann willst du wechseln? (optional)',
    why: 'Ich will Arbeit, die mich weiterbringt.',
    obstacle: 'Absagen demotivieren mich.',
    step: { anchor: 'ich sonntags um 10 Uhr am Schreibtisch sitze', action: 'arbeite ich 45 min an Bewerbungen', minimum: 'eine Stellenanzeige speichern', days: [6] },
    milestones: [
      { title: 'Was will ich? 3 Kriterien für den neuen Job festlegen', weeks: 1 },
      { title: 'Lebenslauf und Profil aktualisieren', weeks: 1 },
      { title: '5 passende Stellen finden', weeks: 2 },
      { title: '5 Bewerbungen abschicken', weeks: 3 },
      { title: 'Vorstellungsgespräche vorbereiten', weeks: 2 },
    ],
  },
  // Finanzen
  {
    id: 'notgroschen', area: 'finanzen', type: 'target', title: 'Notgroschen aufbauen', unit: '€', start: 0, target: 3000,
    why: 'Ich will ruhig schlafen, wenn mal etwas kaputtgeht.',
    obstacle: 'Am Monatsende ist nichts mehr übrig.',
    step: { anchor: 'montags meine Woche plane', action: 'lege ich einen festen Betrag aufs Sparkonto (Dauerauftrag zählt)', minimum: '10 €', days: [0] },
  },
  {
    id: 'schulden', area: 'finanzen', type: 'target', title: 'Schulden abbauen', unit: '€',
    why: 'Ich will finanziell frei sein.',
    obstacle: 'Spontankäufe machen den Plan kaputt.',
    step: { mode: 'trigger', anchor: 'ich etwas über 30 € kaufen will', action: 'warte ich 48 Stunden, bevor ich kaufe', minimum: 'Kauf auf eine Merkliste setzen', days: [0, 1, 2, 3, 4, 5, 6] },
  },
  {
    id: 'budget', area: 'finanzen', type: 'habit', title: 'Überblick über meine Ausgaben',
    why: 'Ich will wissen, wohin mein Geld geht.',
    obstacle: 'Ich vergesse, Ausgaben aufzuschreiben.',
    step: { anchor: 'ich abends die Zähne geputzt habe', action: 'trage ich die Ausgaben des Tages ein', minimum: 'nur den größten Posten eintragen', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Zwei Wochen lang alle Ausgaben aufschreiben', weeks: 2 },
      { title: 'Kategorien bilden und größte Posten erkennen', weeks: 1 },
      { title: 'Monatsbudget pro Kategorie festlegen und einhalten', weeks: 4 },
    ],
  },
  // Persönliches & Beziehungen
  {
    id: 'lesen', area: 'persoenlich', type: 'habit', title: 'Mehr lesen',
    why: 'Lesen beruhigt mich und bringt neue Ideen.',
    obstacle: 'Ich greife abends automatisch zum Handy.',
    step: { anchor: 'ich ins Bett gehe', action: 'lese ich 15 min in einem Buch', minimum: 'eine Seite', days: [0, 1, 2, 3, 4, 5, 6] },
    milestones: [
      { title: 'Buch neben das Bett legen, jeden Abend eine Seite', weeks: 2 },
      { title: '15 min an 5 von 7 Abenden', weeks: 4 },
      { title: 'Erstes Buch beenden', weeks: 4 },
    ],
  },
  {
    id: 'offline', area: 'persoenlich', type: 'habit', title: 'Handyfreie Zeit',
    why: 'Ich will meine Zeit bewusster nutzen.',
    obstacle: 'Benachrichtigungen ziehen mich immer wieder rein.',
    step: { anchor: 'ich nach Hause komme', action: 'lege ich das Handy für 1 Stunde in die Schublade', minimum: '15 min Handy weg', days: [0, 1, 2, 3, 4] },
    milestones: [
      { title: 'Benachrichtigungen auf das Nötigste reduzieren', weeks: 1 },
      { title: 'Täglich eine handyfreie Stunde', weeks: 3 },
      { title: 'Handyfreie Stunde mit etwas Gutem füllen (Sport, Lesen, Freunde)', weeks: 4 },
    ],
  },
  {
    id: 'kontakt', area: 'persoenlich', type: 'habit', title: 'Freundschaften pflegen',
    why: 'Die Menschen, die mir wichtig sind, sollen das auch merken.',
    obstacle: 'Im Alltag geht das unter.',
    step: { anchor: 'es Sonntagabend ist', action: 'schreibe oder rufe ich eine Person an, die mir wichtig ist', minimum: 'eine kurze Nachricht', days: [6] },
    milestones: [
      { title: 'Liste mit 5 wichtigen Menschen machen', weeks: 1 },
      { title: 'Jede Woche eine Person kontaktieren', weeks: 4 },
      { title: 'Ein Treffen pro Monat planen', weeks: 4 },
    ],
  },
];

/** Beispiel-Momente für den Wenn-Teil – Tippen füllt das Feld (hilft bei eigenen Zielen). */
export const ANCHOR_IDEAS = [
  'morgens den ersten Kaffee trinke',
  'nach dem Zähneputzen am Abend',
  'nach der Arbeit/Schule nach Hause komme',
  'mich mittags hinsetze',
  'das Handy in die Hand nehme',
  'abends ins Bett gehe',
];

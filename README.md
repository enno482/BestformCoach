# BestformCoach

Persönliche Coaching-App (Training, Boxen, Schlaf, Gewohnheiten, Wochen-Check-in) als PWA.
Daten bleiben lokal im Browser; Sicherung als JSON unter ⚙ „Daten“.

## Lokal starten (PC)

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Dann http://127.0.0.1:8080 öffnen. Logik-Tests: http://127.0.0.1:8080/tests.html

## Aufs Handy

Eine PWA braucht HTTPS. Einfachster Weg: Ordner als (privates oder öffentliches) GitHub-Repo pushen und
GitHub Pages aktivieren, dann die Seite in Chrome öffnen → „Zum Startbildschirm hinzufügen“.
Der Code enthält keine persönlichen Daten außer dem Trainingsplan in `js/plan.js` und den Dateien in
`docs/` und `data/` – vor einem öffentlichen Repo prüfen, was davon online soll.

## Funktionen (MVP)

- **Heute:** Einheit des Tages, offener Check-in, Lernblock, Gewohnheiten abhaken
- **Woche:** Plan Mo–So, 2 Lernblöcke ohne Überschneidung mit dem Training
- **Training:** Sätze (kg × Wdh.) loggen, letzte Werte als Vorgabe, Fortschritt pro Übung, Boxen „ausgefallen“
- **Check-in:** 3 Fragen, offene Empfehlungen umgesetzt/nicht umgesetzt, Coach-Feedback, Verlauf als Diagramm
- **Gewohnheiten:** max. 3, mit Auslöser, Mindestversion, Messgröße, Serien

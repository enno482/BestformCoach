# BestformCoach

Ziele erreichen in Etappen – für Gesundheit & Sport, Beruf & Lernen, Finanzen und Persönliches.
Grobes Ziel rein, konkreter Plan raus: Die App macht das Ziel messbar, zerlegt es in Etappen von 1–4 Wochen,
legt kleine Wenn-dann-Schritte an feste Momente deines Tages und fragt jeden Montag nach, wie es läuft.

Läuft als Web-App (PWA) im Browser und am Handy. Alle Daten bleiben auf deinem Gerät – kein Konto, kein Tracking.

**Online:** https://enno482.github.io/BestformCoach/

## Funktionen

- **Ziel-Assistent** in 5 Schritten: Bereich/Vorlage → Warum → Messen (Gewohnheit, Zielwert, Können, Projekt) → Wenn-dann-Plan mit Mindestversion → Etappen
- **14 Vorlagen** in vier Lebensbereichen, alles anpassbar; Tipp bei Vermeidungszielen („weniger …“ → „stattdessen …“)
- **Heute:** fällige Schritte abhaken, Hinweis „nicht zweimal hintereinander verpassen“
- **Woche:** alle Schritte im Überblick, Wochenquote statt starrer Streaks
- **Montags-Check-in:** Quote der Vorwoche, Bewertung, Hindernis, Etappe abschließen oder verlängern, nächster Schritt
- **Fortschritt:** Zahlenziele mit Plan-Vergleich („120 € hinter dem Plan“), Etappen werden automatisch abgehakt
- **Leitplanken:** keine Anlageberatung bei Finanzzielen, gesundes Abnehmtempo (0,5–1 kg/Woche)
- Max. 3 aktive Ziele, Pausieren ohne Strafe, JSON-Sicherung
- Trainings-Log (Kraft + Boxen) als erstes Sport-Modul

## Lokal starten (Windows, ohne Node/Python)

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Dann http://127.0.0.1:8080 öffnen. Logik-Tests: http://127.0.0.1:8080/tests.html

## Aufs Handy

Seite in Chrome öffnen → Menü → „Zum Startbildschirm hinzufügen“. Daten pro Gerät; übertragen per Export/Import unter ⚙.

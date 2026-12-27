# Psycho-Labor

Interaktive Selbstversuche und Modelle für das Wahlfach Psychologie (J2) – „Warum ich so ticke“.

**Für Schülerinnen:** https://geschichtefuerdiegegenwart.github.io/psycho-labor/

**Kursauswertung (Lehrkraft):** https://geschichtefuerdiegegenwart.github.io/psycho-labor/auswertung.html

## Datenschutz

- Die Seiten senden keine Daten. Ergebnisse werden nur im Browser des jeweiligen iPads gespeichert (localStorage).
- Für das Klassenbild zeigen die Tablets eine Stimmkarte (`assets/stimmkarte.js`). Alle halten sie hoch, die Lehrkraft zählt und tippt die Zahlen auf `auswertung.html` ein. Zwischen den Geräten wird nichts übertragen. Der frühere Vergleich per QR-Code ist seit Fassung 2.4 abgelöst.
- Keine Namen, keine Konten, keine externen Skripte oder Schriftarten.
- Block Motivation: kein Kursvergleich. Selbsttests sind freiwillig und lassen sich überspringen; persönliche Texte kommen nicht in die Lernmappe. Alles bleibt im Browser (`psycholabor:motivation:v2`; Eingaben aus `…:v1` werden übernommen) und lässt sich als Datei sichern.

## Aufbau

| Datei | Inhalt |
| --- | --- |
| `index.html` | Übersicht der Reihe: Block 1 Wahrnehmung, Klassenarbeit 1, Block 2 Motivation |
| `ds02-veraenderungsblindheit.html` | DS 2: Flacker-Test zur Veränderungsblindheit |
| `ds03-gestalten.html` | DS 3: Gestalt-Labor |
| `ds04-erwartungen.html` | DS 4: Spielkarten und Wortliste (Erwartungen) |
| `ds05-andere.html` | DS 5: Lernweg zur Konformität – Herr Fotiou, Punkte, Linien im Gruppenchat, vier Stationen, Zusammenfassung (Fassung 2, siehe `docs/ds05-fassung2.md`) |
| `motivation.html` | Einheitsseite Motivation: Landkarte, Motivationskreis, Lernspur, Zwei Sprachen, Lernkarten, »Das muss ich können«, Lernübersicht als PDF |
| `ds06-antrieb.html` … `ds11-lesen.html` | Block Motivation, Stunde 1–6 (DS 6–11): Was treibt mich an? · Wann wird ein Muss zum Wollen? · Wann lohnt sich Anstrengung? · Wie erkläre ich mir Erfolg? · Wer bin ich im Vergleich? · Wie lese ich mich selbst? – siehe `docs/motivation-einheit.md` |
| `wiederholung-wahrnehmung.html` | Wiederholung vor Klassenarbeit 1: Fragen mit Rückmeldung, Fall, Diskussion; Zusammenfassung, Probeklausur, Lernkarten, Erwartungshorizont als PDF (siehe `docs/wiederholung-wahrnehmung.md`) |
| `src/` | Quelldateien; `node tools/inline.js src/<datei>.html` erzeugt die Einzeldatei im Hauptordner |
| `tools/moodle_paket.py` | Moodle-Datei: `python3 tools/moodle_paket.py` baut `dist/Psycho-Labor_Moodle.zip` (Startseite `index.html`, alle Seiten, `assets/`, Lizenzen, Anleitung) und prüft Verweise und fremde Server |
| `src/motivation/`, `tools/bau_motivation.js` | Einheit Motivation: gemeinsamer Kern (`kern.js`, `kern.css`), Daten je Stunde (`ds06.js` …), Einheitsdaten; `node tools/bau_motivation.js` baut alle sieben Seiten |
| `PRODUCT.md`, `DESIGN.md` | Zweck, Rahmen und Gestaltungsregeln des Labors |
| `auswertung.html` | Kursauswertung für die Lehrkraft |
| `assets/lab.css`, `assets/lab.js` | gemeinsames Design und Werkzeuge |
| `assets/bausteine.js` | Verzeichnis der Bausteine (für Startseite und Auswertung) |
| `assets/szenen-ds02.js` | selbst gezeichnete Bildpaare für DS 2 |
| `assets/gegenwart/` | Bausteine aus dem Designsystem Gegenwart (Wahl, Balken, Bewegung), in Psycho-Labor-Farben |
| `assets/gegenwart/tokens.css`, `bundle.css`, `bundle.js` | Designsystem Gegenwart (Tokens, Bausteine), genutzt vom Block Motivation |
| `assets/fonts/` | Schriften des Designsystems (lokal, Lizenzen in `LIZENZ.md`) |
| `assets/stimmkarte.js` | Stimmkarten zum Hochhalten (DS 2–5, Autounfall) |
| `assets/film/` | Film zum Ablauf des Zielspiels; Bühne und Render-Skript in `tools/film/` |
| `entwurf/autounfall/` | Entwurf für den Block Gedächtnis, nicht verlinkt (`node tools/inline.js entwurf/autounfall/src/index.html`) |
| `assets/qrcode.js` | QR-Code-Erzeugung (Kazuhiko Arase, MIT-Lizenz), seit Fassung 2.4 nicht mehr genutzt |

Alle Bilder sind selbst gezeichnet (SVG), auch Herr Fotiou (zwei Zeichnungen ab DS 5, Fassung 2). Fotos aus dem Unterrichtsmaterial stehen nur in älteren Folien, nicht im Labor.

DS 5 bindet ein YouTube-Video ein, das erst nach Antippen lädt (`youtube-nocookie.com`); dann überträgt YouTube Daten. Gedacht ist die Vorführung am Beamer. Eine andere Video-ID lässt sich über `ds05-andere.html?video=…` einstellen.

## Arbeitsweise

Änderungen kommen über einen Branch und einen Pull Request. Zusammengeführt wird erst nach Freigabe durch die Lehrkraft.

Für Moodle wird das Labor als eine ZIP-Datei ausgeliefert (siehe `tools/moodle_paket.py`); in Moodle als »Datei« hochladen, entpacken, `index.html` als Hauptdatei festlegen.

## Urheber und Lizenz

- Konzept, Didaktik, Aufgaben und Texte: Mario Walter (2026).
- Umgesetzt mit KI-Unterstützung (Claude); Auswahl, Prüfung und Überarbeitung durch den Urheber.
- Programmcode: MIT-Lizenz, siehe `LICENSE`.
- Texte, Aufgaben, Daten und selbst gezeichnete Grafiken: CC BY-NC-SA 4.0, siehe `LICENSE-INHALTE.md`.
- Fremdmaterial (Bilder, Karten, Datensätze, Zitate Dritter) behält seine eigene Lizenz; Nachweise stehen am Ort der Verwendung. Siehe die Liste in `LICENSE-INHALTE.md`.
- Zitiervorschlag: Walter, Mario (2026): Psycho-Labor · Warum ich so ticke. https://github.com/GeschichtefuerdieGegenwart/psycho-labor – maschinenlesbar in `CITATION.cff`.
- Stand vor dem Fortbildungsauftrag der Schule (3. November 2026): Commit `4d715e19d939`, siehe `docs/stand-2026-11-03.md`.

Für eine kommerzielle Nutzung ist eine eigene Vereinbarung mit dem Urheber nötig.

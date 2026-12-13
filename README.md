# Turtlewatch V0.10.0-dev.18 – AP-11 (Entwicklungsstand)
Lokale technische Entwicklungsbasis. Keine medizinisch validierte Anwendung. Keine echten Gesundheitsdaten eingeben. Kein LAN-/Internetbetrieb.

## Start (Linux / Raspberry Pi OS als noch ungetestetes Ziel)
```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m turtlewatch
```
Windows: `py -m venv .venv`, `.venv\Scripts\activate`, danach dieselben pip-/Python-Befehle. Windows nicht getestet. Browser öffnen: http://127.0.0.1:8000. Beenden mit Strg+C. Befehle im Projektordner ausführen.
Datenbank: ~/.turtlewatch/turtlewatch.sqlite3; optional Pfad über TURTLEWATCH_DB setzen. Einstellungen und ausschließlich künstliche Gesundheitsdaten/Forschungsläufe. Keine Datenbank im Archiv.

## Tests
```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
python tests/check_project.py
npm test
```
Node.js nur für JS-Tests nötig; kein npm install nötig. Getestet mit Python 3.13.5, Node 22.16.0, x86_64, bereits vorhandenen Paketen. Neuinstallation nicht geprüft. `docs/Architektur.md` beschreibt API und Grenzen; `docs/Testprotokoll_AP02.txt` enthält Testergebnisse. Git-Historie und AP-01-Dokumente sind enthalten. Originale Aufgabenliste im Chat bleibt gültig.

## V0.3.1 – synthetische Gesundheitsakte
Schema V2 wird beim Start automatisch aus V1 migriert; Einstellungen bleiben erhalten. Vor Migration eine lokale Sicherung der geschlossenen Datenbank anfertigen. Die Gesundheitsakte ist als Test-API implementiert, noch nicht als Eingabemaske. Details: [docs/Gesundheitsakte.md](docs/Gesundheitsakte.md). Ausschließlich künstliche Testdaten verwenden; keine echten Gesundheitsdaten. Tests: `python -m pytest -q tests/test_core.py tests/test_health.py`, `python tests/check_project.py`, `npm test`.

## V0.4.0 – Benutzeroberfläche
Navigation zu Test-Gesundheitsakte, Test-Simulation, Einstellungen und technischer Reglerdemo. Zunächst Testakte erstellen, künstlichen Laborwert hinzufügen, dann optional getrennte Simulation aus einer Ausgangsakte erstellen. Keine echten Daten eingeben. Die API unterstützt weitere Ereignistypen, für die noch keine Eingabemasken existieren.
Tests: `python -m pytest -q`, `python tests/check_project.py`, `npm test`. Optionaler realer Browsertest: `python -m pip install playwright` und `python tests/browser_ap04.py` (Chromium installiert; lokaler Port 18764 frei). Browserprüfung in Entwicklungsumgebung durch Richtlinie blockiert. Schema V2 unverändert.

## V0.4.1 – AP-05
Schema V3 migriert V1/V2 automatisch. Vor Aktualisierung geschlossene Datenbank sichern. Medikamente: synthetische Akte/Szenario zuerst anlegen, dann Wirkstoff, Präparat, Mengen, Pläne, Ereignisse und Bestände erfassen. Initialer Katalog drei quellenbelegte Präparate, keine medizinische Freigabe. Dokumentation: docs/Medikamentenverwaltung.md. Freie künstliche Laborerfassung und Korrektur ergänzt. Tests wie V0.4.0; zusätzlich tests/test_medication.py. Browserprüfung weiterhin durch Umgebungsrichtlinie blockiert. Keine echten Gesundheitsdaten, kein LAN-/Internetbetrieb.

### AP-06 (V0.5.0)
Navigation „Tablettenoptimierung“: ausschließlich mathematische Testvarianten. API POST `/api/v1/optimizer/solve`, JSON-Schema unter `/api/v1/schema`. Keine Medikationsänderung, keine medizinisch validierten Pausen, keine echten Gesundheitsdaten. Details: `docs/Optimierer.md`. Tests: `python -m pytest -q`, `python tests/check_project.py`, `npm test`; Browser: `python tests/browser_ap06.py` (Playwright/Chromium erforderlich).

## V0.6.0 – Wirkungsdatenbank
Schema V4, neue Navigation Wirkungsdatenbank. Quellenkatalog ohne Modell- oder klinische Freigabe. Vor Migration geschlossene Datenbank sichern. Details: docs/Wirkungsdatenbank.md. Tests: `python -m pytest -q`, `python tests/check_project.py`, `npm test`; Browser: `python tests/browser_ap07.py` (hier blockiert). Keine echten Patientendaten.

### V0.7.0 – Simulator
Globalen Simulator-Schalter aktivieren, künstliche Ausgangsakte wählen und neues Szenario erstellen. Laborwerte und mathematische Medikamentensollmengen ändern, Revision speichern oder durch AUS-Schalten puffern. Alte Revisionen können als neue Revision wiederhergestellt werden. Keine echten Gesundheitsdaten, keine medizinische Prognose. Schema V5 wird automatisch migriert; vorher geschlossene Datenbank sichern. Details: docs/Simulator.md. Browsertest: `python tests/browser_ap08.py`.

### AP-09 (V0.8.0)
Im Simulator AN, Szenario auswählen, Zeitabhängiges Lernmodell öffnen. Nur dimensionslose Modellannahmen; keine Medikamenten- oder Blutwertsimulation. Nominale Zeitereignisse separat abrufbar. Details: docs/Zeitmodell.md. Browserprüfung: python tests/browser_ap09.py (Playwright/Chromium erforderlich). Tests ausschließlich mit künstlichen Daten.

### AP-10 (V0.9.0)
Prognoseforschung: synthetischer Kalibrierungsbenchmark und gesperrte klinische Prognosen. Persistente Lernläufe per API. Siehe docs/Prognoseforschung.md.

### AP-10.1 (V0.9.1)
POST `/api/v1/research/nonlinear-benchmark` akzeptiert ausschließlich synthetische dimensionslose Daten (`synthetic: true`, `train`, `holdout`, jeweils `time` und `value`). Siehe docs/Modellintegration.md. Kein medizinisches Modell, keine persönliche Prognose. Neue Abhängigkeiten NumPy/SciPy. Kein neuer Browserdialog.

### AP-10.2 (V0.9.2)
POST `/api/v1/research/physiology-fixture` mit `{"synthetic":true,"scenario":"equilibrium"}` oder `half_capacity`. Ausschließlich fest definierte künstliche Forschungsfixtures; kein vollständiges SimThyr-Modell, keine Therapieentscheidung. Siehe `docs/Physiologie_AP102.md`.

## AP-10.3 (V0.9.3)
Deterministischer SimThyr-Teilport mit BSD-Hinweisen und Original-Standardparametern; siehe docs/SimThyr_AP103.md. Keine klinische Freigabe.

### V0.9.4 – SimThyr-Forschung
Simulator einschalten, gespeichertes Test-Szenario auswählen und „SimThyr – physiologisches Forschungsmodell“ öffnen. Modellparameter, Kurven, Zeitraffer und persistente Läufe sind getrennt von tatsächlichen Labor- und Medikamentendaten. Keine klinische Prognose. Details: docs/SimThyr_AP104.md. Browserabnahme offen.

### AP-10.5: orale Aufnahme (Forschung)
Im Simulator den Bereich LT4/LT3 öffnen. Einheitsimpuls oder gespeicherte mathematische Wochenvariante berechnen. Details: docs/Pharmakokinetik_AP105.md. Keine Blutwertprognose, keine medizinische Freigabe.

## V0.9.6 – AP-10.6
Aktueller Entwicklungsstand: unskalierte THYROSIM-Forschungsrekonstruktion (19 dynamische Modellzustände und 9 Bilanzzähler) mit künstlichen Einheitsimpulsen, eigener systemischer Stoffmengenbilanz, TSH-Regelung, Visualisierung und persistenten Forschungsläufen. Im Simulator gespeichertes Test-Szenario auswählen und „THYROSIM – systemische Forschungsrekonstruktion“ öffnen. Gemeinsame Zeitachse optional abschaltbar; reine Präsentationskopplung, keine medizinische Modellmischung. Nur künstliche Daten. Keine individuellen Dosierungen/Prognosen. Kein Originalsoftwarevergleich oder klinische Freigabe. Fremde Softwarelizenz ungeklärt; keine fremden Programmtexte übernommen. Details: `docs/Systemische_PK_AP106.md` und `docs/Testprotokoll_AP106.txt`. Datenbankschema V6. Vollständige Regression: `python -m pytest -q`, `python tests/check_project.py`, `npm test`; Browser-Abnahmetest (Playwright/Chromium erforderlich): `python tests/browser_ap106.py` (in Entwicklungsumgebung blockiert). Keine Neuinstallation auf Pi/Windows geprüft.

### AP-10.7 (V0.9.7)
POST /api/v1/research/physiological-calibration mit {"synthetic":true,"task":"periodic"} oder task calibration. Nur Forschung; siehe docs/Kalibrierung_AP107.md.

### AP-10.8 (V0.9.8)
Aktueller technischer Forschungsstand: erweiterte synthetische Kalibrierung mit Mehrstart, Raster und nominalen lokalen Unsicherheitsintervallen; fester anthropometrischer Notebook-Referenzdienst; bestätigungspflichtiger chemischer Wochenplanadapter. Im Simulator künstliches Szenario auswählen, neue Forschungsbereiche öffnen. Forschungsläufe revisionsbezogen persistent, Schema V6 unverändert. Details und Grenzen: `docs/Kalibrierung_AP108.md`, `docs/Referenzvergleich_AP108.json`, `docs/Testprotokoll_AP108.txt`. Tests bei knappem Zeitlimit getrennt ausführen:
```sh
python -m pytest -q --ignore=tests/test_ap108.py
python -m pytest -q tests/test_ap108.py -k 'not noisy'
python -m pytest -q tests/test_ap108.py -k noisy
python tests/check_project.py
npm test
```
Keine echten Gesundheitsdaten, keine individuelle Dosis- oder Blutwertprognose. Keine neue Browser-, ARM- oder Neuinstallationsabnahme.

### V0.9.9
AP109-Forschungsdiagnostik: siehe docs/Validierung_AP109.md und JSON-Prüfergebnisse. Keine klinische Freigabe.

### V0.10.0-dev.2 – AP-11 Forschungszwischenstand
Nur künstliche Testdaten. Einnahmeereignisse, Konfliktprüfung, Revisionen, begrenzte Zeitvarianten und ein separat bestätigter systemischer Forschungsmodelllauf sind verfügbar. Keine klinische Freigabe. Vollständige AP-11-Abnahme steht aus; siehe docs/Einnahmeplanung_AP11.md.

### V0.10.0-dev.3 – AP-11 Forschungszwischenstand
Lokale Tages- und Wochensummen sowie grafische Tageszeitachsen. Die Planung verhindert Datumswechsel durch reine Zeitoptimierung und prüft Teilungsquellen. Keine medizinische Freigabe; ausschließlich künstliche Daten. Details und verbleibende Aufgaben siehe `docs/Einnahmeplanung_AP11.md`, Testprotokoll `docs/Testprotokoll_AP11_dev3.txt`.

### V0.10.0-dev.4 – AP-11 Forschungszwischenstand
Gemeinsame Mengen-/Zeitkandidatensuche, siebentägige Wochenansicht, automatische Konfliktprüfung und Forschungswiedergabe mit gemeinsamem relativem Zeitcursor. Keine medizinische Freigabe. Details: docs/Einnahmeplanung_AP11.md und docs/Testprotokoll_AP11_dev4.txt.

### V0.10.0-dev.5 – AP-11 Forschungszwischenstand
Die Einnahmeplanung kann zwei unterschiedliche Wirkstoffe über eine begrenzte kombinierte Mengen-/Zeitsuche bearbeiten. Suchkonfiguration, Ergebnisse und Auswahl können im globalen synthetischen Szenario versioniert gespeichert und geladen werden. Ausgewählte Varianten sind revisionsgenau mit dem vorhandenen systemischen Forschungsmodell und der Ereignisübersicht gekoppelt. Automatische Suche bei Eingabeänderungen, separate Wirkstofffelder und ein sprachstufenabhängiger Einführungstext sind vorhanden. Katalog 2 ergänzt vier LT4-Leitlinienbefunde, Schema V7 bleibt unverändert. Keine vollständige technische Abnahme und keine medizinische Freigabe. Bedienung, API und Grenzen: `docs/Einnahmeplanung_AP11.md`; tatsächliche Prüfungen: `docs/Testprotokoll_AP11_dev5.txt`.

### V0.10.0-dev.6 – AP-11 Zwischenstand
Reihenfolgeunabhängige begrenzte Kombinationssuche, automatische Wochenzeitmuster (API), Invalidierung veralteter Planungszustände. Nur künstliche Testdaten. Gesamtregression und Browserabnahme offen. Siehe `docs/Testprotokoll_AP11_dev6.txt`.

### V0.10.0-dev.7 – AP-11 Zwischenstand
Grafische Auswahl explizit vorgegebener hypothetischer Stunden (maximal acht), exklusiv zu ISO-Zeitmustern; Wiederherstellung aus gespeicherter Suche; Variantenübersicht mit Ereigniszahl, Zeitpunkten, Konflikten und Verbrauch. Keine neuen medizinischen Regeln oder Parameter. 186 Python-, 18 JS- und 4 Strukturprüfungen bestanden (siehe Testprotokoll_AP11_dev7.txt). Browserzugriff administrativ blockiert; Abnahme offen. Gemeinsamer Simulatorzustand, vollständiger Solver, absolute Synchronisierung, vollständige Sprachstufen und präparatspezifische Regeln weiterhin offen. Medizinische Freigabesperre und wissenschaftliche Altaufgaben unverändert.

### V0.10.0-dev.8 – AP-11 Zwischenstand
Präparatspezifische konservative Abstandsprüfung für drei vorhandene Produkte (AP11-research-2), zusätzliche Varianten-Kurztexte in drei Sprachstufen. 141 Python-, 19 JavaScript- und vier Strukturprüfungen in abgeschlossenen Gruppen bestanden. Physiologische Gruppe durch Werkzeug-Zeitlimit abgebrochen, AP108 nicht ausgeführt. Vollständige Regression, gemeinsame Zustandsverwaltung, globaler Solver, absolute Synchronisierung, vollständige Sprachintegration und Browserabnahme bleiben offen. Schema V7 unverändert. Keine medizinische Freigabe. Quellen und tatsächliche Testausgaben siehe Quellen_AP11_dev8.md und Testprotokoll_AP11_dev8.txt.

### V0.10.0-dev.9 – AP-11 Zwischenstand
- Ein aktiver Medikamentenzustand pro Szenariorevision (`baseline`, `optimizer`, `planning`). Speichern einer Planung entfernt den alten Einzelmengenentwurf aus der aktiven Revision; frühere DB-Zeilen bleiben unverändert. Altrevisionen mit beiden Darstellungen werden beim Einzelabruf bzw. Wiederherstellen zugunsten der Planung normalisiert; die Revisionsliste enthält weiterhin die originalen historischen Payloads. Keine Schemaänderung (V7).
- Planungsschreibvorgänge übernehmen den neuen Serverzustand in der Simulatoroberfläche nur ohne ungespeicherten lokalen Entwurf. Bei konkurrierender Änderung bleibt dessen alte Revisionsnummer bestehen; serverseitiger 409 verhindert stilles Überschreiben. Erfolgreiches Speichern/Wiederherstellen im Simulator invalidiert die Planungsansicht; PK-, Systemic- und SimThyr-Ansichten reagieren auf beide Revisionsevents.
- Zeitcursor unterstützt UTC-Anker je Teilnehmer. Planungsmodell nutzt den tatsächlichen Startzeitpunkt. Undatierte Modelle bleiben relativ synchronisiert und werden nicht als kalenderzeitlich synchronisiert ausgegeben. Kein neuer physiologischer Parameter. Vollständige Anbindung aller Modelle und Anzeige außerhalb ihrer Laufzeit bleiben offen.
- Mehrwirkstoffvarianten enthalten die vier Rankingkennzahlen (`objectives`); Rangfolge und begrenzter Kandidatensuchraum unverändert. Kein globaler Mehrzielsolver implementiert.
- Regression: 190/190 Python (alle gesammelten Tests in getrennten Gruppen), 20/20 JavaScript, 4/4 Projektstruktur. Browserstart versucht; Navigation durch ERR_BLOCKED_BY_ADMINISTRATOR blockiert. Keine Browser-, Mobil- oder ARM-Abnahme. Kein neuer medizinischer Quellenstand. Alle wissenschaftlichen Aufgaben AP-10.1–10.9 und Freigabesperren bleiben erhalten.
- Offen: bidirektionale Übernahme sämtlicher Eingabefelder, automatische Wiederherstellung in der UI, absolute Zeitanker weiterer geeigneter Modelle, globaler Solver, vollständige medizinische Regelbasis/Freigabeworkflow, Variantenvergleich und vollständige Sprachstufen. Kein finaler Tag v0.10.0.

### Entwicklungsstand V0.10.0-dev.10 (AP-11)
Revisionsabhängige grafische Wiederherstellung mit Entwurfsschutz; datierte Kopplung des nominalen Aufnahmemodells; kontextabhängige ganzzahlige Mengenoptimierung und versionierte Konfliktregeln (Wissenskatalog V3, SQLite-Schema V7). Ausschließlich synthetische Forschungsdaten. Keine klinische Freigabe. Vollständige bidirektionale Live-Synchronisierung, beliebige Zeitmuster/globaler Solver, umfassender Variantenvergleich, modulübergreifende Sprachstufen und Browserabnahme bleiben offen. Siehe docs/Testprotokoll_AP11_dev10.txt.

## V0.10.0-dev.11 – AP-11 Zwischenstand
Ausgangscommit: `90daf28` (dev.10). Schema V7 unverändert. Ausschließlich künstliche Testdaten, keine medizinische Freigabe.

- Grafischer Entwurf: gesperrte Einnahmeereignisse können weder verschoben noch einzeln entfernt werden, bevor sie ausdrücklich entsperrt wurden. Manuelle Bearbeitung übernimmt nur das betroffene automatisch erzeugte Ereignis in die expliziten Eingaben; die übrigen generierten Ereignisse bleiben für die Neuberechnung unterscheidbar. Zeitvarianten erhalten die Herkunft anhand der ursprünglichen Ereignisindizes. Die serverseitige Sperre gegen zusätzliche Optimierung eines bereits in der Zielwoche enthaltenen Wirkstoffs bleibt aktiv. Das Entsperren ist eine Bearbeitungsfunktion des synthetischen Entwurfs, keine ärztliche Freigabe.
- Grafischer Vergleich: tabellarische Gegenüberstellung von Ereignis- und Zeitanzahl, Prüfhinweisen, verfügbaren Rankingkennzahlen, nominalen Wirkstoffmengen und Sollabweichungen, Verbrauch, geöffneten und geteilten Tabletten, Reststücken und rechnerischen Fehlmengen. Aufklappbare Kalenderansichten, Zeitpläne und Prüfbelege mit den vorhandenen Quellen- und Revisionsangaben. Fehlende Angaben werden nicht zu null oder einem Unbedenklichkeitsnachweis umgedeutet. Vergleichstexte reagieren auf die gespeicherte globale Verständlichkeitsstufe; die Zahlen und Freigabehinweise bleiben unverändert. Keine vollständige Lokalisierung aller Module.
- Regression: 195/195 Python (alle gesammelten Tests in getrennten Gruppen), 26/26 JavaScript und 4/4 Projektstruktur. Die Python-Gruppen wurden auf dem dev.11-Backend ausgeführt; nach der anschließenden reinen Frontend-Erweiterung wurde der Python-UI-Asset-Test erneut bestanden, die vollständige JS-Suite und Strukturprüfung erneut ausgeführt. Zusätzliche Syntaxprüfung der vier geänderten JS-Module bestanden. Wiederholungen nicht doppelt gezählt. Testprotokoll: `docs/Testprotokoll_AP11_dev11.txt`.
- Tatsächlicher Chromium-End-to-End-Test erneut versucht und beim Seitenaufruf durch `ERR_BLOCKED_BY_ADMINISTRATOR` unterbrochen. Keine Browser-, Mobil- oder Raspberry-Pi-Abnahme. Kein Umgehen der administrativen Sperre. Keine neuen medizinischen Quellen oder Wirkungsparameter.
- Offen: vollständige bidirektionale Live-Synchronisierung der Simulator-/Planungseingaben, weitere absolute Modellzeitanker und Behandlung außerhalb der jeweiligen Modelllaufzeit, vollständige medizinische Regelabdeckung und Freigabeworkflow, erweiterte Mehrzielsuche über die bestehenden Kandidatengrenzen hinaus, vollständige Sprachstufen und Browserabnahme. Die AP-10.1–10.9-Validierungsaufgaben und medizinischen Freigabesperren bleiben unverändert bestehen. Kein finaler Tag v0.10.0.


## V0.10.0-dev.12 – AP-11 Zwischenstand
Ausgang: `158cfa3` (dev.11). Die zehn ungesicherten dev.12-Dateien aus dem früheren Arbeitsverzeichnis sind vollständig erhalten. Schema V7 unverändert. Nur künstliche Testdaten; keine medizinische Freigabe.

- Zeitcursor: undatierte Systemic-, SimThyr- und Lernmodelle verwenden ihren eigenen relativen Cursor-Kontext beim Laden, statt eine fremde absolute Modellstunde zu übernehmen. Kalibrierungs- und chemische Prüfungsansichten werden bei Revisionsänderungen invalidiert.
- Gemeinsamer Revisionsschutz: monotoner Revisionsstand je Szenario in der gemeinsamen Frontend-Funktion. Verspätete ältere Antworten und abweichende Workspace-IDs werden nicht übernommen. Saubere Editoren übernehmen neuere Revisionen auch bei Revisionssprüngen; lokale ungespeicherte Eingaben bleiben bei konkurrierenden Änderungen erhalten. Vor bekannten veralteten Speichervorgängen wird der Benutzer auf Neuladen verwiesen; serverseitiger Compare-and-swap bleibt verbindlich. Der Simulator besitzt jetzt einen ausdrücklichen Neuladen-Button zum Verwerfen des lokalen Entwurfs und Laden der gespeicherten Revision. Wiederherstellung sperrt während des Aufrufs die konkurrierenden lokalen Bedienelemente. Der Szenariovergleich enthält auch die gemeinsame Medikamentenprojektion. Keine automatische Zusammenführung konkurrierender Entwürfe. Kein Nachweis vollständiger Live-Synchronisierung aller Felder oder mehrerer Browser-Tabs.
- Gespeicherte explizite Ereignisse: Beim Fortschreiben eines eigenständigen Plans oder der Suchparameter einer gemeinsamen Planung müssen alle vorher gesperrten Ereignisse mit identischer Art, Zeitpunkt, Präparat und Halbtablettenmenge erhalten bleiben; Mehrfachvorkommen werden berücksichtigt. Entsperrung eines identischen Ereignisses ist zulässig, Änderung erst in einer folgenden Revision. Zeitzonenwechsel und Wechsel des Testbereichs mit gesperrten Ereignissen werden abgelehnt. `locked` akzeptiert ausschließlich boolesche Werte. Die Sperre gilt für Fortschreibung derselben Planung; die ausdrücklich vorgesehene Wiederherstellung historischer globaler Szenariorevisionen und der Wechsel des aktiven Medikamentenmodus bleiben eigene Vorgänge mit der bestehenden globalen Sperre. Keine medizinische Freigabe durch Entsperrung.
- Vollständige Regression in neun Python-Gruppen: 198/198 Python, 28/28 JavaScript, 4/4 Projektstruktur, zusammen 230 bestandene Einzelprüfungen. Nach abschließender reiner Frontend-Korrektur wurden die gesamte JS-Suite und der Python-UI-Asset-Test erneut bestanden; Wiederholungen nicht zusätzlich gezählt. Testprotokoll: `docs/Testprotokoll_AP11_dev12.txt`.
- Keine neue Browserausführung in diesem Schritt: Die zuletzt dokumentierte administrative Navigationssperre ist nicht nachweislich behoben. Kein Umgehen der Sperre. Browser-, Mobil- und ARM-Abnahme weiterhin offen. JS-Unit-Tests und Asset-Tests sind kein Ersatz für End-to-End-Abnahme. Keine neuen medizinischen Quellen oder Wirkungsparameter.
- Offen: vollständige bidirektionale Live-Synchronisierung, absolute Ankopplung weiterer tatsächlich datierter Forschungsmodelle, gemeinsame Optimierung über die begrenzten Kandidatenräume hinaus, vollständige medizinische Regelbasis und Freigabeworkflow, alle Verständlichkeitsstufen, End-to-End-Abnahme. Wissenschaftliche Aufgaben AP-10.1–10.9 und medizinische Freigabesperren bleiben unverändert. Kein finaler Tag v0.10.0.

## V0.10.0-dev.13 – AP-11: revisionsgebundene Test-Bewertung
Ausgangscommit `adfc442` (dev.12); SQLite-Schema V7 unverändert. Gesperrte explizite Einnahmeereignisse bleiben auch beim Wechsel in den Mengenmodus und bei Wiederherstellung geschützt. Der neue Bewertungsworkflow für separat gespeicherte Testpläne und ausgewählte Szenariovarianten dokumentiert Entscheidung, künstlichen Beleg, Datum, Begründung, Konfliktbefunde und geprüfte Revision. Historische Bewertungen bleiben erhalten; neue Plan-/Szenariorevisionen übernehmen sie nicht automatisch. Ausschließlich künstliche Daten, keine tatsächliche ärztliche Bestätigung und keine medizinische Freigabe. Bedienung und vier API-Endpunkte siehe `docs/Einnahmeplanung_AP11.md`. Vollständige automatisierte Regression: 205 Python-, 30 JavaScript- und vier Projektstrukturprüfungen bestanden. Browsernavigation weiterhin administrativ blockiert. AP-11 bleibt offen.

## V0.10.0-dev.14 – AP-11 Zwischenstand
- Automatische Wochenzeitmuster mit individuellen Stundenlisten pro Wochentag; explizite und einheitliche Muster bleiben unterstützt. Maximal acht Kombinationen, mehr werden abgewiesen. Mehrdeutige/nicht existierende lokale Zeiten werden ausgeschlossen.
- Kontextprüfungen innerhalb einer Optimierungsanfrage werden anhand Zeitpunkt, Präparat und Teilung wiederverwendet; vollständige Kandidaten werden weiterhin abschließend geprüft. Testfall: 8 statt 14 Kontextprüfungen.
- Erhaltene Testausgaben des dev.14-Arbeitslaufs: 207 Python, 31 JavaScript, 4 Strukturprüfungen bestanden; siehe docs/Testprotokoll_AP11_dev14.txt. Kein neuer Browser-, Mobil- oder ARM-Test. Keine medizinische Validierung.
- Schema V7 unverändert. Ausschließlich künstliche Daten, medizinische Freigabesperre bleibt aktiv. Kein neuer medizinischer Parameter. Offene Aufgaben aus dev.13 und AP-10.1–10.9 bleiben bestehen, insbesondere globaler Mehrzielsolver, vollständige Live-Synchronisierung und medizinische Regelabdeckung. Kein finaler Tag v0.10.0.

## V0.10.0-dev.15 – AP-11 Zeitbereichsprüfung
- Gemeinsamer Zeitcursor: Bereichsstatus für acht Modellansichten (vor Beginn, nach Ende, innerhalb, inkompatibler Zeitbezug, unabhängig, nicht verfügbar). Randwert bleibt sichtbar, aber ausdrücklich als Randwert statt synchroner Berechnung markiert. Keine Extrapolation; keine Änderung medizinischer Modelle oder Zeitkonstanten.
- Zentraler Statusdienst mit dynamischen Modellgrenzen und separaten Hinweisen an den Zeitreglern. Zwei neue JS-Tests (Bereichsstatus und DOM-Notice mit Testdouble).
- Tatsächlich neu abgeschlossen: 31 Python-Tests (core, UI, timeline), 33 JS-Tests, 4 Strukturprüfungen. Umfangreicher Planungs-Testlauf durch Ausführungszeitlimit unterbrochen; nicht gewertet. Separater Streaming-Aufruf nicht unterstützt. Vollständige Python-Regression, echte Browser-/Mobil-/ARM-Abnahme offen. Keine medizinische Validierung oder neue Quellenrecherche. Schema V7 unverändert. Freigabesperren und AP-10.1–10.9 bleiben bestehen.
- Weitere offene Punkte: vollständige Live-Synchronisierung, absolute Ankopplung weiterer tatsächlich datierter Modelle, gemeinsamer Mehrzielsolver, medizinische Regelbasis und Verifikation, Verständlichkeitsstufen, Gesamtintegration. Kein finaler Tag v0.10.0.

## V0.10.0-dev.16 – AP-11 Suchraumerweiterung
- Bestehender Mengen-DP bleibt zentral; Standard 8 Wochenmuster/3 Mengenvarianten, erweiterter Modus 128/6. Maximal zwei Wirkstoffe; 24 mögliche einheitliche Stunden. Keine hypothetische Teilung oder Pausen im Planungsdienst; keine medizinische Freigabe. Schema V7 unverändert.
- Lexikografischer kombinierter Rang mit exakter rationaler relativer Mengenabweichung; sekundärer Score weiterhin bisherige Float-Ausgabe. Untere Schranke (0 unbekannte Befunde, exakte relative Abweichung, sekundärer Score, Anzahl unterschiedlicher UTC-Zeitpunkte) erlaubt Ausschluss rangmäßig nicht besserer Kandidaten; stabile Tie-Reihenfolge. Ausgeschlossene Kandidaten nicht als konfliktfrei bewerten. Alle ausgegebenen Varianten vollständig durch bestehende Regeln geprüft. Maximal 4096 kombinierte Vollprüfungen, danach expliziter HTTP 422 statt unvollständiges Optimum. Mengen-DP-Transitionsgrenze bleibt erhalten. Keine globale Optimalitätsgarantie außerhalb der je Muster behaltenen Varianten. Keine neue medizinische Regel oder Modellparameter.
- UI-Auswahl Standard/Erweitert, erweiterte Suche nur manuell (auch Speichern kann Suche auslösen); Modus revisionsgebunden persistiert; alte Revisionen Standard. API JointSearch/MultiSearch: search_mode optional, standard/extended; Mehrfachsuche liefert pattern_count, amount_limit, combined_candidates, combined_checked, combined_pruned. searched zählt bedingte Kandidaten plus kombinierte Vollprüfungen, nicht Pruning. Keine Migration.
- Regression: 96 + 71 Python-Tests bestanden, 34 JS-Tests, 4 Strukturprüfungen. Abgebrochene Modellgruppe nicht gewertet; Browser/Mobil/ARM und medizinische Validierung nicht ausgeführt. Neue Tests: 128 Wochenmuster, unabhängiger kombinatorischer Vergleich, exhaustive Ranglistenprüfung über begrenzte Kandidaten, Revisionspersistenz und JS-Suchgrenzen. Siehe docs/Testprotokoll_AP11_dev16.txt.
- Offen: vollständige Modellregression, unabhängige Prüfung des erweiterten Mengen-DP über größere Suchräume, allgemeiner globaler Mehrzielsolver, Zeit-/Live-Synchronisierung, Wissensbasis, Verifikation, Verständlichkeitsstufen, Browser/Mobil/ARM, sämtliche offenen AP-10.1–10.9-Validierungen. Kein finaler Tag v0.10.0. Nur künstliche Daten.

## V0.10.0-dev.17 – AP-11 Priorisierte Kombinationssuche
- Bestehende Mengen-DP und Suchgrenzen (Standard 8/3, Erweitert 128/6, maximal zwei Wirkstoffe; 4096 kombinierte Vollprüfungen) beibehalten. Erweiterte Suche priorisiert additive Rangpräfixe über Heap (O(n) Heap-Speicher), bricht ganze Restbereiche nur bei streng schlechterem Präfix ab und vergleicht bei Gleichstand die tatsächliche Zeitpunktsvereinigung und ursprüngliche Kandidatenordinale. Keine uneingeschränkte globale Optimalitätsgarantie.
- Neue untere Schranke zählt ausschließlich die derzeit monotonen paarweisen unbekannten Befunde `unresolved_context`, `biotin`, `lab_context`: Basisbefunde plus gruppenweise Zuwächse, ohne Doppelzählung der Basis. Neue unbekannte Regeln werden nicht automatisch in die Schranke aufgenommen. Bei Änderung der Paarregel-Semantik muss der Solververtrag überprüft werden. Alle ausgegebenen Pläne bleiben vollständig regelgeprüft; Ausschlüsse sind keine Sicherheitsbeurteilung. Keine neue medizinische Regel oder Modellparameter.
- API liefert zusätzlich `combined_tail_pruned`; bei erfolgreichen Anfragen gilt `combined_checked + combined_pruned = combined_candidates`. Suchstatus in der Oberfläche zeigt Vollprüfungen und rangbasiert ausgeschlossene Kombinationen, auch bei Wiederherstellung; historische Resultate ohne neue Zähler bleiben lesbar. Keine Migration, Schema V7 unverändert. Kein Eingriff in Freigabesperren.
- Vergleich auf x86_64 mit künstlichen Daten (128 Muster je Wirkstoff, ein Teilstück pro Tag, Biotin-Kontext): dev.16 HTTP 422 nach 4096 Vollprüfungen (6,018 s); dev.17 HTTP 200 mit 5 Vollprüfungen und 16379 rangbasierten Ausschlüssen von 16384 Kombinationen (0,474 s), drei Varianten mit jeweils 14 ungeklärten Befunden. Einzelmessung, keine generelle Performancegarantie. Reproduktion: `PYTHONPATH=. python tests/compare_planning_search.py`; Messdaten `docs/Solververgleich_AP11_dev17.json`.
- Vollständige automatisierte Regression in sechs disjunkten Python-Gruppen: 213/213 Python, 35/35 JS, 4/4 Struktur, insgesamt 252 bestandene Einzelprüfungen, keine fehlgeschlagenen/fehlenden Tests der automatisierten Suite. Echte Browser-, Mobil- und ARM-Abnahme nicht ausgeführt. Siehe `docs/Testprotokoll_AP11_dev17.txt`. Keine neue medizinische Recherche oder Validierung.
- Offen: erweiterte gemeinsame Optimierung außerhalb des begrenzten Suchraums; vollständige Live-/Zeitsynchronisierung; vollständige medizinische Regelbasis und reale ärztliche Verifikation; drei modulübergreifende Verständlichkeitsstufen; praktische End-to-End-/Mobil-/ARM-Abnahme; alle offenen AP-10.1–10.9-Validierungen. Ausschließlich künstliche Daten. Kein finaler Tag v0.10.0.

## V0.10.0-dev.18 – Szenariokontext und bidirektionale Entwurfsvorschau
- Gemeinsame Kontextprüfung (`scenario_sync.js`): laufende Planungsoperationen und ungespeicherte Planungsentwürfe sperren Szenariowechsel, Neuanlage und historische Wiederherstellung; Modus AN/AUS ist bei ruhendem Editor weiterhin zulässig. Ein ausstehender Wechsel hält beide Editoren gegen Eingriffe gesperrt. Die Szenarioauswahl bleibt bis zur erfolgreichen Antwort beim bisherigen Szenario. Fehlgeschlagene oder abgelehnte Wechsel erzeugen kein erfolgreiches Kontextereignis. Entwürfe bleiben im selben Browserkontext erhalten; ein ausdrückliches Laden bzw. „Neuer Entwurf (lokal verwerfen)“ kann sie ersetzen, ohne die gespeicherte Revision zu löschen.
- `tw-scenario-context` und `tw-scenario-mode` melden vollzogene Kontext-/Moduswechsel. Planungs-, Zeitcursor-, Resorptions-, SimThyr-, systemische und erweiterte Kalibrierungsansichten reagieren auf diese sowie auf gespeicherte Revisionen statt allein auf angeklickte Aktionen. Modellläufe werden bei relevanten Änderungen verworfen/angehalten bzw. invalidiert; keine automatische Neuberechnung sämtlicher Modellfamilien. Lernmodell bleibt eigenständig. Der Planungs-Revisionsbezug und die ausgewählte gespeicherte Variante bleiben über AN/AUS erhalten; medizinische Modelle werden nicht umgerechnet.
- Neues gemeinsames flüchtiges Vorschau-Register `scenarioDrafts`: kopierte, nach Szenario und Basisrevision gekennzeichnete Entwurfsprojektionen beider Editoren. Gegenansicht zeigt nominale Wirkstoffvorgaben (einschließlich zweitem Wirkstoff und Teilungsangaben), Entwurfsereignis- bzw. Laborbearbeitungszahl, Sperrstatus und neuere bekannte Revision. Hypothetische Teilbarkeit/Nulltage sind gekennzeichnet. Keine automatische Übernahme, keine zusätzliche persistente Datenbasis, keine Freigabe und kein Schreibzugriff durch die Vorschau. Die eigentlichen Entwürfe gehören weiterhin ihren jeweiligen Editoren; vollständige bidirektionale Bearbeitung ist nicht abgeschlossen.
- Fehlerkorrekturen: ungespeicherte Planungsdaten dürfen nicht in anderen Testbereich umgehängt werden; ein verschwundener Testbereich/Wirkstoff wird gemeldet. Bei geladenen Einzelwirkstoffvorgaben wird die zweite Wirkstoffliste passend neu aufgebaut, beim Wechsel von Mehrfach- auf Einzelwirkstoffplanung wird die alte zweite Sollmenge entfernt. Wiederherstellung einer gespeicherten Optimiereranforderung erhält Zielwert und Bezugszeitraum unverändert; die kanonische Wochenmenge dient nur der Anzeige bis zu einer ausdrücklichen Eingabeänderung. Standalone-Speicherung ist nicht gleichbedeutend mit Speicherung einer globalen Optimierungssuche.
- Regression: 213/213 Python-Tests (sechs disjunkte Gruppen), 40/40 JavaScript-Tests (fünf zusätzliche Prüfungen gegenüber dev.17), 4/4 Strukturprüfungen = 257 bestandene Einzelprüfungen. Zwei neue DOM-Testdouble-Controllerprüfungen behandeln echte JS-Ereignishandler, keine echten Browser. Ein tatsächlicher Chromium-Aufruf wurde erneut durch `net::ERR_BLOCKED_BY_ADMINISTRATOR` bei der lokalen Navigation blockiert; nicht bestanden/abgenommen. Kein Mobil-/ARM-Praxistest. Details in `docs/Testprotokoll_AP11_dev18.txt`.
- Entscheidung: revisionsgebundene, nur lesbare Live-Vorschau statt automatischer gegenseitiger Überschreibung inkompatibler Einzel-/Mehrwirkstoffentwürfe. Der Benutzer entscheidet weiterhin ausdrücklich über Speicherung/Übernahme. Das Vorschau-Register ist ausschließlich In-Memory und übersteht keinen Browser-Neustart. Medizinische Regeln, Freigabesperren, Modellparameter, Solver, APIs und Datenbankschema V7 unverändert. Keine neuen medizinischen Quellen/Validierung. Ausschließlich künstliche Daten.
- Offen: vollständige gemeinsame editierbare Zustandsverwaltung einschließlich aller geeigneten Forschungsmodelle und persistenter Zwischensicherung ungespeicherter Entwürfe; vollständige grafische Wiederherstellung und Neuberechnung; uneingeschränkter Mehrzielsolver; vollständige medizinische Regelbasis und reale ärztliche Verifikation; drei modulübergreifende Verständlichkeitsstufen; praktische Browser-/Mobil-/ARM-Abnahme; alle offenen AP-10.1–10.9-Validierungen. AP-11 nicht abgeschlossen, kein finaler Tag v0.10.0.

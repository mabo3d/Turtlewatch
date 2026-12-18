**Aktueller Alpha-Stand:** Eine getrennte statische Fassung wird in `pages/` vorbereitet; sie ersetzt den nachfolgenden historischen Server-/RPi-Entwicklungsstand nicht vollständig. Funktionsumfang, ausstehende Beschlüsse und Abnahme siehe [Alpha_GitHub_Pages.md](Alpha_GitHub_Pages.md).

# Arbeitsstand V0.10.0-dev.55 – aktueller Nachtrag

Der aktuelle technische Ausgangspunkt ist `V0.10.0-dev.55` auf `main`. Die
Offline-PWA wird über GitHub Pages bereitgestellt; private Gerätesimulatordaten
bleiben lokal und verschlüsselt. Der aktuelle automatisierte Prüfstand umfasst
328 Python-Tests, 139 JavaScript-Tests und 2 von 3 Projektstrukturprüfungen
im aktuellen Checkout. Ein
Clean-Build der Pages-Dateien und eine ZIP-Integritätsprüfung wurden bestanden.
Der Datenbankstand ist SQLite V8. Java-Syntaxprüfung ist nicht anwendbar, weil
das Repository keinen Java-Code enthält. Der lokale Pages-Build trägt
`0.10.0-dev.55`; die Live-Bereitstellung und die praktische Geräteabnahme sind
separat zu verifizieren.

Die folgenden historischen AP-Abschnitte bleiben als Entwicklungsarchiv
erhalten und sind nicht als aktueller Versionsstand zu lesen.

## Laufzeitmodi

Der GitHub-Pages-Build ist eine Offline-PWA. Dort sind der lokale Simulator,
der private Gerätespeicher, Tageschecks/Beobachtungszone und verschlüsselter
Export/Import verfügbar. Gesundheitsakte, Medikation, Wirkungsdatenbank und
Forschungs-APIs benötigen den lokalen Python-Server. Die Statuskarten der
lokalen Module zeigen nun „verfügbar“ statt fälschlich „Offen – nicht
implementiert“.

## Aktueller Ergänzungsstand: Hashimoto-Simulator

Die lokale Simulatoransicht enthält einen synthetischen Hashimoto-Kontext mit
fiktiven Personen, auswählbaren Laborwertmustern, dem Button zur Generierung
neuer Blutwert-Szenarien, Regelkonsistenzprüfung, qualitativen Beleg-Hinweisen
und einer 📉 Vergleichsansicht. TSH/fT4/fT3 werden nur gegen interne
Testgrenzen geprüft; anti-TPO/anti-Tg werden angezeigt, aber nicht
diagnostisch bewertet. Szenarien können im verschlüsselten lokalen Tresor
gespeichert und verglichen werden. Die vollständige Funktionsbeschreibung ist
in `docs/Hashimoto_Simulator.md` dokumentiert. Keine Diagnose, Prognose,
Dosisempfehlung oder klinische Freigabe.

## Aktuelle technische Aufgaben

- [x] Offline-first Pages-Build mit relativem PWA-Pfad
- [x] Lokale Widget-Anordnung mit Begrenzung unterhalb der Navigation
- [x] Eingabesperre während „Fenster anordnen“
- [x] Modulhilfe mit Funktionen, Tipp und Datenschutzhinweis
- [x] Lokaler Simulator mit verschlüsseltem Gerätespeicher als Testprototyp
- [x] Persistente Anzeige-Sprachpräferenz Deutsch/English/Original im Backend und Offline-PWA-Modus
- [x] Zentrale UI-Übersetzung für sichtbare Texte, Labels, Hinweise, Erklärungen und dynamisch erzeugte Ansichten; Originalwerte und Quellen bleiben unverändert
- [x] Synthetischer Hashimoto-Simulator mit Regenerierung, Regelkonsistenz, qualitativen Kontextbelegen und Vergleichsansicht
- [x] Lokaler synthetischer Berichtsexport für privaten Tresor als HTML und JSON
- [x] Gesamtpaket-Ausarbeitung mit mathematischer Kandidatenrangliste und rot/grün/blau Vergleichsgraphik
- [ ] Echte End-to-End-Abnahme auf iPad/Safari mit mehreren Bildschirmgrößen
- [ ] Raspberry-Pi-Installation und Zertifikat praktisch abnehmen
- [ ] Medizinische, physiologische und individuelle Validierung
- [ ] Vollständige freie Mehrwirkstoff- und Modellkopplung
- [ ] Vollständige Berichts-, Export- und Wiederherstellungsabnahme; lokaler synthetischer HTML-/JSON-Bericht ist umgesetzt

# Historischer Arbeitsstand
AP-01: 01.01–01.07 erledigt auf Organisationsebene; 01.08 Abnahmekriterien definiert, fachliche Grenzwerte offen. AP-02 bis AP-17 unverändert offen. Keine App-Implementierung oder medizinische Validierung nachgewiesen.
Nächster Schritt: AP-02 technische Grundstruktur. Bestehende Aufgaben-IDs und Anforderungen bleiben gültig.

## Ergänzungen zur Arbeitsliste (keine Ersetzungen)
- 01.09 Anforderungs-/Testverknüpfungen fortlaufend pflegen.
- 02.10 Datenbankmigrationen, Fehlerbehandlung und Datenschutzarchitektur.
- 03.12 Kontrollierte Einheitenumrechnung und getrennte medizinische Zeitpunkte.
- 04.12 Farbunabhängige Bedienung und Originalwertanzeige.
- 06.16 Sicherheitsbedingungen automatisiert prüfen; AP-11 nutzt dieselben Regeln.
- 07.15 Modellparameter und Quellen versionieren; AP-10 Prognosen daran binden.
- 08.14 Eingangs-, Ausgangs- und gesperrte Werte unterscheiden.
- 12.17 OCR-Automatisierungsstufen; Original, Übersetzung, Erklärung getrennt.
- 17.14 Software- und Modelllizenzen prüfen.

## Anforderungszuordnung
| Referenzabschnitt | Arbeitspaket |
|---|---|
| 1–2 | 01, 17 |
| 3 | 04, 14, 12 |
| 4 | 02 |
| 5 | 12, 03 |
| 6 | 03, 13 |
| 7 | 14 |
| 8 | 05 |
| 9 | 06 |
| 10 | 08 |
| 11 | 09, 13 |
| 12 | 07 |
| 13 | 10 |
| 14 | 11 |
| 15 | 16, 02 |
| 16 | 15 |
| 17 | 02, 03 |
| 18 | 04, 05, 06, 08, 09, 10 |
| 19 | 01, 17 |
| 20–23 | 01, 17 |

## Fortschreibung V0.3.0 – AP-02
- [x] 02.01 Modulare Architektur (docs/Architektur.md)
- [x] 02.02 Projektstruktur
- [x] 02.03 FastAPI-Backend
- [x] 02.04 HTML/CSS/JS-Grundoberfläche (Browser-Abnahme offen)
- [x] 02.05 SQLite-Grundschema für Einstellungen
- [x] 02.06 API-Grundvertrag; fachliche Verträge folgen in jeweiligen AP
- [x] 02.07 Zentraler Grundzustand und persistente Einstellungen; fachliche Zustände folgen
- [x] 02.08 Automatisierte Testumgebung
- [ ] 02.09 Raspberry-Pi-Kompatibilität: Konzept vorhanden, Hardwaretest offen
- [x] 02.10 Migration, Fehlerbehandlung und Datenschutz-Grundarchitektur; produktiver Datenschutz bleibt AP-16
AP-01 unverändert abgeschlossen auf Organisationsebene. AP-03–17 nicht abgeschlossen. AP-04.03/04.04 teilweise implementiert (Auswahl und Persistenz, noch keine fachlichen Inhalte). Nächster Entwicklungsblock AP-03; ARM-Test bleibt offene Voraussetzung. 01.09 fortlaufend.

## Fortschreibung V0.3.1 – AP-03
- [x] 03.01 Medizinisches Grundschema V2 und typisierte Ereignisse.
- [x] 03.02 Synthetisches Profil (Testkennung, optional Alter, Größe, Gewicht).
- [x] 03.03 Laborwerte mit Originaleinheit und dezimaler Zeichenfolge.
- [x] 03.04 Befundbezogene Referenzgrenzen.
- [x] 03.05 Getrennte Ziel-, Wohlfühl-, Warn- und kritische Bereiche als Daten, ohne medizinische Bewertung.
- [x] 03.06 Diagnosen; 03.07 Symptome/Befinden; 03.08 Maßnahmen und Medikationsereignisse als Grundmodell.
- [x] 03.09 Chronologische API, append-only Korrekturhistorie.
- [x] 03.10 Herkunft, Fundstelle und synthetischer Prüfstatus.
- [x] 03.11 Getrennte API-Namensräume und Szenario-Snapshots, keine Rückschreibung.
- [x] 03.12 Begrenzte dimensionsgleiche Umrechnung und getrennte Zeitpunkte.
Alle Haken beziehen sich auf die synthetische API-Grundimplementierung. Keine produktive Gesundheitsakte, keine klinische Validierung. GUI der Gesundheitsakte folgt AP-04; Dokumentenprüfung AP-12; Löschung/Verschlüsselung AP-16; ARM-Test AP-02.09 bleibt offen. AP-05–17 nicht abgeschlossen. 01.09 fortlaufend.

## Fortschreibung V0.4.0 – AP-04
- [x] 04.01 Responsives Grundlayout implementiert; visuelle Abnahme offen.
- [x] 04.02 Navigation und Modulübersicht.
- [x] 04.03 Drei Sprachstufen für vorhandene Erläuterungen; fachliche Inhalte später.
- [x] 04.04 Persistente Einstellungen (bestehende API).
- [x] 04.05 Wiederverwendbare Dropdown-Funktion.
- [x] 04.06 Regler und numerische Eingabe als technische Demo.
- [x] 04.07 Grenzen und Schrittweiten; reine JS-Tests bestanden.
- [x] 04.08 Sperre und Rücksetzen implementiert; Browserprüfung offen.
- [x] 04.09 Native einklappbare Details.
- [x] 04.10 Synchronisierung der Demo-Anzeigen implementiert.
- [ ] 04.11 Mobile Browserabnahme: Chromium durch Umgebungsrichtlinie blockiert.
- [x] 04.12 Originalwert und textbasierte Statusanzeigen implementiert; Barrierefreiheitsprüfung offen.
- [x] 04.13 Synthetische Gesundheitsakte: Auswahl, Erstellung, Beispiel-Laborwert, Chronologie, Herkunft, Prüfstatus, getrennte Szenarioansicht implementiert; End-to-End-Abnahme offen.
- [ ] 04.14 Vollständige freie Eingabe/Korrekturmasken aller Ereignistypen und Browserabnahme; bislang nur feste künstliche Beispieldaten per GUI, bestehende API bleibt verfügbar.
AP-04: 12 von 14 Punkten auf Implementierungsebene; keine vollständige Browserabnahme. AP-02.09, Datenschutz, medizinische Validierung und alle nachfolgenden AP bleiben offen. Keine echten Gesundheitsdaten.

## Fortschreibung V0.4.1 – AP-05
- [x] 05.01 Wirkstoffdatenbank (T4/T3, deklarierte chemische Form).
- [x] 05.02 Präparatedatenbank, initial drei konkrete Produkte, erweiterbar per kontrollierter Migration.
- [x] 05.03 Geprüfte Startstärken 50/100 µg Levothyroxin-Natrium und 20 µg Liothyroninhydrochlorid; kein Vollkatalog.
- [x] 05.04 Herstellerbeleg für Halbierung dieser drei Produkte; Viertel nicht bestätigt, keine klinische Freigabe.
- [x] 05.05–05.07 Wirkstoff/Stärke-Dropdowns, Mehrfachkombination und mehrere Wirkstoffe implementiert; Browserabnahme offen.
- [x] 05.08–05.09 Wiederkehrende lokale Kalenderpläne mit Uhrzeiten, Tagen, Intervall und Phase; Einzelereignisse separat.
- [x] 05.10 Verordnet/geplant/tatsächlich/ausgelassen/simuliert getrennt; API-Tests bestanden.
- [x] 05.11 Nominale Bestandsbuchungen und Reichweitenprojektion, keine physische Reststückverwaltung.
- [x] 05.12 Herstellerquellen, Versionsstand und Prüfstatus hinterlegt; keine klinische Freigabe.
- [x] 05.13 Migration V2→V3, Regressionstests; Browserabnahme weiterhin blockiert.
- [ ] 05.14 End-to-End-Abnahme, vollständiger Produktkatalog, präparatspezifische Regel-/Quellenpflege, genaue Lager-/Reststücklogik und Integration allgemeiner Altmedikationsereignisse; siehe AP-06/07/17.
AP-04.14 teilweise nachgearbeitet: freie synthetische Laborerfassung und Korrektur implementiert, weitere Ereignistypen und Browserabnahme offen. AP-04.11, AP-02.09, Datenschutz und medizinische Validierung weiterhin offen. AP-06 als nächster fachlicher Entwicklungsblock. Haken bedeuten technische Umsetzung im beschriebenen begrenzten Umfang, nicht klinische Abnahme.

## Fortschreibung V0.5.0 – AP-06
- [x] 06.01–06.05 SVG-Teilungswahl, bestätigte/hypothetische Teilung, nominelle Teilmengen und Tag/Woche (Bezugswechsel interpretiert die Eingabe neu).
- [x] 06.06–06.07 Begrenzte exakte ganzzahlige Suche, mehrere Stärken desselben Wirkstoffs.
- [ ] 06.08 Medizinisch geeignete Pausen: keine Regeln vorhanden; Nulltage nur mathematisch, alle Ausgaben ohne klinische Freigabe.
- [x] 06.09 Absolute/relative Sollabweichung; bei Soll null relative Abweichung undefiniert.
- [x] 06.10 Tagesgenaue nominelle Reststückbilanz (lose Teile zuerst), keine Haltbarkeits-/Chargenprüfung.
- [ ] 06.11 Pharmakokinetische Schwankungen: kein validiertes Modell.
- [x] 06.12 Gewichtbare nachrangige Kriterien (6).
- [x] 06.13–06.14 Bis zu drei Varianten, unlösbare Vorgaben und explizite Suchgrenze.
- [x] 06.15 API-Neuberechnung bei Änderungen implementiert, echte Browserabnahme offen.
- [ ] 06.16 Simulatorintegration: JSON-Tagesplan verfügbar, Zeitereignisse und Persistenz folgen AP-08/09.
- [x] 06.17–06.18 Mathematische Vergleichs- und Regressionstests ausgeführt.
- [ ] 06.19 Browser/Mobilabnahme blockiert.
- [x] 06.20 Dokumentation und Archiv.
AP-04/AP-05 verbleibende Punkte nicht geschlossen. Keine echte Patientenakte, keine Therapieübernahme.

## V0.6.0 – AP-07
- [x] 07.01 Versioniertes Quellen-/Evidenzschema, schreibgeschützte API, Migration V4.
- [x] 07.02–07.03 LT4/LT3: begrenzter recherchierter Startkatalog (10 Quellen, 22 Aussagen).
- [ ] 07.04 Freisetzung vollständig; Aufnahme teilweise erfasst.
- [ ] 07.05 Bioverfügbarkeit/Tmax teilweise; Cmax und präparatspezifische Bedingungen offen.
- [x] 07.06 Halbwertszeiten als kontextabhängige Literaturdaten; vollständige Abbauparameter offen.
- [ ] 07.07 Totzeiten und Zeitkonstanten; Kontrollintervalle sind keine Modellparameter.
- [ ] 07.08 Umwandlung/Rückkopplung qualitativ begonnen; quantitative Modelle offen.
- [ ] 07.09–07.11 Wechselwirkungen, Nahrung und Organfunktion: Startkatalog, nicht vollständig.
- [x] 07.12 Messinterferenz separat kategorisiert (Biotin, methodenabhängig).
- [x] 07.13 Population, Bedingungen, Einheit, Unsicherheit und Quellenrevision vorhanden.
- [ ] 07.14 Unabhängige fachliche Prüfung, Modellfreigabe und medizinische Freigabe offen.
AP-06 geprüft: Bezugssystemwechsel, Bestandspersistenz und Pausenregeln bleiben offen; keine Änderung des Solvers. AP-04/05, ARM und Datenschutz weiterhin offen.

## V0.7.0 – AP-08
- [x] 08.01–08.02 Globaler Schalter für Sandbox und transaktionaler, unveränderlicher Ausgangssnapshot.
- [x] 08.03 Fiktive Werte vorhandener Laborereignisse, Originalanzeige und Sperren.
- [x] 08.04–08.06 Ein Wirkstoff je mathematischem Optimierungsauftrag, mehrere Stärken und Bestände, Solver angebunden. Weitere Einflussgrößen nur qualitativ; gleichzeitige Mehrwirkstoffszenarien offen.
- [x] 08.07 Automatische mathematische Neuberechnung und kanonische Wochenmenge in Sandbox.
- [x] 08.08 Prüfung widersprüchlicher IDs, Einheiten, Sperren, Revisionen und Solvervorgaben; medizinische Randbedingungen offen.
- [ ] 08.09 Endzustand medizinisch nicht berechenbar; keine freigegebenen Parameter.
- [x] 08.10–08.13 Szenarien separat gespeichert, Revisionen wiederherstellbar, Vergleich gespeicherter Daten, Pufferung beim AUS und Schutz des Ausgangssnapshots auf API-Ebene. Browserabnahme offen.
- [ ] Export, vollständige Szenariodaten (alle Ereignistypen), globaler Schreibschutz unabhängiger Module, AP-09-Zeitereignisse, medizinische Modellkopplung, echte Browserabnahme.
AP-06.16 Solver-Anbindung teilweise umgesetzt; zeitlich datierte Ereignisse offen. AP-06.04/05 Bezugssystemwechsel nur in Sandbox korrigiert. AP-07 keine zusätzliche Fachfreigabe.

## V0.8.0 – AP-09
- [x] 09.01 Dimensionslose zentrale Lern-Engine, exakte exponentielle Zustandsübergänge.
- [x] 09.02 Nominale Zeitereignisse aus gespeicherter Solverrevision abrufbar; keine physiologische Kopplung.
- [x] 09.03–09.04 Mathematische Totzeit, Halbwertszeit und Anreicherung/Abbau.
- [ ] 09.05 Medizinisches Wirkstoffgleichgewicht: keine freigegebenen Parameter.
- [ ] 09.06 Klinische Wirkung: offen; zweiter verzögerter Lernzustand ist keine klinische Wirkung.
- [x] 09.07–09.11 Wiedergabe, Zeit-/Geschwindigkeitssteuerung, Rückwärtsbetrachtung und synchronisierte Lernanzeigen implementiert; Browserabnahme offen.
- [x] 09.12 Cursorlogik separat getestet; unabhängige numerische Vergleichsrechnung bestanden.
- [ ] Modellannahmen und Lernläufe dauerhaft speichern, medizinische Mehrkompartimentmodelle, individuelles Wirkungsnetz und Prognosen.
- [ ] AP-08 globale Schreibsperre, Mehrwirkstoffszenarien, vollständiger Snapshot und Export weiterhin offen.

## V0.9.0 – AP-10
- [x] Kandidatenrecherche und vorläufige Lizenzprüfung dokumentiert.
- [x] Dimensionsloser Kalibrierungsbenchmark mit Rangprüfung, Holdout und Fehlermaß.
- [x] AP-09 Lernläufe und Annahmen persistent, Migration V6.
- [x] Szenario-/Medikationskontext lesbar, ohne physiologische Kopplung.
- [ ] Vollständige Modellgleichungen, Parameter und Softwarelizenz verifizieren.
- [ ] Physiologische Modellierung, individuelle Kalibrierung, Prognoseintervalle und unabhängige klinische Validierung.
- [ ] Browserabnahme und Persistenzoberfläche.

## V0.9.1 – AP-10.1
- [x] Erneute Quellen-/Lizenzrecherche; SimThyr als Alternative identifiziert.
- [x] Nichtlinearer dimensionsloser Benchmark, lokale Sensitivität, SVD-Rang, approximative Unsicherheit, chronologischer Holdout; unabhängige numerische Tests.
- [ ] Originalcode 2026, vollständige Gleichungen, Parameter, Anfangszustände, Referenztrajektorien und Nutzungsrechte nicht verifiziert.
- [ ] Physiologische Integration, LT4/LT3-Kopplung, individuelle Kalibrierung, klinische Validierung und Browserabnahme bleiben offen.

## V0.9.2 – AP-10.2 (teilweise)
- Originalarchive lokalisiert, Download und konkrete Lizenzprüfung offen.
- SPINA-GT/GD-Bilanzen als eigenständige physiologische Teilstruktur mit ODE-Solver umgesetzt, künstliche feste Gleichgewichts- und Kapazitätsfixtures, unabhängige numerische Prüfung.
- Vollständiger Regelkreis, LT4/LT3, publizierte Trajektorien, Originalinitialisierung, klinische Validierung und GUI bleiben offen. Alle bisherigen offenen Aufgaben bleiben bestehen.

## AP-10.3
Teilweise: Quelltexte und Lizenz eingesehen, deterministischer Regelkreis portiert, zwei synthetische Szenarien und unabhängige Rekurrenztests. Offen: vollständiges Originalarchiv, Pascal-Referenzlauf, Gleichgewichtsprädiktor, Medikationskopplung, Kalibrierung, GUI/Zeitraffer, klinische Validierung.

## AP-10.4 – V0.9.4 (teilweise)
- [x] Originalkubik übertragen und unabhängige stationäre Bilanz geprüft.
- [x] Konsistente Initialisierung, optionales zirkadianes TRH, zwei feste GT-Kapazitäten, 90-Tage-Test.
- [x] Forschungs-API, revisionsbezogene persistente Läufe und Quellenkontext.
- [x] Browserdialog, Kurven, textuelles Wirkungsnetz, Zeitraffer (Implementierung; Browserabnahme offen).
- [x] LT4/LT3-Literatur nachrecherchiert; keine nicht belegte Kopplung.
- [ ] Pascal-Originalvergleich, Original-Preview-Äquivalenz, individuelle Kalibrierung, klinische Validierung, Medikamentenkopplung, global synchroner Player, Browserabnahme, Export.

### AP-10.5 / V0.9.5
- Aufnahmegleichungen und Repository-Parameter recherchiert; isolierte LT4/LT3-Bilanz analytisch implementiert und unabhängig per ODE geprüft.
- Nominale Optimierervarianten aus unveränderlichen Szenariorevisionen lesend angebunden; Zeitpunkte sind technische Tagesgrenzen. Hypothetische Teilungen werden abgelehnt.
- Browserbereich mit separatem Zeitplayer implementiert; Browserabnahme offen.
- Vollständige systemische Verteilung, Elimination, Rückkopplung, Originalreferenztrajektorien und klinische Validierung offen. Kein physiologischer Hybrid aus SimThyr und p-THYROSIM.

### AP-10.6 / V0.9.6 (teilweise)
- [x] Originales 19-Zustands-Modell und personalisierte Varianten anhand der Quelldateien und Publikationen analysiert; Quellenrevisionen dokumentiert.
- [x] Eigenständige unskalierte physiologische Forschungsrekonstruktion mit 19 dynamischen Zuständen und 9 Bilanzzählern, systemischer Verteilung, Bindungsfunktionen, Dejodierung, Elimination und TSH-Rückkopplung implementiert.
- [x] Orale AP-10.5-Struktur innerhalb des Gesamtkörpermodells ohne doppelte Einspeisung berechnet; molare und modellierte aktive Hormonmassenbilanz, exakte künstliche Ereigniszeiten, analytischer Aufnahmevergleich.
- [x] Unabhängige Nettoableitungen und numerische Vergleichsrechnungen, 14-Tage-Test, API-Schutz und Persistenztests.
- [x] Forschungs-API und unveränderliche Modellläufe mit Konfiguration, Quellenkennung, Ereignissen und Szenariorevisionskontext; Schema V6 unverändert.
- [x] Browserimplementierung mit synchronisierten Kurven und abschaltbarem gemeinsamen Präsentationscursor über vier Ansichten (JavaScript-Logik getestet, reale Abnahme offen).
- [ ] THYROSIM-Softwarelizenz, p-THYROSIM-2022/2026-Port/Originaltrajektorien, anthropometrische Skalierungsbilanz und Originalsoftwarevergleich vollständig klären.
- [ ] Individuelle physiologische Kalibrierung/Restfunktion, tatsächliche präparatspezifische Einnahmen, Salz-/Base-Umrechnung, Optimierer-Systemkopplung, Unsicherheiten und klinische Validierung.
- [ ] Browser-/Mobil-/Raspberry-Pi-Abnahme, vollständige Daten-/Szenarien-/Berichtsexporte, Löschbarkeit und Datenschutz. AP-01 bis AP-10.5 offene Anforderungen bleiben erhalten.

## AP-10.7 – V0.9.7 (Teilstand)
Periodische Initialisierung und künstliche physiologische Zweiparameter-Kalibrierung implementiert und getestet. Externe Referenzvalidierung, anthropometrische Skalierung, Unsicherheitsmodell, GUI/Persistenz und Wirkstoffäquivalenz offen. Siehe Kalibrierung_AP107.md.

## AP-10.8 – V0.9.8 (technischer Teilstand, keine klinische Freigabe)
- [x] Zwei Originalnotebooks abgerufen, relevante Gleichungen, Skalierung, Ausgabe, gespeicherte Referenzwerte untersucht.
- [x] Separater anthropometrischer Referenzdienst für zwei feste Profile und 15 RTF-Werte; Koordinatenbilanz dokumentiert, alle 30 Referenzfälle ausgeführt (21 Rundungstreffer, 9 TSH-Abweichungen).
- [x] Verrauschte synthetische physiologische Kalibrierung mit Mehrstart, Raster, SVD, lokalen nominalen Intervallen, Holdout und unabhängigem Solververgleich.
- [x] Chemischer Wochenplanadapter für drei Katalogprodukte, nur künstliche Testdaten und ausdrückliche Bestätigung; keine präparatspezifische PK oder individuelle Prognose.
- [x] Browserimplementierung und persistente revisionsbezogene Forschungsläufe; API-Persistenz, JS-Logik und Regression bestanden.
- [ ] Vollständige Originalsoftware-/Lizenzklärung, unabhängige externe klinische Validierung, Ursachen der 9 Referenzabweichungen, tatsächliche Browserabnahme, freie anthropometrische Modellkalibrierung und globaler Identifizierbarkeitsnachweis, statistische Intervallabdeckung, Datenschutz und Zielhardware offen.
- [x] Dokumentation, numerische Referenzergebnisse und Testprotokoll im Archiv. Schema V6 unverändert. Frühere offene Anforderungen bleiben bestehen; siehe Kalibrierung_AP108.md und Referenzvergleich_AP108.json.

### AP-10.9 / V0.9.9
Interne Solverparameter konfigurierbar; neun TSH-Abweichungen mit strengerer LSODA-Toleranz untersucht, keine Erklärung durch diese Toleranzen. Sechs 120-Tage-Rechnungen und acht künstliche Abdeckungsexperimente dokumentiert. 158 pytest, 4 Projektstruktur-, 12 JS-Tests bestanden. Originalausführung, Lizenz, strukturelle Identifizierbarkeit, klinische Validierung, Browser und Pi offen.

## AP-11 Zwischenstand V0.10.0-dev.2
Teilimplementierung; keine vollständige Abnahme. Siehe [Einnahmeplanung_AP11](Einnahmeplanung_AP11.md) und Testprotokoll_AP11.txt. Alle bisherigen offenen Validierungsaufgaben bleiben erhalten.

## AP-11 Zwischenstand V0.10.0-dev.3
AP-11.01 geprüft; .03, .04, .05, .06, .07, .09 und .13 um Teilfunktionen/Sicherheitskorrekturen ergänzt. .02, .08, .10, .11, .12 weiterhin nicht vollständig; .14 Testnachweise siehe Testprotokoll_AP11_dev3.txt; .15 und .16 Zwischenstand dokumentiert/archiviert, keine finale Abnahme. Schema V7 unverändert; kein AP-12-Start. Alle offenen AP-10-Validierungsaufgaben bleiben bestehen.

## AP-11 Zwischenstand V0.10.0-dev.4
AP-11.05–07: gemeinsame Kandidatensuche umgesetzt; AP-11.09: Wochenraster und Zeitbearbeitung ergänzt; AP-11.10: Modellwiedergabe mit relativem gemeinsamem Cursor teilintegriert. AP-11 bleibt unvollständig; insbesondere vollständige Wissensdatenbank, globale Mehrzieloptimierung, vollständiger gemeinsamer Szenariozustand, drei Sprachstufen, persistente Optimierungsparameter/Varianten, weitere Sicherheitsprüfungen und Browser-/ARM-Abnahme offen. Keine neuen medizinischen Parameter. AP-10.1–10.9 unverändert offen.

## AP-11 Zwischenstand V0.10.0-dev.5
| Teilpaket | Tatsächlicher Teilstand | Weiter offen |
|---|---|---|
| AP-11.01 | Ausgang dev.4, Git-Historie geprüft | laufende Konsolidierung |
| AP-11.02 | vier ETA-2025-Fakten, Katalog 2 | vollständige präparatspezifische Quellen- und Regelnachweise |
| AP-11.03 | gemeinsame künstliche LT4-/LT3-Planung | sämtliche Einnahmezustände, Wiederholungs- und Tagesablaufmuster |
| AP-11.04 | bestehende Konfliktregeln in Mehrwirkstoffsuche genutzt | vollständige Interaktionsregeln, Unsicherheiten und Warntexte |
| AP-11.05 | vorhandener Optimierer, separate Wirkstoff-/Stärken-/Teilbarkeitswahl | vollständige UI-Integration und Teilstück-/Vorratsvalidierung |
| AP-11.06 | begrenzte Mehrwirkstoff-Kandidatensuche, automatische Neuberechnung | vollständiger globaler Mehrzielsolver, freie Zeitmuster |
| AP-11.07 | mehrere Varianten, gespeicherte Auswahl | medizinische Bewertung und vollständiger Variantenvergleich |
| AP-11.08 | revisionsbezogener kombinierter Forschungsmodelllauf | wissenschaftliche Individualisierung und Interaktionsmodelle |
| AP-11.09 | zweite Wirkstoffauswahl, Wochenansicht | Browser-/Mobilabnahme, vollständige Grafiken und Bedienung |
| AP-11.10 | globales Planungsfeld, relative Cursor-/lokale Kalenderdarstellung | einheitlicher Entwurf aller Simulatoren, absolute Synchronisation |
| AP-11.11 | Freigabesperre, explizite Bestätigung und Medikationssperre | vollständiger ärztlicher Freigabeworkflow |
| AP-11.12 | Suchparameter, Resultat, Auswahl und Wiederherstellung in sim_revision | vollständige persistente Zustandsintegration und Export |
| AP-11.13 | zusätzliche API-, Revisions-, Bereichs- und Bilanzprüfungen | vollständige Sicherheitsprüfung |
| AP-11.14 | tatsächliche automatisierte Tests, siehe Testprotokoll_AP11_dev5.txt | Browser/Mobil/ARM und wissenschaftliche Abnahme |
| AP-11.15 | Änderungs-, API-, Quellen- und Testdokumentation | finale Konsolidierung |
| AP-11.16 | Zwischenversion dev.5 vorgesehen, keine finale V0.10.0 | vollständige technische Abnahme |

AP-10.1 bis AP-10.9: sämtliche offenen wissenschaftlichen Validierungsaufgaben bleiben erhalten. Kein Start AP-12. Nur künstliche Testdaten, klinische und individuelle Prognosefreigabe gesperrt.

Finaler dev.5-Prüfstand: 183 Python-, 16 JavaScript- und 4 Projektstrukturprüfungen bestanden (203 automatische Prüfungen, keine Doppelzählung der gezielten Teilprüfungen). Browser weiterhin durch Administrator blockiert; keine finale AP-11-Abnahme. Vollständiges Zwischenarchiv und Git-Tag v0.10.0-dev.5 werden mit diesem Stand erzeugt.

## AP-11 Zwischenstand V0.10.0-dev.6
Reihenfolgeunabhängiges Kreuzprodukt begrenzter Einzelwirkstoff-Kandidaten, optionale automatische Wochenmuster aus expliziten Stunden (API), Ausschluss mehrdeutiger/nicht existierender lokaler Zeiten und Invalidierung aktueller Planung bei Änderung des alten Mengenentwurfs. Historie bleibt erhalten. Keine vollständige gemeinsame Zustandsverwaltung, kein globaler Solver, keine neue medizinische Regel oder Freigabe. Vollregression durch Werkzeug-Zeitlimit abgebrochen; gezielte Prüfungen siehe Testprotokoll. Browserabnahme nicht erneut ausgeführt.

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

### AP-11 / dev.10
Ausgang: 3383179. Aktiver revisionsbezogener Zustand bleibt maßgeblich; automatische Übernahme nur ohne konkurrierenden lokalen Entwurf. Erneute Optimierung trennt automatisch erzeugte Ereignisse von Basiseingaben. Aufnahmemodell übernimmt ausschließlich ausgewählte, gespeicherte und erneut konfliktgeprüfte synthetische Ereignisse mit tatsächlichem UTC-Anker. Undatierte Modelle bleiben relativ. Mengenoptimierung berücksichtigt ereignislokale zeit-/präparatabhängige Ausschlüsse und ungeklärte Konflikte bereits im ganzzahligen Solver; begrenzte Kandidatenräume (bis zwei Wirkstoffe, acht Zeitmuster, begrenzte Übergänge und Ergebnisvarianten) bleiben. Keine globale Optimalitätsgarantie für beliebige Pläne. Wissensregeln werden mit Quellen- und Faktenrevision aus der Datenbank geladen; fehlende Regeln sind kein Sicherheitsnachweis. Schema V7 unverändert. Medizinische Freigabesperre und alle bisherigen wissenschaftlichen Validierungsaufgaben unverändert. Regression: 195/195 Python, 23/23 JS, 4/4 Strukturprüfungen. Ein anfänglicher gruppenübergreifender Werkzeugaufruf endete beim Zeitlimit; die betreffende Gruppe wurde vollständig erfolgreich wiederholt. Browser: ERR_BLOCKED_BY_ADMINISTRATOR; Mobil-/ARM-Abnahme nicht ausgeführt. Vollständige bidirektionale Live-Synchronisierung aller Felder, absolute Kopplung weiterer geeigneter Modelle, unbeschränkte Mehrzieloptimierung, vollständiger Variantenvergleich, alle Sprachstufen und vollständiger Freigabeworkflow bleiben offen. Siehe Quellen_AP11_dev10.md und Testprotokoll_AP11_dev10.txt.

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

## V0.10.0-dev.13 – AP-11 Zwischenstand
- AP-11.11: Technischer Bewertungsworkflow für gespeicherte künstliche Einzelpläne und ausgewählte gemeinsame Varianten implementiert und API-/Unit-getestet. Dokumentation einer fiktiven ärztlichen Bestätigung ist ausdrücklich keine echte Bestätigung. Reale ärztliche Identitäts-/Belegprüfung, Authentisierung, medizinische Freigabe und klinische Validierung fehlen; weiterhin ausschließlich synthetische Daten.
- AP-11.12/13: Bewertungen sind an unveränderliche Revisionen gebunden; historische Bewertung bleibt erhalten, bei normalem Speichern, Variantenwechsel und Wiederherstellen wird sie nicht auf die neue Revision übertragen. Vermeidung von Sperrumgehung über Moduswechsel und Restore. Keine neue Tabelle/Migration.
- AP-11.09/14: Bewertungsformular und Historie mit drei Darstellungsstufen; vollständige Regression 239 bestandene Einzelprüfungen. Interaktive Browserabnahme weiterhin blockiert. Mobil-/ARM-Abnahme nicht ausgeführt.
- Unverändert offen: gemeinsame Optimierung über bestehende Suchgrenzen hinaus, vollständige bidirektionale Live-Synchronisierung aller Felder, absolute Zeitankopplung weiterer tatsächlich datierter Forschungsmodelle, vollständige medizinische Regelabdeckung, vollständige modulübergreifende Verständlichkeitsstufen, reale ärztliche Verifikation/Freigabe, End-to-End-Abnahme. AP-10.1–10.9 wissenschaftliche Validierungsaufgaben und Freigabesperren bleiben bestehen. Keine neue medizinische Quellenrecherche in diesem Schritt. Kein finaler Tag v0.10.0.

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

## V0.10.0-dev.19 – Lokale Entwurfszwischensicherung
- Gemeinsamer Dienst `draft_backup.js` speichert ausschließlich künstliche Entwürfe der Simulator- und Planungseditoren im originbezogenen Browser-localStorage, getrennt nach Szenario, Editor und Basisrevision. Das ist keine zusätzliche fachliche Datenbank und keine gespeicherte Serverrevision. Wiederherstellung setzt ausdrücklich gewähltes Szenario, unveränderten Editor und passende aktuelle Basisrevision voraus. Vorhandene ältere oder fremd geänderte Sicherungen werden nicht automatisch überschrieben; ausdrückliches Verwerfen möglich. Vergleich des zuletzt gelesenen/geschriebenen Datensatzes schützt sequenzielle konkurrierende Änderungen, ist aber keine atomare tabübergreifende Transaktion. Speicherfehler werden separat angezeigt. Ausschließlich künstliche Daten; unverschlüsselte lokale Speicherung nicht für reale Gesundheitsdaten freigegeben.
- Simulator: Laborbearbeitungen, Optimiererparameter, Sperren und Anzeigezeitraum werden wiederhergestellt, Eingabefelder und mathematische Optimierung neu aufgebaut. AN/AUS puffert ungespeicherte Eingaben statt einer automatischen Serverrevision. Beide Editoren sperren Kontextwechsel bei ungespeicherten Änderungen bis zur ausdrücklichen Speicherung oder zum Verwerfen. Gespeicherte Revisionen und Originaldaten unverändert.
- Planung: beide Wirkstoffvorgaben, Präparate/Teilstücke, Zielwerte, Bezugszeiträume, Zeitmuster einschließlich individueller Wochentage, Ereignisse mit Herkunft der generierten Ereignisse, Sperren und Testbereich werden nach ausdrücklicher Wiederherstellung grafisch aufgebaut. Konfliktprüfung wird erneuert; gespeicherte Varianten, Modellkurven und medizinische Bewertungen werden nicht aus dem lokalen Entwurf übernommen. Keine automatische neue Mehrzielsuche oder physiologische Modellberechnung bei Wiederherstellung. Zwischenzustände beim Laden einer Serverrevision werden nicht als neue Entwürfe gesichert. Nur globaler Szenariokontext unterstützt, keine vollständige Zwischensicherung separater Forschungs- oder Standalone-Editoren. Browserprofil-/Originwechsel, gelöschter Speicher oder Revisionwechsel können die Wiederherstellung verhindern; kein Export oder Rebase lokaler Entwürfe.
- Regression: 213/213 Python, 45/45 JavaScript, 4/4 Struktur = 262 bestandene Einzelprüfungen. Fünf neue JS-Tests (Speicherlogik, Fehlerfälle, konkurrierende Sicherungen, zwei Controllerprüfungen mit DOM-/Speichertestdoubles). Chromium-Navigation erneut administrativ blockiert (ERR_BLOCKED_BY_ADMINISTRATOR), keine echte Browser-Neustart-/Mobil-/ARM-Abnahme. Siehe Testprotokoll_AP11_dev19.txt. Keine medizinischen Änderungen, keine neue Quellenrecherche oder Validierung; Schema V7 unverändert. AP-11 und alle früheren wissenschaftlichen Validierungsaufgaben bleiben offen; kein finaler Tag v0.10.0.

## V0.10.0-dev.20 – Revisionsgebundene Modellabhängigkeiten
- `model_dependencies.js` zentralisiert die Verarbeitung gültiger gespeicherter Szenarioänderungen, expliziter Aktualisierungen sowie Kontext-/Moduswechsel. Exakte Szenario- und Revisionsbindung, Ausschluss doppelter/veralteter Ereignisse und Antworten, isolierte Fehlerbehandlung. Eine serielle Latest-only-Warteschlange fasst ausstehende Anforderungen zusammen; laufende Serverberechnungen werden nicht abgebrochen. Keine externe Tab-Überwachung oder automatische Übernahme einer unbekannten Serverrevision.
- Nominale Resorption und nominale Einnahmeereignisse: zuschaltbare Aktualisierung der gespeicherten Testvariante. Kontext-/Moduswechsel deaktiviert die Automatik. Ungespeicherte Eingaben bleiben getrennt. Eigenständige Impuls- und Lernmodelle sind keine biologischen Folgerechnungen eines geänderten Einnahmeplans.
- Neue nichtpersistente API `POST /api/v1/planning/workspaces/{wid}/{rev}/model-preview`: gemeinsamer Berechnungsweg mit gespeichertem Modelllauf, Rückgabe `stored: false` und `result`. Aktuelle Revision vor und nach Berechnung erforderlich; veraltete Revision 409. Bestehende Regeln für künstliche Daten, explizite chemische Bestätigung, Konflikte, Wirkstoffidentität und Stoffmengenbilanz bleiben verbindlich. Keine Speicherung eines Forschungslaufs oder Medikationsereignisses. Vorschau und expliziter gespeicherter Lauf liefern im Test exakt gleiche Resultate. Automatik der Vorschau ist optional und setzt eine ausgewählte gespeicherte Variante und ausdrückliche Bestätigung voraus; bei Änderungen der Revision, des Kontexts oder der Planung muss erneut bestätigt werden. Keine automatische medizinische Freigabe.
- SimThyr, systemische und erweiterte Kalibrierungsansichten verwenden gemeinsame Revisionsprüfungen. Unabhängige künstliche Referenzfälle bleiben manuell auszuführen und werden nicht als dosisabhängige persönliche Prognosen dargestellt. Gemeinsamer Zeitcursor reagiert auf validierte Kontextwechsel. Kein neuer medizinischer Parameter, keine neue Quelle und keine klinische Validierung; ausschließlich künstliche Daten, Schema V7 unverändert.
- Abnahme: 216/216 Python (acht disjunkte Gruppen), 52/52 JavaScript (sieben neue Prüfungen, darunter drei Controllerprüfungen mit DOM-Testdoubles), 4/4 Struktur = 272/272 bestandene automatisierte Einzelprüfungen. Drei neue Python-API-Tests prüfen Gleichheit ohne Persistenz, unbekannte Konflikte und Revisionswechsel während der Berechnung. Chromium-Aufruf scheiterte bei Navigation an `net::ERR_BLOCKED_BY_ADMINISTRATOR`; keine Browser-/Mobil-/ARM-Abnahme. Details: `docs/Testprotokoll_AP11_dev20.txt`.
- Offen: vollständige bidirektionale Bearbeitung, gemeinsame Neuberechnung sämtlicher geeigneter Modelle, tabübergreifende Transaktionssicherheit, vollständiger Mehrzielsolver, vollständige medizinische Regelbasis und ärztliche Verifikation, drei modulübergreifende Verständlichkeitsstufen, praktische Geräteabnahme und sämtliche wissenschaftlichen Validierungsaufgaben AP-10.1–10.9. AP-11 bleibt offen; kein finaler Tag v0.10.0.

## V0.10.0-dev.21 – Versionierte Wechselwirkungsregeln
- Katalog `AP11-research-4`: 14 zusätzliche präparatspezifische Screening-Fakten, 3 neue unveränderliche Hersteller-Quellenrevisionen (Revisionshinweis 2026-09), 25 aktive Regeln statt 11, 48 aktuelle Fakten und 51 historische Faktenrevisionen. Quelle/Fakt/Revision/Fundstelle/Gültigkeit bleiben verknüpft. Quellenrecherche über indexierte HTML-Abschnitte, vollständiger direkter Volltextabruf nicht gelungen; unabhängige medizinische Prüfung ausstehend. Details und URLs: `docs/Quellen_AP11_dev21.md`.
- Neue gerichtete Zeitprüfungen für fünf Ionenaustauscher/Kalium-/Phosphatbinder und Sucralfat; sieben zusätzliche Kontext-Ereignisarten einschließlich Cumarinderivate. Untere Grenze des Herstellerfensters (4 h bzw. 2 h) als Forschungs-Screening, obere Quellenangabe bleibt dokumentiert. Keine Aussage über Sicherheit ab Prüfgrenze oder bei umgekehrter Reihenfolge. Quellenbezogene ungeklärte Befunde bleiben erhalten. Qualitative Hinweise für PPI (nur henning50/100), Biotin (laboranalytisch) und Cumarinderivate (pharmakodynamischer Prüfhinweis) ohne Zeitgrenze oder Wirkungsfaktor. Kein automatischer Wegfall durch Zeitoptimierung.
- API: `GET /api/v1/knowledge/planning-rules` liefert `rule_version=AP11-research-4` mit 25 Regel-/Quellenobjekten, `GET /api/v1/knowledge/release` liefert `catalog_version=4`. `POST /api/v1/planning/simulations/{sid}/evaluate`, Zeit-/Mengen-/Mehrzielsuche und gespeicherte Planungsworkflows verwenden dieselbe Regelbasis; Konflikte enthalten optional `interaction_type`, Quellen-/Faktrevision und Bedingungen. Kontext-only-Befunde haben keine Mindestabstandsfelder. Unveränderte Endpunkte und Schema V7; idempotente append-only-Katalogerweiterung bei Start/Migration. Alte Plan-/Quellenrevisionen unverändert, medizinische Bewertung/Modellkopplung prüft den aktuellen Katalog erneut. Alle Freigabesperren aktiv.
- Planung: neue Kontextarten im Dropdown, Konflikt- und Quellenanzeige im Variantenvergleich mit drei sprachlich differenzierten Typ-/Statusbezeichnungen, konkreter Katalogversion und Bedingungen. Wissensansicht zeigt Quellen-/Faktrevision. Historische Ergebnisdaten werden nicht als neue Bewertung umgedeutet. Global vollständige drei Sprachstufen weiterhin offen.
- Regression: 247/247 Python (sieben disjunkte Gruppen), 54/54 JavaScript, 4/4 Struktur = 305 bestandene automatisierte Einzelprüfungen. 31 neue Python- und 2 neue JS-Prüfungen. Zwei anfängliche Testfehler wegen alter statischer Kataloganzahl korrigiert: Referenzmengenvergleich statt bloßer Zählung ergänzt, Modellberechnungen unverändert; Wiederholung bestanden. Grenz-, DST-, Solververgleichs-, Revisions-/Migrations-, Freigabesperren- und Darstellungstests. Chromium-Navigation erneut `ERR_BLOCKED_BY_ADMINISTRATOR`, keine Browser-/Mobil-/ARM-Abnahme. Siehe `docs/Testprotokoll_AP11_dev21.txt`.
- Offen: vollständige Wissensbasis, vollständige Fachinformationen/Leitlinien-/Studienprüfung, assay-/dosis-/zeitabhängiges Labormodell, medizinisch verifizierte Präparat- und Patientenregeln; reale ärztliche Verifikation; gemeinsame Bearbeitung und Neuberechnung weiterer geeigneter Modelle, uneingeschränkter Mehrzielsolver, alle Verständlichkeitsstufen, Geräteabnahme und sämtliche wissenschaftlichen Validierungsaufgaben AP-10.1–10.9. Ausschließlich künstliche Daten. Keine medizinische Validierung, kein finaler Tag v0.10.0. AP-11 bleibt offen.

## V0.10.0-dev.22 – Klinische Interaktionshinweise und Bewertungsbelege
- Katalog AP11-research-5: 31 aktive Regeln, 54 aktuelle Fakten, 57 Faktenrevisionen, 19 Quellenrevisionen. Sieben Kontextarten, sechs neue präparatspezifische qualitative Fakten für drei Präparate; keine neuen Zahlenwerte oder Modellparameter. Eigene Quellenrevisionen mit nicht separat verifiziertem Dokumentstand. Ungeklärte Befunde bleiben zeitunabhängige Screening-Hinweise, keine Aussage zur tatsächlichen Wirkungsdauer.
- Neue Bewertungsrevisionen dokumentieren vorherige und erneute Regelprüfung mit Katalogständen, Befundzahlen, ursprünglichen Befunden, Ereigniszuordnungen und möglicher nominaler Mengenänderung. Oberfläche zeigt Prüfbelege beider Prüfstände; historische Einträge ohne diese Angaben bleiben unverändert. Unverifizierte künstliche Testdokumentation, keine klinische Freigabe. AP-11.02/04/07/11/12/13/15 erweitert, nicht vollständig abgenommen.
- Offen: vollständige Wissensbasis, vollständige Fachinformations-/Leitlinien-/Studienprüfung, zeitabhängige medizinische Modellparameter, reale ärztliche Verifikation, uneingeschränkter gemeinsamer Mehrzielsolver, vollständige gemeinsame Bearbeitung und Neuberechnung aller geeigneten Modelle, modulübergreifende Verständlichkeitsstufen, Browser-/Mobil-/ARM-Abnahme und alle offenen wissenschaftlichen Validierungsaufgaben AP-10.1–10.9. Nächster Fokus: Bewertungs-Vorprüfung und besserer globaler Sprach-/Befundworkflow. Ausschließlich künstliche Daten. AP-11 bleibt offen; kein finaler Tag v0.10.0.

- Finale automatisierte Regression dev.22: 270/270 Python, 57/57 JS, 4/4 Struktur = 331 bestandene Einzelprüfungen; 23 neue Python- und 3 neue JS-Prüfungen. Keine fehlgeschlagenen/fehlenden Tests der automatisierten Suite. Echte Browser-, Mobil- und ARM-Abnahme sowie klinische Validierung offen. Protokoll: `docs/Testprotokoll_AP11_dev22.txt`.

## V0.10.0-dev.23 – Revisionsgebundene Bewertungsvorprüfung
- Neue nichtpersistente Endpunkte `POST /api/v1/planning/simulations/{sid}/plans/{pid}/review-preview` und `POST /api/v1/planning/workspaces/{wid}/review-preview`. Eingabe: `synthetic: true`, `expected_revision` (nichtnegative ganze Zahl). Nur aktuelle gespeicherte Testpläne bzw. ausgewählte Szenariovarianten; veraltete Revision 409, fehlende Auswahl 422, unbekannter Plan 404. Kein Datenbankeintrag, keine neue Planrevision.
- Gemeinsame Sperrlogik für Vorschau und Speicherung: fehlendes Medikament, verbindliche/quellenbezogene/ungeklärte Befunde aus früherer und aktueller Regelprüfung, veränderte nominale Wirkstoffsummen. Rückgabe mit `blockers`, `saved_rule_version`, `current_rule_version`, `saved_events`, `current_events`, `required_documentation`, `subject_revision`, `variant`, `simulated_confirmation_allowed`, `stored:false`, `clinical_ready:false`, `forecast_ready:false`, `physician_verified:false`, `approval:not_evaluable`. Nicht blockierende Befunde (z. B. Vorratspräferenz) werden in der Vorschau nicht einzeln aufgelistet; die bestehende vollständige Konfliktanzeige bleibt erhalten. Eine positive Vorschau ist keine Freigabe und keine Berechtigung für späteres Speichern. Beim Speichern wird dieselbe Sperrlogik in einer neuen Transaktion erneut angewandt.
- Bedienoberfläche: Schaltfläche für Vorprüfung, Erläuterungen in den drei Verständlichkeitsstufen, frühere/aktuelle Befunde mit Ereignis- und Quellenbezug, Dokumentationsanforderungen (TEST-Quellenbeleg, Datum, Begründung). Ergebnisse werden nur zur passenden Planrevision angezeigt; bei Planänderung verworfen. Die Vorschau prüft die Dokumentationsfelder nicht individuell, sondern nennt die Anforderungen; die serverseitige Validierung erfolgt beim Speichern. Globale Sprachabdeckung bleibt unvollständig. Keine echte ärztliche Verifikation oder persönliche Prognose. Schema V7, Regelkatalog AP11-research-5 und medizinische Parameter unverändert.
- Regression: 276/276 Python (sieben disjunkte Testgruppen), 58/58 JS, 4/4 Struktur = 338 bestandene Einzelprüfungen. Sechs neue Python- und ein neuer JS-Test. Ein anfänglicher Testaufbau unterschätzte die vorhandene generische Schutzregel für ungeklärte Substanzen; der Test zur erneuten Sperrprüfung nutzt deshalb eine künstlich geänderte Screening-Antwort. Keine medizinische Regel oder Erwartung an die Sicherheit abgeschwächt. Ein früher Versuch der ungeteilten Suite wurde durch Werkzeugzeitlimit unterbrochen; nicht zusätzlich gewertet. Echte Browser-, Mobil- und ARM-Abnahme nicht ausgeführt; bekannte administrative Chromium-Sperre aus dev.21. Protokoll: `docs/Testprotokoll_AP11_dev23.txt`.
- Offen: vollständige Wissensbasis und unabhängige Quellenprüfung, reale ärztliche Verifikation, weitere global einheitliche Sprach-/Befunddarstellung, gemeinsame Bearbeitung und Neuberechnung sämtlicher geeigneter Modelle, uneingeschränkter Mehrzielsolver, Geräteabnahme und alle wissenschaftlichen Validierungsaufgaben AP-10.1–10.9. Nur künstliche Daten. AP-11 bleibt offen; kein finaler Tag v0.10.0.

## V0.10.0-dev.24 – Zentrale Verständlichkeits- und Befunddarstellung
- Zentraler clientseitiger Sprachkatalog `turtlewatch/static/language.js` mit 17 statischen Erläuterungsbereichen und zwei dynamischen Wissensbeschreibungen, jeweils drei Verständlichkeitsstufen. Ein global wirksamer Sprachwechsel erfolgt erst nach bestätigtem Einstellungsstand; die noch ungespeicherte Wahl ist nur eine lokale Einstellungsvorschau. Vorhandene Settings-API, Revisionsschutz und SQLite-Schema V7 unverändert.
- Gesundheitsakte, Medikamentenverwaltung, Tablettenoptimierung, Simulator, Wissensdatenbank, Prognoseforschung und Einnahmeplanung nutzen die gemeinsamen Erläuterungen. Auch die Forschungsmodellbereiche erhalten differenzierte Texte. Modulstatus unterscheidet Testimplementierung, offene Funktionen und nicht validierte Prognose. Originale Quellenangaben, Zahlen und Einheiten bleiben erhalten; fehlende Quellenrevision wird ausdrücklich angezeigt.
- Konfliktklassifikation und Interaktionstypen zentralisiert; zusätzliche lesbare Befundansicht zur direkten/automatischen Planprüfung mit Originalbefunden, Ereignisbezug, Prüfgrenzen, Quellen- und Faktrevisionen. Vorhandene Alternativtexte und Bewertungsansichten werden beim Sprachwechsel aktualisiert, ohne Planrevision, erneute Berechnung oder Überschreiben des Entwurfs. Veraltete Prüfantworten nach Kontextwechsel werden verworfen. Neutrale Kalenderpunkte statt grüner unmarkierter Punkte; `!` für zugeordnete Befunde und textliche Unterscheidung zwischen fehlender Prüfung und ohne markierten Befund. Keine Freigabe aus fehlenden Konflikten abgeleitet.
- Vollständige automatisierte Regression: 277/277 Python, 65/65 JavaScript, 4/4 Struktur = 346/346 bestandene Einzelprüfungen. Neu: ein Python- und sieben JavaScript-Tests. Der erste neue Controller-Test kollidierte im selben Testprozess mit dem bereits registrierten Zeitcursor; getrennte Testdatei, Produktionsschutz unverändert, vollständige JS-Wiederholung bestanden. Eine zusammengefasste Python-Ausführung wurde nach zwei vollständig abgeschlossenen Gruppen unterbrochen; verbleibende Gruppen einzeln bestanden, keine Doppelzählung. Protokoll: `docs/Testprotokoll_AP11_dev24.txt`.
- Keine neue medizinische Quellenrecherche, keine geänderten Regel-/Modellparameter, Katalog AP11-research-5 unverändert. Nur künstliche Daten. Echte Browser-, Mobil- und ARM-Abnahme nicht ausgeführt; bekannte administrative Browser-Sperre bleibt offen. Sprachabdeckung einzelner Detailfelder, API-Fehlermeldungen, Originalbefunde und fachlicher Detailerklärungen noch unvollständig; keine medizinische oder individuelle Validierung. Reale ärztliche Verifikation, vollständige Wissensbasis, vollständige bidirektionale Bearbeitung, Modellneuberechnung, uneingeschränkter Mehrzielsolver und wissenschaftliche Validierungsaufgaben AP-10.1–10.9 bleiben offen. AP-11 nicht abgeschlossen, kein finaler Tag v0.10.0.

## V0.10.0-dev.25 – Kontrollierte bidirektionale Wirkstoffübernahme
- Gemeinsame, clientseitige Übernahmeprüfung in `turtlewatch/static/scenario_sync.js`: eindeutige Szenario-ID und identische aktuell bekannte Basisrevision, künstliche Einzelwirkstoffvorgabe, unveränderter empfangender Editor ohne lokale Sicherung, keine laufende Bearbeitung/kein Kontextwechsel und keine Medikamentensperre. Prüfung wird beim tatsächlichen Klick erneut ausgeführt. Fremder Testbereich, fehlende Wirkstoffänderung, mehrere Quellwirkstoffe, unbestätigte Teilbarkeit, hypothetische Teilungen/Nulltage, ungültige Bestände oder Optimierungsparameter und nicht zum Katalog passende Präparate werden abgewiesen. Die serverseitige Prüfung bleibt maßgeblich; die clientseitige Prüfung ist keine medizinische Freigabe.
- Beide Editoren zeigen die möglichen Feldänderungen vor dem ausdrücklich ausgelösten Kopieren: Wirkstoff, exakter nominaler Sollwert und Zeitraum, Präparate/Teile und Testbestände, Vorratsbedingungen, Teilgrenze, Gewichte und Rechenannahmen. Ungeänderte Vorgaben werden nicht erneut übernommen. Quelle und ihre Sicherung bleiben unverändert. Kein Schreibzugriff auf eine Serverrevision durch die Übernahme; der empfangende Entwurf wird lokal über den bestehenden Dienst zwischengesichert. Beim späteren expliziten Speichern gilt weiterhin der serverseitige Revisionsschutz.
- Simulator → Planung: passende Wirkstoffposition (auch die zweite) aktualisieren; keine Verdrängung eines Wirkstoffs aus einer bestehenden Mehrwirkstoffplanung. Weitere Wirkstoffe, Zeitmuster und explizite Ereignisse bleiben erhalten; gesperrte generierte Ereignisse verhindern die Übernahme. Vorherige abgeleitete Varianten und Modell-/Bewertungsanzeigen werden invalidiert, die vorhandene Konfliktprüfung sowie gegebenenfalls die konfigurierte automatische Suche werden ausgelöst. Erweiterte Suche weiterhin manuell. Planung → Simulator: nur kompatible Einzelvorgabe; eine bereits gespeicherte gemeinsame Planung darf dadurch nicht durch den Mengenmodus ersetzt werden. Nominale Menge/Bezugszeitraum, Teile und Optimierungsparameter bleiben exakt erhalten; technische Wochenmengengrenze beachtet. Mathematische Neuberechnung über vorhandenen Optimierer, keine automatische physiologische Prognose. Laborwerte, Zeitmuster und Ereignisse werden nicht zwischen Editoren kopiert.
- Vollständige automatisierte Regression: 277/277 Python (sieben disjunkte Gruppen), 73/73 JavaScript und 4/4 Struktur = 354 bestandene Einzelprüfungen. Neu: sechs Tests der gemeinsamen Übernahmeprüfung bzw. des Feldvergleichs und zwei Controller-Tests mit DOM-/Speichertestdoubles. Gezielte Tests: Quellunveränderlichkeit, exakter Dezimalwert und Bezugszeitraum, Katalog/Teilbarkeit/Bestände, lokaler Sicherungsschutz, ältere Revision, Erhalt eines zweiten Wirkstoffs und eines gesperrten expliziten Ereignisses, keine Servermutation durch die Kopie. Bestehender UI-Asset-Test um die neuen Steuerelemente ergänzt. Kein fehlgeschlagener Test der finalen Regression. Streaming-Ausführung eines Testbefehls technisch nicht unterstützt; über nichtstreamende Aufrufe erfolgreich ausgeführt. Protokoll: `docs/Testprotokoll_AP11_dev25.txt`.
- Entscheidungen/Grenzen: bewusst eine explizite, verlustvermeidende Kopie in einen sauberen Empfänger statt automatischer gegenseitiger Überschreibung oder ungesicherter Zusammenführung zweier Änderungen. Mehrwirkstoffquellen, gemeinsame gespeicherte Planung im Simulator-Mengenmodus sowie inkompatible Entwürfe bleiben geschützt. Keine feldweise Dreiwege-Zusammenführung, kein Rebase auf eine neuere Revision, keine gemeinsame Transaktion für beide lokalen Entwürfe; nach der Speicherung des einen Editors kann der andere ältere Entwurf einen Revisionskonflikt melden. Keine neue tabübergreifende Serverüberwachung, kein vollständiger sprachabhängiger Katalog der neuen Detailmeldungen. Unverschlüsselte lokale Sicherung nur für künstliche Testdaten. Medizinische Regeln, Modellparameter, APIs, SQLite V7 und Katalog AP11-research-5 unverändert. Keine neue medizinische Quellenrecherche, keine individuelle/klinische Validierung. Browser-, Mobil- und ARM-Abnahme nicht ausgeführt (bekannte administrative Chromium-Sperre). Sämtliche offenen wissenschaftlichen Aufgaben AP-10.1–10.9, vollständige Regelbasis und reale ärztliche Verifikation, weitere gemeinsame Modellneuberechnung und uneingeschränkter Mehrzielsolver bleiben offen. AP-11 nicht abgeschlossen, kein finaler Tag v0.10.0.

## V0.10.0-dev.26 – Revisionsübergreifender Entwurfsabgleich
- Simulator: Dreiwege-Vergleich von historischer Basisrevision, lokaler Sicherung und aktueller Serverrevision. Laboränderungen je Ereignis-ID, Medikamentenvorgabe einschließlich Sperre als atomare Gruppe. Widerspruchsfreie lokale Änderungen werden zusammengeführt; konkurrierende Änderungen werden mit Basis/Lokal/Gespeichert angezeigt. Jede Konfliktauflösung erfordert eine ausdrückliche Auswahl; lokale Auswahl bei unzulässiger Sperränderung oder inkompatibler Planungsform ausgeschlossen. Vor der Übernahme erneuter Abruf und Vergleich der drei Stände. Exakte Dezimalstrings, Originaldaten und vorhandene Mehrwirkstoffplanung bleiben geschützt.
- Beide Editoren verwenden den lokalen Sicherungsdienst für den ausdrücklichen Rebase: nur die unveränderte zuvor geprüfte Sicherung wird auf die neuere Basisrevision geschrieben, keine Serverrevision und keine automatische medizinische Bewertung. Fehlende/abweichende Historie, neuere bekannte Revisionen, geänderte lokale Sicherung oder nicht vollständig gesicherte Eingaben verhindern Übernahme. Gemeinsame Übergangssperre schützt Editor-Kontext; echte tabübergreifende atomare Transaktion weiterhin offen. Neue Revisionen werden auch bei einem Konflikt an bestehende Modellabhängigkeitssteuerung gemeldet; keine ungespeicherten Entwürfe als bestätigte Modellgrundlage.
- Planung: revisionsübergreifende Wiederherstellung nur bei identischem gespeichertem Optimierer, identischer gemeinsamer Planung (einschließlich Ergebnis und Auswahl) und unveränderter, nicht gesetzter Medikamentensperre. Beide Wirkstoffvorgaben, Zeitmuster, explizite Ereignisse und Indizes abgeleiteter Vorschauereignisse bleiben erhalten. Änderungen an der Planungsbasis werden als Konflikt gemeldet, ohne lokale Sicherung zu ersetzen. Vollständige feldbezogene Zusammenführung konkurrierender Mehrwirkstoffplanungen und stabile Ereignisidentitäten bleiben offen. Frühere medizinische Bewertungen werden nicht übernommen; bestehende Konfliktprüfung wird ausgelöst.
- Regression: 278/278 Python (sieben disjunkte Gruppen), 83/83 JavaScript, 4/4 Struktur = 365 bestandene Einzelprüfungen. Neu: 1 Python-API-Test, 8 gemeinsame Merge-/Speicher-/Historientests und 2 echte Controller-Tests mit DOM-/Speichertestdoubles. Gezielte Tests: disjunkte Laboränderungen und exakte Dezimalstrings, Auswahl bei widersprüchlichen Feldern, historische/aktuelle Sperren, Planungsmodus, veraltete Konfliktauswahl, konkurrierende lokale Sicherung, fehlende Historie, Wiederherstellung beider Wirkstoffe und gesperrter Ereignisse, unveränderte Serverrevision, bestehender serverseitiger CAS-/Sperrschutz. Testzwischenfehler: asynchrone Konfliktprüfung lief nach Testende; anschließend war die erwartete Prüfung durch eine neuere Revision korrekt invalidiert. Test wartet nun auf tatsächlich ausgelöste Prüfung vor neuer Revision. Final alle Tests bestanden. Protokoll `docs/Testprotokoll_AP11_dev26.txt`.
- Unverändert: SQLite V7, API-Verträge, medizinischer Regelkatalog AP11-research-5, Modellgleichungen und alle medizinischen Freigabesperren. Ausschließlich künstliche Daten. Browser-/Mobil-/ARM-Abnahme nicht erneut ausgeführt; bekannte administrative Sperre aus dev.21. Keine medizinische Quellenrecherche oder individuelle/klinische Validierung. Vollständige Planungskonfliktzusammenführung, medizinische Wissensbasis, ärztliche Verifikation, weitere gemeinsame Modellneuberechnung, vollständige Sprachabdeckung, uneingeschränkter Mehrzielsolver und offene wissenschaftliche Validierungsaufgaben AP-10.1–10.9 bleiben offen. AP-11 nicht abgeschlossen, kein finaler Tag v0.10.0.

## V0.10.0-dev.27 – Ereignisidentitäten und Dreiwege-Abgleich der Planung
- Neue explizite Einnahme- und Kontextereignisse erhalten eine vom Zeitpunkt unabhängige zufällige 128-Bit-ID (`evt-…`, Web Crypto `getRandomValues`, auch auf lokalem HTTP). Manuell bearbeitete generierte Ereignisse erhalten beim Übergang zum expliziten Ereignis eine ID; rein generierte Varianten bleiben ohne persistente ID. IDs werden bei manuellen Änderungen, Variantenprojektion und Speicherung erhalten. Historische anonyme Ereignisse bleiben lesbar und werden nicht rückwirkend umgeschrieben oder geraten.
- Optionales JSON-Feld `event_id` (1–80 Zeichen, ASCII-Buchstaben/Ziffern/Unterstrich/Bindestrich), eindeutige nichtleere IDs pro Plan; bestehende API-Aufrufe ohne ID bleiben zulässig. Der serverseitige Sperrschutz verlangt bei identifizierten gesperrten Ereignissen dieselbe ID und denselben Inhalt; für alte anonyme Ereignisse bleibt die Inhalts-/Multiplizitätsprüfung erhalten. Entsperrung separat speichern, dann Änderung. SQLite V7 unverändert. Alte Varianten ohne ID weiterhin für Modellkopplung und Bewertungsprüfung lesbar.
- Planungsabgleich: bei unselektierter gespeicherter Suche, unverändertem Testbereich, Zeitzone, sonstigen Suchbasisdaten und nicht gesetzter Medikamentensperre können vollständig identifizierte explizite Ereignisse und unabhängige Wirkstoffvorgaben nach ID zusammengeführt werden. Wirkstoffvorgaben (einschließlich Teilung, Beständen, Gewichten) und einzelne Ereignisse (einschließlich Menge, Präparat, Zeitpunkt, Sperre) jeweils atomar. Aktives Wochenzeitmuster einschließlich Montag, Suchmodus und Kandidaten ebenfalls atomar; inaktive lokale Bedieneingaben bleiben erhalten. Konflikte mit Basis/Lokal/Gespeichert und expliziter Auswahl; gesperrte lokale Übernahme nicht angeboten. Bei unterschiedlicher Zeitzone, inkompatiblen Planungsmodi, ausgewählten Varianten, generierten Vorschauereignissen oder anonymen Ereignissen in konkurrierenden Planungen keine spekulative Zusammenführung. Der unveränderte-Plan-Rebase aus dev.26 bleibt erhalten.
- Gemeinsame Konfliktanzeige in beiden Editoren; vor Anwendung erneuter Abruf und Vergleich aller drei Stände, lokale Sicherung nur bei exakt geprüftem Inhalt auf neue Basisrevision setzen. Keine Servermutation, keine Zusammenführung von abgeleiteten Ergebnissen oder medizinischen Bewertungen. Bestehende Modellinvalidierung, erneute Konfliktprüfung und gegebenenfalls konfigurierte Standardsuche; erweiterte Suche weiterhin manuell. Semantische Doppelereignisse mit verschiedenen IDs werden nicht still entfernt; bestehendes Screening meldet den Konflikt. Server-CAS und Sicherheitsregeln bleiben maßgeblich.
- Regression: 282/282 Python, 89/89 JavaScript, 4/4 Struktur = 375 bestandene Einzelprüfungen; 4 neue Python- und 6 neue JS-Prüfungen. DOM-/Speichertestdoubles, keine echte Browserabnahme. Protokoll `docs/Testprotokoll_AP11_dev27.txt`. Modellgleichungen, medizinischer Regelkatalog AP11-research-5 und Freigabesperren unverändert. Keine medizinische Quellenrecherche oder individuelle/klinische Validierung. Ausschließlich künstliche Daten; lokale Sicherung unverschlüsselt, nicht transaktionssicher über Browser-Tabs. Browser-/Mobil-/ARM-Abnahme nicht erneut ausgeführt. AP-11 bleibt offen, kein finaler Tag v0.10.0.

## V0.10.0-dev.28 – Historische Ereignisgruppen und tabübergreifender Sicherungsschutz
- Historische Ereignisse ohne ID bleiben als unveränderliche geordnete Gruppe erhalten, wenn sie in Basis, lokalem Entwurf und aktuellem Serverstand exakt gleich sind. Neue identifizierte Ereignisse können unabhängig davon gemergt werden. Anonyme Änderungen, Löschungen, Doppelungsänderungen oder ID-Zuweisungen bleiben blockiert. Vorhandene Doppelungen werden nicht still dedupliziert. Bestehende semantische Konfliktprüfung bleibt maßgeblich; keine zusätzliche Servermutation.
- Browser-Speicherereignisse werden nach Speicherbereich, aktivem Szenario und Editor gefiltert. Bei fremder Änderung lokale Eingaben erhalten, sichtbare Konfliktentscheidungen invalidieren und Sicherungsstatus sowie Übernahmeoptionen neu anzeigen. Ein ausdrückliches Neuladen kann nur den vor Beginn des Serverabrufs erfassten unveränderten lokalen Rohdatensatz verwerfen. Ein zwischenzeitlich entstandener oder geänderter Datensatz bleibt erhalten. Best-Effort-Vergleich, keine atomare Cross-Tab-Transaktion; serverseitiger CAS/Sperrschutz unverändert.
- Prüfung: 95 JS (6 neu, 2 bestehende Controllerprüfungen erweitert), 13 gezielte Python, 4 Struktur = 112 bestandene Einzelprüfungen. Zwei weitere Python-Gruppen unterbrochen (Zeitlimit), nicht gezählt. Chromium-Smoke-Test tatsächlich gestartet, Navigation administrativ blockiert; keine echte Browser-/Mobil-/ARM-Abnahme. Siehe `docs/Testprotokoll_AP11_dev28.txt`. Vollständige Python-Regression ausstehend; dev.27 bleibt der letzte Stand mit dokumentierter vollständiger automatisierter Regression.
- Offen: explizite Identitätszuordnung geänderter historischer Ereignisse, Zusammenführung ausgewählter/generierter Varianten, abweichende Zeitzone, atomare tabübergreifende Speicherung, vollständige medizinische Regelbasis/Verifikation/Sprachabdeckung, weitere Modellkopplung, uneingeschränkter Solver sowie alle wissenschaftlichen Aufgaben AP-10.1–10.9. SQLite V7, API, Regelkatalog AP11-research-5 und Modellgleichungen unverändert. Ausschließlich künstliche Daten, keine medizinische Freigabe. Kein finaler Tag v0.10.0.

## V0.10.0-dev.29 – Abschlussblock Planungsintegration
- Konkurrierende ausgewählte oder generierte Varianten werden nicht als Ergebnisdaten gemergt. Bei geänderter Planungsbasis wird eine ausdrückliche Bestätigung zur Verwerfung berechneter Varianten verlangt; danach werden nur explizite Ereignisse, Wirkstoffvorgaben und Zeitmuster zusammengeführt. Alle Konfliktentscheidungen werden gemeinsam angezeigt und bleiben an die exakt geprüften drei Stände gebunden. Gesperrte bzw. unklar gesperrte abgeleitete Ereignisse und ungültige Zuordnungsindizes blockieren die Übernahme. Historische und aktuelle Serverrevisionen bleiben unverändert. Bestehende automatische Konfliktprüfung und konfigurierbare Standardsuche werden nach erfolgreichem Abgleich verwendet; erweiterte Suche bleibt manuell.
- Tests: 97 JavaScript (2 neu), 4 Struktur, 19 gezielte Python-Prüfungen mit vollständiger pytest-Zusammenfassung im Log. Gesamtregression noch offen; unterbrochene Testläufe nicht mitgezählt. Keine neue Browser-, Mobil- oder ARM-Abnahme.
- Technische Entscheidung: keine Vermischung von abgeleiteten Dosierungsereignissen oder Bewertungen, sondern Wiederberechnung aus abgeglichenen Eingaben. SQLite V7, medizinische Regeln, Modellgleichungen und Freigabesperren unverändert; ausschließlich künstliche Daten. Offene Abschlusskriterien aus dev.28 bleiben erhalten, soweit nicht vorstehend umgesetzt. Insbesondere atomare tabübergreifende Speicherung, weitere Solver-/Modellintegration, vollständige Regelbasis und Verifikation, Gesamtregression und praktische Abnahme sind offen. Kein finaler Tag v0.10.0.

## V0.10.0-dev.30 – Sicherungsidentität und Schutz beim Verwerfen
- Jede lokale Entwurfsschreiboperation erhält eine neue zufällige 128-Bit-Schreibidentität, auch bei unverändertem Inhalt. Besitzprüfung, verzögertes Verwerfen und Rebase unterscheiden dadurch identische Neusicherungen und ABA-Fälle. Historische V1-Sicherungen ohne Schreib-ID bleiben lesbar.
- Direktes Verwerfen verlangt die zuletzt gelesene oder eigene Sicherung; eine unbekannte oder inzwischen geänderte Sicherung bleibt erhalten. Keine Änderung der Serverrevision oder medizinischen Freigaben.
- Tests: 99/99 JavaScript (2 neu), 4/4 Struktur, 2/2 Python UI. Gesamtregression dev.30 nicht ausgeführt. Die im Chat berichteten 382/383 Prüfungen von dev.29 sind historische Ergebnisse und werden nicht auf dev.30 übertragen. Kalibrierung, atomare tabübergreifende Speicherung (weiterhin nicht atomarer Read-Compare-Write), übrige funktionale Abnahme und Browser-/Mobil-/ARM-Prüfung bleiben offen. Kein finaler Tag v0.10.0.

## V0.10.0-dev.31 – Wiederherstellungsvalidierung
- Beide Editoren validieren die Sicherung vor Erwerb der Schreib-/Löschberechtigung; erneuter Rohwertvergleich nach Validierung.
- 101 JavaScript-, 66 Python- und 4 Strukturprüfungen bestanden. Vollständige Python-Regression, atomare tabübergreifende Speicherung und Browser-/Mobil-/ARM-Abnahme offen. Medizinische Freigabesperren unverändert.

## V0.10.0-dev.32 – Abschlussblock konkurrierende Entwurfsschreibvorgänge
- Die zentrale lokale Sicherung verwendet einen gemeinsamen exklusiven Web Lock für `save`, `rebase`, vorbereitete Reload-Löschung, ausdrückliche Löschung und Löschung eigener Sicherung nach Server-Save. Jeder Schreibvorgang enthält den bisherigen synchronen Besitz-/Rohwert-/Revisionsvergleich und die eigentliche Mutation in einem Sperrabschnitt. Snapshot der Eingabe vor Warteschlange. Alte Sicherungsformate unverändert lesbar; keine SQLite-Migration.
- Beide Editoren berücksichtigen asynchrone Schreibstatus und warten an den expliziten Übergängen. Rebase prüft die inzwischen bekannte Serverrevision erneut. Wiederherstellung führt nicht zu einer unnötigen erneuten Sicherung. Kein ungeschützter Fallback bei fehlenden Web Locks. Die serverseitige Revisionsprüfung bleibt maßgeblich; keine medizinische oder serverseitige Zustandsfreigabe durch lokale Sperre.
- 107/107 JavaScript, 107 ausgewählte Python, 4/4 Struktur = 218 vollständig bestandene automatisierte Einzelprüfungen. 6 neue JS-Tests, 2 bestehende UI-Controllerprüfungen jetzt mit asynchronem Sperradapter. 282 Python-Tests gesammelt, 175 nicht erneut ausgeführt. Echter Zwei-Tab-Test wegen `ERR_BLOCKED_BY_ADMINISTRATOR` nicht ausführbar. Keine Browser-/Mobil-/ARM-Abnahme. Kein medizinischer Parameter oder Regelkatalog geändert. Protokoll `docs/Testprotokoll_AP11_dev32.txt`.
- Technische Serialisierung des lokalen Sicherungsdatensatzes für kooperierende Tabs desselben sicheren Origins umgesetzt; praktische Abnahme bleibt offen. Kein Schutz gegenüber älteren unkoordinierten Clients, anderen Browserprofilen, manuellen Löschvorgängen oder gemeinsamem Browser-/Server-Crash. Sicherer Kontext mit Web Locks erforderlich; ansonsten sichere Verweigerung lokaler Schreibvorgänge, explizite Serverrevision weiter möglich. Vor Versionswechsel alle alten Tabs neu laden/schließen. Keine vollständige medizinische Regelbasis oder reale ärztliche Verifikation, weitere Solver-/Modellintegration und Sprachabdeckung offen. Keine vollständige Regression oder finale AP-11-Abnahme. AP-10.1–10.9 wissenschaftliche Validierungsaufgaben erhalten. Kein finaler Tag v0.10.0.


### dev.33 – Solver-, Regel- und Modellintegration (13.12.2026)
- Anfragebezogener gemeinsamer SQLite-Lesestand für Regeln und Vorräte; kein prozessweiter Cache. Vorratszwang je Wirkstoff, tatsächliche Bestände maßgeblich. Auswahl gespeicherter Varianten prüft aktuellen Regelstand, nominale Einzelereignisse und Bestände erneut; bei veraltetem Katalog erneute Suche erforderlich.
- Beide unterstützten szenariogebundenen Modellkopplungen verwenden gemeinsame Prüfbedingungen: historische und aktuelle Befunde, exakte nominale Einzelereignisse und Vorratsbedingungen. Ungeklärte Befunde bleiben blockierend. Keine Änderung physiologischer Gleichungen, chemischer Faktoren oder lokaler Entwurfsspeicherung.
- Katalog AP11-research-6: 58 aktive Regeln, 81 aktuelle Fakten, 84 Faktenrevisionen, 22 Quellenrevisionen. 27 qualitative Regeln ergänzt; drei direkt gelesene Herstellerinformationen (siehe Quellen_AP11_dev33.md). Schema V7 unverändert; historische Revisionen erhalten.
- Technische Tests: 300/301 Python, 107/107 JavaScript, 4/4 Struktur bestanden; ein aufwendiger Kalibrierungstest (test_noisy_and_persistence) nicht erneut ausgeführt, nach früheren Zeitüberschreitungen offen. Browser-/Mobil-/ARM-Abnahme und medizinische Validierung offen. Kein finales Release. Suchraum weiterhin begrenzt (max. zwei Wirkstoffe, 8/128 Muster, 3/6 Mengenvarianten, 4096 Vollprüfungen). Keine globale Optimalitätsgarantie. Ausschließlich künstliche Daten, medizinische Freigabesperren aktiv.


## V0.10.0-dev.34 – Gesamtintegration Medikamentenregister und Modellkonsistenz
- Nichtpersistente Projektion aktiver künstlicher Medikamentenpläne über `POST /api/v1/planning/simulations/{sid}/project-medication-plans`. Request: synthetic=true, start, days (1–28), timezone. Gemeinsame Kalender-Wiederholungslogik mit Vorratsprojektion; stabile Ereignisidentitäten aus Quellplan und Vorkommen, Quellbezüge in Antwort, explizite Ereignissperren. Uneindeutige/nicht existierende lokale Zeiten werden abgewiesen. UI-Import für sieben Tage: identischer Reimport idempotent, geänderte oder nicht mehr aktive Quellvorgaben und mögliche Wirkstoffdoppelungen blockieren. Keine automatische Änderung der Originalpläne, Ledger oder Serverrevision. Keine automatische laufende Synchronisierung der importierten Ereignisse mit später geänderten Quellplänen.
- Modellkopplung: kurze konsistente Lese-Snapshots vor numerischer Integration; erneute Prüfung von Regelidentitäten, nominalen Einzelereignissen, Präparateigenschaften, verbindlichen Vorräten und gegebenenfalls aktueller Szenariorevision nach Berechnung. Persistente Läufe prüfen nochmals in der Schreibtransaktion. Veränderte Voraussetzungen führen zur Ablehnung (409); ausdrücklich historische Läufe bleiben möglich. Keine SQLite-Schreibsperre während numerischer Integration. Keine Änderungen physiologischer Gleichungen, medizinischer Parameter, Wissenskatalog AP11-research-6 oder lokaler Entwurfsspeicherung; Schema V7 unverändert.
- Prüfnachweis: 315 Python-Testfälle gesammelt; 96 Kern-/UI-/Optimierer-/Simulatortests und 38 Planungstests vollständig abgeschlossen, 110/110 JavaScript und 4/4 Struktur bestanden. Frühere 7+10+7 Python-Integrationsprüfungen für den unveränderten Integrationscode sind separat dokumentiert. Keine Doppelzählung; vollständige Python-Regression offen. Testprotokoll_AP11_dev34.txt enthält Originalausgaben einschließlich des abgebrochenen weiteren Planungslaufs. Keine neue medizinische Quellenrecherche, keine praktische Browser-/Mobil-/ARM-Abnahme, keine klinische Validierung.
- AP-11 bleibt offen: verbindlicher Abschlussabgleich siehe Abschlussabgleich_AP11_dev34.md. Alle AP-10.1–10.9 wissenschaftlichen Validierungsaufgaben und Freigabesperren bleiben erhalten. Kein finaler Tag v0.10.0, kein AP-12-Start.

## V0.10.0-dev.35 – Ereigniskapazität in der gemeinsamen Optimierung
- Die zentrale ganzzahlige Mengenoptimierung berücksichtigt das verbleibende Ereignisbudget bereits im DP-Zustand, wenn es bindet. Die Kandidatenrangfolge wird nicht durch erst nachträglich ausgeschlossene übergroße Pläne verdrängt. Bei mehreren positiven Wirkstoffvorgaben ohne Pausen werden mindestens sieben Ereignisse je weiterem Wirkstoff vorab reserviert. Unzulässige Kandidaten werden defensiv ausgeschlossen; keine globale Optimalitätsgarantie.
- Vier zusätzliche Python-Testfälle prüfen bindende Ereignisgrenzen, kombinierte Planung und unabhängigen numerischen Vergleich. 173 eindeutige Python-Tests in neun abgeschlossenen Gruppen, 110 JavaScript- und vier Strukturprüfungen bestanden (287 insgesamt); gezielte frühere Prüfungen überlappen und werden nicht addiert. Originalprotokolle: docs/Testprotokoll_AP11_dev35.txt.
- Keine Änderung an medizinischen Regeln, Modellparametern, Datenbankschema V7 oder lokaler Entwurfsspeicherung. Restanforderungen, wissenschaftliche Validierung und medizinische Freigabesperren bleiben bestehen. Die vollständige Python-Regression und praktische Browser-/Mobil-/ARM-Abnahme sind für dev.35 nicht nachgewiesen. Kein finales Release und kein Beginn AP-12.


## V0.10.0-dev.36 – Mehrgruppen-Suche und chemische Identität
Solverkern und nichtpersistente API für 1–8 Wirkstoffgruppen vorbereitet; vollständige API-Prüfung mit drei künstlichen Gruppen, algorithmische Vergleichsprüfungen bis acht Gruppen. Der unveränderte Quellenkatalog enthält nur zwei Schilddrüsenwirkstoffe. Der Editor und persistente Szenarioplan bleiben auf zwei Wirkstoffpositionen begrenzt; API-Speicherung darüber hinaus wird explizit verweigert, damit keine Daten verloren gehen. Chemische Identität wird anhand vorhandener Quellen und aktuellem Produktstand geprüft. 323/324 Python, 110/110 JS, 4/4 Struktur bestanden. Details: Testprotokoll_AP11_dev36.txt und Abschlussabgleich_AP11_dev36.md.

### Dev.37 – 13.12.2026
Ältere isolierte chemische Kopplung mit Revisions-, Präparat- und Regelidentitätsprüfung vor/nach der Integration abgesichert. Endabnahme offen.

## V0.10.0-dev.43 – Stabilisierung und modulweite Hilfe in drei Sprachstufen
- Modulhilfe je Hauptmodul auf drei textliche Ausführungen erweitert (Verständlichkeitsstufe 1/2/3 für Titel, Beschreibung, Funktionsliste und Tipp). Die Hilfe reagiert auf Sprachwechsel ohne Neuladen und aktualisiert Button-Beschriftungen entsprechend.
- Lokaler Mehrgerätebetrieb vorbereitet: erlaubte Hostnamen/-IPs sind per `TURTLEWATCH_ALLOWED_HOSTS` (kommasepariert) konfigurierbar, statt auf eine feste LAN-IP beschränkt.
- Hostkonfiguration fehlertoleranter: `TURTLEWATCH_ALLOWED_HOSTS` akzeptiert auch URL-/Port-Einträge und normalisiert sie auf Hostnamen/IPs.
- Hostnormalisierung erweitert: IPv6-Hosteinträge mit Port (z. B. `[::1]:8765`) werden korrekt akzeptiert.
- API-Reset stabilisiert: `/api/v1/app/reset` erzeugt die lokale DB aus Schema/Seeds neu; vorhandene append-only Simulator-/Planungsdaten blockieren den Reset nicht mehr.
- Simulator-Kontextabfrage gegen fehlende DOM-Elemente gehärtet: Kein ungefangener Nullzugriff mehr, wenn `sim-toggle` oder `sim-workspace` in Testdoubles/Teilansichten fehlen.
- Privater Reset-Flow zeigt Fehler bei Server-Reset und lokalem Reset explizit an; stilles Verschlucken von Fehlern entfernt.
- Privater Tresor prüft verfügbare WebCrypto-Funktionen vor Zufalls- und Schlüsseloperationen mit konsistenter Fehlermeldung.
- UI-Controls robuster: ungültige numerische Eingaben werden sichtbar markiert (`aria-invalid`) und mit Fehlhinweis ausgegeben; letzter gültiger Wert bleibt erhalten.
- Mehrgeräte-Regression ergänzt: zwei gleichzeitige Clients auf demselben Simulator-Workspace dürfen nicht still überschreiben (zweiter Save mit alter Revision -> 409-Konflikt).
- In-App-Hilfe für Simulator/Planung um explizite Parallelbearbeitungs-Hinweise ergänzt (Konfliktfall und Neu-laden im 2‑iPad-Betrieb, alle drei Sprachstufen).
- Offline-/Serverfehler im Frontend klarer: bei Fetch-/Netzfehlern erscheint eine eindeutige Meldung, dass private Funktionen lokal nutzbar bleiben.
- Zusätzlich lädt die Oberfläche bei Serverausfall den zuletzt lokal gespeicherten Stand von Einstellungen/Status und hält die gewählte Sprachstufe lokal gesichert.
- Automatisierte JavaScript-Regression nach Änderung: 127/127 Tests bestanden. Browser-/Mobil-/ARM-Abnahme sowie klinische Freigabe bleiben unverändert offen. Nur künstliche Testdaten.

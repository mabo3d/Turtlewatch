# Fehler- und Risikoregister
| ID | Befund | Status | Nachweis/Abnahme |
|---|---|---|---|
| F001 | Wirkstoffauswahl im früheren Chat-Prototyp nicht bedienbar | Historisch gemeldet, nicht reproduziert | T02 |
| F002 | Tablettenteilbarkeit im früheren Chat-Prototyp nicht bedienbar | Historisch gemeldet, nicht reproduziert | T03 |
| R001 | Kein eigenständiger Anwendungscode in bereitgestellten Dateien | Offen | AP-02 |
| R002 | Fehlende validierte medizinische Modelle | Offen, Freigabesperre | T09, AP-10 |
| R003 | OCR-Fehlübernahme klinisch relevanter Daten | Risiko, kein beobachteter Fehler | T12 |
| R004 | Überschreiben realer Daten durch Simulation | Risiko, kein beobachteter Fehler | T01, T10 |

Neue Einträge: ID, Datum, Version, Modul, Reproduktionsschritte, Soll/Ist, Schweregrad, Status, Korrektur, Testnachweis.

## V0.3.0
- R001: Grundanwendung vorhanden; Risiko für fehlenden Anwendungscode auf Basisniveau geschlossen (API- und Starttest), fachliche Module weiterhin offen.
- R005: ARM/Raspberry-Pi nicht praktisch getestet; AP-02.09 offen.
- R006: Kein vollständiger Datenschutz für Gesundheitsdaten; keine echten Gesundheitsdaten verwenden, keine Netzwerkfreigabe. AP-16.
- R007: Browserinteraktion und responsive Darstellung nicht mit echtem Browser getestet; AP-04/17.
- R008: Abhängigkeiten direkt versioniert, transitive Abhängigkeiten noch nicht vollständig eingefroren; frische Installation und Lizenzprüfung offen.
F001/F002 und R002–R004 bleiben unverändert offen bzw. präventiv erfasst.

## AP-03 V0.3.1
- R009 (offen, kritisch): Kennzeichnung synthetic=true ist eine bewusste Testdatenerklärung, keine automatische Erkennung persönlicher Daten. Keine echten Daten eingeben; keine Authentifizierung oder Verschlüsselung. Freitext kann personenbezogene Daten enthalten.
- R010 (offen): Einheitenkatalog begrenzt; unbekannte Einheiten werden original gespeichert, nicht umgerechnet. Keine analytspezifische Umrechnung, Plausibilitäts- oder medizinische Grenzwertprüfung.
- R011 (offen): Prüfstatus ist eine synthetische Benutzereingabe, keine ärztliche Freigabe. Kein Benutzer-/Rollenmodell, keine manipulationssichere Auditierung.
- R012 (offen): GUI für Gesundheitsakte, Dublettenerkennung, Dokumentenarchiv, vollständige Löschung und Export fehlen. Append-only Historie braucht einen expliziten Löschprozess vor Realbetrieb.
- R013 (offen): Isolation ist logische Trennung innerhalb derselben SQLite-Datei; kein Schutz gegen direkten privilegierten Datenbankzugriff. Keine Übernahme von Simulationen in Akte.

## V0.4.0
- R007 weiterhin offen: Chromium startet, Navigation zu lokalem Testserver scheitert mit ERR_BLOCKED_BY_ADMINISTRATOR. Keine Umgehung; Browserabnahme auf Zielgerät erforderlich.
- R014 offen: Offset-Paginierung kann bei parallelen Änderungen Einträge verschieben; Aktualisieren lädt neu. Kein konsistenter paginierter Snapshot garantiert.
- R015 offen: GUI bietet ausschließlich feste künstliche Laborbeispiele; freie Erfassung und Korrekturmasken fehlen. API unverändert.

## V0.4.1
- F001: neue Wirkstoff-/Stärken-Dropdowns implementiert; API/Katalog geprüft, historischer Fehler nicht reproduziert, End-to-End-Abnahme offen. F002 bleibt AP-06.
- R007: erneuter Chromium-Versuch am lokalen Server, ERR_BLOCKED_BY_ADMINISTRATOR; keine Umgehung, keine Browserfreigabe.
- R015: freie synthetische Laborerfassung und Korrektur ergänzt, sonstige Ereignismasken noch offen.
- R016: initialer Katalog nur drei Präparate, Herstellerbelege sind keine individuelle medizinische Freigabe; aktuellste Dokumentrevision nicht unabhängig garantiert. Weitere Stärken erst nach Prüfung.
- R017: Bestand ist nominale Summe von Halbtabletten-Einheiten, keine physische Lagerfähigkeit, keine Teilstück-/Chargen-/Verfallsverwaltung; negative Bestände möglich bei dokumentierter Einnahme ohne Zugang. Fehlende Anfangsbestände sind unbekannt. Projektion verwendet aktuellen Buchungssaldo, nicht historischen Saldo zum Projektionsbeginn. Keine automatische Vorratskorrektur.
- R018: additive aktive Pläne können zeitlich überlappen; keine medizinische Wechselwirkungsprüfung, keine automatische Einnahmeausführung; Uhrzeiten lokale Kalenderzeit ohne explizite IANA-Zeitzone/DST-Auflösung. Planrevisionen ersetzen für Projektion den gesamten vorherigen Plan; klinische Dosisphasen noch gesondert prüfen.
- R019: bisherige generische health_event-Medikation bleibt erhalten und separat lesbar; keine automatische Zuordnung oder Doppelzählung in Bestandsmodell. Einheitliche Migration/Verknüpfung ausstehend.
- R020: keine Korrektur einzelner Bestands-/Einnahmeereignisse außer kompensierenden Bestandsbuchungen; keine Ereignis-Idempotenz bei Wiederholung eines POST. Kein vollständiger Löschprozess.
- R021: Szenarien übernehmen aktive geplante Pläne als simuliert und positive Salden als unabhängige Anfangsbuchungen, nicht die gesamte Medikationshistorie; negative Salden werden nicht übernommen. Bestehende Szenarien werden nicht rückwirkend aktualisiert.

## AP-06 / V0.5.0
- F002: SVG-Teilungswahl implementiert, tatsächliche Browserfunktion nicht abgenommen.
- R022: Suchgrenze bei großen Kombinationen; Fehler 422 statt ungesicherter Optimalaussage.
- R023: Reststückwiederverwendung rein mathematisch, keine Lagerfähigkeit, Chargen oder tatsächlichen Bestandsbuchungen.
- R024: Optimierer-Eingaben nicht persistent; Produktwechsel/Teilungsmodus kann lokale Auswahl zurücksetzen. Bezugszeitraumwechsel interpretiert Sollwert neu. Keine automatische Übernahme.
- R025: Keine medizinischen Pausenregeln, keine PK-Parameter; sämtliche Varianten bleiben mathematisch.
- R007: Chromium erneut blockiert: ERR_BLOCKED_BY_ADMINISTRATOR. Keine mobile/visuelle Abnahme. AP-04/AP-05 offene Eingabemasken, Katalogpflege und weitere Risiken bleiben bestehen.

## AP-07
- R026: Evidenzkatalog unvollständig; Cmax, Freisetzung, quantitative Wechselwirkungen, Totzeiten und individuelle Grenzen fehlen. Offen.
- R027: Dokumentrevisionen nicht durchgehend als aktuell verifiziert; deutscher LT4-Fachinformationstext nicht abrufbar, Thybon-PDF-Screenshot fehlgeschlagen; einige PMC-Volltexte mit Zugriffssperre. Offen.
- R028: Unabhängige Fachprüfung und Freigabeprozess fehlen. Alle Freigaben gesperrt.
- R029: Datenmodell für Modellannahmen nur vorbereitet; kein Editor, keine produktive Modellkopplung.
- R007: Chromium erneut ERR_BLOCKED_BY_ADMINISTRATOR; keine Browser-/Mobilabnahme.
- Regression: künstlicher V2-Migrationstest ließ V4-Tabellen bestehen; Testvorbereitung korrigiert (keine Änderung der ursprünglichen Migrationslogik). Erneuter Test bestanden.

## V0.7.0 – AP-08
- R007: Chromium-Navigation weiter blockiert (ERR_BLOCKED_BY_ADMINISTRATOR), echte UI/Mobilabnahme offen.
- R024: Optimierereingaben in Sandbox-Revisionen speicherbar; eigenständiger Optimierer unverändert.
- R025/R028/R029: Pausenregeln, Fachprüfung und Modellkopplung weiter offen.
- R030: Sandbox-Snapshot nur Labor, aktive geplante Medikation und nomineller Bestand; weitere Ereignisse und physische Bestände nicht automatisch übernommen.
- R031: Entwurfspufferung bei explizitem AUS/Speichern, nicht bei Browserabbruch; globale AN/AUS-Steuerung betrifft Sandbox, nicht Schreibzugriffe unabhängiger Module.
- R032: Mehrwirkstoffkopplung, vollständiges Netz, Exporte und Zeitereignisse offen; Browserabnahme für Sperren und automatische Aktualisierung fehlt.

## AP-09
- R033: Lernläufe und Modellannahmen noch nicht persistent, keine individuelle Modellfreigabe. Offen.
- R034: Grafische Darstellung verbindet Rasterpunkte linear; Ereignissprünge nicht separat gezeichnet. Cursor zeigt letzten Rasterpunkt. Offen.
- R035: Zeitereignisse nur nominale Tagesmengen mit technischer Stundenkonvention; keine tatsächlichen Uhrzeiten oder Mehrwirkstoffkopplung. Offen.
- R007: Chromium erneut ERR_BLOCKED_BY_ADMINISTRATOR; echte Browser-/Mobilabnahme offen.
- R030–R032 bleiben offen; keine Änderungen an bisherigen medizinischen Daten oder Solver.

## AP-10
- R036: Modellgleichungen und Softwarelizenz nicht vollständig verifiziert; klinische Prognose gesperrt.
- R037: Benchmark ist kein physiologisches Modell; unabhängige klinische Daten fehlen.
- R038: Lernlaufpersistenz nur API, Medikationskontext nicht vollständig historisch eingefroren.

## AP-10.1
- R036 weiterhin offen: Kurzlink p-THYROSIM 2026 nicht abrufbar, keine eindeutige Lizenz des sichtbaren Julia-Repositories.
- R037 weiterhin offen: keine klinische Validierung.
- R039 neu: lokale Identifizierbarkeit und linearisierte Unsicherheit des Benchmarks sind keine globale Identifizierbarkeit oder empirisch validierte Intervallabdeckung.
- R040 neu: SciPy/NumPy auf Raspberry Pi und frischer Installation nicht geprüft.
- R041 neu: kein eigener Browserdialog oder persistenter Lauf für nichtlinearen Benchmark.

- R042 (offen): SimThyr-Originalarchive lokalisiert, DNS verhindert Download; konkrete BSD-Lizenzdatei und MD5 ungeprüft. p-THYROSIM-Link weiter nicht zugänglich.
- R043 (offen): SPINA-Teilstruktur ohne geschlossene TSH-Regelung, exogene Medikation oder publizierte Zeittrajektorien; keine klinische Freigabe.
- R044 (behoben im Test): erste ODE-Integration überschritt Gleichgewichtstoleranz; Solver-Toleranz verschärft, unabhängiger Test unverändert.

## AP-10.3
R045: vollständiger Originaldownload/Compiler fehlen; kein Pascal-Referenzlauf. R046: abweichende Versionsangaben im Original; Blob-ID dokumentiert. R047: Gleichgewichtsvorschau, Medikamentenkopplung, GUI und klinische Validierung offen.

## AP-10.4
R047 teilweise: Originalkubik und Forschungsoberfläche implementiert; Original-Preview nicht exakt übernommen, Arzneimittelkoppelung und klinische Validierung offen. R048: stationäre Initialisierung und TRH-Startphase sind dokumentierte Abweichungen vom Original; keine Originalbinärvergleichsdaten. R049: getrennte Player, stündliche Abtastung, textuelles statt grafisch interaktives Wirkungsnetz; keine individuelle Kalibrierung. R050: Forschungsläufe kontextgebunden, keine Datenübernahme aus Szenario und kein Export/Löschung/Quoten. R007 weiterhin: Chromium Page.goto ERR_BLOCKED_BY_ADMINISTRATOR; keine UI-Abnahme. R045 und R037 bleiben offen.

### AP-10.5
- R051: Julia-Softwarelizenz nicht nachgewiesen; keine Übernahme fremden Programmcodes. Original-Python-Version 2026 nicht geprüft.
- R052: Systemische Verteilung, Elimination und Modellkompatibilität nicht validiert; Kopplung gesperrt.
- R053: Nominale Mengen und technische Tagesgrenzen, keine tatsächlichen Einnahmezeiten. Keine präparatspezifische Bioverfügbarkeit oder Salz/Base-Umrechnung.
- R054: Aufnahme-Player ohne persistente Läufe, separater Cursor; lineare Kurvenverbindung kann Ereignissprünge optisch glätten. Browserabnahme offen.

### AP-10.6
- R051 weiterhin offen: Julia-Repository license=null, kein Lizenzfile im eingesehenen vollständigen Tree. Keine fremden Programmtextpassagen übernommen. 2026-Kurzlink nicht abrufbar, keine vollständige Rechtsprüfung.
- R052 teilweise: unskalierte THYROSIM-Rekonstruktion mit eigener vollständiger modellinterner T4-/T3-Poolbilanz, gekoppelte orale Einheitsimpulse und separate SimThyr-Modellfamilie. Keine validierte physiologische Gesamtkopplung für individualisierte Dosierung; personalisierte Skalierungssemantik und geänderte 2026-Parameter offen.
- R053 weiterhin: Optimierervarianten nur in AP-10.5 als nominale Testmengen, keine überprüfte Salz-/Base-/Präparatzuordnung in systemischem Modell, keine tatsächlichen Einnahmezeiten.
- R054 teilweise: neue systemische Läufe inklusive Aufnahme persistent und gemeinsamer abschaltbarer Cursor über vier Ansichten; isolierte AP-10.5-Läufe weiterhin nicht persistent; Renderer verbindet Rasterpunkte linear, keine browser-/Pi-Performanceprüfung. Relative Modellzeit, kürzere Läufe am Endpunkt.
- R055 (behoben für geprüfte Testfälle): 4 neue Solververgleichstests schlugen mit max_step=.5 h fehl (z. B. 1.51e−8 Abweichung im T3-Pool). Schrittgrenze .05 h, Vergleichstoleranz nicht abgeschwächt; vollständige Tests bestanden.
- R056 (offen): unskalierte Initialzustände nicht als periodisch/stationär geprüft, kein Originalsoftware-Referenzlauf, keine veröffentlichten Zeitverläufe quantitativ reproduziert, keine individuelle Unsicherheits- oder klinische Validierung. Freie Hormonmodellmengen sind keine assaykalibrierten Labormessungen. Keine vollständige Iod-/Metabolitenbilanz.
- R007: tatsächlicher Browserabnahmeversuch AP-10.6 blockiert (Chromium Page.goto ERR_BLOCKED_BY_ADMINISTRATOR). Automatisierte JavaScript-Logik-/Syntaxprüfungen erfolgreich, keine UI-/Mobilabnahme.

## AP-10.7
R057: Nur lokale synthetische Identifikation; keine klinische Unsicherheit, keine externe Referenzvalidierung. R058: Periodizität nur für geprüfte Standardkonfiguration; keine globale Stabilitätsgarantie. R051/R053/R056 bleiben offen. Browser nicht erneut geprüft.

## AP-10.8 – konsolidierte Fortschreibung (keine medizinische Freigabe)
- R051 offen: Repository rchen724/pthyrosim öffentlich, konkrete Softwarelizenz nicht nachgewiesen; beide Julia-Notebooks abrufbar, keine vollständige Originalsoftwareausführung, Python-Langzeitversion nicht eindeutig lokalisiert.
- R052/R053 teilweise: getrennte anthropometrische Koordinatenrekonstruktion und chemischer künstlicher Wochenplanadapter vorhanden; keine klinisch geprüfte Personalisierung, präparatspezifische PK/Bioäquivalenz oder tatsächliche Einnahmezeitkopplung.
- R054 teilweise: neue Kalibrierungs-, Referenz- und chemische Läufe persistent, Cursor eingebunden; isolierte alte Aufnahme weiterhin ohne eigene Persistenz. Keine Browserabnahme.
- R056 teilweise: gespeicherte Original-Notebook-Endwerte verglichen; 21/30 Treffer, 9 TSH-Abweichungen, max. 0.15785 mIU/L, Ursache nicht geklärt. Keine vollständige Trajektorien-/Originalsoftware-/klinische Referenzvalidierung.
- R057 teilweise: lokale SVD, Mehrstart, Raster, künstliche Unsicherheitsintervalle. Kein globaler Identifizierbarkeitsbeweis oder Intervallabdeckung; künstlicher Gütevergleich auffällig, Warnung implementiert.
- R058 weiterhin offen außerhalb der geprüften Standardkonfiguration; Notebook-Endwerte nach 60 Tagen nicht als periodische Gleichgewichte ausgegeben.
- R059: Anthropometrische Gewebe-Koordinateninterpretation bilanziell konsistent, aber kein empirischer Nachweis ihrer physiologischen Volumensemantik. Feste Profile und RTF-Raster.
- R060: Chemische Äquivalenz aus nominalen Salzstärken; Rundungsdaten nur Plausibilität. Tatsächlicher Gehalt, Wassergehalt, Bioäquivalenz und produktspezifische PK nicht verifiziert.
- R061: Aufwendige synchrone Forschungsberechnungen und Ressourcenverbrauch auf Zielhardware ungeprüft. Ein gemeinsamer pytest-Aufruf überschritt Ausführungszeitlimit; alle Tests anschließend in drei Gruppen erfolgreich ausgeführt. Kein bestätigter Programmfehler aus diesem Timeout.
- R007/R037 und alle anderen bisherigen offenen Freigabe-, Datenschutz-, Zielgeräte-, Export- und Validierungsanforderungen bleiben bestehen.

AP109: R056: neun TSH-Abweichungen bleiben offen; Toleranzvariation max. 2.0651e-6 mIU/L. R057: acht bedingt auswertbare Experimente, keine belastbare Abdeckungsgarantie. R058: sechs Langzeitfälle, keine allgemeine Stabilitätsgarantie. R059: Koordinateninterpretation unverändert, empirisch offen. R007/R051/R061 weiterhin offen.

## AP-11 Zwischenstand V0.10.0-dev.2
Teilimplementierung; keine vollständige Abnahme. Siehe [Einnahmeplanung_AP11](Einnahmeplanung_AP11.md) und Testprotokoll_AP11.txt. Alle bisherigen offenen Validierungsaufgaben bleiben erhalten.

## AP-11 Zwischenstand V0.10.0-dev.3
Behoben: unbeabsichtigter lokaler Tageswechsel bei Zeitkandidaten, Umgehung der Pausensperre über Nullziel, fehlende zusätzliche Quellenstatusprüfung bei Halbierung, veraltete Varianten nach Entwurfsänderung. Browsernavigation weiterhin durch ERR_BLOCKED_BY_ADMINISTRATOR blockiert; keine Browser-/Mobilabnahme. Vollständige medizinische Konfliktprüfung und globaler Zeitcursor offen.

## AP-11 dev.4
Chromium: ERR_BLOCKED_BY_ADMINISTRATOR beim lokalen Testserver; Browser-/Mobilabnahme nicht bestanden bzw. nicht ausführbar. Keine ARM-Prüfung. Begrenzte Kandidatensuche kann zulässige globale Lösungen verfehlen. Künstliche Planungsrevision speichert Ereignisse und Prüfergebnis, noch nicht alle Suchparameter und Varianten. Globale Simulator-Arbeitsbereiche und Planungsbereiche bleiben getrennt; Wiedergabekopplung ist nur relativ. Medizinische Regelabdeckung unvollständig, Freigabesperre unverändert.

## AP-11 dev.5
- Erste Gesamtregression: 180 bestanden, 1 fehlgeschlagen (Test `test_timeline.py::test_api` erwartete 22 statt 26 Wissenseinträge). Erwartung auf tatsächliche Katalogerweiterung angepasst; ursprüngliche API-/Ereignis-/Unveränderlichkeitsprüfungen erhalten. Erste Ausgabe im Testprotokoll erhalten.
- Neuer globaler Planungsspeicher muss Revision, Ausgangsakte und Medikationssperre prüfen; Tests decken Fremdakte, numerischen statt booleschen Testdatenmarker, veraltete Revision und Sperre ab.
- Explizite chemische Bestätigung jetzt strikt boolesch und wahr; keine numerische 1 als Bestätigung. Neue Modelllaufprüfung mit unabhängig berechneter LT4/LT3-Stoffmenge.
- Browser: `ERR_BLOCKED_BY_ADMINISTRATOR` bei Navigation zum lokalen Testserver; keine erfolgreiche Browser-/Mobilabnahme. Kein ARM-/Pi-Leistungstest. Die neuen UI-Verknüpfungen sind implementiert, aber nicht mit erfolgreich ausgeführtem End-to-End-Browsertest nachgewiesen.
- Verbleibend: stufenweise Suche abhängig von Reihenfolge, nur explizite Wochenmuster, mögliche übersehene Lösungen, alte globale Mengenoptimierung separat, keine absolute Synchronisation aller Modellursprünge, keine vollständigen Sprachstufen oder medizinischen Konfliktregeln, historische Varianten-Snapshots müssen nach Kontextänderung neu geprüft werden. Keine klinische Freigabe.

### AP-11 dev.6
Reihenfolgeabhängigkeit der begrenzten Suche und veraltete aktuelle Planung nach Änderung des bisherigen Mengenentwurfs behoben und gezielt getestet. Vollständiger pytest-Lauf durch Werkzeug-Zeitlimit abgebrochen; kein Gesamtergebnis. Browserprüfung in dev.6 nicht ausgeführt; früherer Administratorblocker bleibt offen. Keine medizinische Validierung.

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

### AP-11 dev.11
- Behoben im grafischen Entwurf: direktes Entfernen gesperrter Ereignisse sowie Verlust der Unterscheidung generierter/ausdrücklicher Ereignisse bei Einzelbearbeitung und Zeitvarianten. Reine JS-Funktionsprüfungen bestanden; vollständiger Browsernachweis ausstehend.
- Vergleich: fehlende Werte werden ausdrücklich als nicht bewertet dargestellt.
- Offen: Chromium `ERR_BLOCKED_BY_ADMINISTRATOR` beim lokalen Seitenaufruf, kein erfolgreicher End-to-End-/Mobiltest. Keine ARM-Abnahme. Weitere Integrationsaufgaben siehe Arbeitsstand.


## V0.10.0-dev.12 – AP-11 Zwischenstand
Ausgang: `158cfa3` (dev.11). Die zehn ungesicherten dev.12-Dateien aus dem früheren Arbeitsverzeichnis sind vollständig erhalten. Schema V7 unverändert. Nur künstliche Testdaten; keine medizinische Freigabe.

- Zeitcursor: undatierte Systemic-, SimThyr- und Lernmodelle verwenden ihren eigenen relativen Cursor-Kontext beim Laden, statt eine fremde absolute Modellstunde zu übernehmen. Kalibrierungs- und chemische Prüfungsansichten werden bei Revisionsänderungen invalidiert.
- Gemeinsamer Revisionsschutz: monotoner Revisionsstand je Szenario in der gemeinsamen Frontend-Funktion. Verspätete ältere Antworten und abweichende Workspace-IDs werden nicht übernommen. Saubere Editoren übernehmen neuere Revisionen auch bei Revisionssprüngen; lokale ungespeicherte Eingaben bleiben bei konkurrierenden Änderungen erhalten. Vor bekannten veralteten Speichervorgängen wird der Benutzer auf Neuladen verwiesen; serverseitiger Compare-and-swap bleibt verbindlich. Der Simulator besitzt jetzt einen ausdrücklichen Neuladen-Button zum Verwerfen des lokalen Entwurfs und Laden der gespeicherten Revision. Wiederherstellung sperrt während des Aufrufs die konkurrierenden lokalen Bedienelemente. Der Szenariovergleich enthält auch die gemeinsame Medikamentenprojektion. Keine automatische Zusammenführung konkurrierender Entwürfe. Kein Nachweis vollständiger Live-Synchronisierung aller Felder oder mehrerer Browser-Tabs.
- Gespeicherte explizite Ereignisse: Beim Fortschreiben eines eigenständigen Plans oder der Suchparameter einer gemeinsamen Planung müssen alle vorher gesperrten Ereignisse mit identischer Art, Zeitpunkt, Präparat und Halbtablettenmenge erhalten bleiben; Mehrfachvorkommen werden berücksichtigt. Entsperrung eines identischen Ereignisses ist zulässig, Änderung erst in einer folgenden Revision. Zeitzonenwechsel und Wechsel des Testbereichs mit gesperrten Ereignissen werden abgelehnt. `locked` akzeptiert ausschließlich boolesche Werte. Die Sperre gilt für Fortschreibung derselben Planung; die ausdrücklich vorgesehene Wiederherstellung historischer globaler Szenariorevisionen und der Wechsel des aktiven Medikamentenmodus bleiben eigene Vorgänge mit der bestehenden globalen Sperre. Keine medizinische Freigabe durch Entsperrung.
- Vollständige Regression in neun Python-Gruppen: 198/198 Python, 28/28 JavaScript, 4/4 Projektstruktur, zusammen 230 bestandene Einzelprüfungen. Nach abschließender reiner Frontend-Korrektur wurden die gesamte JS-Suite und der Python-UI-Asset-Test erneut bestanden; Wiederholungen nicht zusätzlich gezählt. Testprotokoll: `docs/Testprotokoll_AP11_dev12.txt`.
- Keine neue Browserausführung in diesem Schritt: Die zuletzt dokumentierte administrative Navigationssperre ist nicht nachweislich behoben. Kein Umgehen der Sperre. Browser-, Mobil- und ARM-Abnahme weiterhin offen. JS-Unit-Tests und Asset-Tests sind kein Ersatz für End-to-End-Abnahme. Keine neuen medizinischen Quellen oder Wirkungsparameter.
- Offen: vollständige bidirektionale Live-Synchronisierung, absolute Ankopplung weiterer tatsächlich datierter Forschungsmodelle, gemeinsame Optimierung über die begrenzten Kandidatenräume hinaus, vollständige medizinische Regelbasis und Freigabeworkflow, alle Verständlichkeitsstufen, End-to-End-Abnahme. Wissenschaftliche Aufgaben AP-10.1–10.9 und medizinische Freigabesperren bleiben unverändert. Kein finaler Tag v0.10.0.

## V0.10.0-dev.13
- Behoben: gesperrte explizite Planungsereignisse konnten beim Wechsel in den Mengenoptimierer oder beim Restore älterer Revisionen verschwinden. Serverseitige Prüfung und Regressionstest ergänzt.
- Behoben: keine revisionsgebundene Dokumentation eines medizinischen Test-Bewertungsstatus. Neue append-only API und UI; neue Revisionen übernehmen keine frühere Bewertung. Keine echte Freigabe.
- Während der Entwicklung schlug der neu geschriebene UI-Asset-Test einmal wegen Groß-/Kleinschreibung seiner Suchzeichenfolge fehl (HTML wurde kleingeschrieben, Erwartung noch groß). Testzeichenfolge entsprechend der beabsichtigten case-insensitive Prüfung korrigiert; Einzelwiederholung und vollständige Regression bestanden. Keine vorhandene fachliche Anforderung abgeschwächt.
- StreamingExecNotEnabledContainerError beim Versuch einer gestreamten Testgruppenausführung; getrennte nicht-streamende Aufrufe erfolgreich. Keine abgebrochenen Prüfungen als bestanden gewertet.
- Chromium-End-to-End-Test neu ausgeführt; Navigation `ERR_BLOCKED_BY_ADMINISTRATOR`. Alternative Playwright Firefox/WebKit-Binaries und reguläre Firefox/Chrome-Binaries nicht installiert. Keine Umgehung der Zugriffssperre. Browser-, Mobil- und ARM-Abnahme offen. Testausgaben siehe `Testprotokoll_AP11_dev13.txt`.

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

## dev.21 (13.12.2026)
- Vorher: keine expliziten Zeitregeln für Ionenaustauscher/Phosphatbinder und Sucralfat, PPI und Biotin überwiegend generischer Kontext, Cumarinderivate nicht als eigenes Ereignis. Neue Regeln und Herkunftsinformationen ergänzt, fehlende Fachprüfung weiterhin gekennzeichnet.
- Regression: zwei anfängliche Fehler in `test_research.py::test_persist` und `test_timeline.py::test_api` wegen unveränderter Erwartung 37 Faktenrevisionen statt 51. Aktualisiert und exakten Referenzmengenvergleich ergänzt; Wiederholung der vollständigen betroffenen Gruppe bestanden. Keine Modellgleichung geändert.
- OFFEN: direkte Find-Aufrufe der Herstellerinformationen technisch nicht verfügbar; Auszüge und Revisionshinweise im Suchindex verfügbar, Volltextabgleich/archivierte Originalfassung und unabhängige Fachprüfung fehlen.
- BLOCKIERT: echter Chromium-AP11-Smoke-Test erneut `net::ERR_BLOCKED_BY_ADMINISTRATOR` bei Navigation. Keine Umgehung, keine bestandene Browser-/Mobil-/ARM-Abnahme.
- OFFEN: vollständige Erfassung weiterer Wechselwirkungen/Medikamente, Labormessmodell und reale ärztliche Verifikation, alle offenen AP-10.1–10.9-Validierungen.

## AP-11 dev.22
- Der genaue Dokumentstand der neu ausgewerteten Herstellerseiten konnte wegen fehlgeschlagenem direktem Volltext-/Find-Abruf nicht bestätigt werden. Suchindex-Abschnitte separat versioniert, keine vollständige Quellenprüfung behauptet. Keine quantitative Regel aus diesen Auszügen abgeleitet.
- Historische Testbewertungen enthielten bislang keine getrennte Kopie der vorherigen Befunde und Ereigniszuordnungen. Neue Bewertungsrevisionen ergänzen diese; historische Einträge bleiben unverändert und werden als nicht vollständig dokumentiert angezeigt.
- Reale ärztliche Verifikation, Browser-/Mobil-/ARM-Abnahme sowie klinische und individuelle Validierung weiterhin offen.

## dev.23
- Bisher fehlte die vorab sichtbare Aufschlüsselung der Sperrbedingungen; beide Bewertungswege verfügen nun über eine revisionsgebundene Vorschau.
- Testaufbau mit alter Regelbasis und Sertralin blieb wegen der bereits vorhandenen generischen Unklarheitsregel gesperrt. Durch synthetischen Testdouble einer neuen Prüfrückgabe ersetzt; sechs neue API-Tests bestanden.
- Ungruppierter Testlauf unterbrochen, disjunkte Gruppen vollständig bestanden. Browser-/Mobil-/ARM-Prüfung nicht erneut ausgeführt. Echte medizinische Freigabe, vollständige Sprachabdeckung und vollständige medizinische Regelbasis weiterhin offen.

## dev.24
- Bisher verteilte Sprachtexte und nicht synchron aktualisierte Alternativtexte zentralisiert; direkte Befunde jetzt lesbar mit Quellenbezug und Kontextschutz. Fehlende Prüfung nicht als unbedenklich dargestellt.
- Erster neuer JS-Controller-Test: doppelter Zeitcursor-Teilnehmer durch zwei Controller im selben Testprozess. Separaten Testprozess über eigene Testdatei verwendet; Schutz im Produkt unverändert. 65/65 JS nach Wiederholung bestanden. Eine kombinierte Python-Ausführung unterbrochen; alle disjunkten Gruppen separat abgeschlossen.
- Vollständige Sprachabdeckung, Quellenprüfung, medizinische Validierung und echte Browser-/Mobil-/ARM-Abnahme offen.

## dev.25
- Lücke der früheren reinen Live-Vorschau teilweise geschlossen: explizite sichere Übernahme kompatibler Einzelwirkstoffvorgaben in beide Richtungen mit feldbezogenem Vergleich. Bestehende Entwürfe, Revisionen, lokale Sicherungen und gesperrte Ereignisse werden nicht still überschrieben.
- Ein Streaming-Werkzeugaufruf wurde technisch abgelehnt (`StreamingExecNotEnabledContainerError`), keine Tests gestartet; mit nichtstreamenden getrennten Testgruppen erfolgreich ausgeführt. 354/354 automatisierte Prüfungen bestanden. Keine fehlgeschlagenen Tests der finalen Regression.
- Vollständige Dreiwege-Zusammenführung und Rebase, Mehrwirkstoffübernahme in den Einzelmengenmodus, tabübergreifende Atomarität, vollständige Modellkopplung, Sprachabdeckung, medizinische Quellen-/Modellprüfung und Geräteabnahme bleiben offen. Keine Browser-/Mobil-/ARM-Prüfung in diesem Stand erneut ausgeführt.

### AP-11 dev.26
- Behoben: ältere lokale Entwürfe konnten bei einem zwischenzeitlichen Speichervorgang des anderen Editors nicht auf eine neue Basisrevision gehoben werden. Neu: geprüfter Dreiwege-Abgleich im Simulator und verlustvermeidender Rebase der Planung bei unveränderter Planungsbasis. Konflikte werden nicht ungeprüft überschrieben.
- Testentwicklung: Planungscontroller-Test beendete sich zunächst vor dem asynchronen Konflikt-Screening; nach Einführung der Revisionsmeldung wurde eine noch nicht ausgeführte alte Prüfung beim neueren Stand erwartungsgemäß verworfen. Testablauf korrigiert (auf tatsächliche Konfliktprüfung nach erfolgreichem Rebase warten, dann neueren Stand simulieren). Keine medizinische Sperre oder Testanforderung abgeschwächt. Finale Regression bestanden.
- Offen: vollständige Zusammenführung konkurrierender Planungseingaben, atomare tabübergreifende lokale Speicherung, vollständig sprachabhängige neue Detailmeldungen. Echte Browser-/Mobil-/ARM-Abnahme nicht erneut ausgeführt; bekannte administrative Chromium-Navigationssperre. Kein Nachweis medizinischer/individueller Validierung.

## dev.27
- Frühere Lücke: keine stabilen individuellen Planungsereignisse; konkurrierende Planungen konnten nur als Ganzes abgewiesen werden. Neue IDs und begrenzte Dreiwege-Zusammenführung implementiert. Ältere anonyme Ereignisse weiterhin geschützt; kein automatisches Identitäts-Mapping.
- Zwei anfängliche neue Testassertionen waren falsch (HTTP-201 statt HTTP-200 bei gespeichertem Einzelplan, Groß-/Kleinschreibung im erwarteten deutschen Fehlermeldungsteil). Erwartungen an bestehenden API-Vertrag bzw. tatsächliche Fehlermeldung angepasst, Produkt-Sicherheitsbedingungen unverändert. Ein Streaming-Aufruf technisch abgewiesen; keine Testausführung gestartet. Finale disjunkte Regression 375/375.
- Offen: vollständige Zusammenführung bei ausgewählten/generierten Varianten, historisch anonymen Ereignissen und geänderter Zeitzone; vollständige tabübergreifende Transaktionssicherheit, uneingeschränkter Solver, medizinische Wissensbasis, ärztliche Verifikation, vollständige Sprachabdeckung, Modellkopplung und wissenschaftliche Validierung. Browser-/Mobil-/ARM-Prüfung nicht erneut ausgeführt.

## dev.28
- Behoben: Eine während des asynchronen Neuladens in einem anderen Tab erstellte oder geänderte lokale Sicherung konnte nach dem Serverabruf versehentlich gelöscht werden. Vergleich mit dem ursprünglichen Rohdatensatz und Statusmeldung ergänzt; beide Editor-Controller mit verzögerter Antwort geprüft. Gleichzeitige einzelne Storage-Operationen sind weiterhin nicht atomar.
- Verbesserung: unveränderte historische anonyme Ereignisse verhindern nicht länger den Abgleich unabhängiger identifizierter Ereignisse. Änderungen an der anonymen Gruppe bleiben bewusst blockiert.
- Ausführungsgrenzen: umfangreicher kombinierter Python-Lauf (Planung/UI) nach Werkzeugzeitlimit unterbrochen; zusätzliche Kerngruppe nach 18 s beendet (Exit 124). Unvollständige Läufe nicht gezählt. 13 gezielte Python-, 95 JavaScript- und 4 Strukturprüfungen abgeschlossen und bestanden. Chromium-Smoke-Test Exit 1: `Page.goto: net::ERR_BLOCKED_BY_ADMINISTRATOR` bei lokaler Navigation. Kein Browser-Abnahmenachweis. Medizinische und gerätespezifische Prüfungen offen.

## dev.29
- Bisherige pauschale Abweisung konkurrierender ausgewählter/generierter Varianten durch einen expliziten Eingabeabgleich ersetzt.
- Gemeinsame Anzeige von Variantenbestätigung und weiteren Konflikten verhindert wiederholte unvollständige Auflösungen.
- Python-Testaufrufe teilweise mit Zeitlimit beendet; nur die Gruppe mit vollständiger pytest-Zusammenfassung (19 passed, 101 deselected) wird gezählt. Keine vollständige Regression oder praktische Abnahme behauptet.

## dev.30 – Sicherungsfehler
Identischer Inhalt einer Neusicherung konnte mit altem Besitz verwechselt werden; Schreib-ID und gezielte Regression ergänzen den Schutz. Nicht atomarer tabübergreifender Zugriff bleibt offen.

### dev.31 – Berechtigung bei fehlgeschlagener Wiederherstellung
Vorher konnte restore() bereits vor der fachlichen Entwurfsvalidierung Schreib-/Löschberechtigung erwerben. Behoben durch Validierungs-Callback vor Erwerb und erneuten Rohwertvergleich. Zwei gezielte Regressionstests bestanden. Kein Ersatz für atomare Speichertransaktionen.

## dev.32 – Race zwischen Vergleich und Mutation
- Konkurrenzlücke in lokaler Sicherung durch gemeinsame exklusive Web-Lock-Koordination geschlossen (für kooperierende Clients). Fehlende oder verweigerte Sperre blockiert lokale Mutation sichtbar. Explizite Löschung prüft den bei der Anforderung erfassten Datensatz auch nach Lock-Wartezeit erneut.
- Erste Integration: 98/101 JS bestanden, drei Controllerprüfungen fehlgeschlagen (Status durch verschachtelte Neusicherung überschrieben, Darstellung nach asynchroner Löschung zu früh geprüft). Wiederherstellung ohne unnötige Neusicherung und Aktualisierung erst nach Abschluss korrigiert; anschließend gesamte JS-Suite mit neuen Tests 107/107 bestanden.
- Streaming-Ausführung der Python-Suite durch `StreamingExecNotEnabledContainerError` verweigert; nicht als Testlauf gewertet. Drei getrennte Gruppen vollständig bestanden (66 + 30 + 11 Python). Vollständige Python-Regression offen. Realer Zwei-Tab-Chromium-Test bei Seitenaufruf `net::ERR_BLOCKED_BY_ADMINISTRATOR`; keine Umgehung, keine praktische Abnahme.


### dev.33 – Solver-, Regel- und Modellintegration (13.12.2026)
- Anfragebezogener gemeinsamer SQLite-Lesestand für Regeln und Vorräte; kein prozessweiter Cache. Vorratszwang je Wirkstoff, tatsächliche Bestände maßgeblich. Auswahl gespeicherter Varianten prüft aktuellen Regelstand, nominale Einzelereignisse und Bestände erneut; bei veraltetem Katalog erneute Suche erforderlich.
- Beide unterstützten szenariogebundenen Modellkopplungen verwenden gemeinsame Prüfbedingungen: historische und aktuelle Befunde, exakte nominale Einzelereignisse und Vorratsbedingungen. Ungeklärte Befunde bleiben blockierend. Keine Änderung physiologischer Gleichungen, chemischer Faktoren oder lokaler Entwurfsspeicherung.
- Katalog AP11-research-6: 58 aktive Regeln, 81 aktuelle Fakten, 84 Faktenrevisionen, 22 Quellenrevisionen. 27 qualitative Regeln ergänzt; drei direkt gelesene Herstellerinformationen (siehe Quellen_AP11_dev33.md). Schema V7 unverändert; historische Revisionen erhalten.
- Technische Tests: 300/301 Python, 107/107 JavaScript, 4/4 Struktur bestanden; ein aufwendiger Kalibrierungstest (test_noisy_and_persistence) nicht erneut ausgeführt, nach früheren Zeitüberschreitungen offen. Browser-/Mobil-/ARM-Abnahme und medizinische Validierung offen. Kein finales Release. Suchraum weiterhin begrenzt (max. zwei Wirkstoffe, 8/128 Muster, 3/6 Mengenvarianten, 4096 Vollprüfungen). Keine globale Optimalitätsgarantie. Ausschließlich künstliche Daten, medizinische Freigabesperren aktiv.

## dev.34
- Modellantwort konnte zuvor bei während des Laufs geänderten Vorräten/Regeln veralten: konsistente Eingangsprüfung vor/nach Lauf integriert; gezielte Tests bestanden.
- Bisher getrennte Medikationspläne: nichtpersistente kalenderbasierte Projektion integriert; gezielte Tests bestanden.
- Werkzeugzeitlimit beim Regressionstest: vollständige pytest-Ausgabe der 96er- und 38er-Gruppe vorhanden; zweite 38er-Gruppe unvollständig. Kein vollständiger Python-Abnahmenachweis.
- Bekannte administrative Browserblockade, Geräteprüfung und rechenintensiver Kalibrierungstest bleiben offen.

## V0.10.0-dev.35 – Ereigniskapazität in der gemeinsamen Optimierung
- Die zentrale ganzzahlige Mengenoptimierung berücksichtigt das verbleibende Ereignisbudget bereits im DP-Zustand, wenn es bindet. Die Kandidatenrangfolge wird nicht durch erst nachträglich ausgeschlossene übergroße Pläne verdrängt. Bei mehreren positiven Wirkstoffvorgaben ohne Pausen werden mindestens sieben Ereignisse je weiterem Wirkstoff vorab reserviert. Unzulässige Kandidaten werden defensiv ausgeschlossen; keine globale Optimalitätsgarantie.
- Vier zusätzliche Python-Testfälle prüfen bindende Ereignisgrenzen, kombinierte Planung und unabhängigen numerischen Vergleich. 173 eindeutige Python-Tests in neun abgeschlossenen Gruppen, 110 JavaScript- und vier Strukturprüfungen bestanden (287 insgesamt); gezielte frühere Prüfungen überlappen und werden nicht addiert. Originalprotokolle: docs/Testprotokoll_AP11_dev35.txt.
- Keine Änderung an medizinischen Regeln, Modellparametern, Datenbankschema V7 oder lokaler Entwurfsspeicherung. Restanforderungen, wissenschaftliche Validierung und medizinische Freigabesperren bleiben bestehen. Die vollständige Python-Regression und praktische Browser-/Mobil-/ARM-Abnahme sind für dev.35 nicht nachgewiesen. Kein finales Release und kein Beginn AP-12.


## V0.10.0-dev.36 – Mehrgruppen-Suche und chemische Identität
Zweidimensionaler Kombinationsiterator auf eindeutigen, lazy N-dimensionalen Suchbaum für zusätzliche Gruppen erweitert. Früher konnte die Planung bei geändertem Produktstamm noch eine alte gerundete Äquivalenz anzeigen; Identitätsprüfung zentralisiert und Sperre ergänzt. Werkzeugzeitlimits in drei Python-Gruppen: ausschließlich ausdrücklich bestandene Test-IDs erfasst und verbleibende Fälle getrennt geprüft; Streaming-Aufruf technisch abgewiesen. Noisy-and-persistence-Test nicht wiederholt. Browser-/Mobil-/ARM-Prüfung weiterhin offen.

### Dev.37 – 13.12.2026
Veraltete Resultate der älteren chemischen Kopplung konnten nach paralleler Änderung gespeichert werden. Vor-/Nachprüfung eingeführt; drei neue Testfälle zeigen PASS-Fortschritt. Vollständige Regression offen.

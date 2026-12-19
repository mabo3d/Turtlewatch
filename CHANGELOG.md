# Änderungsprotokoll
## dev.56
- Entwicklungsoberfläche im Stil „Dashdark X“ neu gestaltet: dunkle Navy-Oberfläche, feste Seitenleiste auf dem Desktop, einspaltige Navigation auf schmalen Geräten, Karten sowie angepasste Formulare, Tabellen und Dialoge. Reine Darstellungsänderung; keine Funktions-, Daten- oder Speicheränderung, weiterhin kein Server erforderlich. Safari-/iPad-Abnahme steht aus.
- Neuer Workflow `preview-artifact.yml`: baut bei Pull Requests und manuellem Start Tests und statischen Build und legt ihn 7 Tage als Download-Artefakt `turtlewatch-preview` ab. Keine Veröffentlichung, kein Pages-Deployment.

## Integrationsstand nach dev.55
- Die beiden Entwicklungszweige und ihre unterschiedlichen statischen Builds sind zusammengeführt; beide Pages-Workflows erfordern einen manuellen Start mit ausdrücklicher Bestätigung.
- Der umfangreichere Entwicklungsbuild startet wieder einschließlich privater Funktionen; sein Service Worker speichert nur die eigene Programmhülle je Scope, einschließlich versionierter Dateien. Updates warten auf Bestätigung oder das Schließen alter Seiten.
- Der Reset des lokalen Forschungsservers löscht Testdaten transaktional und erhält bestehende Katalog- und Wissensdaten. Im statischen Betrieb ist dafür kein Server erforderlich; ein vorhandener Tresor muss zuerst entsperrt werden.
- Zwei Builds sind keine Freigabe und dürfen nicht auf derselben Origin als isolierte Umgebungen behandelt werden. Geräte-, Freigabe- und Zielprüfungen stehen weiterhin aus.

## Unveröffentlichte statische Alpha
- Separater GitHub-Pages-Build mit relativen Pfaden, Manifest, App-Symbolen und auf das Unterverzeichnis begrenztem Service Worker. Der Veröffentlichungsworkflow wird ausschließlich manuell und nach ausdrücklicher Bestätigung ausgelöst.
- Lokal nutzbar sind ein verschlüsselter IndexedDB-Tresor mit Export/Import, ein einfaches Testjournal und ein nominaler Testsimulator. Bisherige Server-/Forschungsmodule sind nicht Bestandteil der Alpha; keine medizinische Freigabe.
- Updates können nach Bestätigung oder automatisch nach Schließen aller alten App-Seiten aktiviert werden; Tresordaten werden nicht durch Cache-Bereinigung gelöscht. Konkurrierende Tresoränderungen und gescheiterte Schreibtransaktionen werden gemeldet statt still überschrieben.
- Der entsperrte lokale Tresor kann nach Sicherungshinweis und Bestätigung gelöscht werden. Eine zwischenzeitliche Änderung oder auch der erneute Import derselben Sicherung verhindert das Löschen bzw. Speichern aus einer veralteten Ansicht.
- Beschlüsse DEC-007/008 und ADR-10, Alpha-Vorgängerpaket, Zielrepository, Pages-Einstellungen, Origin-Trennung und iPad-Abnahme konnten nicht vollständig überprüft werden; keine Veröffentlichung erfolgt.

## Separater dev.43-Zweig – Stabilisierung und Hilfe-Sprachstufen
- Modulhilfe vollständig auf drei Verständlichkeitsstufen erweitert (Stufe 1/2/3 für Titel, Beschreibung, Funktionen und Tipps je Modul).
- Hilfe-Buttons aktualisieren ihre Modulbezeichnung jetzt bei Sprachstufenwechsel ohne Neuladen.
- Host-Freigaben für den lokalen Zugriff über mehrere Geräte konfigurierbar (`TURTLEWATCH_ALLOWED_HOSTS`, kommasepariert) statt fest an eine einzelne LAN-IP gebunden.
- Hostliste robust erweitert: `TURTLEWATCH_ALLOWED_HOSTS` akzeptiert auch URL-/Port-Formate und normalisiert auf reine Hostnamen/IPs.
- Hostnormalisierung erweitert: IPv6-Hosteinträge mit Port (z. B. `[::1]:8765`) werden korrekt akzeptiert.
- `POST /api/v1/app/reset` wurde gegen append-only Trigger abgesichert; der Integrationsstand verwendet dafür einen transaktionalen Reset statt eines Datenbank-Neubaus.
- Simulator-Kontextabfrage gegen fehlende DOM-Elemente gehärtet (kein Nullzugriff auf `sim-toggle`/`sim-workspace`).
- Privater Reset-Flow zeigt Server-/Lokalfehler explizit statt Fehler still zu verwerfen.
- Kryptoprüfung im privaten Tresor vor Zufalls- und Schlüsseloperationen vereinheitlicht (klare Fehlermeldung bei fehlender WebCrypto-Unterstützung).
- Numerische Steuerelemente melden ungültige Eingaben jetzt sichtbar (ARIA-Invalid + Fehltext) statt Fehler still zu ignorieren.
- Mehrgeräte-Schutz zusätzlich abgesichert: Regressionstest für zwei gleichzeitige Clients auf demselben Simulator-Workspace (zweiter Save mit alter Revision wird mit 409 abgewiesen).
- In-App-Hilfe präzisiert den 2‑iPad-Parallelbetrieb (Konflikthinweis/Neu-laden) in Simulator- und Planungsmodul über alle drei Sprachstufen.
- Serverausfall im UI robuster behandelt: Netz-/Fetch-Fehler liefern jetzt eine klare Offline-Meldung statt technischer Browser-Fehlertexte.
- Bei Serverausfall lädt die Oberfläche den zuletzt lokal gespeicherten Einstellungs-/Statusstand und hält die Sprachstufe lokal nutzbar.
- Automatisierte Suite nach Stand dieser Änderung: 127 JavaScript-Tests bestanden.
## V0.10.0-dev.55 – Persistente Anzeigesprache
- Separate Einstellung für Deutsch, English oder Original ergänzt; die Verständlichkeitsstufe bleibt unabhängig.
- Speicherung im SQLite-Backend und lokal im Offline-PWA-Modus ergänzt.
- Datenbankschema auf Version 8 migriert; Reset setzt die Sprache auf Deutsch zurück.
- Hinweis dokumentiert: Die vollständige Auslagerung aller Modultexte in Übersetzungskataloge folgt separat.

## V0.10.0-dev.54 – Build-, Status- und Startkonsistenz
- Lokaler Standardstart auf `0.0.0.0:8765` angepasst.
- Aktuellen Arbeitsstand, Buildbericht und offene Punkte ergänzt.
- Syntax-, Clean-Build-, Test- und ZIP-Prüfungen dokumentiert.

## V0.10.0-dev.53 – Globale Eingabesperre im Anordnungsmodus
- Interaktionen werden im Capture-Phase-Ereignisfilter zusätzlich global blockiert.
- Damit bleiben auch dynamisch nachgeladene Dropdowns, `details`, Eingabefelder und Navigation gesperrt.
- Erlaubt bleiben ausschließlich Anordnungsschalter, Verschiebegriff und native Größenänderung.

## V0.10.0-dev.52 – Eingabesperre beim Anordnen
- Während „Fenster anordnen“ sind Modul-Eingaben, Links, Aufklappbereiche und Tastaturfokus gesperrt.
- Verschiebegriff, Größenänderung und „Anordnung fertig“ bleiben bedienbar.
- Vorherige `disabled`- und Tabulatorzustände werden beim Beenden vollständig wiederhergestellt.

## V0.10.0-dev.51 – Widget-Abstand zur Navigation
- Die obere Widget-Grenze berücksichtigt jetzt Kopfzeile, Warnhinweis, Navigation und Statuszeile.
- Damit überdecken angeordnete Fenster keine festen Bedienelemente der App mehr.

## V0.10.0-dev.50 – Layout-Neuberechnung beim Simulatorwechsel
- Widget-Geometrie wird nach Navigation und globaler Simulator-Umschaltung erneut begrenzt.
- Widgets ohne gespeicherte Position erhalten ebenfalls eine sichere sichtbare Ausgangsposition.
- Verhindert, dass der Simulator beim Wechsel des globalen Szenariomodus über Kopfbereich oder Navigation liegt.

## V0.10.0-dev.49 – Widget-Positionen sicher begrenzen
- Gespeicherte Widget-Fenster werden beim Laden und bei Größenänderungen unterhalb von Kopfbereich und Navigation gehalten.
- Veraltete oder zu große lokale Fensterlayouts werden automatisch an die aktuelle Bildschirmgröße angepasst.
- Eine bereinigte Position wird wieder lokal gespeichert, damit der Fehler nicht bei jedem Start erneut erscheint.

## V0.10.0-dev.48 – Offline-first PWA und GitHub Pages
- Statischer GitHub-Pages-Build mit relativen Projektpfaden, eigenem Service-Worker-Stamm und PWA-Manifest ergänzt.
- Private Funktionen bleiben lokal verschlüsselt; serverabhängige Testmodule werden im statischen Betrieb ausgeblendet.
- GitHub Pages wird ausschließlich für HTTPS-Bereitstellung und Updates verwendet; persönliche Daten werden nicht veröffentlicht.
- Der Raspberry Pi bleibt als optionale serverseitige Bereitstellung erhalten.

## V0.10.0-dev.47 – Fokussierter Forschungs- und Testprototyp
- Historische Browser-Abnahmeskripte und der einmalige Solververgleich aus dem Entwicklungsarchiv entfernt.
- Der CI-Lauf prüft weiterhin die Kernfunktionalität, Datenvalidierung, Verschlüsselung, Offline-Isolation und Revisionslogik.
- Medizinische Freigabesperren und Hinweise gegen Dosisempfehlungen bleiben unverändert.

## V0.10.0-dev.46 – Nachvollziehbarkeit der Beobachtungszone
- Persönliche Laborverläufe zeigen die zugrunde liegenden zeitlich verbundenen Messpunkte und eine technische Datenqualitätsangabe.
- Keine medizinische Bewertung, Kausalitätsbehauptung oder Dosisempfehlung.

## V0.10.0-dev.45 – Beobachteter Laborverlauf
- Persönliche Beobachtungszonen zeigen zusätzlich einen rein rechnerischen Verlauf aus mindestens zwei zeitlich verbundenen Laborwerten.
- Trend und Delta werden ausdrücklich als Messwertbeschreibung, nicht als Wirkungs- oder Kausalitätsnachweis gekennzeichnet.
- Keine Änderung an Dosislogik, medizinischer Freigabe oder Verschlüsselung.

## V0.10.0-dev.44 – Strukturierte private Beobachtungen
- Private Journal-Einträge werden vor der verschlüsselten Speicherung typisiert, zeitlich normalisiert und validiert.
- Laborwerte benötigen eine numerische Zahl und Einheit; Tageschecks werden auf bekannte Auswahlwerte geprüft.
- Die Offline-App-Shell enthält die neue Validierungslogik. Keine Dosisempfehlung und keine klinische Bewertung.

## V0.10.0-dev.43 – CI-Basis für die weitere Entwicklung
- GitHub Actions verwendet die vollständige Git-Historie (`fetch-depth: 0`), damit historische Baseline-Tags wie `v0.2` für die Projektprüfung verfügbar sind.
- Keine fachlichen oder medizinischen Modelländerungen.

## V0.10.0-dev.42 – Technischer Abschlussabgleich
- Verschlüsselter Speicher für Tablettenteiler-Bestände und Szenarien; keine Gesundheitsdatenpersistenz im Optimierer-localStorage.
- Korrekte getrennte Übernahme von T3-/T4-Szenarien in den privaten Simulator.
- Touch-taugliche Modulhilfe mit Funktionsbeschreibung, Tipp und Datenschutz-Hinweis für jedes Widget-Fenster.
- Service-Worker-Cache aktualisiert, CI-Prüfung ergänzt, RPi-Release-Prüfsummen und Rollback vorbereitet.
- Automatisierte Suite: 125 JavaScript-Tests, 328 Python-Tests und 4 Projektprüfungen bestanden. Praktische iPad-/RPi-/ARM-Abnahme bleibt ausstehend.

## V0.2.1 – 12.12.2026
- Unveränderte V0.2-Grundlagen in lokalem Git archiviert.
- Arbeitsstand, Anforderungszuordnung, ergänzende Aufgaben, Entscheidungen, Fehlerregister und Abnahmekatalog angelegt.
- Keine vorhandenen Programmfunktionen geändert; kein Anwendungscode vorhanden.
- Keine medizinische Validierung oder funktionalen App-Tests ausgeführt.

## V0.3.0 – 12.12.2026
- Ausführbare FastAPI-Anwendung mit lokaler Browseroberfläche und SQLite-Einstellungen.
- API-Grundvertrag, persistente Sprachstufe, Revision, transaktionale Migration und Eingabeprüfung.
- Lokaler Start, grundlegende Datenschutzmaßnahmen und automatisierte Tests.
- Historische Projektunterlagen und Git-Tags erhalten. Raspberry-Pi- und Browserabnahme offen; keine medizinische Freigabe.

## V0.3.1 – AP-03 (12.12.2026)
- Transaktionale SQLite-Migration V1 → V2, typisierte synthetische Gesundheitsakte, getrennte Szenarien und unveränderliche Ereignishistorie.
- Herkunft/Fundstelle, Prüfstatus, Originaleinheiten, getrennte Zeitpunkte, begrenzte exakte Einheitenumrechnung.
- Neue API-Tests und Regressionstests; keine medizinische oder produktive Datenschutzfreigabe.

## 0.4.0 – AP-04
- Responsive modulare Oberfläche, Navigation, gespeicherte Sprachstufen, wiederverwendbare Eingaben.
- Synthetische Akte und Szenarien über bestehende API, Chronologie, Referenzen, Herkunft, Prüfstatus und Historienansicht.
- Keine neue Datenbankmigration; bisherige API und Git-Historie erhalten.
- Browserabnahme blockiert, freie Eingabe-/Korrekturmasken offen.

## V0.4.1 – 12.12.2026 – AP-05
- Additive Migration V3, zentraler Wirkstoff-/Produktkatalog mit drei quellenbelegten Präparaten, Halbierung und getrenntem klinischem Prüfstatus.
- Synthetische Pläne, Revisionen, Einzelereignisse, Bestandsbuchungen, nominale Reichweitenprojektion, unabhängige Szenario-Snapshots.
- Medikamente-Ansicht mit Wirkstoff-/Stärken-Dropdowns und Mehrfachkombination; freie Laborerfassung/Korrektur als AP-04-Nacharbeit.
- 20 zusätzliche Python-Tests; bisherige Tests auf neue Versions-/Schemaerwartungen angepasst, keine funktionalen Tests entfernt. Echte Browserabnahme blockiert. Grenzen siehe docs/Medikamentenverwaltung.md und Fehlerprotokoll.

## V0.5.0 – AP-06
- Zustandsloser ganzzahliger Mehrziel-Optimierer mit exakten Brüchen, Produktprüfung, Tages-/Wochensoll, bis zu drei Varianten, Reststückbilanz und optional harten Bestandsgrenzen.
- Browserseite mit SVG-Teilungswahl, Sollregler und sechs Gewichten; keine medizinische Freigabe oder Planübernahme.
- 15 neue Python-Tests; bestehende Tests erhalten (Versionsassertionen angepasst). Browserabnahme weiterhin blockiert. Schema V3 unverändert.

## V0.6.0 – AP-07
- Versionierter, schreibgeschützter Evidenzkatalog mit 10 Quellen und 22 Aussagen; Schema V4, REST-API und Browseransicht.
- Modellannahmen getrennt vorbereitet; keine medizinische oder Modellfreigabe.
- 77 pytest-, 4 Projekt- und 5 Node-Tests bestanden. Browser blockiert. AP-07 fachlich unvollständig, siehe Arbeitsstand.

## v0.7.0 – AP-08
- Schema V5: unveränderliche Sandbox-Snapshots und append-only Revisionen.
- API und Oberfläche für synthetische Laborannahmen, mathematische Medikationsvarianten, Sperren, Vergleich, Wiederherstellung und AN/AUS-Pufferung.
- Qualitatives Evidenznetz; keine numerischen Blutwertprognosen oder medizinischen Freigaben.
- Kanonische Wochenmenge in Sandbox, Tagesansicht ohne Änderung des Sollwerts.
- Tests erweitert; Browserzugriff weiter blockiert. Siehe docs/Simulator.md.

## 0.8.0 – AP-09
- Dimensionslose Zeit-Engine mit verzögerten Impulsen und zwei Zuständen; getrennte nominale Szenario-Zeitereignisse.
- Wiedergabesteuerung, synchronisierte Lernkurven und Zustandsanzeige. Keine medizinische Prognose.
- 103 pytest-, 4 Projektstruktur- und 9 JavaScript-Tests bestanden. Browser blockiert. Schema V5 unverändert.

## 0.9.0 – AP-10
Forschungsbenchmark, Prognosesperre, Kontext-API und Migration V6 für Lernlaufpersistenz; Literatur- und Lizenzprüfung dokumentiert. Keine physiologische Prognose.

## 0.9.1 – AP-10.1
- Nichtlinearer synthetischer Forschungsbenchmark mit Sensitivitätsmatrix, SVD, lokaler Kovarianz und chronologischer Prüfung.
- Neue Modell-/Lizenzrecherche; physiologische Integration weiterhin gesperrt.
- Neue API POST /api/v1/research/nonlinear-benchmark; Schema V6 unverändert.

## 0.9.2 – AP-10.2
- Physiologische SPINA-Teilstruktur aus publizierten Gleichgewichtsbilanzen, ODE-Solver und feste synthetische Szenarien; keine klinische Prognose.
- Quellen- und Lizenzrecherche, unabhängige analytische und Quadraturtests. Originalmodellintegration offen.

## V0.9.3 – AP-10.3
Originalquelltext über GitHub eingesehen; deterministische PT1/PT0-Regelkreis-Teilportierung, zwei feste Forschungsszenarien, vier neue Tests. Schema V6 unverändert.

## V0.9.4 – AP-10.4 (12.12.2026)
- SimThyr-Gleichgewichtskubik und unabhängige Bilanz, stationäre Initialisierung, zirkadianes TRH, 90-Tage-Test.
- Forschungsdialog mit Zeitraffer, drei Kurven und textuellem Wirkungsnetz, persistente revisionsbezogene Läufe; Schema V6 bleibt erhalten.
- LT4/LT3-Recherche ohne ungeprüfte Kopplung. Medizinische Prognose gesperrt. Browserabnahme blockiert, Pascal-Originalvergleich offen.

## V0.9.5 – AP-10.5
Isolierte analytische orale LT4/LT3-Aufnahmebilanz, lesender Szenarioplanadapter, Simulatorbereich mit separatem Zeitplayer. Keine systemische oder klinische Kopplung. Schema V6 unverändert.

## V0.9.6 – AP-10.6 (12.12.2026)
- Eigenständige unskalierte THYROSIM-Forschungsrekonstruktion: 19 Zustände, neun Bilanzintegratoren, verteilungs- und bindungsabhängige T4/T3-Kinetik, Dejodierung, Elimination und TSH-Regelung. Kein p-THYROSIM-2026-Port und kein SimThyr-Hybrid.
- Gekoppelte orale künstliche Einheitsimpulse mit exakten Ereignisgrenzen, molare/aktive Hormonmassenbilanz und unabhängiger analytischer AP-10.5-Vergleich. Keine nominale Optimierer-Systemkopplung oder klinische Dosisempfehlung.
- Persistente, revisionsbezogene Forschungszeitreihen einschließlich Modellkonfiguration und Quellen; Schema V6 unverändert.
- Neue Browseransicht, synchrone Kurven und abschaltbarer gemeinsamer Präsentationscursor für vier Modellansichten. Numerische und JS-Tests bestanden, Browserabnahme blockiert. Fremde Softwarelizenz und klinische Validierung weiterhin offen.

## V0.9.7 – AP-10.7 Teilstand
Periodische Initialisierung und synthetische physiologische Kalibrierung mit SVD-Diagnostik; 148 pytest, 4 Projektstruktur- und 11 JS-Tests bestanden.

## V0.9.8 – AP-10.8 (12.12.2026)
- Separater anthropometrischer Notebook-Referenzdienst mit konsistenter Koordinatenbilanz, 30 Referenzrechnungen, davon 21 Rundungstreffer; neun TSH-Abweichungen dokumentiert.
- Künstliche verrauschte physiologische Mehrstart-Kalibrierung, 121 Rasterpunkte, Sensitivität, lokale nominale Unsicherheitsintervalle und Holdout-Prüfung.
- Künstlicher chemischer Wochenplanadapter für drei Präparate, getrennte nominale/chemische/molbezogene Mengen, explizite Bestätigung; keine klinische Dosierungsfreigabe.
- Drei Forschungsansichten, gemeinsamer Zeitcursor und persistente revisionsbezogene Forschungsläufe. Schema V6 unverändert.
- 155 pytest, 4 Projektstruktur- und 12 JS-Tests bestanden. Browserabnahme, konkrete Fremdsoftwarelizenz und klinische Validierung offen.

## V0.9.9
- AP109: interne Solveroptionen, Toleranzvergleich, Langzeitdiagnostik und synthetische Intervallabdeckung. 174 Tests bestanden. Keine klinische Freigabe.

## V0.10.0-dev.2 (AP-11 Zwischenstand)
- Additive Migration V6 → V7; synthetische Planrevisionen.
- Begrenzte Zeitkandidatensuche und kombinierte LT4/LT3-Forschungsmodellkopplung.
- Browser-Grundansicht; keine klinische Empfehlung oder automatische Übernahme.

## V0.10.0-dev.3 (AP-11 Zwischenstand)
- Lokale Tages-/Wochensummen pro Wirkstoff, grafische Tagesachsen mit Konfliktmarkierungen.
- Zeitkandidaten auf ursprünglichen lokalen Tag beschränkt; Nullziel im Planungsoptimierer gesperrt; Quellenstatus bei Halbierung geprüft.
- Alte Varianten nach Entwurfsänderungen entfernt, zusätzliche API- und JS-Tests.
- Schema V7 und medizinische Freigabesperre unverändert. Keine vollständige AP-11-Abnahme.

## V0.10.0-dev.4 (AP-11 Zwischenstand)
- Mengen-/Zeitkandidatensuche auf dem vorhandenen Solver, ohne Überschreiben bestehender Ereignisse; Bestände aus künstlichem Planungsbereich.
- Sieben-Tage-Ansicht mit tastaturbedienbarer Zeitänderung, Teilstücksymbolen, automatischer Konfliktprüfung und Erhalt des Entwurfs beim Seitenwechsel.
- Forschungsmodell-Wiedergabe mit gemeinsamem relativem Cursor, Kurven und globalem Simulator-Schalter. Keine klinische Prognose.
- 179 Python-, 15 JavaScript- und 4 Projektstrukturprüfungen bestanden; Chromium durch Umgebung blockiert. Schema V7 unverändert. AP-11 offen.

## V0.10.0-dev.5 (AP-11 Zwischenstand)
- Begrenzte Mehrwirkstoffsuche mit bestehendem Mengenoptimierer, separaten Wirkstoff- und Präparatwahlen sowie automatischer Neuberechnung.
- Suchkonfiguration und Ergebnisse in vorhandenen globalen Szenariorevisionen, Auswahl als separate Revision, Schutz vor konkurrierenden Änderungen und unpassender Ausgangsakte.
- Revisionsbezogener Forschungsmodelllauf, Ereignisse mit UTC-Zeit und relative Modellstunden, Kalenderzeitdarstellung in der Planungswiedergabe.
- Strikte explizite chemische Bestätigung, API-Sicherheits- und Stoffmengenprüfungen, Zeitzonentest.
- Vier neue unveränderliche Evidenzeinträge aus ETA 2025, Katalogversion 2; keine neuen freigegebenen Modellparameter; Schema V7 unverändert.
- Alle bisherigen Endpunkte und historischen Modellvalidierungsaufgaben bleiben erhalten. Keine finale AP-11-Abnahme.

## V0.10.0-dev.6 (AP-11 Zwischenstand)
- Kreuzprodukt der begrenzten Einzelwirkstoff-Kandidaten statt Beam-Suche.
- Optionale automatische Zeitmuster mit DST-Sicherheitsprüfung.
- Invalidierung veralteter Planung bei geändertem Mengenentwurf; Historie erhalten.
- Gezielte Tests bestanden; Gesamtregression abgebrochen, keine finale Abnahme.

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

## V0.10.0-dev.10
- Gespeicherte Planungsrevisionen werden grafisch wiederhergestellt; lokale Entwürfe und veraltete Antworten werden abgegrenzt. Generierte Einnahmeereignisse werden beim erneuten Optimieren nicht als zusätzliche Basiseingaben behandelt.
- Datiertes nominales Aufnahmemodell mit UTC-Anker, Sommerzeittest und erneuter Konfliktprüfung.
- Zeit-/präparatabhängige Kosten und Ausschlüsse im vorhandenen ganzzahligen Solver; Vergleich gegen unabhängige Enumeration.
- Wissenskatalog V3 mit 34 aktiven Fakten, 37 historischen Faktenrevisionen, 13 Quellen und 11 versionierten Screeningregeln. Additive Pflege in V7.
- Regression: 195 Python, 23 JavaScript, 4 Strukturprüfungen bestanden. Browserzugriff administrativ blockiert. Keine finale AP-11-Abnahme.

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

## V0.10.0-dev.13 – AP-11
- Sicherheitskorrekturen aus dem ungesicherten dev.13-Arbeitsstand erhalten: Moduswechsel und Wiederherstellung dürfen gesperrte explizite Ereignisse nicht umgehen.
- Revisionsgebundene, ausschließlich künstliche Bewertung für Einzelpläne und ausgewählte gemeinsame Planungsvarianten; Beleg, Dokumentdatum, Begründung, Prüfbefunde und Regelfassung werden append-only gespeichert. Vorhandene Datenstrukturen und Schema V7 unverändert.
- Fiktive Bestätigung bei harten oder evidenzbasierten Konflikten, ungeklärten Einflüssen, fehlenden Medikamentenereignissen oder geänderten nominalen Wirkstoffsummen ausgeschlossen. Keine klinische Freigabe oder verifizierte Arztidentität.
- Bewertungsbedienung und Historie in der Einnahmeplanung, drei sprachabhängige Darstellungsstufen ohne Änderung der Fakten und Warnungen. Lokale Änderungen invalidieren die aktuelle Bewertungsansicht; neue Revisionen übernehmen keine alte Bewertung automatisch.
- 205/205 Python, 30/30 JavaScript und 4/4 Strukturprüfungen; 239 eindeutige bestandene automatisierte Prüfungen. Chromium-End-to-End-Navigation blockiert; AP-11 noch nicht abgeschlossen. Keine neuen medizinischen Quellen oder Wirkungsparameter.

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

## V0.10.0-dev.22 – Quellengebundene klinische Hinweise und Bewertungsbelege
- Erweiterung um sieben explizite Kontextarten, sechs qualitative präparatspezifische Fakten und drei unveränderliche Quellenrevisionen. Katalog AP11-research-5, Schema V7. Neue Fakten ohne Zeit-/Dosis-/Mechanismusparameter, ohne medizinische Freigabe.
- Revisionsgebundene frühere/erneute Regelprüfung mit getrennten Befunden und Ereigniszuordnungen in Einzelplan- und globalem Szenario-Bewertungsworkflow. Einklappbare Prüfbelege und verständliche Unterscheidung des ungeklärten Mechanismus. Historische Datensätze unverändert.
- Unabhängige Quellen-/medizinische Validierung, echter ärztlicher Workflow, vollständige Wechselwirkungsabdeckung und AP-11-Gesamtabnahme bleiben offen.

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
- Neuer gemeinsamer Dreiwege-Vergleich `draft_merge.js`, feldbezogene Laborvergleiche und atomare Medikamentengruppe; explizite Konfliktauflösung im Simulator mit erneutem Abgleich der drei Vergleichsstände und Schutz historischer/aktueller Sperren.
- Lokaler Revisionsabgleich in beiden Editoren über die vorhandenen Szenario- und Historien-APIs; Sicherung wird nur bei unverändertem geprüften Datensatz ersetzt. Planung: konservativer Rebase über Revisionen mit identischer Medikamenten-/Planungsbasis und nicht gesetzter Medikamentensperre. Keine automatische Zusammenführung konkurrierender Planungsereignisse.
- Gemeinsam gesperrter Kontextübergang; Erkennung neuer Revisionen auch bei Konflikten; vorhandene Modellinvalidierung und nominale Neuberechnung/Konfliktprüfung. Keine neue Serverrevision durch die Zusammenführung.
- Automatisierte Regression: 278 Python, 83 JavaScript, 4 Strukturprüfungen = 365. Neue Tests: 1 Python, 10 JavaScript. Keine medizinischen Regeln, Modellparameter, APIs oder Datenbankschema geändert. Keine Browser-/Mobil-/ARM-Abnahme, keine medizinische Validierung. AP-11 offen.

## V0.10.0-dev.27 – Ereignisidentitäten und Dreiwege-Abgleich der Planung
- Neue explizite Einnahme- und Kontextereignisse erhalten eine vom Zeitpunkt unabhängige zufällige 128-Bit-ID (`evt-…`, Web Crypto `getRandomValues`, auch auf lokalem HTTP). Manuell bearbeitete generierte Ereignisse erhalten beim Übergang zum expliziten Ereignis eine ID; rein generierte Varianten bleiben ohne persistente ID. IDs werden bei manuellen Änderungen, Variantenprojektion und Speicherung erhalten. Historische anonyme Ereignisse bleiben lesbar und werden nicht rückwirkend umgeschrieben oder geraten.
- Optionales JSON-Feld `event_id` (1–80 Zeichen, ASCII-Buchstaben/Ziffern/Unterstrich/Bindestrich), eindeutige nichtleere IDs pro Plan; bestehende API-Aufrufe ohne ID bleiben zulässig. Der serverseitige Sperrschutz verlangt bei identifizierten gesperrten Ereignissen dieselbe ID und denselben Inhalt; für alte anonyme Ereignisse bleibt die Inhalts-/Multiplizitätsprüfung erhalten. Entsperrung separat speichern, dann Änderung. SQLite V7 unverändert. Alte Varianten ohne ID weiterhin für Modellkopplung und Bewertungsprüfung lesbar.
- Planungsabgleich: bei unselektierter gespeicherter Suche, unverändertem Testbereich, Zeitzone, sonstigen Suchbasisdaten und nicht gesetzter Medikamentensperre können vollständig identifizierte explizite Ereignisse und unabhängige Wirkstoffvorgaben nach ID zusammengeführt werden. Wirkstoffvorgaben (einschließlich Teilung, Beständen, Gewichten) und einzelne Ereignisse (einschließlich Menge, Präparat, Zeitpunkt, Sperre) jeweils atomar. Aktives Wochenzeitmuster einschließlich Montag, Suchmodus und Kandidaten ebenfalls atomar; inaktive lokale Bedieneingaben bleiben erhalten. Konflikte mit Basis/Lokal/Gespeichert und expliziter Auswahl; gesperrte lokale Übernahme nicht angeboten. Bei unterschiedlicher Zeitzone, inkompatiblen Planungsmodi, ausgewählten Varianten, generierten Vorschauereignissen oder anonymen Ereignissen in konkurrierenden Planungen keine spekulative Zusammenführung. Der unveränderte-Plan-Rebase aus dev.26 bleibt erhalten.
- Gemeinsame Konfliktanzeige in beiden Editoren; vor Anwendung erneuter Abruf und Vergleich aller drei Stände, lokale Sicherung nur bei exakt geprüftem Inhalt auf neue Basisrevision setzen. Keine Servermutation, keine Zusammenführung von abgeleiteten Ergebnissen oder medizinischen Bewertungen. Bestehende Modellinvalidierung, erneute Konfliktprüfung und gegebenenfalls konfigurierte Standardsuche; erweiterte Suche weiterhin manuell. Semantische Doppelereignisse mit verschiedenen IDs werden nicht still entfernt; bestehendes Screening meldet den Konflikt. Server-CAS und Sicherheitsregeln bleiben maßgeblich.
- Regression: 282/282 Python, 89/89 JavaScript, 4/4 Struktur = 375 bestandene Einzelprüfungen; 4 neue Python- und 6 neue JS-Prüfungen. DOM-/Speichertestdoubles, keine echte Browserabnahme. Protokoll `docs/Testprotokoll_AP11_dev27.txt`. Modellgleichungen, medizinischer Regelkatalog AP11-research-5 und Freigabesperren unverändert. Keine medizinische Quellenrecherche oder individuelle/klinische Validierung. Ausschließlich künstliche Daten; lokale Sicherung unverschlüsselt, nicht transaktionssicher über Browser-Tabs. Browser-/Mobil-/ARM-Abnahme nicht erneut ausgeführt. AP-11 bleibt offen, kein finaler Tag v0.10.0.

## V0.10.0-dev.28 – Historische Ereignisse und Schutz konkurrierender lokaler Sicherungen
- `mergePlanningEvents`: unveränderte anonyme Ereignisgruppen erhalten, identifizierte Ereignisse weiterhin separat abgleichen; keine rückwirkend geratenen IDs, keine automatische Änderung historischer Ereignisse.
- `draft_backup.js`: kontextbezogene Speicherereignisse anderer Tabs und Vergleich der lokalen Sicherung vor/nach asynchronem Neuladen. Simulator und Planung zeigen Änderungen an, ohne fremde Entwürfe zu übernehmen oder neuere Sicherungen zu löschen.
- 6 neue JavaScript-Tests, 2 erweiterte Controller-Tests. 95 JS, 13 gezielte Python, 4 Strukturprüfungen bestanden; vollständige Python-Regression und echte Geräteabnahme offen. Chromium-Navigation erneut administrativ blockiert. Keine Änderung medizinischer Modelle, Regelbasis oder Datenbankschema.

## V0.10.0-dev.29 – Abschlussblock Planungsintegration
- Konkurrierende ausgewählte oder generierte Varianten werden nicht als Ergebnisdaten gemergt. Bei geänderter Planungsbasis wird eine ausdrückliche Bestätigung zur Verwerfung berechneter Varianten verlangt; danach werden nur explizite Ereignisse, Wirkstoffvorgaben und Zeitmuster zusammengeführt. Alle Konfliktentscheidungen werden gemeinsam angezeigt und bleiben an die exakt geprüften drei Stände gebunden. Gesperrte bzw. unklar gesperrte abgeleitete Ereignisse und ungültige Zuordnungsindizes blockieren die Übernahme. Historische und aktuelle Serverrevisionen bleiben unverändert. Bestehende automatische Konfliktprüfung und konfigurierbare Standardsuche werden nach erfolgreichem Abgleich verwendet; erweiterte Suche bleibt manuell.
- Tests: 97 JavaScript (2 neu), 4 Struktur, 19 gezielte Python-Prüfungen mit vollständiger pytest-Zusammenfassung im Log. Gesamtregression noch offen; unterbrochene Testläufe nicht mitgezählt. Keine neue Browser-, Mobil- oder ARM-Abnahme.
- Technische Entscheidung: keine Vermischung von abgeleiteten Dosierungsereignissen oder Bewertungen, sondern Wiederberechnung aus abgeglichenen Eingaben. SQLite V7, medizinische Regeln, Modellgleichungen und Freigabesperren unverändert; ausschließlich künstliche Daten. Offene Abschlusskriterien aus dev.28 bleiben erhalten, soweit nicht vorstehend umgesetzt. Insbesondere atomare tabübergreifende Speicherung, weitere Solver-/Modellintegration, vollständige Regelbasis und Verifikation, Gesamtregression und praktische Abnahme sind offen. Kein finaler Tag v0.10.0.

## V0.10.0-dev.30
- Schutz lokaler Entwürfe gegen identische Neusicherungen und veraltete direkte Löschoperationen; V1-Lesekompatibilität erhalten.
- 99 JavaScript-, 4 Struktur- und 2 Python-UI-Prüfungen bestanden. Gesamtregression und praktische Abnahme offen.

## V0.10.0-dev.31
- Wiederherstellungsvalidierung vor Erwerb lokaler Sicherungsberechtigung in beiden Editoren; erneuter Vergleich des gespeicherten Rohwerts.
- Zwei zusätzliche JavaScript-Regressionstests. 101 JavaScript-, 66 Python- und 4 Strukturprüfungen bestanden; keine vollständige Python- oder Geräteabnahme.

## V0.10.0-dev.32 – AP-11 (Abschlussblock Datensicherheit)
- Exklusive originweite Web-Lock-Koordination aller lokalen Entwurfsmutationen; Snapshot vor Wartezeit, exakte Prüfung vor Mutation, explizite Fehleranzeige ohne ungeschützten Fallback.
- Simulator und Einnahmeplanung warten bei Abgleich, explizitem Verwerfen und Server-Save-Bereinigung auf die Sperroperation; Status unterscheidet wartende und abgeschlossene Schreibvorgänge. Keine Neusicherung bloß durch Wiederherstellung. Unverändertes Sicherungsformat und Schema V7.
- Sechs neue JS-Tests, zwei bestehende Controller-Tests auf asynchronen Adapter umgestellt; 107 JS, 107 gezielte Python, 4 Struktur bestanden. Realer Zwei-Tab-Browsertest neu, Navigation administrativ gesperrt. Keine vollständige Python-/Geräteabnahme. Ausschließlich künstliche Daten, unveränderte medizinische Regeln und Freigabesperren.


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
Erweiterte nichtpersistente Testsuche für bis zu acht Wirkstoffgruppen; bestehender echter Katalog unverändert LT4/LT3. Lazy N-dimensionale Rangschrankensuche mit eindeutigem Vorgänger und zusätzlichem 100000-Rangschrankenbudget; 4096 Vollprüfungen bleiben. Keine globalen Optimalitätsversprechen. Gemeinsame Identitätsprüfung für Planung, chemischen Audit und Modellkopplung; abweichende Produktdaten sperren Variantenauswahl und Modellkopplung. Fünf neue Python-Testfälle; 437/438 automatisierte Prüfungen bestanden, letzter Kalibrierungstest nicht ausgeführt. Keine Endabnahme.

## V0.10.0-dev.37 – 13.12.2026
- Ältere chemische Modellkopplung prüft die gespeicherte Revision, betroffene Präparate und den versionierten Regelstand vor und nach der Integration; erneute Prüfung und Speicherung in einer Schreibtransaktion.
- Drei zusätzliche Tests für konkurrierende Änderungen. Isolierter Forschungsmodus, keine reale Wechselwirkungsmodellierung, keine Änderung der Modellgleichungen oder Freigabesperren.
- Vollständige Endabnahme weiterhin offen.


## V0.10.0-dev.38 – numerische Laufzeitoptimierung
- Modell-RHS: Skalar-Schnellpfad für float64-Arrays, unveränderliche Transferkoeffizienten vorberechnet, doppelte Potenz- und Absorptionsberechnung entfernt. Gleichungen, Ledger, Modellparameter, Solver, Toleranzen und Zeiten unverändert. Kein Cache über unterschiedliche Integrationen, keine zusätzlichen Abhängigkeiten.
- Vergleich gegen dev.37: 500 künstliche Ableitungsvergleiche und alle gemessenen 30-h-Trajektorien bitgleich. Median-Laufzeitreduktion im Einzelbenchmark: DOP853 36.2 %, LSODA 57.8 %, Radau 17.8 %. Ein neuer automatisierter Schnellpfad-Regressionsfall.
- Der bisher unterbrochene unveränderte Kalibrierungs-/Persistenztest wurde vollständig bestanden. 20 gezielte Python-, 110 JavaScript- und vier Strukturprüfungen bestanden. Messmethodik, Grenzen und Testprotokoll siehe docs/Laufzeit_AP11_dev38.md und docs/Testprotokoll_AP11_dev38.txt. Keine vollständige Gesamtregression oder Geräteabnahme; keine klinische Freigabe, AP-11 bleibt offen.

## V0.10.0-dev.39 – Versionsregression
- UI-Test und drei Browserprüfungen von veralteten Versionsliteralen befreit; API, OpenAPI und Browseranzeige werden konsistent geprüft.
- 2 UI-Tests und 4 Strukturprüfungen bestanden; drei Browserskripte syntaktisch geprüft, nicht im Browser ausgeführt. Keine medizinischen Änderungen.

## 0.10.0-dev.40
- Editor prüft gespeicherte Wirkstoffgruppen vor dem Laden; nicht darstellbare Gruppen, Präparate und Teilungen werden ausdrücklich abgewiesen. Keine Erweiterung des medizinischen Katalogs.
- JavaScript: 112/112 bestanden, einschließlich zwei neuer Grenztests. Acht Gruppen im Editor weiterhin offen.

## 0.10.0-dev.41
- Planungseingabe, gemeinsame Suchanfrage, Szenariowiederherstellung, lokale Sicherung und Revisionsabgleich unterstützen bis zu acht unterschiedliche Katalog-Wirkstoffgruppen. Freie Eingabepositionen werden bedarfsgerecht eingeblendet. Kein neuer medizinischer Katalogeintrag.
- 114 JavaScript-Tests und vier Strukturprüfungen bestanden; zusätzliche künstliche Acht-Gruppen-Prüfungen. Kein realer Browser- oder Geräteabnahmetest, keine erneute Python-Gesamtregression. Medizinische Freigaben unverändert.

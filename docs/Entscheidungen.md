# Entscheidungsregister
- D01: Ein zentraler Medikamenten-, Mengen- und Optimierungsdienst; keine doppelten Rechner.
- D02: Gemeinsame Modell-Engine, getrennte wissenschaftliche und klinische Freigaben.
- D03: Eingangsgrößen, berechnete Ausgänge und gesperrte Werte unterscheiden.
- D04: Bestätigter Speicherstand und Zwischensicherung getrennt.
- D05: Gemeinsame Quellenverwaltung und zentraler Bestätigungsprozess für importierte Daten.
- D06: Datenschutz und Tests ab AP-02; abschließende Systemtests zusätzlich.
- D07: Medizinische Sicherheit vor mathematischer Optimierung; keine automatische Therapieänderung.
- D08: Lokales Git, main, Tags v0.2 und v0.2.1; kein Remote eingerichtet. Organisatorische Entscheidung, bei Bedarf änderbar.
- O01: Wissenschaftliches Modell, Lizenz und Validierungsdaten offen (AP-07/10).
- O02: Dosierungs-/Intervallgrenzen und Prognosetoleranzen offen (AP-06/10/11).
- O03: Raspberry-Pi-Zielhardware und Leistungsgrenzen offen (AP-02/17).
- O04: Medizinprodukterechtliche Einordnung offen (AP-17, frühzeitig prüfen).

## V0.3.0
- D09: Modularer Monolith, versionierte REST-API, lokale SQLite-Datenbank.
- D10: Standardstart nur Loopback, keine Gesundheitsdaten in dieser Version.
- D11: Sprachstufe 2 als technischer Standardwert (änderbar); optimistische Revision für Einstellungen.
- D12: Python- und JS-Tests getrennt; Node.js nur für Entwicklungstests.

## AP-03
- Synthetische Testakte und Simulation sind unterschiedliche Namensräume; beide ausschließlich Testdaten. Szenario kopiert den aktuellen Stand einschließlich Prüfstatus, Herkunft und ursprünglicher Medikationsereignisse als historischen Kontext. Neue simulierte Medikationsereignisse sind ausschließlich im Szenario zulässig.
- Typisierte Ereignisse in SQLite mit JSON-Nutzdaten statt einer Tabelle je medizinischem Typ. Beziehungen für Bereich und Korrektur sind relational abgesichert. Erweiterung des Typs erfordert versionierte Schema-/API-Änderung.
- Korrekturen erzeugen Nachfolger, keine Änderung bestehender Ereignisse. Standardansicht zeigt die jüngste Revision jedes Ereignisses (auch abgelehnte; Prüfstatus ist auszuwerten). Keine klinische Nutzung.
- Originalwerte als Dezimalzeichenfolgen; Umrechnung explizit und ohne Überschreibung. UTC für chronologische Zeit, weitere Zeitpunkte mit Originaloffset im JSON.

## V0.4.0
Native HTML-Elemente und ES-Module ohne zusätzliche Laufzeitbibliothek. Getrennte Navigationsansichten für Akte und Simulation, getrennte Auswahlzustände und Generationstoken gegen verspätete Antworten. Keine neue Migration erforderlich (Schema V2 unverändert). Keine freie medizinische Eingabe in dieser Version; nur feste synthetische Beispiele. Drei Sprachstufen gelten zunächst für vorhandene Erläuterungen, nicht für noch fehlende medizinische Inhalte. Reglerdemo ist dimensionslos, keine Dosissteuerung.

## AP-05 / V0.4.1
- Schema V3 additiv: ingredient, product, med_plan, med_entry; Schema V1/V2 erhalten. Nominale Mengen in ganzzahligen Halbtabletten-Einheiten; keine Viertelung, keine Umrechnung von Salzformen. Herstellerbeleg getrennt von klinischer Freigabe. Katalog initial read-only, Erweiterung durch geprüfte Migration.
- Pläne dokumentieren synthetische Vorgaben und sind kein Optimierer. Zustände verordnet/geplant/simuliert, einzelne Einnahmen separat. Intervalle und Wochentage werden als Schnittmenge gerechnet. Pläne additiv; Revision ersetzt aktiven Vorgänger, Historie bleibt. Projektion nutzt nur aktive geplante oder simulierte Pläne und den aktuellen nominalen Saldo.
- Keine echte Gesundheitsdatennutzung. Nur loopback, keine Authentifizierung/Verschlüsselung; Browserabnahme blockiert. AP-06 muss geprüfte Teilbarkeitsregeln übernehmen und medizinische Eignung von mathematischer Berechnung trennen.

## AP-06 / V0.5.0
- Reiner zustandsloser Rechendienst, keine Datenbankmigration (Schema V3 bleibt). Der Produktkatalog wird serverseitig gelesen; keine neuen medizinischen Angaben.
- Exakte Fraction-Arithmetik und dynamische Programmierung über kumulierte Teile je Produkt. Primär absolute Wochensollabweichung, sekundär gewichtete Summe aus Tagesabweichung (µg), entnommenen ganzen Tabletten, losen Resten, Fehlbestand, Nulltagen und Teilungsaktionen. Gewichte 0–10; keine klinische Skalierung. Bei Gleichstand lexikografischer Teileplan. Pro Zustand drei beste Pfade; Ausgabe bis drei Varianten.
- Physische Modellannahme: lose Teile zuerst, dann intakte Tabletten, nötigenfalls eine Teilung je Produkt/Tag; unverbrauchte Teile wiederverwendbar. Hypothetische Teilung separat, keine medizinische Freigabe. Bestand optional harte Grenze, andernfalls rechnerische Fehlmenge. Keine tatsächliche Bestandsbuchung.
- Begrenzung auf 1–3 Präparate desselben Wirkstoffs, 1–6 Teile/Tag insgesamt und 450000 Zustandsübergänge; bei Überschreitung expliziter Fehler statt behauptetem Optimum. Grenzen sind technische Testgrenzen, nicht medizinische Dosisgrenzen.
- Tages-/Wocheneingabe wird als jeweilige Sollgröße interpretiert, Wechsel rechnet nicht automatisch um. Stärke-Mehrfachauswahl per Checkbox, Wirkstoff und Teilungsfaktor per Dropdown. Keine klinische Empfehlung, keine Pharmakokinetik.

## AP-07
Evidenzkatalog als append-only Tabellen mit zusammengesetzten Versionsschlüsseln. Neue Revisionen durch zukünftige kontrollierte Migrationen, keine Schreib-API. Modellannahmen separat, derzeit leer; keine freigegebenen Modellparameter oder Pausenregeln. Quellenextraktion ist keine unabhängige fachliche Prüfung. Publizierte Punktschätzungen werden als gleiche Unter-/Obergrenze gespeichert, nicht als Konfidenzintervall interpretiert. Keine automatische Ableitung von Zeitkonstanten. Literaturangaben zu verschiedenen Populationen bleiben separat.

## V0.7.0 – AP-08
- Separater Sandbox-Workspace statt Änderung der AP-03-Simulations-API, unveränderlicher Snapshot und append-only Revisionen. Wiederherstellung als neue Revision. Bestehende Akten und Simulationen bleiben erhalten.
- Wochensoll intern kanonisch, technische Auflösung 0.001 µg; kein medizinisches Dosisraster. Snapshot-Vergleich ist kein Vergleich klinischer Prognosen.
- Sperren serverseitig: erst separat entsperren; Restore bei Sperren blockiert. AUS speichert Entwurf, bei Fehler bleibt AN. Keine globalen Schreibrechte oder Authentifizierung implementiert.
- Evidenznetz ohne quantitative Koeffizienten; Messinterferenzen getrennt. Keine neuen Modellparameter oder medizinischen Freigaben.

## AP-09
- Lernmodell dimensionless-decay-lag/1: Impulse nach frei gewählter Totzeit, exponentieller Zustand x und verzögerter Zustand y mit dy/dt=(x-y)/tau. Keine physiologische Bedeutung. Startantwort null; Ereignisse am Rasterpunkt rechtsseitig ausgewertet.
- Zeitraster enthält alle wirksamen Ereignisse. Nominale Solverereignisse separat aus unveränderlicher Szenariorevision; Stunde 24*j ist technische Konvention, nicht empfohlene Einnahmezeit.
- Wissensrevisionen werden beim Abruf als Katalogreferenzen ausgegeben, nicht als Modellparameter oder historisch eingefrorene Evidenz. Keine Freigabe.
- Kein Schemawechsel; Lernläufe sind flüchtig. Geschwindigkeit verändert ausschließlich Cursor, Rückwärtslauf ist Ablesen gespeicherter Punkte. Anzeige verwendet letzten Rasterpunkt, keine Interpolation.

## AP-10
- D: p-THYROSIM 2026 bevorzugter Recherchekandidat; keine Codeübernahme ohne geprüfte Lizenz. Dimensionsloser Benchmark statt erfundener Physiologie. Schema V6 für unveränderliche Lernläufe; aktuelle Medikationshistorie ausdrücklich nicht Snapshot.

## AP-10.1
- Kein Fremdcode übernommen. SimThyr BSD laut Projektseite, konkrete Version noch zu prüfen.
- Eigenständiger dimensionsloser Exponentialbenchmark mit SciPy least_squares, vier Starts, technischen Schranken und analytischem Jacobian. Keine globale Optimalitätsgarantie.
- Lokale SVD-Rangprüfung und approximative t-Intervalle unter IID-Normalannahme; bei aktiven Grenzen oder schlechter Kondition keine Kovarianz/Intervalle. Keine klinische Interpretation.
- NumPy/SciPy als neue feste direkte Abhängigkeiten; ARM-Installation nicht geprüft. Schema V6 unverändert, API ohne Speicherung.

## AP-10.2
Eigenständige Rekonstruktion der publizierten SPINA-Gleichgewichtsbilanzen bei festem TSH; kein weiterer abstrakter Benchmark, kein Original-SimThyr-Port. Keine freien medizinischen Eingaben. DOP853 mit verschärfter numerischer Toleranz nach Gleichgewichtstest; Datenbankschema V6 unverändert.

## AP-10.3
Originales diskretes 100-s-Verfahren statt neuer ODE-Näherung; feste Szenarien ohne Rauschen, Tagesrhythmus und Gleichgewichtsvorschau. Lizenzhinweise erhalten. Keine ungeprüfte Arzneimittelkoppelung.

## AP-10.4
Originalkubik mit numpy.roots, unabhängige Bilanz mit brentq; vollständig stationäre Initialisierung statt partieller Originalvorschau. 100-s-Originalraster, stündliche Ausgabe, feste Kapazitäten, maximal 90 Tage. Tagesrhythmus ohne Rauschen; keine individuelle Restfunktionsschätzung. Neue API nutzt vorhandene research_run-Tabelle; Szenario- und Quellenrevisionen als Kontext, nicht als numerische Eingaben. Eigener Player nutzt bestehende Cursorfunktionen. Keine Medikamentenkopplung ohne verifiziertes Gesamtkörpermodell.

### AP-10.5
Eigenständige analytische Lösung der dokumentierten Zweipool-Bilanz, kein kopierter Julia-Code. Repository-Standardwerte einschließlich Verlustskalierung bleiben fest. Nominale µg statt Salz/Base- oder Molumrechnung. Kumulierte Aufnahme ist kein Plasmazustand. Separater Player, Viertelstunden-Ausgabe plus Ereigniszeitpunkte; maximal 336 h und 100 Ereignisse. Optimierervariante: einmalige Woche plus 24 h Nachlauf nach Wochenende, kein automatisch wiederholtes Regime. Keine Änderung der Akte, keine neue Migration.

### AP-10.6
Eigene unskalierte Flussbilanz der eingesehenen THYROSIM-Gleichungen statt Übernahme fremder Julia-Programmtexte oder eines neuen abstrakten Benchmarks. Lizenz des fremden Repositories nicht nachgewiesen. Keine Mischung der 2022/2026-Parameter und keine SimThyr-Hybrid-Elimination. Originale feste Referenzvolumina/Initialzustände ohne angenommene Stationarität; 19 Modellzustände plus 9 numerische Bilanzintegratoren, virtuelle Gehirn-/TSH-Zustände nicht als zusätzliche physische T4/T3-Pools. Fünf feste künstliche Fälle; Einheitsimpulse aus freiem Hormonäquivalent mit Original-Modellmolmassen, keine Präparat-/Salz-Konvertierung. Ereignisgrenzen rechtsseitig segmentiert; DOP853 mit max_step=.05 h, Ausgabe alle 15 min plus Ereignisgrenzen. 14 Tage maximale Laufdauer, technische Grenzen. Analytischer AP-10.5-Vergleich, nicht zusätzliche Einspeisung. Persistenz in research_run mit eingefrorener Modellkonfiguration und optionalem Szenariokontext. Gemeinsamer optionaler Präsentationscursor standardmäßig AN; kurze Verläufe an Endpunkt geklemmt, keine Veränderung der Modellzeitkonstanten. Bestehende separate mathematische/medizinische Forschungsansichten bleiben erhalten. Keine klinische Freigabe.

## AP-10.7
Separate Forschungs-API; unveränderte Standard-RHS; feste künstliche Sekretionsfaktoren, getrennte Trainings-/Holdout-Zeiten, keine statistischen Intervalle ohne Messfehlermodell. Keine neue Migration.

## AP-10.8
Feste Notebookprofile statt frei parametrierbarer klinischer Personalisierung; separate mathematische Koordinateninterpretation mit konsistenten molaren Transferflüssen, keine ungeprüfte Übernahme asymmetrisch skalierter Stoffmengen. Ausgabefunktionen nur im Referenzdienst. Originalrundung als absolute Toleranz .005 je Einheit; abweichende Fälle nicht als Treffer behandeln. Kalibrierung auf zwei Faktoren und künstliches bekanntes Log-Rauschen beschränkt, fünf Startpunkte plus 121 Rasterpunkte, lokale asymptotische Intervalle und Gütewarnung; kein globaler Beweis oder klinische Kalibrierung. Chemischer Adapter nutzt nominale Salzmasse und separate Modellmolmasse, ausdrückliche Bestätigung, feste Referenzphysiologie. Kein Hybrid oder automatische Therapieänderung. Vorhandenes research_run-Schema, separate Modellkennungen, gemeinsamer Präsentationscursor. Originalnotebooks und fremde Programmtexte nicht weiterverteilt. Tests wegen Ausführungszeitlimit in drei pytest-Gruppen getrennt.

AP109: Standardwerte der bestehenden API unverändert. Erweiterte Solveroptionen nur intern. Statistische Wiederholung mit festen Seeds 109–116, einem Startpunkt und LSODA-Fit zur Begrenzung der Rechenzeit. Keine neue klinische Modellannahme oder Freigabe.

## AP-11 Zwischenstand V0.10.0-dev.2
Teilimplementierung; keine vollständige Abnahme. Siehe [Einnahmeplanung_AP11](Einnahmeplanung_AP11.md) und Testprotokoll_AP11.txt. Alle bisherigen offenen Validierungsaufgaben bleiben erhalten.

## AP-11 Zwischenstand V0.10.0-dev.3
Reine Zeitoptimierung darf den lokalen Einnahmetag nicht verändern. Wochen werden ab Montag gruppiert. Leere Kalendertage gelten nicht als genehmigte Pausen. Quellenstatus des Präparats wird zusätzlich zur Teilbarkeit geprüft; Nullziele werden im Planungsoptimierer abgelehnt. Keine Schemaänderung; keine neuen medizinischen Regeln ohne Evidenzprüfung. Tagesgrafik zeigt lokale Uhrzeit, nicht Modellzeit. Keine finale Freigabe.

## AP-11 dev.4
- Kombiniere nur die drei Solver-Ergebnisse mit höchstens acht expliziten Zeitmustern; kein globales Optimum. Je Tag gemeinsamer Einnahmezeitpunkt für die gewählten Stärken eines Wirkstoffs. Ranking: unbekannte Konflikte, absolute nominale Sollabweichung, vorhandene sekundäre Solverbewertung, Anzahl Einnahmezeitpunkte. Keine medizinische Freigabe.
- Keine vorhandenen Ereignisse überschreiben; bei vorhandenem Wirkstoff in der Zielwoche wird abgelehnt. Keine Viertel oder Pausen im kombinierten Planer. Bestandsangaben werden aus dem Testbereich abgeleitet (konservativer Abzug vorhandener Ereignisse); keine physische Bestandsumbuchung.
- Explizite Offset-Zeitpunkte, Montag als Wochenbeginn, keine automatische DST-Auflösung. Zeitcursor ist relativ zum Start des jeweiligen Forschungslaufs; keine absolute Zeitgleichheit verschiedener Läufe behauptet.

## AP-11 dev.5
- Wiederverwendung des vorhandenen ganzzahligen Mengenoptimierers; begrenzte stufenweise Suche für höchstens zwei Wirkstoffe mit drei Zwischenvarianten. Keine globale Optimalitätsbehauptung.
- Globales Szenario speichert Planung als zusätzliches Feld in unveränderlichen `sim_revision`-Datensätzen; keine parallele neue Datenbank oder Schemaänderung. Bisheriger Optimiererzustand bleibt separat. Gemeinsame Ausgangsakte, strikt künstliche Bereiche, erwartete Revision und Medikationssperre sind Voraussetzungen für Speicherung/Auswahl.
- Forschungsläufe können direkt aus gespeicherter ausgewählter Revision erzeugt werden. Modellzeit bleibt elapsed UTC; Kalenderanzeige lokal. Andere Modellursprünge bleiben relativ. Kein Rückwirkungsmodell für Wiedergabe.
- Neue Leitlinieninformationen versioniert als vier Fakten (Katalog 2), keine klinische oder quantitative Modellfreigabe. Bestehende V7-Datenbanken werden idempotent erweitert.
- Automatische Suche verzögert Eingabeereignisse, verwirft veraltete Antworten. Sprachstufe zunächst nur Einführungstext. Browser-/Mobil-/ARM-Abnahme bleibt offen. Kein finales v0.10.0.

### AP-11 dev.6
Kreuzprodukt statt sequenzieller Beam-Suche; deterministische Wirkstoffsortierung; maximal 3 Mengenvarianten × 8 Zeitmuster je Wirkstoff, maximal zwei Wirkstoffe. Automatische Stunden sind ausschließlich hypothetische Benutzerparameter; DST-Lücken und mehrdeutige Stunden verwerfen das gesamte betroffene Wochenmuster. Änderungen des alten Mengenentwurfs invalidieren die aktuelle Planung, historische Revisionen bleiben unverändert. Kein vollständiger gemeinsamer Zustandsautomat.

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
- Sperre und explizite Entsperrung bleiben getrennte Bearbeitungsschritte. Generierte Zeilen werden über ihre Ereignisidentität bzw. den ursprünglichen Auswertungsindex verfolgt. Kein automatischer Wechsel zu einer realen Verordnung.
- Variantenvergleich ist eine reine Darstellung vorhandener Ergebnisse; keine neuen Scores, keine neuen medizinischen Regeln. Unbekannte Werte bleiben unbekannt. Die globale gespeicherte Sprachstufe verändert nur Darstellungstexte.
- Zwischenrelease dev.11, weil nicht alle AP-11-Abnahmekriterien erfüllt sind.


## V0.10.0-dev.12 – AP-11 Zwischenstand
Ausgang: `158cfa3` (dev.11). Die zehn ungesicherten dev.12-Dateien aus dem früheren Arbeitsverzeichnis sind vollständig erhalten. Schema V7 unverändert. Nur künstliche Testdaten; keine medizinische Freigabe.

- Zeitcursor: undatierte Systemic-, SimThyr- und Lernmodelle verwenden ihren eigenen relativen Cursor-Kontext beim Laden, statt eine fremde absolute Modellstunde zu übernehmen. Kalibrierungs- und chemische Prüfungsansichten werden bei Revisionsänderungen invalidiert.
- Gemeinsamer Revisionsschutz: monotoner Revisionsstand je Szenario in der gemeinsamen Frontend-Funktion. Verspätete ältere Antworten und abweichende Workspace-IDs werden nicht übernommen. Saubere Editoren übernehmen neuere Revisionen auch bei Revisionssprüngen; lokale ungespeicherte Eingaben bleiben bei konkurrierenden Änderungen erhalten. Vor bekannten veralteten Speichervorgängen wird der Benutzer auf Neuladen verwiesen; serverseitiger Compare-and-swap bleibt verbindlich. Der Simulator besitzt jetzt einen ausdrücklichen Neuladen-Button zum Verwerfen des lokalen Entwurfs und Laden der gespeicherten Revision. Wiederherstellung sperrt während des Aufrufs die konkurrierenden lokalen Bedienelemente. Der Szenariovergleich enthält auch die gemeinsame Medikamentenprojektion. Keine automatische Zusammenführung konkurrierender Entwürfe. Kein Nachweis vollständiger Live-Synchronisierung aller Felder oder mehrerer Browser-Tabs.
- Gespeicherte explizite Ereignisse: Beim Fortschreiben eines eigenständigen Plans oder der Suchparameter einer gemeinsamen Planung müssen alle vorher gesperrten Ereignisse mit identischer Art, Zeitpunkt, Präparat und Halbtablettenmenge erhalten bleiben; Mehrfachvorkommen werden berücksichtigt. Entsperrung eines identischen Ereignisses ist zulässig, Änderung erst in einer folgenden Revision. Zeitzonenwechsel und Wechsel des Testbereichs mit gesperrten Ereignissen werden abgelehnt. `locked` akzeptiert ausschließlich boolesche Werte. Die Sperre gilt für Fortschreibung derselben Planung; die ausdrücklich vorgesehene Wiederherstellung historischer globaler Szenariorevisionen und der Wechsel des aktiven Medikamentenmodus bleiben eigene Vorgänge mit der bestehenden globalen Sperre. Keine medizinische Freigabe durch Entsperrung.
- Vollständige Regression in neun Python-Gruppen: 198/198 Python, 28/28 JavaScript, 4/4 Projektstruktur, zusammen 230 bestandene Einzelprüfungen. Nach abschließender reiner Frontend-Korrektur wurden die gesamte JS-Suite und der Python-UI-Asset-Test erneut bestanden; Wiederholungen nicht zusätzlich gezählt. Testprotokoll: `docs/Testprotokoll_AP11_dev12.txt`.
- Keine neue Browserausführung in diesem Schritt: Die zuletzt dokumentierte administrative Navigationssperre ist nicht nachweislich behoben. Kein Umgehen der Sperre. Browser-, Mobil- und ARM-Abnahme weiterhin offen. JS-Unit-Tests und Asset-Tests sind kein Ersatz für End-to-End-Abnahme. Keine neuen medizinischen Quellen oder Wirkungsparameter.
- Offen: vollständige bidirektionale Live-Synchronisierung, absolute Ankopplung weiterer tatsächlich datierter Forschungsmodelle, gemeinsame Optimierung über die begrenzten Kandidatenräume hinaus, vollständige medizinische Regelbasis und Freigabeworkflow, alle Verständlichkeitsstufen, End-to-End-Abnahme. Wissenschaftliche Aufgaben AP-10.1–10.9 und medizinische Freigabesperren bleiben unverändert. Kein finaler Tag v0.10.0.

## V0.10.0-dev.13 – Bewertungsentscheidung als unveränderliche Testrevision
- Keine zusätzliche Bewertungsdatenbank: Einzelplan-Bewertung wird im Ergebnis einer neuen `planning_revision`, Szenariobewertung im Payload einer neuen `sim_revision` gespeichert. Referenz auf genau die geprüfte Vorrevision, gewählte Variante (bei Einzelplan null), SHA-256 des gespeicherten subjektbezogenen Payloads ohne vorherige Szenariobewertung, Eingabebeleg, Dokumentdatum, Erfassungsdatum, Regelfassung und Befunde. Der Hash ist eine technische Inhaltsreferenz, keine Unterschrift oder Identitätsprüfung.
- Testentscheidungen: medizinisch ungeprüft, nicht ausreichend bewertbar, abgelehnt (Test) und fiktive ärztliche Bestätigung (Test). Mathematische und wissenschaftliche Prüfung werden separat ausgewiesen. Für manuell gespeicherte Einzelpläne wird kein Optimierungsnachweis behauptet. Alle Bewertungen behalten `clinical_ready=false`, `forecast_ready=false`, `physician_verified=false`, `approval=not_evaluable`.
- Die vorhandene Konfliktprüfung wird beim Erfassen erneut mit dem aktuellen Wissensbestand ausgeführt. Fiktive Bestätigung ist bei früheren oder aktuellen harten/evidenzbasierten/ungeklärten Konflikten, ohne Medikamentenereignis oder bei geänderter nominaler Wirkstoffsumme ausgeschlossen. Fehlende medizinische Regelabdeckung bleibt ausdrücklich bestehen.
- Jede neue normale Szenariorevision (auch Restore ohne Inhaltsänderung) verwirft den aktiven Bewertungsstatus; Bewertung bleibt in ihrer ursprünglichen Revision. Normale Einzelplanspeicherung erzeugt ein neues Auswertungsergebnis ohne geerbte Bewertung. Revisionskonflikte werden durch Compare-and-swap und BEGIN IMMEDIATE abgewehrt. Keine automatische tatsächliche Medikationsänderung.
- Globale Modi und Restore dürfen gesperrte explizite Planungseinträge nicht entfernen. Erst unverändert in eigener Revision entsperren. Reale Arztidentität/Belegprüfung, Signatur und Freigabe-Workflow für personenbezogene Daten sind nicht freigegeben und werden nicht simuliert als echt ausgegeben.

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

# Abnahmekatalog (geplant, nicht ausgeführt)
| ID | AP | Test und erwartetes Ergebnis |
|---|---|---|
| T01 | 08 | Simulator an, Werte ändern, aus: reale Daten exakt unverändert, Wiedergabe stoppt, Szenario gepuffert. |
| T02 | 05 | Wirkstoff wechseln: kompatible Stärken und Einheit; alte inkompatible Auswahl entfällt. |
| T03 | 06 | Teilbarkeit ändern: Grafik, nominale Teilmenge und Ergebnis synchron; unbestätigte Teilung nicht freigabefähig. |
| T04 | 06 | Tages-/Wochenwechsel: 7 Tagesmengen ergeben exakt die Wochensumme; Durchschnitt = Summe/7; bei Soll 0 relative Abweichung undefiniert. |
| T05 | 06 | Mehrere Stärken: nur erlaubte Teile, unlösbare Vorgaben explizit melden. |
| T06 | 06,11 | Pausen ohne medizinische Grundlage nicht freigabefähig. |
| T07 | 04,08 | Regleränderung aktualisiert alle abhängigen Anzeigen, keine veralteten Ergebnisse. |
| T08 | 09 | Identischer Modellzeitpunkt bei verschiedenen Wiedergabegeschwindigkeiten liefert identische Zustände; Rückwärts zeigt gespeicherte Zustände. |
| T09 | 10 | Fehlendes Modell/fehlende Validierung: keine als validiert ausgegebenen Zahlen, klare Statusanzeige. |
| T10 | 16 | Speichern, ändern, verwerfen: letzter bestätigter Stand exakt wiederhergestellt. |
| T11 | 12 | Doppelte und widersprüchliche Dokumente erkennen, Originalbytes unverändert. |
| T12 | 12 | Unsichere klinische OCR-Daten nicht als bestätigt übernehmen. |
| T13 | 04,14 | Sprachstufenwechsel verändert keine Fakten, Zahlen oder Sicherheitswarnungen. |
| T14 | 15 | Bericht trennt reale und hypothetische Daten eindeutig. |
| T15 | 11 | Therapieänderung ohne ärztliche Bestätigung wird nicht in realen Plan übernommen. |
| T16 | 02,03 | Schema-Migration erhält vorhandene Daten; Fehler führt zu kontrolliertem Abbruch. |
| T17 | 16 | Verschlüsselte Sicherung wiederherstellen; falsches Passwort oder manipulierte Datei wird abgewiesen. |
| T18 | 10 | Kalibrierung und unabhängige Validierung getrennt, Vorhersagefehler dokumentiert; Freigabe nur nach fachlich festgelegten Kriterien. |
| T19 | 04 | Bedienung ohne Farberkennung möglich; mobile Darstellung ohne abgeschnittene Bedienelemente. |
| T20 | 17 | Regression: alle relevanten früheren Tests erneut ausführen und Ergebnisse versionieren. |

Numerische Prognosetoleranzen, Performancegrenzen und klinische Akzeptanzschwellen bleiben offen; keine erfundenen Grenzwerte. Jeder Test erhält bei Durchführung Version, Eingaben, Ist-Ergebnis und Status.

## AP-11 Zwischenstand V0.10.0-dev.2
Teilimplementierung; keine vollständige Abnahme. Siehe [Einnahmeplanung_AP11](Einnahmeplanung_AP11.md) und Testprotokoll_AP11.txt. Alle bisherigen offenen Validierungsaufgaben bleiben erhalten.

## AP-11 Zwischenstand V0.10.0-dev.3
Teilnachweise: Tages-/Wochensummen über lokalen Mitternachts- und Wochenwechsel; Zeitoptimierung lehnt anderen Tag ab; Nullziel gesperrt. JavaScript-Gruppierung erhält beide Ereignisse einer Sommerzeit-Falte. Grafische Browserdarstellung mangels zugänglicher Navigation nicht abgenommen. Vollständige AP-11-Kriterien und medizinische Validierung offen.

## AP-11 dev.4 Teilabnahme
Automatisiert geprüft: gemeinsame Mengen-/Zeitvarianten, Sollwochensumme 175 Test-µg, Erhalt Kontext/gesperrter Ereignisse, Konfliktausschluss, kein Überschreiben, leere Ausgangsplanung, lokaler Wochenbezug, keine Pausen und hypothetischen Teilungen, Wochenraster über Jahreswechsel. Browserinteraktion, vollständige Szenariokopplung, automatische Mengen-Neuberechnung bei jeder Regleränderung, medizinische Vollständigkeit und ARM-Leistung nicht abgenommen. Kein finales v0.10.0.

## AP-11 dev.5 Teilabnahme
Automatisierte Nachweise: zwei unterschiedliche Wirkstoffe, getrennte Wochensummen, persistente Suchkonfiguration/Ergebnis/Auswahl, Revisionserhalt bei normalem Simulatorspeichern, Wiederherstellung einer älteren Revision, Fremdakte und falscher Bereich abgewiesen, konkurrierende Revision und Medikationssperre abgewiesen, streng boolesche Bestätigung, exakte relative Stunden und UTC-Start, revisionsgebundene Modellkopplung, Stoffmengenbilanz unter 1e-8 µmol, keine Medikationsbuchungen, Katalogerweiterung auf bestehendem V7-Stand, JavaScript-Kalenderzeit über Sommerzeitwechsel. Tatsächliche Testausgaben siehe Testprotokoll_AP11_dev5.txt. Keine vollständige technische Abnahme: Browser-/Mobil-/ARM-Prüfung, vollständige medizinische Regelabdeckung, gemeinsame Zustandsintegration, globale Optimierung, sämtliche Sprachstufen und wissenschaftliche Prüfungen aus AP-10.1–10.9 bleiben offen.

### AP-11 dev.6 – Teilabnahme
Gezielt bestanden: Reihenfolgeunabhängigkeit, DST-Validierung automatischer Zeitmuster, Invalidierung und Historienerhalt. Gesamtregression, vollständige Simulatorintegration, Browser/Mobil/ARM, medizinische Regeln und Validierung weiterhin offen.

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

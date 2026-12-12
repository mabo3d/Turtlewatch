# Arbeitsstand V0.2.1 – 12.12.2026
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

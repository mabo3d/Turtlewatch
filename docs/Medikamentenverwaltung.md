# AP-05 Medikamentenverwaltung V0.4.1
Nur synthetische Patientendaten. Keine Therapieempfehlung oder medizinische Freigabe.

## Quellen (recherchiert am 12.12.2026)
| Präparat | deklarierte Stärke | chemische Form | Teilbarkeit | Beleg |
|---|---|---|---|---|
| L-Thyroxin Henning 50 | 50 µg | Levothyroxin-Natrium | zwei dosisgleiche Hälften | Sanofi Produktseite, Gebrauchsinformation 50, Fachinformation Abschnitt 2–3 |
| L-Thyroxin Henning 100 | 100 µg | Levothyroxin-Natrium | zwei dosisgleiche Hälften | Sanofi Produktseite, Gebrauchsinformation 100, Fachinformation Abschnitt 2–3 |
| Thybon 20 Henning | 20 µg | Liothyroninhydrochlorid | zwei dosisgleiche Hälften | Sanofi Produktseite, Fachinformation Abschnitt 2–3 |
- https://mein.sanofi.de/produkte/l-thyroxin-henning — Hersteller, präparatspezifische Eigenschaften. Abrufbare Produktinformationen belegen Halbierung.
- https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-50 — Gebrauchsinformation, Abschnitt 6.
- https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-100 — Gebrauchsinformation, Abschnitt 6.
- https://mein.sanofi.de/.rest/api/gsa/v1/pdf/VV-LBL-0330249_9252078_1_0.pdf?dataURL=%2Fresources%2FSPC%2F0900972f80109fd2%2Fdata — Fachinformation Juni 2023, Text abgerufen, Seitenscreenshot nicht verfügbar.
- https://mein.sanofi.de/produkte/thybon — Hersteller, Thybon 20, zwei dosisgleiche Hälften.
- https://www.fachinfo.de/fi/pdf/007748 — Thybon 20/100 Fachinformation November 2024, Seite 1 visuell geprüft.
- https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning?schrift=1.8 — Suchindex zur Gebrauchsinformation, direkt nicht abrufbar; für Halbierung maßgeblich Hersteller und Fachinformation.
Stand der auffindbaren Dokumente, keine Garantie der jüngsten Revision oder Lieferbarkeit. Keine Viertelungs-, Lagerfähigkeits-, Dosis- oder Wechselwirkungsregeln abgeleitet. Quellenstatus manufacturer_supported, clinical_review=false, Katalogversion AP05-1. Keine freie Änderung der Präparateigenschaften im UI. Keine Umrechnung von Salz- zu Basismenge.

## Datenmodell und API
Schema V3: ingredient, product, med_plan, med_entry; Migration transaktional. FK zu health_scope, append-only für Pläne/Einträge. API /api/v1/medications/catalog; /{records|simulations}/{id} (GET); /plans und /entries (POST); /projection?start=YYYY-MM-DD&days=30 (GET, 1–366 Tage). OpenAPI unter /api/v1/schema. Mengen in ganzzahligen Halb-Einheiten, 2 = eine ganze Tablette. Nominale µg = deklarierte Stärke × Halb-Einheiten / 2. Kein stoffspezifischer Umrechnungsfaktor.
Pläne: mehrere Produkt-IDs, lokale Uhrzeiten, Wochentage 0=Montag, Intervall ab Start und optionales Enddatum. Beide Bedingungen müssen zutreffen. Mehrere aktive Pläne addieren sich. supersedes referenziert aktiven Vorgänger im selben Bereich und Status. Keine automatische klinische Bewertung oder Erzeugung tatsächlicher Einnahmen. Projektion nimmt aktuellen Buchungssaldo und zieht geplante nominale Verbräuche je Kalendertag ab. Erster rechnerischer Fehlmengentag im gewählten Horizont; fehlende Ausgangsbestände werden separat ausgewiesen. Bestandsabgang und tatsächliche/simulierte Einnahme vermindern Bestand, verordnete/geplante/ausgelassene Ereignisse nicht. Ein negativer Saldo ist eine Datenwarnung, keine Dosisänderung. Bei Simulation werden aktive geplante Pläne als simuliert und positive Salden kopiert. Altmedikationsereignisse sind separat zugänglich und werden nicht doppelt als Verbrauch gezählt.

## Bedienung
In Test-Gesundheitsakte eine künstliche Akte anlegen; optional Simulation erstellen. Medikamente öffnen, Bereich und Akte auswählen, Wirkstoff und Präparat wählen. Mengen selbst als künstliche Testdaten eingeben (keine Vorgabe), Präparate zum Plan hinzufügen, Zeit-/Tagesbedingungen erfassen. Speichern oder Einzelereignis dokumentieren. Reichweite zeigt nominale Projektion über 30 Tage. Historie enthält Planrevisionen und Einzelereignisse. AP-04: freie künstliche Laborerfassung mit Referenzen und Korrekturmöglichkeit ergänzt. Weitere medizinische Eingabemasken offen.

## Grenzen
Siehe Fehlerprotokoll R016–R021. Kein Realbetrieb, keine Authentifizierung/Verschlüsselung, kein medizinisches Modell, keine klinische Freigabe. Kein vollständiger Katalog und keine Lieferbarkeitsprüfung. Browserprüfung blockiert. Keine physischen Reststücke, keine genaue Verfalls-/Chargenverwaltung; kein Zeitzonenmodell für zukünftige Kalenderpläne. Keine automatische Übertragung in die reale Gesundheitsakte.

# AP-03 – API und Datenmodell V2

Ausschließlich künstliche Daten. `record` bezeichnet den unveränderten Testakten-Zweig, nicht echte Patientendaten. `simulation` ist eine unabhängige Kopie des aktuellen Testaktenstands. Keine automatische Rückübertragung. Neue Ereignisse besitzen eigene UUIDs. Snapshot-Herkunft enthält Original-Ereignis-ID und Original-Bereich-ID. Historische Medikationsereignisse im Snapshot sind Ausgangskontext; neu angelegte Medikationsereignisse müssen `simulated` sein.

## Datenmodell
`health_scope`: UUID, Art, Ausgangsakte (nur Simulation), TEST-Kennung, synthetische Kennzeichnung. `health_event`: UUID, Bereich, Typ, medizinischer Zeitpunkt UTC, Erfassungszeit UTC, JSON-Nutzdaten, Herkunft, Prüfstatus, optional Vorgänger. Fremdschlüssel binden Vorgänger an denselben Bereich; eindeutiger Nachfolger; Updates und Löschungen der Ereignisse per Trigger verhindert. Kein Schutz gegen privilegierte SQL-Manipulation. Korrektur per neuem Ereignis mit `supersedes`.

Nutzdatentypen: profile, lab, target, diagnosis, symptom, measure, medication. Originalwert und Originaleinheit bleiben erhalten. Laborreferenz und separate Zielbereiche werden nicht vermischt. Quellenart, Referenz, Fundstelle, Dokument- und Importdatum optional; Probenentnahme, Messung und Befunddatum separat. Zeitangaben benötigen Zeitzone. Prüfstatus unreviewed/confirmed/rejected bezeichnet nur Testdatenprüfung, keine klinische Freigabe. Standardansicht enthält auch unbestätigte/abgelehnte aktuelle Revisionen; spätere Fachmodule müssen explizit filtern.

## Schnittstellen (Präfix `/api/v1/health`)
- POST/GET `/records`: Testakte erstellen/auflisten. POST JSON `{"label":"TEST-A","synthetic":true}`.
- POST/GET `/simulations`: Szenario erstellen/auflisten. POST zusätzlich `baseline_id` der Testakte.
- POST/GET `/records/{id}/events` und `/simulations/{id}/events`: Ereignis hinzufügen/chronologisch lesen. GET `history=true` für alle Revisionen; `limit` 1–500, `offset` ab 0. Kein PUT/DELETE oder Szenario-Übernahme.
- POST `/convert`: `{"quantity":{"value":"0.125","unit":"mg"},"to_unit":"µg"}`. Ergebnis 125 µg plus Original. Nur explizit hinterlegte, dimensionsgleiche Skalen; keine stoffabhängige Umrechnung. Unbekannte Einheiten bleiben im Original speicherbar.
- GET `/api/v1/schema`: maschinenlesbarer OpenAPI-Vertrag.

Beispielereignis (rein künstlich):
```json
{"synthetic":true,"effective_at":"2026-01-02T12:00:00+01:00","source":{"kind":"synthetic_manual","reference":"TEST-SOURCE"},"review":"unreviewed","data":{"kind":"lab","analyte":"TEST-ANALYTE","quantity":{"value":"2.50","unit":"mIU/L"}}}
```

## Grenzen
Keine medizinischen Sollwerte, Diagnosen, Dosisregeln oder Vorhersagen hinterlegt. Kein normalisierter medizinischer Terminologiekatalog, keine automatische Quellenvalidierung, keine Deduplizierung, keine klinische Freigabe. Kein echter Patientendatenbetrieb. Browser-Oberfläche bleibt Grundoberfläche; API ist nutzbar. Keine Benutzeranmeldung, Verschlüsselung oder sichere Löschfunktion. Testdatenerklärung verhindert versehentliche unmarkierte Eingaben, nicht die Eingabe realer Daten unter falscher Kennzeichnung. Lokaler Betrieb allein genügt nicht für Datenschutz. Keine externen Dienste.

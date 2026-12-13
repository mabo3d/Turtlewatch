# AP-11 – verbindlicher Abschlussabgleich, dev.38
Basis: Arbeitsauftrag_AP11.txt, Projektanweisung, Projektreferenz und tatsächlich vorhandene Implementierung. Nur künstliche Daten. Keine medizinische Freigabe. Status bezieht sich auf den technischen Forschungsstand, nicht auf klinische Eignung.

| Teilpaket | Nachgewiesener Stand | Rest zur Abnahme |
|---|---|---|
| 11.01 | Ausgangsarchiv, Historie, Anforderungszuordnung vorhanden | Endabgleich aktuell halten |
| 11.02 | 58 aktive Regeln, 81 aktuelle Fakten, versionierte Quellen | Vollständige Quellen-/Leitlinienprüfung und Abdeckungsprüfung des definierten Anwendungsbereichs; unbekannte Parameter nicht erfinden |
| 11.03 | Künstliche Einzel- und Mehrwirkstoffplanung, wiederkehrende Registry-Pläne als explizite Ereignisse, lokale DST-Prüfung | Vollständigkeit aller Einnahmearten einschließlich Tagesablauf und Kontext-Ereignissen im End-to-End-Test; keine reale Datenverarbeitung |
| 11.04 | Regelbasierte Konfliktprüfung, Quellen und Status; zusätzlich ungeklärte chemische Produktidentitäten explizit gekennzeichnet | Abdeckung aller geforderten Konfliktklassen bestätigen; unbekannte Einflüsse bleiben sichtbar |
| 11.05 | Zentraler Mengenoptimierer, bestätigte Teilbarkeit, Bestände, Wochenmengen | Vollständiger UI-/Abnahmetest der Integration; keine medizinisch nicht belegten Pausen |
| 11.06 | Generalisierter kombinierter Suchkern, nichtpersistente Test-API 1–8 Gruppen; zwei belegte Wirkstoffe im Produktkatalog; unabhängiger Vergleich bis acht Gruppen bzw. drei Gruppen als API-Test; 4096 Vollprüfungen und 100000 Rangschrankenbesuche für >2 Gruppen | Sichere UI-/persistente Mehrwirkstoffintegration jenseits der zwei vorhandenen Positionen erfordert belegten zusätzlichen Katalogumfang; keine globale Optimalitätsbehauptung außerhalb Kandidatenraum |
| 11.07 | Rangbasierte Varianten, Konflikt- und Mengenvergleich, revisionsgebundene Auswahl | Vollständige Abnahme des Variantenvergleichs |
| 11.08 | Nominale Resorption und systemische PK an ausgewählte Varianten gekoppelt; Vor-/Nachprüfung relevanter Eingangsbedingungen; gemeinsamer chemischer Identitätsabgleich verhindert Anzeige alter Äquivalenzwerte und Modellkopplung bei unpassender Produktidentität | Älterer chemischer Adapter zusätzlich mit transaktionaler Vor-/Nachprüfung von Revision, Präparat und Regelidentität abgesichert. Wissenschaftlich geeignete weitere Modelle prüfen; fixe Referenz-/Kalibrierungsfixtures bewusst nicht als Dosis-Wirkungs-Prognosen umdeuten; keine erfundenen Prognosen |
| 11.09 | Interaktive Tages-/Wochenansicht und Eingaben | Echte Browser-, Mobil- und Tastaturabnahme; vollständige globale Sprachabdeckung |
| 11.10 | Szenariomodus, gemeinsamer Cursor, gespeicherte Revisionen und zuschaltbare Modellvorschau | Vollständige geeignete Modellintegration und End-to-End-Abnahme |
| 11.11 | Revisionsgebundener Bewertungsworkflow, Vorprüfung, fiktive Bestätigung mit Sperren | Reale ärztliche Verifikation nicht implementiert/freigegeben; medizinischer Freigabestatus darf nicht automatisch gesetzt werden |
| 11.12 | SQLite V7, Historie, lokale Entwürfe mit Web Locks, Revisionsschutz | Praktische Zwei-Tab-Abnahme; kein realer Gesundheitsdatenspeicher |
| 11.13 | Sicherheitsprüfungen für Einheiten, Teilung, Zeit, Kontext, Konflikte, Revisionen | Abschließender Abgleich aller Sicherheitsfälle und Regression |
| 11.14 | dev.36 historisch: 437/438. dev.38: unveränderter aufwendiger Kalibrierungstest `test_noisy_and_persistence` vollständig bestanden; vollständige Systemmodell-/Kalibrierungsprüfungen, sechs chemische Kopplungsprüfungen und neuer Schnellpfadtest bestanden (20 gezielte Python, 110 JavaScript, 4 Struktur). Laufzeitprotokoll und numerischer Vergleich vorhanden | Vollständige Gesamtregression für aktuellen Stand sowie praktischer Browser-/Mobil-/ARM-Test offen |
| 11.15 | Technische Dokumentation, API-Hinweise und Testprotokoll dev.37 aktualisiert | Abschließende Abnahmedokumentation |
| 11.16 | Entwicklungsarchiv mit Git-Historie vorgesehen | Finales V0.10.0 erst bei erfüllten verbindlichen Kriterien |

## Abschlussprioritäten (keine neuen Komfortfunktionen)
1. Vollständigkeit der verbindlichen Planungs-, Solver-, Modell- und Sicherheitsanforderungen konkret nachweisen bzw. funktionale Lücken schließen. Keine pauschale Gleichsetzung der verallgemeinerten Testsuche mit medizinischer Unterstützung weiterer Wirkstoffe.
2. Verbleibende Python-Tests anhand eindeutiger Test-IDs durchführen; der aufwendige Kalibrierungstest ist in dev.38 ohne Abschwächen der numerischen Kriterien abgeschlossen. Bestehende Browser-/Mobil-/Raspberry-Pi-Abnahme in geeigneter Umgebung durchführen; administrative Beschränkungen nicht umgehen.
3. Erst danach finale Abnahmedokumentation, Git-Tag v0.10.0 und geprüftes vollständiges ZIP. AP-12 erst nach erfüllter technischer Abnahme. Alle unabhängigen wissenschaftlichen AP-10.1–10.9-Aufgaben und medizinischen Freigabesperren bleiben offen bzw. aktiv.

Historische Abnahmeabgleiche dev.34 und dev.35 bleiben unverändert erhalten. Keine Umdeutung früherer Testergebnisse als neue Gesamtregression.

Dev.37: Der isolierte ältere Adapter bleibt ausdrücklich ein chemischer Referenzlauf ohne Registry-Einnahmen oder klinische Wechselwirkungsmodellierung. Fiktive Optimiererbestände bleiben Teil der Revision. Kein Ersatz für die gemeinsame Einnahmeplanung.

Dev.38: rein technische Laufzeitoptimierung; keine Änderung medizinischer Modelle oder Freigabestatus. Historische Nachweise nicht als neue Gesamtregression zählen.

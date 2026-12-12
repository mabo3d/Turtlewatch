# AP-11 – technischer Zwischenstand V0.10.0-dev.2

Ausgang f39655c, V0.9.9. Ausschließlich künstliche Daten. Keine ärztliche Bestätigung, keine individuelle Prognose. Schema V7 ergänzt append-only planning_revision. Historische AP-10-Aufgaben bleiben bestehen.

## API
Alle Pfade unter `/api/v1/planning/simulations/{sid}`. POST evaluate: explizite Ereignisse mit ISO-Zeit und lokalem UTC-Offset; überprüft Zeitzone, Doppelereignisse, nominale Mengen, Bestand und ausgewählte Konflikte. POST save: append-only, erwartete revision, 409 bei Konflikt. GET history: Revisionen. POST amount-variants: vorhandener Solver, keine hypothetischen Teile oder Pausen. POST time-variants: choices mit index/times, nur entsperrte Arzneiereignisse; höchstens 256 Kombinationen, bis drei Ergebnisse, sortiert nach Anzahl unbekannter Konflikte und Einnahmezeitpunkte. Keine medizinische Eignung. POST model-run: confirm_chemical_assumptions=true; nur reine LT4/LT3-Testereignisse, 24/72/168/336 h, vorhandene systemische Engine, separate Forschungsläufe. Start ist erstes Ereignis, keine persönliche Initialisierung; keine quantitative Interaktionsmodellierung. Gerundete ABDATA-Äquivalenz getrennt von molarer Umrechnung.

## Quellen und Grenzen
Bestehende Quellen aus equivalence.py bleiben unverändert. Regelquellen: ETA https://pmc.ncbi.nlm.nih.gov/articles/PMC12323320/ und Thybon https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning/ . Regelversion AP11-research-1; keine unabhängige fachliche Prüfung. Kaffee-/Abstandschecks sind unvollständige Forschungschecks, keine umfassende medizinische Konfliktprüfung. Unbekannte Einflüsse bleiben unbekannt. Die Wissensdatenbank wurde nicht vollständig um neue versionierte Quellen ergänzt.

## Offen
AP11.02 vollständige Evidenzintegration; .03 Wiederholungsmuster und alle Einnahmezustände; .04 vollständige Regeln; .05 UI-Integration vorhandener Solver; .06 umfassende gemeinsame Optimierung; .07 vollständige Variantenbewertung; .08 unabhängige Modellvalidierung; .09 grafische Tages-/Wochenansicht, Sprachstufen; .10 gemeinsamer Zeitcursor und Moduswechsel; .11 vollständiger ärztlicher Freigabeworkflow (Sperre bleibt); .12 persistente Varianten, vollständige Wiederherstellung; .13 weitere Grenzfalltests; .14 Browser/Mobil/ARM; .15 vollständige Dokumentation; .16 finaler Tag und Abnahme. Keine Freigabe für echte Daten.

Quellen-Nachtrag: Gebrauchsinformation Thybon 20 Henning mit Revisionsstand September 2026 unter https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning?schrift=1.8 gefunden; Abschnitt 2 erneut abgleichen. Nicht automatisch als neue geprüfte Datenbankrevision importiert.

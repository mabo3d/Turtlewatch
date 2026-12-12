# AP-02 Architektur V0.3.0
Modularer Monolith: Browser (statische ES-Module, keine externen Assets), FastAPI unter /api/v1, Dienste, SQLite. Fachmodule werden später als Dienste mit expliziten Datenverträgen ergänzt; kein zweiter Optimierer oder zweite medizinische Datenbasis. Die Anwendung speichert derzeit ausschließlich Spracheinstellung und Revision. Keine Gesundheitsdaten, keine Simulation, keine Therapieentscheidung.

## Schnittstellen
- GET /: Benutzeroberfläche
- GET /api/v1/status: Version, Schema, Modulstatus und clinical_ready=false
- GET /api/v1/settings: language_level (1–3), revision
- PUT /api/v1/settings: vollständiges JSON mit language_level und aktueller revision; 409 bei Konflikt, 422 bei ungültiger Eingabe, 403 bei fremdem Origin, 415 bei falschem Medientyp.
- GET /api/v1/schema: maschinenlesbares OpenAPI-Schema.

## Zustand und Datenbank
Browserzustand zentral über createStore; SQLite ist bestätigte persistente Quelle für Einstellungen. Entwurf im Eingabefeld ist noch nicht gespeichert. Revision verhindert verlorene Änderungen zwischen Clients. Migration 0→1 transaktional; neuere unbekannte Schemata werden abgelehnt. Künftige Migrationen einzeln ergänzen und mit Bestandsdaten testen. Real-/Simulationsdaten benötigen in AP-03/08 eigene Identitäten und getrennte Schreibpfade; derzeit existieren beide nicht.

## Datenschutz und Grenzen
Start bindet ausschließlich 127.0.0.1. Hostprüfung, Originprüfung bei Schreiboperationen, JSON-Pflicht, CSP und no-store. Keine externen Dienste. Datenbank standardmäßig im Benutzerverzeichnis ~/.turtlewatch, Unix-Dateirechte 0600. Kein Login, keine Verschlüsselung, kein Mehrbenutzerbetrieb; lokale Prozesse sind nicht abgeschottet. Nicht ins LAN/Internet freigeben. Vor echten Gesundheitsdaten Bedrohungsmodell, Zugriffsschutz, Verschlüsselung und Wiederherstellung prüfen. Keine regulatorische Freigabe.

## Raspberry Pi
Architektur ohne native eigene Erweiterungen und ohne Node-Laufzeit im Betrieb. Zielvorschlag Raspberry Pi OS 64 Bit, Python 3.10+ (konkrete Paketkompatibilität und Installation auf Zielsystem noch prüfen). Testsystem x86_64/Python 3.13.5. ARM-Installation, Browser, Ressourcenbedarf, OCR und Solver nicht getestet; AP-02.09 bleibt offen.

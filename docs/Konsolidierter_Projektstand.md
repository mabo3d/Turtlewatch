# Turtlewatch – konsolidierter Projektstand

Stand: 18.12.2026  
Repository: `mabo3d/Turtlewatch`  
Arbeitsbranch: `copilot/local-alpha-dev43`

## 1. Verbindliche Zielarchitektur

Turtlewatch soll als statische Progressive Web App über GitHub Pages
bereitgestellt werden. Im regulären Betrieb benötigt die App:

- keinen eigenen Server,
- kein Python-Backend,
- keine externe Datenbank,
- keine Registrierung oder Benutzerkonten,
- kein Tracking und keine Werbung,
- keine automatische Übertragung von Gesundheitsdaten.

Gesundheitsdaten und Berechnungen verbleiben auf dem jeweiligen iPad. Zwei
iPads bleiben unabhängig. Eine Übertragung zwischen Geräten erfolgt nur durch
einen ausdrücklich ausgelösten, verschlüsselten Export und Import.

Ein Raspberry Pi oder lokaler Python-Server bleibt ausschließlich eine
optionale Entwicklungs- und Testumgebung für die älteren API-Module. Er ist
keine Voraussetzung für den vorgesehenen App-Betrieb.

## 2. Aktueller Funktionsstand

### Statische Alpha unter `pages/`

Die eingeschränkte Alpha arbeitet ohne Backend und enthält:

- lokalen AES-GCM-verschlüsselten Gerätespeicher,
- PBKDF2-SHA-256 zur Schlüsselableitung aus dem Gerätepasswort,
- verschlüsselten Export und Import,
- Testjournal,
- nominalen lokalen Testsimulator,
- Service Worker für Offline-Start und Updates,
- relative Pfade für GitHub-Pages-Unterverzeichnisse,
- Manifest und installierbare App-Symbole,
- explizite Anfrage nach dauerhafter Browser-Speicherung.

Die Alpha enthält nicht die älteren serverabhängigen Module für
Gesundheitsakte, Medikation, Einnahmeplanung, Wirkungsdatenbank und
Forschungs-APIs. Diese Einschränkung muss in der Oberfläche und Dokumentation
sichtbar bleiben.

### Umfangreicher Entwicklungsbuild unter `turtlewatch/static/`

Der umfangreichere Entwicklungsbuild enthält zusätzlich Forschungs- und
Testmodule, lokale private Simulatorfunktionen, synthetische
Hashimoto-Szenarien, Beobachtungszonen, Berichte und mehrstufige Hilfe.
Serverabhängige Module werden im statischen Pages-Modus nicht als offline
verfügbar ausgegeben.

Die beiden statischen Builds sind funktional nicht identisch. Sie dürfen nicht
als getrennte Sicherheits- oder Datenbankumgebungen unter verschiedenen
Pfaden derselben Origin behandelt werden.

## 3. Speicherung und Datenschutz

Persönliche Daten werden ausschließlich lokal im IndexedDB-Tresor gespeichert.
Der Klartext wird nicht an GitHub, GitHub Pages, einen Raspberry Pi oder ein
anderes iPad übertragen. Das Gerätepasswort wird nicht gespeichert.

Die Funktion **Datenspeicherung zulassen** bittet den Browser um persistente
Speicherung. Sie reduziert das Risiko einer automatischen Löschung bei
Speicherdruck, ersetzt aber keine Sicherung. Verschlüsselte Exporte müssen
regelmäßig erstellt und außerhalb des Browser-Speichers sicher aufbewahrt
werden.

Browser-Speicher, IndexedDB und Cache können durch iPadOS, das Löschen von
Website-Daten, das Entfernen der Home-Bildschirm-App, Speicherdruck oder
Geräteverlust verloren gehen. Ein Service Worker ist keine Datensicherung.

## 4. Update- und Deployment-Modell

GitHub Pages liefert nur Programmdateien aus. Der Service Worker cached nur
die jeweilige Programmhülle und keine Gesundheitsdaten. Updates werden
versioniert, vollständig vorbereitet und erst nach Bestätigung oder beim
Schließen alter App-Seiten aktiviert.

Die Pages-Workflows sind manuell und benötigen die Eingabe `confirm: deploy`.
Ein Push soll keine unbeabsichtigte Veröffentlichung auslösen. Vor einer
Veröffentlichung müssen Build, Zielrepository, Pages-Adresse, Berechtigungen
und Origin-Trennung separat geprüft und ausdrücklich freigegeben werden.

Testlabor und Produktiv-App benötigen unterschiedliche Origins. Zwei
Unterverzeichnisse derselben GitHub-Pages-Domain reichen dafür nicht aus, weil
IndexedDB originbezogen arbeitet.

## 5. Dokumentierte Installation auf dem iPad

1. Bestätigte HTTPS-Adresse in Safari öffnen.
2. Warten, bis die Offline-Programmhülle installiert ist.
3. **Teilen → Zum Home-Bildschirm** auswählen.
4. Die App über das neue Symbol öffnen.
5. Auf jedem iPad einen eigenen Tresor einrichten.
6. **Datenspeicherung zulassen** ausführen, sofern der Browser dies anbietet.
7. Mit künstlichen Testdaten einen Eintrag erstellen.
8. Eine verschlüsselte Sicherung exportieren und die Wiederherstellung prüfen.
9. Flugmodus aktivieren und den Offline-Start testen.

Die iPad-/Safari-Abnahme ist noch keine medizinische oder produktive
Freigabe. Es dürfen nur künstliche Testdaten verwendet werden.

## 6. Beschlüsse und offene Nachweise

DEC-007, DEC-008 und ADR-10 konnten im aktuellen flachen Checkout nicht
vollständig als Originaldokumente nachgewiesen werden. Ihre Inhalte dürfen
nicht erfunden oder als bestätigt ausgegeben werden.

Offen bleiben:

- praktische Abnahme auf beiden iPads mit Safari,
- Bestätigung einer tatsächlichen Release-Origin für die Anwendung,
- Bestätigung einer getrennten Origin für das Testlabor,
- Prüfung der Pages-Einstellungen durch den Nutzer,
- Raspberry-Pi-/ARM-Abnahme,
- medizinische, physiologische und klinische Validierung,
- endgültige Auswahl des zu veröffentlichenden Builds.

## 7. Git- und Prüfstand

Der Integrationsstand wurde im Branch `copilot/local-alpha-dev43` aufgebaut.
Der zugehörige PR wurde nach `main` erstellt und später als zusammengeführt
angezeigt. Eine Pages-Veröffentlichung wurde nicht als Teil der
Entwicklungsarbeiten ausgelöst.

Die relevanten lokalen Prüfungen umfassen:

```sh
npm test
python tests/check_project.py
python -m pytest -q
```

Fehler- und Dokumentationsprüfung müssen vor jeder weiteren Veröffentlichung
erneut ausgeführt werden. Änderungen an Code, Bedienhilfe und Dokumentation
sind gemeinsam zu pflegen.


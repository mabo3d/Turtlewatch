# Arbeitsplan: privater Simulator und späterer Realbetrieb

## Aktueller Stand

Turtlewatch hat zwei strikt getrennte Datenpfade: künstliche Forschungsdaten über Server/API/SQLite und private Gerätedaten im verschlüsselten Browser-Tresor. Private Daten werden nicht an Test-API, Raspberry Pi, GitHub oder andere Geräte übertragen.

## Aktueller Meilenstein: eigenständige App ohne RPi

Die Entwicklung konzentriert sich zunächst ausschließlich auf den Betrieb der App auf dem aktuellen Gerät. Raspberry-Pi-Installation, RPi-Netzwerkbetrieb und Tests mit einem zweiten iPad sind bis zu einem späteren Meilenstein zurückgestellt. Der RPi-Pfad bleibt dokumentiert, wird aber in dieser Phase weder als Voraussetzung noch als Abnahmekriterium verwendet.

Der private Gerätemodus berechnet nur eine nominale Wirkstoff-Exposition. `clinical_ready=false` und `forecast=null` bleiben unveränderlich. Die Server-Sperre gegen `synthetic=false` bleibt deshalb bestehen.

## Erledigt

- Erststart-Setup mit leeren Feldern und Beispiel-Platzhaltern
- AES-GCM-Verschlüsselung und Passwortprüfung
- Geräteweise Isolation ohne automatische Synchronisierung
- Reset des privaten Tresors, lokaler Entwürfe und künstlicher Serverdaten
- PWA-Manifest und Offline-Anwendungshülle
- Update-Prüfung ohne Push-Nachrichten
- RPi-Pfad `/home/Turtlewatch`, Port `8765`, Adresse `192.168.0.70`
- JavaScript- und Python-Regression ohne Testfehler

## Nächste technische Schritte

- Verschlüsselten Export/Import des privaten Tresors mit Versionsformat und AES-GCM-Integritätsprüfung ergänzt. Die Importdatei wird vor dem Ersetzen des lokalen Tresors mit dem Passwort entschlüsselt geprüft.
- Private Simulatorparameter, Benutzerfaktoren und ein verschlüsseltes Journal für Laborwerte, Medikamente, Symptome sowie Lebensmittel/Aktivitäten werden ausschließlich im Tresor gespeichert; eine Spiegelung in SQLite findet nicht statt. Fachliche Validierung und strukturierte Einheitenprüfung der privaten Einträge bleiben offen.
- Offline-UI-Abnahme auf dem aktuellen Gerät in Hoch-/Querformat und Flugmodus durchführen.
- Service-Worker-Update mit signierten Releases und Wiederherstellung bei fehlgeschlagenem Update testen.
- **Späterer RPi-Meilenstein:** Installation auf echter ARM-Hardware mit unprivilegiertem Dienstkonto, lokales HTTPS-Zertifikat für `turtlewatch.local`/`192.168.0.70` und iPad-PWA-Abnahme.

## Voraussetzungen für medizinisch relevante Funktionen

- fachlich geprüfte Präparate-, Einheiten-, Interaktions- und Laborregeln
- validiertes PK/PD-Modell mit dokumentierten Populationen, Unsicherheiten und Grenzen
- getrennte Modelle für Restfunktion, Hashimoto-Verlauf, Antikörper und relevante Einflussfaktoren
- externe Verifikation durch medizinische Fachpersonen und unabhängige Testdaten
- Datenschutz-/Sicherheitsprüfung, Bedrohungsmodell, Schlüsselverwaltung und Recovery-Konzept
- klare Produktklassifikation, Gebrauchshinweise und Freigabeprozess

Bis alle Voraussetzungen erfüllt und dokumentiert sind, darf Turtlewatch keine optimale Tablettendosis, Blutwertprognose oder Therapieänderung ausgeben.

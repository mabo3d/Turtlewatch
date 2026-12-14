# Abschlusscheckliste dev.42

## Im Repository erledigt

- [x] Verschlüsselter privater Gerätespeicher mit Passwortprüfung
- [x] Geräteweise Trennung ohne automatische Datenübertragung
- [x] Reset mit erneutem Setup
- [x] Offline-App-Shell und Service-Worker-Update
- [x] Private Simulatorparameter, Faktoren und Szenarien getrennt von Testdaten
- [x] Widget-Fenster verschieben, vergrößern und Anordnung speichern
- [x] Hilfe-Popup für jedes Hauptmodul mit Bedien- und Datenschutz-Tipp
- [x] T3-/T4-Szenarien ohne doppelte Zielwertübernahme
- [x] Automatisierte JavaScript-, Python- und Strukturprüfungen
- [x] GitHub-CI-Workflow für die automatisierten Prüfungen
- [x] RPi-Release-Manifest, Prüfsummenprüfung und Rollback vorbereitet

## Vor einer echten Geräteabnahme noch auszuführen

- [ ] PWA auf dem iPad installieren und vom Home-Bildschirm starten
- [ ] Hoch- und Querformat mit Hilfe-Popups und Widget-Anordnung prüfen
- [ ] Vollständiger Neustart im Flugmodus
- [ ] Dateneingabe, Tresor, Export und Wiederherstellung im Flugmodus
- [ ] Falsches Passwort und manipulierte Tresordatei auf dem Gerät prüfen
- [ ] Service-Worker-Update und Datenbestand nach Aktualisierung prüfen
- [ ] RPi unter `/home/Turtlewatch` auf echter ARM-Hardware installieren
- [ ] HTTPS-Zertifikat für `turtlewatch.local` und `192.168.0.70` prüfen
- [ ] RPi-Update mit gültigem und absichtlich verändertem `SHA256SUMS` testen
- [ ] Zweites iPad und Geräteisolation praktisch prüfen

## Fachliche Freigabe

Die App bleibt ein nicht-klinischer Simulator. Eine medizinische Validierung,
ärztliche Verifikation, regulatorische Einstufung und Freigabe zur
Dosisentscheidung sind nicht Bestandteil dieses technischen Entwicklungsstands.

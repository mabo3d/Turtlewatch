# Turtlewatch AP-11 – Entwicklungsstand dev.44

`dev.44` baut auf dem CI-stabilen Stand `dev.43` auf.

## Umgesetzt

- Private Beobachtungen werden vor der Verschlüsselung normalisiert und
  validiert.
- Laborwerte werden als numerischer Wert mit Einheit gespeichert.
- Tageschecks akzeptieren nur die im UI angebotenen Kategorien.
- Zeitpunkte werden in UTC normalisiert; die lokale Eingabe bleibt für die
  Anzeige verständlich.
- Die Validierungslogik ist Teil der Offline-App-Shell.

## Sicherheits- und Fachgrenze

Die Daten bleiben im verschlüsselten privaten Tresor. Die Validierung prüft nur
Format, Einheit, Zeitpunkt und erlaubte Auswahlwerte. Sie stellt keine Diagnose,
keine Kausalität und keine Dosisempfehlung fest. Der beobachtete persönliche
Wohlfühlbereich bleibt ausdrücklich eine unsichere Beobachtungszone.

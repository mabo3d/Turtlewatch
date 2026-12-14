# Offline-PWA, Datenschutz und Update-Regeln

Turtlewatch ist ein Simulator und keine Diagnose-, Therapie- oder Dosierungssoftware. Die derzeitigen medizinischen Module arbeiten ausschließlich mit künstlichen Testdaten. Ein Optimierungsergebnis darf niemals als Einnahmeempfehlung ausgegeben werden.

Jedes Gerät besitzt einen eigenen verschlüsselten Gerätespeicher. Es gibt keine automatische Synchronisierung, keine Telemetrie und keine Übertragung personenbezogener Daten an andere Geräte, den Raspberry Pi oder GitHub. Eine spätere Export-/Importfunktion muss ausdrücklich ausgelöst werden und eine verschlüsselte Datei verwenden.

Beim ersten Start öffnet sich ein Setup. Felder sind leer und enthalten nur graue Beispiel-Platzhalter. Der private Datensatz wird mit AES-GCM verschlüsselt; der Schlüssel wird aus dem Gerätepasswort per PBKDF2-SHA-256 abgeleitet. Falsche Passwörter werden abgewiesen. Das Passwort selbst wird nicht gespeichert.

`Einstellungen > App zurücksetzen` löscht den lokalen privaten Tresor, lokale Entwürfe und Optionen und startet das Setup neu. Anwendung und Service Worker bleiben erhalten.

Der Service Worker aktualisiert nur die Programmhülle. Beim Start wird nur dann nach einer Version gefragt, wenn die Option aktiviert wurde; zusätzlich gibt es eine manuelle Prüfung in den Einstellungen. Es gibt keine Push-Nachricht bei geschlossener App. Eine Installation erfolgt erst nach Bestätigung, und Benutzerdaten dürfen bei einem Versionswechsel nicht überschrieben werden.

Auf jedem weiteren iPad wird Turtlewatch separat über Safari und „Zum Home-Bildschirm“ installiert. Das Gerät erhält einen eigenen privaten Tresor. Daten werden nur über einen ausdrücklich implementierten verschlüsselten Export/Import übertragen; die Installation selbst übernimmt keine Daten von einem anderen iPad.

# Offline-PWA, Datenschutz und Update-Regeln

**Statische Alpha:** Die eigenständige Fassung unter `pages/` enthält nur den lokalen Tresor, ein einfaches Testjournal und den nominalen Testsimulator. Die unten beschriebenen umfangreicheren Funktionen beziehen sich auf die ältere Entwicklungsoberfläche und sind nicht vollständig in der Alpha verfügbar. Betrieb, Speichergrenzen und offener Freigabestand: [Alpha_GitHub_Pages.md](Alpha_GitHub_Pages.md).

In der Alpha löscht die bestätigte Funktion „Tresor auf diesem Gerät löschen“ nur den entsperrten Tresor der aktuellen Origin. Eine zwischenzeitliche Änderung schützt vor Löschung aus einer veralteten Ansicht; zuvor die verschlüsselte Sicherung exportieren.

Turtlewatch ist ein Simulator und keine Diagnose-, Therapie- oder Dosierungssoftware. Die derzeitigen medizinischen Module arbeiten ausschließlich mit künstlichen Testdaten. Ein Optimierungsergebnis darf niemals als Einnahmeempfehlung ausgegeben werden.

Der aktuelle Entwicklungsmeilenstein ist der eigenständige App-Betrieb ohne Raspberry Pi. RPi-Installation und Tests mit einem zweiten iPad sind zurückgestellt und keine Voraussetzung für die nächste lokale App-Abnahme.

Jedes Gerät besitzt einen eigenen verschlüsselten Gerätespeicher. Es gibt keine automatische Synchronisierung, keine Telemetrie und keine Übertragung personenbezogener Daten an andere Geräte, den Raspberry Pi oder GitHub. Der Export/Import wird ausdrücklich ausgelöst und verwendet eine versionierte JSON-Hülle mit weiterhin AES-GCM-verschlüsseltem Inhalt. Ein Import ersetzt den lokalen Tresor erst nach erfolgreicher Passwort- und Integritätsprüfung; die Exportdatei enthält keine lesbaren Klartextdaten.

Beim ersten Start öffnet sich ein Setup. Felder sind leer und enthalten nur graue Beispiel-Platzhalter. Der private Datensatz wird mit AES-GCM verschlüsselt; der Schlüssel wird aus dem Gerätepasswort per PBKDF2-SHA-256 abgeleitet. Falsche Passwörter werden abgewiesen. Das Passwort selbst wird nicht gespeichert.

Über **Datenspeicherung zulassen** kann der Browser um dauerhafte lokale Speicherung gebeten werden. Wird die Freigabe erteilt, sinkt das Risiko, dass iPadOS den lokalen Tresor wegen Speicherdruck entfernt. Diese Freigabe ersetzt keine Sicherung.

`Einstellungen > App zurücksetzen` löscht den lokalen privaten Tresor, lokale Entwürfe und Optionen und startet das Setup neu. Anwendung und Service Worker bleiben erhalten.

Der Service Worker aktualisiert nur die Programmhülle. Bei Änderungen an der
ausgelieferten App-Hülle wird die Shell-Cache-Version erhöht, damit installierte
PWAs nicht dauerhaft eine alte HTML-/JavaScript-Anzeige ausliefern. Beim Start
wird nur dann nach einer Version gefragt, wenn die Option aktiviert wurde;
zusätzlich gibt es eine manuelle Prüfung in den Einstellungen. Es gibt keine
Push-Nachricht bei geschlossener App. Ein wartendes Update kann bestätigt
werden oder nach dem Schließen aller alten App-Seiten automatisch aktiviert
werden; Benutzerdaten werden durch den Versionswechsel nicht überschrieben.
Vor einem Update sollte eine verschlüsselte Sicherung exportiert werden.

Das private Journal speichert Laborwerte, Medikamente, Symptome sowie Lebensmittel/Aktivitäten als verschlüsselte Beobachtungseinträge. Die Anwendung bewertet diese Einträge nicht automatisch als Diagnose oder Therapieentscheidung; Einheiten-, Assay- und fachliche Plausibilitätsprüfungen müssen vor einem Realbetrieb noch ergänzt werden.

Auf jedem weiteren iPad wird Turtlewatch separat über Safari und „Zum Home-Bildschirm“ installiert. Das Gerät erhält einen eigenen privaten Tresor. Daten werden nur über den ausdrücklich ausgelösten verschlüsselten Export/Import übertragen; die Installation selbst übernimmt keine Daten von einem anderen iPad.

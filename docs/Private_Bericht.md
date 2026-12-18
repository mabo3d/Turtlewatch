# Privater synthetischer Bericht

## Zweck

Der private Gerätespeicher bietet zwei lokale Berichtsexporte:

- HTML zur lesbaren Einsicht
- JSON zur technischen Weiterverarbeitung oder Wiederherstellung

Beide Formate werden ausschließlich aus dem entsperrten lokalen Tresor
erstellt. Der Export enthält das fiktive Profil, Journal-Einträge, den
nominalen privaten Simulator und gespeicherte Hashimoto-Szenarien mit ihren
Regelbefunden. Falls Szenarien vorhanden sind, enthält er außerdem die
Ausarbeitung des vollständigen Wertepaketvergleichs mit Distanzrangliste.

## Sicherheits- und Fachgrenzen

Der Bericht wird nicht an den Server übertragen und enthält keine unlesbar
gemachten Klartextdaten außerhalb der vom Benutzer ausdrücklich gestarteten
lokalen Dateiablage. Der verschlüsselte Tresorexport bleibt davon getrennt
und ist weiterhin das Format für eine vollständige verschlüsselte Sicherung.

Der Bericht ist mit `private-synthetic-report-v1` gekennzeichnet. Er enthält
keine Diagnose, keine Therapie- oder Dosisempfehlung und keine persönliche
Blutwertprognose. Qualitative Hinweise werden als Kontext und nicht als
Ursachennachweis ausgegeben.

## Bedienung

Nach dem Entsperren des privaten Gerätespeichers stehen in den Einstellungen
die Schaltflächen „Synthetischen Bericht (HTML)“ und „Synthetischen Bericht
(JSON)“ zur Verfügung. Ohne entsperrten Tresor wird kein Bericht erzeugt.

Die JSON-Datei ist ein lesbarer Bericht und kein verschlüsseltes Backup. Für
eine Geräteübertragung muss weiterhin „Verschlüsselten Tresor exportieren“
verwendet werden.

## Tests

Geprüft werden synthetische Kennzeichnung, Berichtsinhalte, Statusfelder,
Hashimoto-Regelbefunde und HTML-Escaping gegen ungewollte Markup-Ausführung.

# Statische Alpha: GitHub Pages und iPad

## Status und Grenzen

Diese Alpha ist vorbereitet, aber **nicht veröffentlicht oder auf einem iPad abgenommen**. Sie ist nicht medizinisch validiert; nur künstliche Testdaten verwenden. `pages/` ist eine separate statische Oberfläche: Gerätespeicher mit verschlüsseltem Export/Import, einfaches Testjournal und nominaler Testsimulator laufen lokal. Der Testsimulator liefert keine Blutwertprognose, Diagnose oder Dosierungsempfehlung. Eingaben des Simulators sind flüchtig.

Die älteren API-gestützten Module für Testakte, Tablettenoptimierung, Einnahmeplanung, Wirkungsdatenbank und Forschungsmodelle sind in der Alpha **nicht verfügbar**. Ihre Python-/SQLite-Daten werden nicht automatisch migriert. Der ältere Entwicklungsserver und die RPi-Dateien sind kein Bestandteil der Alpha und keine Voraussetzung für ihren Betrieb.

Jedes iPad hat eigenen Browser-Speicher; keine automatische Synchronisierung, Anmeldung oder Gesundheitsdatenübertragung. Eine Übernahme zwischen Geräten oder Origins ist nur über ausdrücklich gewählten verschlüsselten Export und Import möglich. Der Import ersetzt nach Passwort-/Integritätsprüfung den vorhandenen lokalen Tresor: zuerst eine Sicherung des Zielgeräts exportieren.

Unter **Gerätespeicher → Tresor auf diesem Gerät löschen** kann ein entsperrter Tresor nach Bestätigung gelöscht werden. Vorher eine verschlüsselte Sicherung exportieren und sicher aufbewahren. Gelöscht wird der gesamte Tresor einschließlich Journal und aller darin enthaltenen Angaben, nicht die Programmdateien oder der Tresor eines anderen iPads. Andere Seiten desselben Origins können denselben Tresor verwenden. Hat eine andere Ansicht den Tresor inzwischen verändert oder importiert, wird die Löschung verweigert; zum erneuten Versuch den aktuellen Stand entsperren.

## Vor einer Freigabe

- Die Originalbeschlüsse DEC-007/008 und ADR-10 sowie das beschriebene frühere Alpha-Paket waren in diesem Checkout nicht auffindbar; ihre Inhalte und Vereinbarkeit mit dieser Implementierung müssen vor Veröffentlichung geprüft werden.
- Der Zugang bestätigt `mabo3d/Turtlewatch` als privates Entwicklungsrepository. Die angegebenen Repositories `Turtlewatch-App` und `Turtlewatch-Testlabor` waren mit dem verfügbaren Zugang nicht lesbar; Ziel, Rechte, Pages-Status und tatsächliche URL sind unbestätigt.
- Testlabor und Anwendung benötigen unterschiedliche **Origins** (Schema, Host und Port). Zwei Pfade auf `mabo3d.github.io` sind dieselbe Origin und trennen IndexedDB nicht zuverlässig. Vor Veröffentlichung geeignete getrennte Hosts und ihre tatsächliche Konfiguration nachweisen.
- Kein Kopieren des privaten Repositories in ein öffentliches Ziel. Der Build enthält nur explizit erlaubte Programmdateien. Ein geeignetes Ziel und dessen Inhalt müssen vor der Veröffentlichung separat überprüft und freigegeben werden.
- Praktische Tests auf beiden iPads mit Safari und installierter Home-Bildschirm-App, einschließlich Offline-Start, Speicher, Sicherung und Update, stehen aus. Die technischen Prüfungen ersetzen keine Datenschutz-, Sicherheits- oder medizinische Abnahme.

## Build und Veröffentlichung

Zum lokalen Prüfen: `sh pages/build.sh /pfad/zu/neuem-verzeichnis`. Das Ziel darf noch nicht existieren. Ein lokaler HTTP-Testserver ist ausschließlich zum Entwickeln/Prüfen zulässig, nicht für den Betrieb erforderlich.

`.github/workflows/pages-alpha.yml` erstellt aus einer expliziten Dateiliste ein GitHub-Pages-Artefakt und veröffentlicht es **nur** nach manuellem Workflow-Start mit `confirm: deploy`; ein Push veröffentlicht nichts. Der Workflow ist auf GitHub Pages mit Quelle **GitHub Actions** ausgelegt, nicht auf „Deploy from a branch“. Er veröffentlicht in dem Repository, in dem er ausgeführt wird; er überträgt nichts automatisch nach `Turtlewatch-App`. Vor seiner Verwendung müssen Zielrepository, getrennte Origins, Beschlüsse und ausdrückliche Veröffentlichungsfreigabe geklärt sein. Pages-Aktivierung und Repository-Einstellungen erfolgen durch den Nutzer.

Daneben existiert ein anderer, umfangreicherer Entwicklungsbuild aus `turtlewatch/static` mit `deploy/build-pages.py` und `.github/workflows/pages.yml`. Auch dieser Workflow erfordert einen manuellen Start mit `confirm: deploy`. Die beiden Builds sind nicht identisch und stellen keine gegenseitige Freigabe dar; für eine spätere Veröffentlichung muss ein Build ausdrücklich ausgewählt und geprüft werden.

## Installation und Datensicherung auf jedem iPad

1. Erst nach Freigabe und Bereitstellung die bestätigte HTTPS-Adresse in Safari öffnen. Beim ersten Besuch muss eine Internetverbindung bestehen; warten, bis unter „Programmaktualisierung“ die gespeicherte Offline-Programmhülle gemeldet wird.
2. Safari-Menü **Teilen → Zum Home-Bildschirm** wählen und die App über das neue Symbol öffnen. Auf dem zweiten iPad separat wiederholen.
3. In der installierten App die Meldung zur Offline-Programmhülle erneut abwarten. Mit künstlichen Daten einen Tresor einrichten, **Datenspeicherung zulassen** ausführen (falls angeboten), eine verschlüsselte Sicherungsdatei exportieren und deren Wiederherstellung prüfen. Das Passwort sicher getrennt von der Sicherung aufbewahren; bei Verlust ist der Inhalt nicht wiederherstellbar.
4. App schließen, Flugmodus aktivieren und die installierte App erneut öffnen. Testeintrag entsperren und Simulator prüfen. Wenn dies nicht gelingt, ist das Gerät nicht offline abgenommen.

IndexedDB und Cache können durch iPadOS, Speicherdruck, Löschen von Website-Daten, Entfernen der App oder Geräteverlust verloren gehen. Safari und Home-Bildschirm-App können getrennte Speicher besitzen. Ein Service Worker ist keine Datensicherung: verschlüsselte Exporte regelmäßig an einem sicheren Ort aufbewahren und die Wiederherstellung testen.

## Updates

GitHub Pages stellt bei bestehender Internetverbindung neue Programmdateien bereit. Der Service Worker prüft beim Start sowie auf Knopfdruck; ein wartendes Update kann ausdrücklich bestätigt werden, wird aber auch automatisch aktiviert, wenn keine Seite der alten Version mehr geöffnet ist. Vor Updates eine Sicherung exportieren; nicht gespeicherte Eingaben gehen beim Neustart verloren. Ein vollständiger neuer Cache wird vor Aktivierung vorbereitet; alte Alpha-Caches werden erst danach entfernt. Die Datenbank wird vom Update nicht gelöscht. Ein unterbrochenes Update lässt die bisherige Version verwendbar, soweit der Browser ihren Cache nicht selbst entfernt hat.

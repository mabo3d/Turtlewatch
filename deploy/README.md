# Historische Raspberry-Pi-Entwicklungsumgebung

Der vorgesehene App-Betrieb benötigt keinen Raspberry Pi oder eigenen Server.
Die folgenden Angaben betreffen ausschließlich die alternative Entwicklungsumgebung und sind nicht praktisch abgenommen.

Der Installationspfad ist `/home/Turtlewatch`, der Dienst lauscht auf `0.0.0.0:8765` und ist im lokalen Netz unter `http://192.168.0.70:8765/` erreichbar. Der Installationslauf benötigt einen Benutzer mit `sudo`; die Anwendung läuft danach nicht als root. Für den iPad-Betrieb wird zusätzlich lokales HTTPS für `turtlewatch.local` und `192.168.0.70` benötigt; der geplante Ablauf steht in `docs/RPi_HTTPS_Zertifikat.md`.

```sh
sudo -E ./deploy/install-rpi.sh
```

Für ein Release erzeugt `create-release-manifest.sh /pfad/zum/release` ein deterministisches `SHA256SUMS`-Manifest. `update-rpi.sh` akzeptiert ausschließlich Releases mit diesem Manifest, verifiziert jede Datei vor dem Austausch, erstellt eine Sicherung und führt bei einem fehlschlagenden Dienststart automatisch ein Rollback durch. `/home/Turtlewatch/data` bleibt unangetastet. Eine Signaturprüfung muss vor einem produktiven GitHub-Release zusätzlich mit dem festgelegten Organisationsschlüssel ergänzt werden.

Anwendungshülle und private verschlüsselte Geräteeinstellungen bleiben lokal; API-Module, die noch den Forschungsserver verwenden, sind bei fehlendem Netzwerk nicht verfügbar und bleiben gekennzeichnet. Für den vorgesehenen Betrieb ohne eigenen PC stellt der Pi die App bereit; der private Tresor bleibt trotzdem auf dem jeweiligen iPad.

## GitHub-Pages-PWA

Der manuell und nur mit `confirm: deploy` auslösbare Workflow
`.github/workflows/pages.yml` baut aus `turtlewatch/static` eine
statische Offline-PWA. GitHub Pages liefert nur HTML, JavaScript, CSS und den
Service Worker aus; persönliche Daten werden nicht hochgeladen. Die private
PWA speichert Daten verschlüsselt im jeweiligen iPad. Serverabhängige
Testmodule werden im Pages-Betrieb ausgeblendet.

Der Pages-Build versieht die Shell-Assets mit einem Inhalts-Hash. Dadurch kann
auch eine ältere PWA-Installation die neue HTML-/JavaScript-Hülle nach einem
Deploy laden; die laufenden lokalen Tresordaten werden davon nicht verändert.
Beim lokalen Build muss `PAGES_OUTPUT` auf ein noch nicht vorhandenes
Verzeichnis zeigen; vorhandene Verzeichnisse werden nicht gelöscht.

Zielrepository, tatsächliche Pages-Adresse und getrennte Origins sind noch
nicht bestätigt. Vor einer Veröffentlichung sind ausdrückliche Freigabe und
Prüfung des erzeugten Inhalts erforderlich. Der Raspberry Pi ist nicht für
den vorgesehenen App-Betrieb erforderlich.

# Raspberry-Pi-Betrieb

Der Installationspfad ist `/home/Turtlewatch`, der Dienst lauscht auf `0.0.0.0:8765` und ist im lokalen Netz unter `http://192.168.0.70:8765/` erreichbar. Der Installationslauf benötigt einen Benutzer mit `sudo`; die Anwendung läuft danach nicht als root.

```sh
sudo -E ./deploy/install-rpi.sh
```

`update-rpi.sh` erwartet ein entpacktes, geprüftes Release. Es legt vor dem Austausch eine Sicherung an und lässt `/home/Turtlewatch/data` unangetastet. GitHub-Releases müssen vor dem Entpacken über eine SHA-256-Prüfsumme und künftig zusätzlich über eine Signatur geprüft werden.

Die iPad-PWA benötigt den Pi nicht. Anwendungshülle und private verschlüsselte Geräteeinstellungen bleiben lokal; API-Module, die noch den Forschungsserver verwenden, sind bei fehlendem Netzwerk nicht verfügbar und bleiben gekennzeichnet.

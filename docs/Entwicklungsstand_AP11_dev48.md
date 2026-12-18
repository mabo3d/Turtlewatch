# Turtlewatch – Offline-first PWA dev.48

dev.48 ergänzt eine statische GitHub-Pages-Bereitstellung für die lokale
Forschungs- und Testprototyp-Version.

## Laufzeitaufteilung

- GitHub Pages liefert nur die App-Dateien, den Service Worker und die
  Versionsinformation.
- Der private Simulator, Tageschecks, persönliche Beobachtungen, die
  Beobachtungszone und der verschlüsselte Tresor laufen auf dem jeweiligen
  iPad.
- Serverabhängige Testakte-, Forschungs- und Planungsmodule werden im
  statischen Betrieb ausgeblendet.
- Der Raspberry Pi bleibt optional. Dort kann die vollständige FastAPI-Version
  weiterhin auf Port 8765 betrieben werden.

## Datenschutz

GitHub Pages erhält keine persönlichen Eingaben. Export und Wiederherstellung
erfolgen über den verschlüsselten lokalen Tresor. Zwei iPads teilen keine
Daten und beeinflussen sich nicht.

## Bereitstellung

`.github/workflows/pages.yml` baut das Artefakt aus `turtlewatch/static` und
veröffentlicht es über GitHub Pages. Der Build setzt relative Pfade für eine
Projektseite, registriert den Service Worker am Seitenstamm und erzeugt eine
lokale `version.json` für die Updateprüfung.

Die medizinische Aussagekraft der Modelle bleibt unverändert nicht validiert;
es gibt weiterhin keine Dosisempfehlung und keine klinische Freigabe.

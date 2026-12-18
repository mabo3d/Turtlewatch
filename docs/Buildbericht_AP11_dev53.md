# Turtlewatch – Buildbericht V0.10.0-dev.55

## Ergebnis

Der Stand auf `main` wurde technisch geprüft. Es wurden ausschließlich
synthetische Testdaten und temporäre Build-/ZIP-Verzeichnisse verwendet.

| Prüfung | Ergebnis |
|---|---|
| Python-Syntax | bestanden (`python -m compileall -q turtlewatch`) |
| Java-Syntax | nicht anwendbar; das Repository enthält keinen Java-Code |
| JavaScript-Syntax | bestanden (`node --check` für JS-Dateien) |
| Projektstruktur | bestanden (`python tests/check_project.py`, 3/3) |
| JavaScript-Test-Suite | bestanden, 129/129 |
| Python-Test-Suite | bestanden, 328/328; 1 Deprecation-Warnung von Starlette/httpx |
| Clean-Build | bestanden; Pages-Artefakt mit `index.html`, `sw.js`, Manifest und `version.json` |
| ZIP-Integrität | bestanden; `unzip -t` ohne Fehler |
| Version im Pages-Artefakt | `0.10.0-dev.55` |

Der Artefaktstand ist ein lokaler Clean-Build. Er ist nicht gleichbedeutend
mit einer bereits verifizierten Live-Bereitstellung auf GitHub Pages.

## Reproduzierbare Befehle

```bash
python -m compileall -q turtlewatch
find turtlewatch tests deploy -type f -name '*.js' -print0 | xargs -0 -n1 node --check
python tests/check_project.py
npm test
PYTHONPATH=. pytest -q
python deploy/build-pages.py
```

Der ZIP-Test wurde mit einem temporären Archiv durchgeführt. Es wurde kein
Archiv mit lokalen Daten oder Datenbankdateien in das Repository aufgenommen.

## Abgrenzung

Die automatischen Tests ersetzen keine praktische iPad-/Safari-Abnahme, keinen
Raspberry-Pi-Test und keine medizinische oder klinische Validierung.

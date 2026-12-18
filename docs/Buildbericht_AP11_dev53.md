# Turtlewatch – Buildbericht V0.10.0-dev.55

## Ergebnis

Der Stand auf `main` wurde technisch geprüft. Es wurden ausschließlich
synthetische Testdaten und temporäre Build-/ZIP-Verzeichnisse verwendet.

| Prüfung | Ergebnis |
|---|---|
| Python-Syntax | bestanden (`python -m compileall -q turtlewatch`) |
| Java-Syntax | nicht anwendbar; das Repository enthält keinen Java-Code |
| JavaScript-Syntax | bestanden (`node --check` für JS-Dateien) |
| Projektstruktur | im aktuellen Checkout nicht vollständig: 2/3 Prüfungen bestanden; `test_baseline` benötigt die lokal fehlende Git-Referenz `v0.2` |
| JavaScript-Test-Suite | bestanden, 139/139 |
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

## Nachtrag: Hashimoto-Simulator

Der lokale Build enthält zusätzlich `static/hashimoto_analysis.js` und die
dynamische Analyseansicht im privaten Simulator. Die Ansicht erzeugt fiktive
Personen und synthetische TSH-/fT4-/fT3-/anti-TPO-/anti-Tg-Werte, prüft interne
Testmuster, verknüpft qualitative Wissensbasis-Hinweise und vergleicht bis zu
acht lokale Szenarien. Sie ist ausdrücklich nicht klinisch freigegeben.

Die neue Funktion ist nach der JavaScript- und Python-Regression im lokalen
Clean-Build enthalten. Der Strukturcheck bleibt wegen der fehlenden lokalen
Historienreferenz `v0.2` teilweise offen; `test_coverage` und `test_documents`
bestanden.

Der private synthetische Berichtsexport ist als HTML/JSON-Funktion enthalten;
der verschlüsselte Tresorexport bleibt davon getrennt.

Die Hashimoto-Ansicht vergleicht vollständige Wertepakete, wählt das
mathematisch ähnlichste Paket und stellt Ist-Zustand, Kandidat und ähnlichstes
Paket rot/grün/blau dar. Die Auswahl ist ausdrücklich keine medizinische
Eignungsbewertung.

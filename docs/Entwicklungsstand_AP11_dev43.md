# Turtlewatch AP-11 – Entwicklungsstand dev.43

## Ausgangspunkt

`dev.43` baut auf dem GitHub-Commit `abb84dd` (dev.42) auf. Der erste
technische Schritt behebt die CI-Voraussetzung für die historische
Projektprüfung: GitHub Actions lädt jetzt mit `fetch-depth: 0` die vollständige
Git-Historie. Damit kann `tests/check_project.py` den Baseline-Tag `v0.2`
auflösen.

## Umfang

- Keine Änderung an medizinischen Modellen, Dosislogik oder privaten Daten.
- Keine neue medizinische Freigabe.
- Die nächsten Funktionen werden auf diesem stabileren CI-Ausgangspunkt
  entwickelt.

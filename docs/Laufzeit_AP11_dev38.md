# AP-11 dev.38 – Laufzeitoptimierung des numerischen Systemmodells

## Ziel und Ausgangspunkt
Basis: Git `50dddb1` (dev.37). Der unveränderte AP-10.8-Test `test_noisy_and_persistence` war wiederholt unterbrochen worden. Ausschließlich künstliche Daten; keine klinische Kalibrierung. Keine neue Modellannahme oder Änderung am medizinischen Wissenskatalog.

Die Kalibrierung verwendet fünf unabhängige Startwerte für DOP853, 121 unabhängige Rasterintegrationen mit LSODA, eine Radau-Referenz und zusätzliche Sensitivitäts-/Unsicherheitsrechnungen. Diese Rechenaufgaben sind wissenschaftlich bzw. numerisch begründet und bleiben erhalten. Keine Cache-Abkürzung unterschiedlicher Integrationen oder Rundung der Fit-Parameter.

## Profil und implementierte Änderungen
Ein Profil der alten DOP853-Integration (30 Modellstunden, Ausgabe alle 6 Stunden, künstliche Sekretionsfaktoren 0.8/0.7, 28 Zustände inkl. Bilanzledger) ergab 7232 Aufrufe von `rhs`, 0.769 s Gesamtzeit mit Profilinstrumentierung und 0.508 s kumulative RHS-Zeit (ca. 66 %). Die Hot-Path-Optimierung betrifft `turtlewatch/systemic.py`:

- Python-Skalararithmetik für eindimensionale float64-Arrays des SciPy-Solvers statt wiederholter NumPy-Skalarzugriffe; Rückgabe unverändert float64 mit 28 Ableitungen. Für andere numerische Eingabeformen bleibt der NumPy-Skalarpfad erhalten.
- Unveränderliche Deiodinations- und orale Transferkoeffizienten sowie Potenz des festen Lag-Parameters werden einmal vorbereitet.
- Pro Funktionsaufruf werden die bereits berechnete Absorptionsrate und die Potenz des Gehirn-Regelzustands wiederverwendet; temporäre Transferlisten entfallen.
- Keine Änderung der Gleichungen, Parameter, Transfer-/Bilanzreihenfolge, Ausgabezeitpunkte, Simulationszeiträume, Integrationsverfahren oder Einstellungen: `rtol=2e-10`, `atol=2e-12`, `max_step=0.05 h`. Keine neue Abhängigkeit oder Datenbankmigration (V7).

## Messung und numerischer Vergleich
Umgebung: aktuelle Linux-x86_64-Entwicklungsumgebung; nicht Raspberry Pi. Die Ausgangsfunktion stammt aus `50dddb1:turtlewatch/systemic.py`. Die Messung wechselte im selben Python-Prozess `calibration.rhs` zwischen alter und neuer Implementierung. Je drei alternierende, nicht profilierte Laufzeitmessungen mit `time.perf_counter()`; Median. Anfangszustand `INITIAL+(0.,)*9`, Faktoren `(0.8,0.7)`, Zeiten `[0,6,12,18,24,30]`, unveränderte `calibration.trajectory`. Alle Werte in Sekunden.

| Solver | dev.37 | dev.38 | Laufzeitreduktion |
|---|---:|---:|---:|
| DOP853 | 0.6018 | 0.3842 | 36.2 % |
| LSODA | 0.1232 | 0.0520 | 57.8 % |
| Radau | 0.7761 | 0.6381 | 17.8 % |

Alle 28 Zustände an allen sechs Zeitpunkten waren in sämtlichen gemessenen Integrationen bitgleich (`np.array_equal`) zur zuvor gesicherten Referenz. Zusätzlich 500 künstliche positive Zustandskombinationen (Seed 108, Zustandsfaktoren 0.8–1.2, orale Pools 0–0.01, Sekretionsfaktoren 0.5–1, Stunden 0–336) mit alter und neuer RHS verglichen: 500/500 bitgleich, maximale absolute Abweichung 0. Der neue automatisierte Test vergleicht den float64-Schnellpfad mit dem NumPy-Skalarpfad an denselben künstlichen Zuständen und prüft unveränderten Eingabezustand. Die bestehenden unabhängigen Modellgleichungs-, Bilanz- und Solverprüfungen bleiben maßgeblich.

## Ergebnis und Grenzen
Der unveränderte Kalibrierungs- und Persistenztest wurde vollständig bestanden: pytest 51.18 s (Prozess inklusive Start 63.10 s). Es existiert keine vollständige, vergleichbare alte Laufzeitmessung dieses Gesamtworkflows; aus dem Einzelbenchmark darf keine konkrete Gesamtlaufzeitreduktion abgeleitet werden. Messwerte sind umgebungsabhängig, nicht als garantierte Beschleunigung oder klinische Validierung zu interpretieren. Die Bitgleichheit gilt für die geprüften Eingaben und aktuelle Umgebung; keine Aussage über alle ungültigen Modellzustände oder andere Plattformen. Keine Reduzierung der numerischen Kriterien, keine medizinische Freigabe. Vollständige Regression sowie praktische Browser-/Mobil-/ARM-Abnahme weiterhin offen.

Die sechs gezielten chemischen Modellkopplungsprüfungen sind ebenfalls vollständig bestanden. Insgesamt 20 eindeutige Python-Tests, 110 JavaScript-Tests und vier Strukturprüfungen in diesem Entwicklungsabschnitt.

# AP-10.7 – physiologische Forschungsidentifikation (V0.9.7)

Ausgang: e72a731 / v0.9.6. Neue API POST /api/v1/research/physiological-calibration, strikt synthetic:true und task:periodic oder calibration. Keine Patienteneingaben. Bestehende Standard-RHS bleibt mit Faktoren (1,1) identisch. Zwei Faktoren multiplizieren ausschließlich endogene Sekretionsflüsse und deren Bilanzzähler. Die Faktoren sind künstliche Testwerte, keine medizinisch bestimmte Restfunktion.

## Quellen und Grenzen
- https://github.com/biona001/Thyrosim.jl (unskalierte Gleichungen, bisherige AP106-Rekonstruktion).
- https://github.com/rchen724/pthyrosim (in vorherigen Gesprächen abgerufene Julia-Notebooks; keine erneute vollständige Prüfung in diesem Lauf; konkrete Softwarelizenz offen).
- https://doi.org/10.3389/fendo.2025.1735282 (2026-Modell, nicht portiert).
Keine fremden Notebook-Programmtexte übernommen. Keine Originalsoftware ausgeführt, keine klinischen Referenztrajektorien beschafft, keine anthropometrische Skalierung oder präparatspezifische Wirkstoffäquivalenz freigegeben. Keine automatische Optimiererkopplung. Keine neue GUI oder Persistenz für die Kalibrierung.

## Numerik
Periodische Initialisierung bei Standardsekretion, ohne orale Zufuhr: 24-h-Integration mit gleicher Phase, Bilanzzähler pro Periode auf null, skalierte Maximumsnorm mit max(abs(Originalinitialwert),1e-6), Toleranz 1e-7, maximal 180 Tage; Konvergenz nach 54 Tagen, Fehler 8.106178678217605e-8. Unabhängige erneute Tagesintegration mit Radau geprüft. Keine globale Stabilitätsgarantie.

Kalibrierung: künstliche Faktoren 0.8, 0.7, Startschätzung 0.9,0.9, Schranken 0.5 bis 1. Referenz Radau, Schätzung DOP853, gleiche physiologische Gleichungen, ursprüngliche Initialwerte (nicht periodisch eingeschwungen). Training 0,6,12,18,24,30 h; Holdout 36,42,48 h. Drei Ausgaben TSH (mIU/L), fT4/fT3 (pmol/L), Skalierung mit absoluten Anfangsausgaben. Least squares, numerische Sensitivitätsmatrix, lokale SVD-Rangprüfung. Schätzwerte 0.8000000000015594,0.6999999999989904; Rang 2, Konditionszahl 3.4926039124790518; maximaler absoluter Holdout-Fehler über numerische Ausgaben 1.304822916381454e-11 (gemischte Einheiten, kein klinisches Gütemaß). Keine statistische Unsicherheit mangels Messfehlermodell; uncertainty:null. Keine unabhängige physiologische Validierung, nur synthetische Wiedergewinnung und Solververgleich.

## Offen
Originalsoftware/Lizenz, vollständige Notebookprüfung, externe Referenzdaten, globale Identifizierbarkeit, klinische Unsicherheitskalibrierung, anthropometrische Bilanz, Medikamentenäquivalenz, GUI, Persistenz, Browser-/Pi-Abnahme. AP10.7 Teilstand. clinical_ready:false, forecast:null.

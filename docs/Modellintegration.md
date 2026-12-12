# AP-10.1 – Modellintegration, 12.12.2026

## Recherche
- DiStefano et al. 2026, https://doi.org/10.3389/fendo.2025.1735282 : Langzeit-Pythonversion bis 1000 Tage, Autoren verweisen auf https://tinyurl.com/pthyrosim (Abruf fehlgeschlagen). Kein verifizierter vollständiger Code oder Softwarelizenz.
- 2022, https://doi.org/10.3389/fendo.2022.888429 : drei Kalibrierungsdatensätze und vierter Validierungsdatensatz laut Autoren. https://github.com/biona001/Thyrosim.jl öffentlich, Verzeichnisliste ohne eindeutige Lizenzdatei. Keine unabhängige individuelle Hashimoto-Prognosevalidierung nachgewiesen.
- SimThyr https://simthyr.sourceforge.io/download.html : BSD laut Projektseite, konkrete Quellcodeversion/Lizenztext, Modellparameter, Ereigniskopplung und Referenztrajektorien noch zu prüfen.
- SPINA https://spina.sourceforge.net/manual.html : Strukturparameterschätzung, keine hier nachgewiesene dynamische Ersatzlösung.
- Hashimoto-Regelungsmodell 2023 https://pmc.ncbi.nlm.nih.gov/articles/PMC10294790/ : reduziertes Modell, Prüfung anhand virtueller Patienten; kein Nachweis klinischer individueller Vorhersage.
- Keine Originalgleichungen vollständig reproduziert, keine physiologischen Einheiten, Anfangs- oder Gleichgewichtszustände verifiziert; keine Fremdsoftware übernommen.

## Implementierung
Eigenständiger synthetischer Benchmark y=a+b exp(-k t). Alle Variablen einschließlich t dimensionslos, keine Hormon- oder Medikamentenparameter. Vier Startwerte, begrenzte least-squares-Anpassung nur auf Trainingsdaten. Analytischer Jacobian, SVD-Rangschwelle 1e-8 relativ zum größten Singulärwert, Konditionsgrenze 1e6 für Unsicherheit. Lokale Kovarianz aus SVD und Residualvarianz, approximatives nominales 95%-Vorhersageintervall mittels t-Quantil und Delta-Methode; IID-Normalannahme, keine nachgewiesene Abdeckung, keine klinische Aussage. Holdout strikt später, daher Extrapolation. Keine globale Optimalitätsgarantie. API ohne Persistenz, vorhandene Lernlaufpersistenz bleibt erhalten. Keine echte Patientendatennutzung. Die Kennzeichnung allein erkennt keine fälschlich als synthetisch markierten Daten.

## Offene Voraussetzungen
Vollständiger lizenzierter Modellstand, verifizierte Parameter und Einheiten, initiale Zustände und publizierte Referenztrajektorien; danach physiologische Kopplung, unabhängige numerische und klinische Validierung. TSH/fT4/fT3 bleiben gesperrt. Kein neuer Browserdialog, keine ARM-Prüfung.

# AP-10.5 – isolierte orale Aufnahme

Quellen (recherchiert am 12.12.2026):
- DiStefano 1979, https://pubmed.ncbi.nlm.nih.gov/426090/ — Zweipool-Modell der intestinalen Aufnahme.
- THYROSIM 2016, https://pubmed.ncbi.nlm.nih.gov/26895744/ — Gesamtkörpermodell, keine unabhängige Reproduktion hier.
- p-THYROSIM 2022, https://doi.org/10.3389/fendo.2022.888429 — Modellanpassung und Validierung an veröffentlichten Datensätzen.
- p-THYROSIM 2026, https://doi.org/10.3389/fendo.2025.1735282 — überarbeitetes Modell; konkreter neuer Quellcode nicht verifiziert.
- Julia-Repository https://github.com/biona001/Thyrosim.jl/blob/master/src/thyrosim_odes.jl, Blob 1b4fc24abd99981af5fb2e636128e055fccc1dea. Gelesen über GitHub-Schnittstelle. Keine Lizenzdatei im abgefragten Baum gefunden. Keine fremden Programmtextpassagen übernommen.

## Gleichungen und Grenzen
P'=−dP; G'=dP−(a+e)G; A'=aG; L'=eG. Zeit h. d=1.30 (T4) bzw. 1.78 (T3), a=.88, e=.12×.88=.1056, jeweils h⁻¹. Repository-Standarddial .88 skaliert den Verlust, ist nicht selbst die Bioverfügbarkeit. Anfangszustände leer, Ereignisse erhöhen P. A und L sind kumulative Bilanzzähler, keine zirkulierenden Mengen. Analytische Lösung und Superposition; A+L+P+G entspricht der nominalen Eingangssumme. Grenzwert A/Eingang=.892857142857. Keine personenbezogene oder präparatspezifische Aussage. Kein Transfer der Parameter in SimThyr: unterschiedliche Zustände, Verteilung, Bindung und Clearance; insbesondere kein Nachweis einer vollständigen gemeinsamen Stoffmengenbilanz. Keine systemische PK oder Blutwertvorhersage. Originaltrajektorien nicht reproduziert.

## API und Bedienung
POST /api/v1/research/oral-absorption: synthetic=true, duration (h), events [{hour,amount,ingredient:t4|t3}]. Mengen nominal µg. POST /api/v1/research/oral-absorption/{sid}/{rev}: synthetic=true, variant (0–2). Liest gespeicherten Solverplan, keine Schreiboperation. Keine hypothetische Teilbarkeit. Zeitpunkte 0,24,...144 h; Ausgabe bis 192 h. Separate Wirkstoffe und Bilanzfehler je Punkt; forecast=null, clinical_ready=false. Browserbereich im Simulator: Einheitsimpuls oder gespeicherte Variante, Play/Pause/Stopp, Richtung, Geschwindigkeit und Cursor. Keine medizinischen Eingaben freigegeben. Keine gemeinsame Zeitachse mit SimThyr, keine Speicherung der Aufnahmeverläufe. Bei Einheitsimpuls ist der Wirkstoff vor Berechnung auszuwählen; bei Plan zeigt die Auswahl jeweils den betreffenden Wirkstoff (der andere ist null). Kein Nachweis tatsächlicher Tablettenverfügbarkeit durch diesen Dienst.

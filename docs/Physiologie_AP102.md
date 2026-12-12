# AP-10.2 – physiologische Teilstruktur

## Quellen und Lizenz
- Dietrich et al. (2016), Calculated Parameters of Thyroid Homeostasis: Emerging Tools for Differential Diagnosis and Clinical Research, https://pmc.ncbi.nlm.nih.gov/articles/PMC4899439/ (PMID 27375554), Tabelle 1 und SPINA-GT/GD-Gleichungen. Artikel CC BY laut Publikation; eigenständige mathematische Rekonstruktion, kein kopierter Softwarecode.
- SimThyr https://simthyr.sourceforge.io/index.html nennt BSD. Konkrete Lizenzdatei nicht geprüft. Zenodo https://zenodo.org/records/6480193 nennt CLI 4.0.6, Datei SimThyr_4_0_6_CLI_Sourcecode.zip, MD5 2838e374660303dbe5ca12ca176fb4c7 (veröffentlichte, nicht selbst geprüfte Prüfsumme). Downloadversuch curl scheiterte mit DNS-Fehler. Weitere Archive https://zenodo.org/records/5812371 und https://zenodo.org/records/1304001. Repository https://github.com/jwdietrich21/simthyr sichtbar, trunk im Webabruf nicht zugänglich. Kein Originalcode übernommen.
- DiStefano et al. 2026 https://doi.org/10.3389/fendo.2025.1735282, Python-Link https://tinyurl.com/pthyrosim im Webabruf nicht zugänglich. Softwarelizenz, vollständige Parameter und Referenztrajektorien nicht verifiziert.

## Gleichungen und Einheiten
Aus den publizierten stationären SPINA-GT/GD-Bilanzen wird eigenständig eine dynamische Teilstruktur rekonstruiert. Nicht als originale SimThyr-Gleichungen bezeichnen. Q4/Q3 sind totale Konzentrationen in pmol/L; f4=Q4/F4, f3=Q3/F3. F4=1+K41*TBG+K42*TBPA, F3=1+K30*TBG. Konzentrationen für Michaelis-Menten-Term in mol/L. TSH konstant 2 mIU/L (künstlicher Testwert). Zeit in Tagen, Umrechnung 86400 s/d.

- dQ4/dt = 86400*(alphaT*GT*r*TSH/(DT+TSH)*1e12 - betaT*Q4)
- dQ3/dt = 86400*(alpha31*GD*(f4*1e-12)/(KM+f4*1e-12)*1e12 - beta31*Q3)
- alphaT=0.1 L^-1, betaT=1.1e-6 s^-1, DT=2.75 mIU/L; alpha31=0.026 L^-1, beta31=8e-6 s^-1; KM=500e-9 mol/L; K41=2e10 L/mol, K42=2e8 L/mol, K30=2e9 L/mol; TBG=300e-9 mol/L, TBPA=4.5e-6 mol/L (Tabelle 1).
- GT/GD aus künstlichem stationärem Zustand fT4=15 pmol/L, fT3=4 pmol/L, TSH=2 mIU/L abgeleitet; keine publizierten individuellen Werte. r=1 oder 0.5 als festes hypothetisches Testereignis, keine Schätzung einer realen Restfunktion. Startwerte sind daraus berechnete totale Konzentrationen, keine Originalinitialisierung von SimThyr.
- Keine separate T4-Verbrauchsbilanz der Dejodierung, direkte T3-Sekretion, dynamische TSH-Rückkopplung, orale Aufnahme, LT4/LT3-Ereignisse oder Patientenanpassung. Keine klinische Interpretation.

## Prüfung und Freigabe
DOP853, rtol 1e-12, atol 1e-10, 61 Tagespunkte. Unabhängige analytische T4-Lösung und Quadratur der T3-Faltung, absolute Toleranz 1e-8 pmol/L. Gleichgewichtstest 1e-9 pmol/L. Erster Lauf zeigte 2.55e-9 Abweichung bei T3; Solver-Toleranz verschärft, Test unverändert. Keine Reproduktion veröffentlichter Zeittrajektorien; nur mathematische Reproduktion der publizierten Gleichgewichtsbilanzen mit künstlichen Eingaben. API POST /api/v1/research/physiology-fixture akzeptiert nur synthetic=true und zwei fest kodierte Szenarien; keine medizinischen Eingaben. forecast=null, clinical_ready=false. Keine neue GUI, keine neue Migration. Klinische Freigabe bleibt gesperrt.

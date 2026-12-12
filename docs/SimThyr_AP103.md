# AP-10.3 – SimThyr deterministischer Teilport

## Herkunft und Lizenz
GitHub-Zugriff über Repository-Schnittstelle erfolgreich. CLI-Verzeichnisbaum `c31eac4f735555cb17e0422c86d69a7424aac51b`:
https://github.com/jwdietrich21/simthyr/tree/master/trunk/SimThyr%20CLI

Gelesene Originaldateien (Blob-IDs):
- simulator.pas: 1a69f726eb248f1db14c9fd7358a364de4aeecb0
- predictor.pas: a60792770cb35cc1b77f6d5dd103c78ce025cbb1
- simthyrtypes.pas: c75d9979ce3a9b33f8ea39083114be6b1393e2cf
- simthyrbaseservices.pas: 6761c34914cbee32099c6b54bd477477d505fb35
- SimThyr.lpr: a3233915d870833f197d309c3505ef928d892d0f
- license.txt: 048b233c825665bb4241250de6115917c1a33c6d

Die Lizenz ist eine zweiklauselige BSD-Lizenz; Copyright, Bedingungen und Haftungsausschluss sind in LICENSE-SimThyr.txt wiedergegeben. Der Codekopf nennt 5.0.0 (Mirage), die Versionskonstanten hingegen 4.0.6.0 (Merlion). Der Teilport wird daher anhand der Blob-ID bezeichnet, nicht als verifizierter stabiler Release. Kein vollständiger Originalarchivdownload: SourceForge SVN und Zenodo DNS-Fehler, GitHub direkter HTTP-Zugriff DNS-Timeout. Free Pascal und SVN-Client nicht vorhanden. Keine Originalbinärausführung.

## Gleichungen und Abgrenzung
Portiert sind StandardValues, SetBaseVariables (relevante Zustände), SetDerivedVariables, PT1, PT0 und die deterministischen Module SimPituitary, SimThyroidGland, SimCentralDeiodination und SimPeripheralDeiodination. TRH = 2500 * 2.76e-12 mol/L; Rauschen, Tagesrhythmus, Gleichgewichtsvorschau und externe TRH/TBG-Last deaktiviert. Kein vollständiger SimThyr-Nachbau. Reihenfolge der originalen Zustandsupdates und 100-s-Raster erhalten; Ausgabe einschließlich t=0 und t=86400 s. PT1: x_next = exp(-beta*dt)*x + (1-exp(-beta*dt))*gain*rate; Verzögerung durch FIFO mit originaler ganzzahliger Rasterung (1,32,3,36,0 Schritte für Serum-TSH, lokales TSH, T4, zentrales T3, peripheres T3). Kein kontinuierlicher ODE-Ersatz für die diskrete Originalmethode.

Parameter aus StandardValues: alphaS=.4 L^-1, betaS=2.3e-4 s^-1; alphaS2=2.6e5 L^-1, betaS2=140 s^-1 (im Original als Analogie/Schätzung dokumentiert); DH=47e-9 mol/L, DR=1e-10 mol/L, GR=1 (Skalierung), SS=100, DS=50 mU/L; GT=3.375e-12 mol/s, alphaT=.1 L^-1, betaT=1.1e-6 s^-1, DT=2.75 mU/L; GD1=2.8e-8 mol/s, GD2=4.3e-15 mol/s, alpha31=.026 L^-1, beta31=8e-6 s^-1, alpha32=1.3e5 L^-1, beta32=8.3e-4 s^-1, KM1=.5e-6 mol/L, KM2=1e-9 mol/L; k30=k31=2e9 L/mol, k41=2e10 L/mol, k42=2e8 L/mol. TBG=3e-7, TBPA=4.5e-6, IBS=8e-6 mol/L. GH und LS werden wie im Quellcode abgeleitet. Initialwerte TSH 2, lokales TSH 4 mU/L, TT4 7 µg/dL, fT4 1.3 ng/dL, TT3 130 ng/dL, fT3 3.2 pg/mL, zentrales T3 8200 pg/mL. Molmassen 776.87 und 650.97 g/mol. Freie Initialwerte entsprechen separat gesetzten Originalwerten; nach dem ersten Schritt gelten die Bindungsformeln. Keine individuellen Daten oder Zielwerte.

GT im zweiten fest definierten Test halbiert, GH bleibt unverändert. Kein validiertes Hashimoto-Verlaufsmodell. Keine orale LT4/LT3-Absorption im geprüften Simulationskern; keine Medikamentenkopplung. Der Original-Gleichgewichtsprädiktor wurde gelesen, aber nicht portiert; Initialisierung erfolgt explizit ohne previewflag. Keine klinische Freigabe. Keine neue GUI, keine Kalibrierung oder Zeitraffer-Anbindung.

## Prüfung
Separat implementierte Index-Historien-Rekurrenz statt FIFO als Vergleich (gemeinsame GH/LS-Konstanten), zwei Szenarien je 865 Punkte; analytischer PT1-Test und Einheitenprüfung, API-Sperre. Kein Vergleich mit ausgeführtem Pascal-Code oder publizierter Referenztrajektorie. Die Parameter sind aus dem Original, nicht klinisch validiert. Bestehende SPINA-Teilstruktur bleibt unverändert.

API POST /api/v1/research/simthyr-fixture, JSON {"synthetic":true,"scenario":"standard"} oder half_capacity. Andere Felder werden abgewiesen. clinical_ready=false, forecast=null. Schema V6 unverändert.

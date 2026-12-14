# Quellenrecherche Hashimoto und Schilddrüsenerkrankungen

Stand: 14.12.2026. Diese Recherche dient der Modellplanung. Sie ist keine medizinische Freigabe und ersetzt keine unabhängige fachliche Quellenprüfung.

## 1. Befund aus dem ZIP-Archiv

Im Archiv sind bereits folgende relevante Quellen und Modellfamilien dokumentiert:

| Quelle | Im Archiv gefunden | Verwendbare Idee | Nicht zulässig ohne weitere Prüfung |
|---|---|---|---|
| Jonklaas et al., ATA-Leitlinie 2014, DOI [10.1089/thy.2014.0028](https://doi.org/10.1089/thy.2014.0028) | indirekt als Leitlinienbezug | LT4 als Standardpfad, Monitoring und Unsicherheiten dokumentieren | automatische Dosisempfehlung oder individuelle Zielwertentscheidung |
| Dietrich et al. 2016, SPINA-GT/GD, [PMC4899439](https://pmc.ncbi.nlm.nih.gov/articles/PMC4899439/) | `Physiologie_AP102.md` | aus TSH/fT4/fT3 abgeleitete Forschungskennzahlen, wenn Einheiten/Assay bekannt sind | individuelle Restfunktion aus wenigen Laborwerten als gesicherte Diagnose |
| Han et al. 2016, THYROSIM, [PMID 26895744](https://pubmed.ncbi.nlm.nih.gov/26895744/) | `Systemische_PK_AP106.md`, `SimThyr_*` | ODE-Struktur, orale Impulse, Restfunktion als Szenarioparameter, Zeitreihen | Übernahme als klinisch validiertes Patientenmodell |
| Cruz-Loya et al. 2022, p-THYROSIM, [DOI 10.3389/fendo.2022.888429](https://doi.org/10.3389/fendo.2022.888429) | `Systemische_PK_AP106.md` | anthropometrische Varianten, T4- bzw. T4/T3-Vergleich, Kalibrierungsworkflow | Optimierungsergebnisse als reale Therapieanweisung |
| DiStefano et al. 2026, p-THYROSIM, [DOI 10.3389/fendo.2025.1735282](https://doi.org/10.3389/fendo.2025.1735282) | `Systemische_PK_AP106.md` | aktualisierte Modell-/iOS-Architektur als Vergleichsreferenz | Parameter-/Codeübernahme ohne geprüften Quellcode, Lizenz- und Validierungsprüfung |
| DiStefano 1979, [PMID 426090](https://pubmed.ncbi.nlm.nih.gov/426090/) | `Pharmakokinetik_AP105.md` | getrennte Aufnahme-/Verlustkompartimente | orale Aufnahme mit systemischer Wirkung gleichsetzen |
| Hersteller-Gebrauchsinformationen | `Quellen_AP11_dev8` bis `dev33` | qualitative Abstands- und Interaktionshinweise für LT4/LT3 | fehlende Zeitgrenzen oder unklare Substanzen numerisch ergänzen |

**Lücke im Archiv:** Hashimoto wird als Ursache einer primären Hypothyreose erwähnt, aber es gibt kein validiertes Modell für Autoimmunaktivität, TPO-/Tg-Antikörperverlauf, Restfunktion, Schub-/Progressionsverlauf oder die Trennung von Hashimoto und anderen Ursachen der Hypothyreose.

## 2. GitHub-Recherche

### `biona001/Thyrosim.jl`

README und Modellstruktur wurden geprüft: [Repository](https://github.com/biona001/Thyrosim.jl).

Übertragbare Ideen:

- Körpergröße, Körpergewicht und Geschlecht als anthropometrische Eingaben
- T4-Monotherapie und T4/T3-Kombination als getrennte Szenarien
- Restfunktion der Schilddrüse als expliziter Szenarioparameter
- Einnahmeintervall und Langzeit-/Kurzzeitmodus
- Sensitivitätsanalyse statt nur einer scheinbar exakten Kurve

Wichtige Einschränkung: Das Repository weist in der geprüften Fassung keine eindeutig festgestellte Lizenzdatei aus. Daher keinen Code kopieren oder portieren, bevor die Lizenz geklärt ist.

### `Goody64/pthyrosim-web`

README und Projektaufbau wurden geprüft: [Repository](https://github.com/Goody64/pthyrosim-web).

Übertragbare Ideen:

- Trennung von Java-ODE-Kern, Weboberfläche und Referenznotebooks
- Zeitmodi Stunden bis etwa 100 Tage und Tage bis etwa 1000 Tage
- patientenspezifische Parameteroberfläche
- explizite Forschungs-/Bildungskennzeichnung
- Lizenz- und Herkunftsdokumentation für THYROSIM-abgeleitete Bestandteile

Nicht direkt übernehmen: Die README beschreibt abgeleitete Originalbestandteile und eine weitere p-THYROSIM-Quelle. Vor jeder Verwendung müssen Original-Lizenzen, Copyright-Hinweise und die konkrete Codeherkunft separat geprüft werden.

### `jeanniehuang7/Thyrosim-parameter-sensitivity`

Die Suche lieferte einen nicht abrufbaren bzw. nicht vorhandenen Repository-Pfad (HTTP 404). Deshalb wurden daraus keine Parameter, Daten oder Codebestandteile übernommen.

### Bewertung anderer GitHub-Treffer

Viele Treffer sind Lehrnotizen, RAG-Daten, Blogs, Diagnostik- oder Bildanalyseprojekte. Sie können Begriffe und mögliche Datenfelder liefern, sind aber keine belastbare Quelle für Dosis-, Resorptions- oder Wirkungsparameter. Forumstexte und persönliche Erfahrungsberichte werden ausschließlich als Anforderungen für Tagebuch-/Kontextfelder betrachtet, niemals als Modellparameter.

## 3. Seriöse medizinische und wissenschaftliche Quellen

Für die nächste Quellenprüfung sind besonders relevant:

- ATA Task Force, **Guidelines for the Treatment of Hypothyroidism**, 2014, [DOI 10.1089/thy.2014.0028](https://doi.org/10.1089/thy.2014.0028): Standardpfad LT4, Grenzen von Kombinationstherapie und patientenbezogene klinische Entscheidung.
- Han et al., **THYROSIM App**, 2016, [PMID 26895744](https://pubmed.ncbi.nlm.nih.gov/26895744/): mechanistisches Forschungsmodell mit T3/T4/TSH-Zeitverläufen, oralen Impulsen und Szenarien wie Malabsorption.
- Cruz-Loya et al., 2022, [DOI 10.3389/fendo.2022.888429](https://doi.org/10.3389/fendo.2022.888429): personalisierte mechanistische Modellierung für Körper-/Geschlechtsgruppen und T4/T4+T3-Szenarien.
- DiStefano et al., 2026, [DOI 10.3389/fendo.2025.1735282](https://doi.org/10.3389/fendo.2025.1735282): neuere p-THYROSIM-Fassung und iOS-Implementierung; Parameter- und Lizenzprüfung bleibt erforderlich.
- ETA-Leitlinie zur subklinischen Hypothyreose, [PMC3923601](https://pmc.ncbi.nlm.nih.gov/articles/PMC3923601/): alters-, TSH-, Symptom- und Risikokontext als Entscheidungsfaktoren; nicht als automatischer Therapiealgorithmus verwenden.
- NICE **Thyroid disease: assessment and management**, [NG145](https://www.nice.org.uk/guidance/ng145): Struktur für Diagnose, Verlaufskontrolle und besondere Situationen; die jeweilige aktuelle Fassung muss vor Implementierung erneut geprüft werden.
- NIH Office of Dietary Supplements: [Iodine](https://ods.od.nih.gov/factsheets/Iodine-HealthProfessional/) und [Selenium](https://ods.od.nih.gov/factsheets/Selenium-HealthProfessional/): Mangel und Überversorgung als Kontextfaktoren; keine pauschalen Supplement-Dosisregeln in Turtlewatch.
- FDA/DailyMed Levothyroxin-Fachinformationen: Einnahme, Interaktionen und Einfluss von Calcium, Eisen, Säurebindern, Nahrung und weiteren Präparaten. Die konkrete Produktfassung muss pro Präparat archiviert werden.

## 4. Umsetzbare Daten- und Modellbausteine

### A. Datenqualität und Verlauf

Diese Felder sind sicher und unmittelbar sinnvoll, ohne eine Therapieempfehlung zu erzeugen:

- Diagnoseursache: Hashimoto dokumentiert/verdächtig/unbekannt, postoperative Hypothyreose, Radiojod, andere, zentral unklar
- Labor: TSH, fT4, fT3, TPO-Antikörper, Tg-Antikörper, ggf. TRAb
- Labor-Metadaten: Einheit, Referenzbereich, Assay/Labor, Zeitpunkt, Nüchternstatus, Zeit seit letzter Einnahme
- Medikation: Wirkstoff, Präparat, Stärke, verordnete Dosis, tatsächlich eingenommene Dosis, Zeitpunkt, Auslass-/Nachholereignis
- relevante Kontextstoffe: Calcium, Eisen, Magnesium, Säurebinder, PPI, Gallensäurebinder, Kaffee, Soja, Biotin
- Resorptionskontext: Zöliakie-/Magen-Darm-Diagnose, Operationen, Durchfall/Erbrechen, bekannte Malabsorption
- besondere Situationen: Schwangerschaft/Stillzeit, Alter, Gewichtsverlauf, relevante Begleiterkrankungen
- Symptome und Lebensqualität als getrennte Beobachtungen, nicht als automatisch durch TSH erklärte Wirkungen

### B. Modellstufen

1. **Daten-/Zeitlinienmodell:** Labor und Einnahmen korrekt zeitlich zuordnen; fehlende oder widersprüchliche Angaben markieren.
2. **Qualitatives Interaktionsscreening:** bereits vorhandene Regeln für Abstände und unbekannte Einflüsse erweitern; keine Wirkung in Prozent erfinden.
3. **Nicht-klinische PK-Simulation:** Aufnahme und nominale Körpermenge mit dokumentierten Unsicherheitsintervallen; keine Blutwertprognose.
4. **Forschungs-PK/PD-Modell:** p-THYROSIM/THYROSIM nur als getrennten Forschungszweig, mit Parametern, Einheiten, Quellen und Validierungsdaten.
5. **Individuelle Parameterschätzung:** nur nach ausreichenden zeitlich passenden Laborreihen, mit Unsicherheitsbereich, Out-of-sample-Prüfung und ärztlicher Interpretation.
6. **Dosisvergleich:** zunächst nur vom Benutzer vorgegebene, verordnungsnahe Szenarien vergleichen; automatische Änderungsvorschläge bleiben gesperrt.

## 5. Was nicht aus Quellen oder Foren übernommen werden darf

- TPO-/Tg-Antikörper nicht als direkte Dosisregel verwenden.
- Einzelne Erfahrungsberichte zu „optimalem TSH“, Nahrungsmitteln oder Supplements nicht quantifizieren.
- Keine pauschale Wirkung von Vitamin D, Selen, Jod, Ashwagandha, Tyrosin oder „Thyroid support“ modellieren.
- Keine feste Zielspanne aus einem fremden Labor oder Blog übernehmen.
- Keine LT3-Kombination oder Einnahmepause automatisch empfehlen.
- Keine Werte verschiedener Assays ohne Einheit, Referenzbereich und Laborzeitpunkt vergleichen.
- Keine Hashimoto-Progressionskurve aus Antikörperhöhe allein ableiten.

## 6. Priorisierter Arbeitsplan

| Priorität | Arbeitspaket | Ergebnis | Freigabekriterium |
|---:|---|---|---|
| 1 | Quellenregister mit DOI/URL, Dokumentstand, Lizenz, Evidenztyp | reproduzierbare Quellenbasis | zweite unabhängige Prüfung jeder Modellquelle |
| 2 | private Datenstruktur und verschlüsselter Export/Import | personenbezogene Daten bleiben gerätegebunden | Recovery-, Reset- und falsches-Passwort-Tests |
| 3 | Labor-/Einnahme-Zeitlinie und Datenqualitätsregeln | belastbare Eingangsparameter | Einheiten-, Assay-, Zeit- und Missingness-Tests |
| 4 | Interaktions- und Resorptionskontext | nachvollziehbare Hinweise ohne Prozentwirkung | jede Regel mit Quelle, Richtung, Gültigkeit und Unsicherheit |
| 5 | Forschungs-PK/PD-Adapter | getrennte reproduzierbare Modellläufe | Referenztrajektorien und Einheitenbilanz |
| 6 | Hashimoto-spezifisches Progressionsmodul | Szenario statt Diagnoseautomat | externe Fachprüfung und Validierung an unabhängigen Daten |
| 7 | Szenariovergleich und Optimierer | nur transparente, begrenzte Was-wäre-wenn-Vergleiche | keine autonome Dosisänderung, Unsicherheit sichtbar |
| 8 | iPad-/RPi-/Offline-Abnahme | realistische Bedienung und Datensicherheit | Flugmodus, Reset, Update, Backup/Recovery und ARM-Test bestanden |

Der derzeit sinnvollste nächste Implementierungsschritt ist daher nicht die Freischaltung einer „optimalen Dosis“, sondern die belastbare Zeitlinie aus Labor-, Einnahme- und Kontextdaten mit Quellen- und Unsicherheitsanzeige.

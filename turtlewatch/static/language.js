// Presentation-only catalog. Never use language level to derive a medical status,
// numeric parameter, rule, source, or eligibility decision.
export const levelIndex=level=>[1,2,3].includes(level)?level-1:1;
export const wording=(level,...choices)=>choices[levelIndex(level)];
let committedLevel=2;
let committedDisplayLanguage='de';
export const currentLanguage=()=>committedLevel;
export const displayLanguage=()=>committedDisplayLanguage;
export function commitLanguage(level){
 if(![1,2,3].includes(level))throw Error('Ungültige Verständlichkeitsstufe');
 const changed=committedLevel!==level;committedLevel=level;return changed;
}
export function commitDisplayLanguage(value){
 if(!['de','en','original'].includes(value))throw Error('Ungültige Anzeigesprache');
 const changed=committedDisplayLanguage!==value;committedDisplayLanguage=value;
 if(typeof document!=='undefined'){
  document.documentElement.lang=value==='en'?'en':'de';
  document.documentElement.dataset.twDisplayLanguage=value;
 }
 return changed;
}
const descriptions={
 settings:['Alltagssprache mit bildhaften Hilfsbegriffen.','Medizinische Begriffe mit verständlichen Erläuterungen.','Fachlich differenzierte Erläuterungen.'],
 overview:['Die Module zeigen unterschiedliche Teile der künstlichen Testanwendung.','Modulübersicht der synthetischen Entwicklungsumgebung.','Modulübersicht der synthetischen Forschungs- und Testimplementierung.'],
 health:['Laborwerte (Messwerte) mit Vergleichsgrenzen und Herkunft.','Laborbefunde mit Referenzbereichen, Zeitpunkten und Prüfstatus.','Befundbezogene Messgrößen mit Originaleinheit, Referenzintervall und Provenienz.'],
 controls:['Stellgrößen verändern und die abhängige Anzeige beobachten.','Testbedienelemente mit Grenzwerten, Sperren und abhängigen Anzeigen.','Numerische Testeingaben mit Schrittweite, Wertebereich und Zustandsbindung.'],
 medications:['Testpräparate, Wirkstoffmengen und Tablettenteile verwalten.','Synthetische Medikamentenverwaltung mit Präparatstärke und Teilbarkeitsregeln.','Präparatspezifische nominale Wirkstoffmengen, Einheiten und Teilbarkeitsregeln verwalten.'],
 optimizer:['Rechnerisch passende Tabletten und Teilstücke für eine Testmenge suchen.','Mathematische Mengenoptimierung mit Teilbarkeit, Sollabweichung und Vorräten.','Diskrete Mengenoptimierung unter Teilbarkeits- und Vorratsbedingungen; nominale Sollabweichung.'],
 knowledge:['Belegte Angaben und ihre Quellen nachlesen; offene Fragen bleiben sichtbar.','Wissenschaftliche Wirkungsdatenbank mit Quellen, Prüfstatus und Unsicherheiten.','Versionierter Forschungswissenskatalog mit Provenienz, Gültigkeitsbedingungen und Unsicherheiten.'],
 sandbox:['Im Testbetrieb Werte verändern, ohne Ausgangsdaten zu überschreiben.','Revisionsgebundene Simulation mit getrennten Ausgangsdaten und hypothetischen Szenarien.','Isolierte synthetische Szenariorevisionen mit getrennten Modellzuständen und Ausgangsdaten.'],
 research:['Rechenmodelle mit künstlichen Daten ausprobieren und vergleichen.','Prognoseforschung mit synthetischen Daten und getrennten Prüfdatensätzen.','Numerische Modellprüfung anhand synthetischer Trainings- und Holdout-Datensätze.'],
 planning:['Testplan: Tablettenmengen und Uhrzeiten ausprobieren, ohne echte Einnahmen zu ändern.','Hypothetische Einnahmeplanung mit Mengenoptimierung und Wechselwirkungsprüfung.','Begrenzte Mehrwirkstoff-Kandidatensuche mit nominalen Stoffmengen, Konfliktfiltern und versionierten Forschungsvarianten.'],
 simthyr:['Ein künstlicher Regelkreis zeigt berechnete Schilddrüsenhormonwerte.','Physiologisches Forschungsmodell mit Rückkopplung der Schilddrüsenhormone.','SimThyr-Forschungsmodell mit physiologischen Zustandsgrößen und Rückkopplung.'],
 systemic:['Berechnete Aufnahme, Verteilung und Abbau im künstlichen Körpermodell betrachten.','Systemische LT4-/LT3-Pharmakokinetik im synthetischen Forschungsmodell.','Systemische pharmakokinetische LT4-/LT3-Forschungsrekonstruktion.'],
 absorption:['Die modellierte Aufnahme (Übertritt des Wirkstoffs) über die Zeit betrachten.','Isolierte nominale LT4-/LT3-Resorption im Forschungsmodell.','Isoliertes nominales Resorptionsmodell; keine klinische Bioverfügbarkeitsbestätigung.'],
 timeline:['Abläufe im Zeitraffer ansehen; das Lernmodell ist keine Blutwertvorhersage.','Zeitabhängiges Lernmodell mit gemeinsamem Zeitcursor; keine Blutwertprognose.','Zeitabhängiges didaktisches Modell mit synchronisierter Zeitkoordinate; keine klinische Prognose.'],
 calibration:['Rechenwerte an künstliche Messdaten anpassen und getrennt prüfen.','Physiologische Modellkalibrierung anhand synthetischer Daten.','Numerische Parameterschätzung und Modellprüfung mit synthetischen verrauschten Daten.'],
 reference:['Ein künstlicher Referenzfall dient zum Vergleich von Modellberechnungen.','p-THYROSIM-Forschungsreferenz für einen künstlichen Modellvergleich.','p-THYROSIM-Originalnotebook-Referenz zur numerischen Vergleichsprüfung.'],
 knowledge_numeric:['Zahlenangabe aus der Quelle; Gültigkeitsbedingungen beachten.','Quantitative Quellenangabe mit dokumentierten Anwendungsbedingungen.','Quantitativer Evidenzeintrag; keine Übertragbarkeit außerhalb der dokumentierten Population und Bedingungen ableiten.'],
 knowledge_qualitative:['Hinweis ohne Zahlenwert; Stärke und Zeitpunkt nicht daraus ableiten.','Qualitative Quellenangabe ohne hinterlegten Zahlenwert.','Qualitativer Evidenzeintrag ohne quantitative Parametrisierung.'],
 chemical:['Wirkstoffmengen chemisch vergleichen; daraus folgt keine gleiche medizinische Wirkung.','Chemische Nominaläquivalenz und systemischer Testlauf; keine klinische Bioäquivalenz.','Stoffmengenbezogene chemische Äquivalenz im Forschungsmodell; kein klinischer Bioäquivalenznachweis.'],
};
const descriptionsEn={
 settings:['Plain-language explanations with illustrative terms.','Medical terms with clear explanations.','Technically differentiated explanations.'],
 overview:['The modules show different parts of the synthetic test application.','Overview of the synthetic development environment.','Overview of the synthetic research and test implementation.'],
 health:['Laboratory values with comparison ranges and origin.','Laboratory findings with reference ranges, timestamps and review status.','Finding-related measurements with original unit, reference interval and provenance.'],
 controls:['Change controls and observe the dependent display.','Test controls with ranges, locks and dependent displays.','Numerical test inputs with step size, range and state binding.'],
 medications:['Manage test products, ingredient amounts and tablet pieces.','Synthetic medication management with product strength and divisibility rules.','Manage product-specific nominal ingredient amounts, units and divisibility rules.'],
 optimizer:['Search for tablets and pieces that mathematically fit a test amount.','Mathematical quantity optimization with divisibility, deviation and stock.','Discrete quantity optimization under divisibility and stock constraints; nominal target deviation.'],
 knowledge:['Read documented information and its sources; open questions remain visible.','Scientific effects database with sources, review status and uncertainty.','Versioned research knowledge catalog with provenance, validity conditions and uncertainty.'],
 sandbox:['Change values during testing without overwriting baseline data.','Revision-bound simulation with separate baseline data and hypothetical scenarios.','Isolated synthetic scenario revisions with separate model states and baseline data.'],
 research:['Try and compare calculation models with synthetic data.','Forecast research with synthetic data and separate evaluation sets.','Numerical model evaluation using synthetic training and holdout datasets.'],
 planning:['Test plan: try tablet amounts and times without changing real intake.','Hypothetical intake planning with quantity optimization and interaction screening.','Limited multi-ingredient candidate search with nominal quantities, conflict filters and versioned research variants.'],
 simthyr:['A synthetic control loop shows calculated thyroid hormone values.','Physiological research model with thyroid hormone feedback.','SimThyr research model with physiological state variables and feedback.'],
 systemic:['View calculated absorption, distribution and elimination in the synthetic body model.','Systemic LT4/LT3 pharmacokinetics in the synthetic research model.','Systemic pharmacokinetic LT4/LT3 research reconstruction.'],
 absorption:['View modeled absorption over time.','Isolated nominal LT4/LT3 absorption in the research model.','Isolated nominal absorption model; no clinical bioavailability confirmation.'],
 timeline:['View sequences in accelerated time; the learning model is not a blood-value forecast.','Time-dependent learning model with a shared time cursor; no blood-value forecast.','Time-dependent educational model with synchronized time coordinate; no clinical forecast.'],
 calibration:['Fit calculated values to synthetic measurements and evaluate them separately.','Physiological model calibration using synthetic data.','Numerical parameter estimation and model evaluation with synthetic noisy data.'],
 reference:['A synthetic reference case is used to compare model calculations.','p-THYROSIM research reference for a synthetic model comparison.','p-THYROSIM original notebook reference for numerical comparison.'],
 knowledge_numeric:['Numeric source statement; observe validity conditions.','Quantitative source statement with documented application conditions.','Quantitative evidence entry; do not infer transferability beyond the documented population and conditions.'],
 knowledge_qualitative:['Non-numeric note; do not infer strength or timing from it.','Qualitative source statement without a stored numeric value.','Qualitative evidence entry without quantitative parameterization.'],
 chemical:['Compare ingredient amounts chemically; this does not imply equal medical effect.','Chemical nominal equivalence and systemic test run; no clinical bioequivalence.','Substance-quantity chemical equivalence in the research model; no clinical bioequivalence evidence.']
};
// Safety suffix is intentionally identical at every level.
const researchKeys=new Set(['health','medications','optimizer','knowledge','sandbox','research','planning','simthyr','systemic','absorption','timeline','calibration','reference','chemical','knowledge_numeric','knowledge_qualitative']);
export const descriptionKeys=Object.freeze(Object.keys(descriptions));
export function explanation(key,level=currentLanguage()){
 if(!Object.hasOwn(descriptions,key))return 'Erläuterung nicht hinterlegt.';
 const catalog=displayLanguage()==='en'?descriptionsEn:descriptions;
 return wording(level,...catalog[key])+(researchKeys.has(key)?(displayLanguage()==='en'?' Test/research only – no medical approval.':' Nur Test/Forschung – keine medizinische Freigabe.'):'');
}
export function renderLanguage(root,level=currentLanguage()){
 for(const el of root.querySelectorAll('[data-tw-explanation]'))el.textContent=explanation(el.dataset.twExplanation,level);
}
export function variantLine(summary,explanationText){
 return `${summary.events} Medikamentenereignisse · ${explanationText} · Verbrauch (Halb-Einheiten): ${JSON.stringify(summary.consumption)}`;
}

// The status text describes the implemented test surface, not clinical readiness.
const moduleNotes={
 'Lokaler Simulator':['Lokal verfügbar; künstliche Szenarien','Lokaler Simulator mit verschlüsseltem Gerätespeicher verfügbar','Lokale synthetische Szenarien, Tageschecks und Vergleichsauswertung verfügbar'],
 'Privater Gerätespeicher':['Lokal verschlüsselt verfügbar','Lokaler verschlüsselter Gerätespeicher verfügbar','Lokaler AES-GCM-Tresor mit Import und Export verfügbar'],
 'Tageschecks und Beobachtungszone':['Lokale Beobachtung verfügbar','Tageschecks und beobachtete Zone lokal verfügbar','Lokale zeitliche Beobachtung ohne medizinischen Zielbereich verfügbar'],
 'Verschlüsselter Export/Import':['Lokaler Tresor-Export verfügbar','Verschlüsselter lokaler Export und Import verfügbar','Vollständiger verschlüsselter Gerätespeicher-Export und -Import verfügbar'],
 Gesundheitsakte:['Test-Gesundheitsakte verfügbar','Synthetische Gesundheitsakte verfügbar','Synthetische Ereignisakte mit Revisionen'],
 Medikamente:['Test-Medikamente verwalten','Synthetische Medikamentenverwaltung','Synthetische Präparat-, Plan- und Bestandsverwaltung'],
 Tablettenoptimierung:['Tablettenmengen rechnerisch vergleichen','Mathematische Testvarianten','Diskrete nominale Mengenoptimierung'],
 Simulator:['Getrennte Testbereiche; Modell offen','Revisionsgebundene Testsimulation','Synthetische Szenarien und Forschungsmodelle'],
 Wirkungsdatenbank:['Quellenkatalog – keine Freigabe','Versionierter Forschungswissenskatalog','Versionierter Evidenzkatalog ohne Modellfreigabe'],
 Blutwertprognose:['Nur Rechenforschung; keine persönliche Vorhersage','Forschungsmodelle; keine validierte Prognose','Forschungsmodelle ohne individuelle/klinische Prognosevalidierung'],
 Einnahmeplanung:['Test-Einnahmeplanung verfügbar','Hypothetische Einnahmeplanung verfügbar','Synthetische Mehrwirkstoffplanung mit Screening'],
 Datensicherung:['Testentwürfe lokal sichern; vollständige Sicherung offen','Lokale Testentwürfe; vollständige Datensicherung offen','Lokale Entwurfszwischensicherung; vollständiger Sicherungsworkflow offen'],
};
const moduleNotesEn={
 'Lokaler Simulator':['Available locally; synthetic scenarios','Local simulator with encrypted device storage available','Local synthetic scenarios, daily check-ins and comparison analysis available'],
 'Privater Gerätespeicher':['Available locally and encrypted','Local encrypted device storage available','Local AES-GCM vault with import and export available'],
 'Tageschecks und Beobachtungszone':['Local observation available','Daily check-ins and observed zone available locally','Local time-linked observation without a medical target range available'],
 'Verschlüsselter Export/Import':['Local vault export available','Encrypted local export and import available','Complete encrypted device-vault export and import available'],
 Gesundheitsakte:['Synthetic health record available','Synthetic health record available','Synthetic event record with revisions'],
 Medikamente:['Manage test medications','Synthetic medication management','Synthetic product, plan and stock management'],
 Tablettenoptimierung:['Compare tablet quantities mathematically','Mathematical test variants','Discrete nominal quantity optimization'],
 Simulator:['Separate test areas; model open','Revision-bound test simulation','Synthetic scenarios and research models'],
 Wirkungsdatenbank:['Source catalog – no approval','Versioned research knowledge catalog','Versioned evidence catalog without model approval'],
 Blutwertprognose:['Calculation research only; no personal forecast','Research models; no validated forecast','Research models without individual or clinical forecast validation'],
 Einnahmeplanung:['Test intake planning available','Hypothetical intake planning available','Synthetic multi-ingredient planning with screening'],
 Datensicherung:['Save test drafts locally; complete backup open','Local test drafts; complete backup open','Local draft backup; complete backup workflow open']
};
export function moduleNote(name,level=currentLanguage()){
 if(!Object.hasOwn(moduleNotes,name))return displayLanguage()==='en'?'Open – not implemented':'Offen – nicht implementiert';
 return wording(level,...(displayLanguage()==='en'?moduleNotesEn[name]:moduleNotes[name]));
}
const severities={hard:['Verbindlicher Konflikt','Harte Nebenbedingung','Verletzte harte Nebenbedingung'],evidence:['Belegter Prüfhinweis','Quellenbezogener Konflikt','Evidenzbasierte Screening-Verletzung'],unknown:['Ungeklärter Einfluss','Nicht ausreichend bewertbar','Ungeklärter Regelbefund'],preference:['Rechenwunsch','Optimierungswunsch','Nachrangiges Optimierungsziel']};
const severitiesEn={hard:['Binding conflict','Hard constraint','Violated hard constraint'],evidence:['Documented review note','Source-linked conflict','Evidence-based screening violation'],unknown:['Unresolved influence','Insufficiently assessable','Unresolved rule finding'],preference:['Calculation request','Optimization request','Secondary optimization objective']};
const interactionTypes={clinical_effect:['Mögliche Wirkungsänderung (Ursache offen)','Klinischer Wechselwirkungshinweis (Mechanismus offen)','Qualitativer klinischer Interaktionshinweis ohne gesicherten Mechanismus'],pharmacokinetic:['Aufnahme/Verarbeitung','Pharmakokinetik','Pharmakokinetische Interaktion'],pharmacodynamic:['Wirkungsänderung','Pharmakodynamik','Pharmakodynamischer Prüfhinweis'],lab_analytical:['Messwertstörung','Laboranalytische Interferenz','Laboranalytische Interferenz (kein physiologischer Faktor)']};
const interactionTypesEn={clinical_effect:['Possible effect change (cause open)','Clinical interaction note (mechanism open)','Qualitative clinical interaction note without a confirmed mechanism'],pharmacokinetic:['Absorption/processing','Pharmacokinetics','Pharmacokinetic interaction'],pharmacodynamic:['Effect change','Pharmacodynamics','Pharmacodynamic review note'],lab_analytical:['Measurement disturbance','Analytical laboratory interference','Analytical laboratory interference (not a physiological factor)']};
export function severityLabel(code,level=currentLanguage()){return Object.hasOwn(severities,code)?wording(level,...(displayLanguage()==='en'?severitiesEn[code]:severities[code])):(displayLanguage()==='en'?'Unclassified':'Nicht klassifiziert');}
export function interactionLabel(code,level=currentLanguage()){return Object.hasOwn(interactionTypes,code)?wording(level,...(displayLanguage()==='en'?interactionTypesEn[code]:interactionTypes[code])):(displayLanguage()==='en'?'Interaction type unclassified':'Interaktionstyp nicht klassifiziert');}

// The display language is deliberately separate from the three explanation
// levels above.  These are presentation strings only: values, units, source
// evidence, identifiers and user-entered content are never translated.
const DISPLAY_EN=Object.freeze(new Map([
 ['Entwicklungsversion','Development version'],['Globaler Simulator AN/AUS','Global simulator ON/OFF'],
 ['Nur künstliche Testdaten! Keine medizinisch validierte Anwendung. Keine echten Gesundheitsdaten eingeben.','Synthetic test data only! Not medically validated. Do not enter real health data.'],
 ['Übersicht','Overview'],['Test-Gesundheitsakte','Test health record'],['Simulator','Simulator'],['Test-Simulation','Test simulation'],['Medikamente','Medications'],['Einstellungen','Settings'],['Bedienelemente','Controls'],['Tablettenoptimierung','Tablet optimization'],['Wirkungsdatenbank','Effects database'],['Prognoseforschung','Forecast research'],['Einnahmeplanung (Test)','Intake planning (test)'],['Module','Modules'],
 ['Verständlichkeitsstufe','Comprehension level'],['1 · Anschaulich','1 · Plain language'],['2 · Medizinisch verständlich','2 · Medically clear'],['3 · Fachlich differenziert','3 · Technical detail'],
 ['Die neue Stufe gilt modulübergreifend nach erfolgreichem Speichern.','The new level applies across modules after a successful save.'],['Speichern','Save'],['Neu laden','Reload'],['Sprache','Language'],['Deutsch','German'],['Original','Original'],
 ['Testbereich','Test scope'],['Aktualisieren','Refresh'],['Neuen künstlichen Testbereich erstellen','Create synthetic test scope'],['Ausgangsakte','Baseline record'],['Künstlichen Laborwert hinzufügen','Add synthetic laboratory value'],['Korrekturhistorie anzeigen','Show correction history'],['Künstlichen Laborwert frei erfassen / korrigieren','Enter / correct synthetic laboratory value'],
 ['Test-Messgröße (TEST-…)','Test measurement (TEST-…)'],['Wert (Dezimalpunkt)','Value (decimal point)'],['Originaleinheit','Original unit'],['Referenz unten (optional)','Lower reference (optional)'],['Referenz oben (optional)','Upper reference (optional)'],['Medizinischer Zeitpunkt','Medical timestamp'],['Test-Quelle (TEST-…)','Test source (TEST-…)'],['Prüfstatus (Test)','Review status (test)'],['Ungeprüft','Unreviewed'],['Bestätigt (Test)','Confirmed (test)'],['Abgelehnt','Rejected'],['Vorgänger-ID (optional)','Predecessor ID (optional)'],['Neuer Eintrag','New entry'],['Künstlichen Laborwert speichern','Save synthetic laboratory value'],['Weitere Einträge laden','Load more entries'],
 ['Wiederverwendbare Bedienelemente','Reusable controls'],['Technische Demonstration, keine medizinische Stellgröße.','Technical demonstration, not a medical control variable.'],['Technische Details','Technical details'],['Grenzen 0–10, Schrittweite 0,5. Originalwert 5. Keine Speicherung medizinischer Daten.','Range 0–10, step 0.5. Original value 5. No medical data is stored.'],
 ['Medikamente · ausschließlich Testdaten','Medications · synthetic test data only'],['Dokumentation, keine Dosierungsempfehlung. Mengen sind nominale Tablettenäquivalente, nicht tatsächliche Reststücke.','Documentation only, not a dosage recommendation. Quantities are nominal tablet equivalents, not physical remaining pieces.'],['Datenbereich','Data scope'],['Testakte','Test record'],['Testsimulation','Test simulation'],['Testbereich auswählen (zuvor in Gesundheitsakte anlegen)','Select test scope (create it in the health record first)'],['Wirkstoff','Ingredient'],['Präparat / Stärke','Product / strength'],['Herstellerbeleg','Manufacturer evidence'],['Tablettenäquivalente (Schritt 0,5)','Tablet equivalents (step 0.5)'],['Wiederkehrender Testplan','Recurring test plan'],['Präparat zum Plan hinzufügen','Add product to plan'],['Planstatus','Plan status'],['Beginn / Projektionsbeginn','Start / projection start'],['Ende (optional)','End (optional)'],['Uhrzeiten, durch Komma getrennt (lokale Kalenderzeit)','Times, comma-separated (local calendar time)'],['Wochentage','Weekdays'],['Mo','Mon'],['Di','Tue'],['Mi','Wed'],['Do','Thu'],['Fr','Fri'],['Sa','Sat'],['So','Sun'],['Intervall in Kalendertagen ab Beginn','Interval in calendar days from start'],['Korrektur eines bestehenden Plans (optional)','Correction of an existing plan (optional)'],['Neuer Plan / Auswahl zurücksetzen','New plan / reset selection'],['Testplan speichern','Save test plan'],['Einzelereignis / Bestand','Single event / stock'],['Ereignisstatus','Event status'],['Zeitpunkt (lokal)','Timestamp (local)'],['Testereignis speichern','Save test event'],['Rechnerische Reichweite · 30 Tage','Calculated coverage · 30 days'],['Historie / Bestand / Projektion','History / stock / projection'],
 ['Mathematischer Tablettenteiler – nur Testdaten','Mathematical tablet splitter – synthetic test data only'],['Keine medizinische Empfehlung. Keine bestätigten Pausenregeln.','No medical recommendation. No validated pause rules.'],['Hypothetische Teilbarkeit','Hypothetical divisibility'],['Bezugszeitraum','Reference period'],['Woche','Week'],['Tag','Day'],['Nulltage rein mathematisch erlauben','Allow zero-dose days for mathematical purposes only'],['Bestand als harte Grenze','Enforce stock as a hard limit'],['Maximale Teile pro Tag','Maximum parts per day'],['Gewichte (0–10)','Weights (0–10)'],['Tagesabweichung','Daily deviation'],['Ganze Tabletten','Whole tablets'],['Reststücke','Remaining pieces'],['Fehlbestand','Stock shortage'],['Nulltage','Zero-dose days'],['Teilungsaufwand','Splitting effort'],
 ['Wissenschaftliche Wirkungsdatenbank','Scientific effects database'],['Quellenextraktion – nicht medizinisch oder für Prognosen freigegeben.','Source extraction – not approved for medical use or forecasts.'],['Alle','All'],['Schilddrüse','Thyroid'],['Simulator · ausschließlich künstliche Daten','Simulator · synthetic data only'],['Simulator AUS','Simulator OFF'],['Neues Szenario (Simulator AN)','New scenario (simulator ON)'],['Gespeichertes Szenario','Saved scenario'],['Geschützte Originalwerte (Snapshot)','Protected original values (snapshot)'],['Gemeinsame Zeitachse der Modellansichten','Shared timeline for model views'],['Gemeinsame Modellzeit: 0.00 h','Shared model time: 0.00 h'],['Fiktive Laborwerte – manuelle Eingaben, keine Prognose','Fictional laboratory values – manual input, no forecast'],['Fiktive Medikation','Fictional medication'],['Lokalen Testentwurf wiederherstellen','Restore local test draft'],['Lokalen Testentwurf mit neuer Revision abgleichen','Reconcile local test draft with new revision'],['Lokale Sicherung verwerfen','Discard local backup'],['Einzelwirkstoffvorgabe aus Planungsentwurf kopieren','Copy single-ingredient request from planning draft'],['Medikamenteneingabe sperren','Lock medication input'],['Mathematische Sollmenge','Mathematical target amount'],['Nominale Menge','Nominal amount'],['Stellwert','Control value'],['Rein mathematische Nulltage','Purely mathematical zero-dose days'],['Revision speichern','Save revision'],['Gespeicherten Stand neu laden','Reload saved state'],['Historie','History'],['Revision wiederherstellen','Restore revision'],['Vergleich','Compare'],['🧬 Hashimoto-Simulator · fiktive Blutwerte und Vergleichsanalyse','🧬 Hashimoto simulator · fictional laboratory values and comparison analysis'],['🧪 Neue synthetische Blutwerte generieren','🧪 Generate new synthetic laboratory values'],['Szenario im verschlüsselten Tresor speichern','Save scenario in encrypted vault'],['Analyse und mögliche Kontexte','Analysis and possible contexts'],['📉 Vergleichsdarstellung','📉 Comparison view'],['Mit früherem Szenario vergleichen','Compare with earlier scenario'],['Regelbasis und Grenzen','Rule basis and limits'],['Fiktive Person','Fictional person'],['Laborwert-Konstellation','Laboratory value constellation'],['Messgröße','Analyte'],['Wert','Value'],['Einheit','Unit'],['Synthetische Testgrenze','Synthetic test limit'],['nur Anzeige','display only'],['unter Testgrenze','below test limit'],['über Testgrenze','above test limit'],['innerhalb','within'],['Kein Vergleich','No comparison'],['Noch kein Szenario erzeugt.','No scenario generated yet.'],['synthetisch regelkonsistent','synthetically rule-consistent'],['unstimmig / klärungsbedürftig','inconsistent / needs clarification'],['nicht ausreichend bewertbar','insufficiently assessable'],['Keine klinische Freigabe','No clinical approval'],['Widersprüchliche Testkonstellation','Contradictory test constellation'],['Synthetisches Basismuster','Synthetic baseline pattern'],['Richtungskonsistentes Testmuster','Direction-consistent test pattern'],
 ['SimThyr – physiologisches Forschungsmodell (nicht klinisch validiert)','SimThyr – physiological research model (not clinically validated)'],['Kapazität','Capacity'],['100 % Standard','100% standard'],['50 % hypothetisch','50% hypothetical'],['Zirkadianes TRH','Circadian TRH'],['Zeitraum','Period'],['Tage','Days'],['Berechnen','Calculate'],['Forschungslauf speichern','Save research run'],['Gespeicherte Läufe der Revision','Saved runs for revision'],['Laden','Load'],['Play','Play'],['Pause','Pause'],['Stopp','Stop'],['Richtung','Direction'],['Vorwärts','Forward'],['Rückwärts','Backward'],['Modellstunden pro Sekunde','Model hours per second'],['Modellzeit','Model time'],
 ['THYROSIM – systemische Forschungsrekonstruktion (nicht klinisch validiert)','THYROSIM – systemic research reconstruction (not clinically validated)'],['Testfall','Test case'],['Ohne Testimpuls','No test impulse'],['LT4-Einheitsimpuls','LT4 unit impulse'],['LT3-Einheitsimpuls','LT3 unit impulse'],['Beide Einheitsimpulse','Both unit impulses'],['Mehrere zeitversetzte Testimpulse','Multiple time-shifted test impulses'],['Stunden','Hours'],['Berechnen und speichern','Calculate and save'],['Gespeicherte Läufe auflisten','List saved runs'],['Forschungslauf','Research run'],['Modellstunden/Sekunde','Model hours/second'],['Verteilung: Plasma / schnelles / langsames Gewebe','Distribution: plasma / fast / slow tissue'],['Blau: Plasma; Grün: schnelles Gewebe; Orange: langsames Gewebe.','Blue: plasma; green: fast tissue; orange: slow tissue.'],
 ['LT4/LT3 – isolierte Aufnahme (Forschung)','LT4/LT3 – isolated absorption (research)'],['Künstlichen Einheitsimpuls berechnen','Calculate synthetic unit impulse'],['Gespeicherte Optimierervariante','Saved optimizer variant'],['Nominalen Wochenplan untersuchen','Inspect nominal weekly plan'],['Gespeicherten Wochenplan in diesem Szenario automatisch neu berechnen','Automatically recalculate saved weekly plan in this scenario'],['Gespeicherte Testrevisionen, keine Entwürfe. Automatik endet bei Szenariowechsel oder Simulator AUS.','Saved test revisions only, no drafts. Automation ends when the scenario changes or the simulator is turned off.'],['Grau: Tablette, Blau: Darm, Grün: kumulativ aufgenommen, Orange: Verlust.','Gray: tablet, blue: gut, green: cumulative absorption, orange: loss.'],
 ['Zeitabhängiges Lernmodell (keine medizinische Prognose)','Time-dependent learning model (not a medical forecast)'],['Nur gespeicherte Testrevisionen, keine Entwürfe. Automatik endet bei Szenariowechsel oder Simulator AUS.','Saved test revisions only, no drafts. Automation ends when the scenario changes or the simulator is turned off.'],['Alle Parameter sind frei gewählte dimensionslose Modellannahmen; Zeit in Modellstunden. Keine Verbindung von Medikamentenmengen mit Lernimpulsen.','All parameters are freely chosen dimensionless model assumptions; time is in model hours. Medication quantities are not connected to learning impulses.'],['Zeitraum (h)','Period (h)'],['Raster (h)','Grid (h)'],['Halbwertszeit (h)','Half-life (h)'],['Antwort-Zeitkonstante (h)','Response time constant (h)'],['Totzeit (h)','Dead time (h)'],['Impulsintervall (h)','Impulse interval (h)'],['Impuls (dimensionslos)','Impulse (dimensionless)'],['Grün: Zustand; Blau: Antwort','Green: state; blue: response'],
 ['Physiologische Kalibrierung · künstliches Rauschen','Physiological calibration · synthetic noise'],['Test berechnen und speichern','Calculate and save test'],['Läufe auflisten','List runs'],['Identifizierbarkeit und Unsicherheit','Identifiability and uncertainty'],['p-THYROSIM · Originalnotebook-Referenz','p-THYROSIM · original notebook reference'],['Quellprofil','Source profile'],['Referenz berechnen und speichern','Calculate and save reference'],['Läufe auflisten','List runs'],['Modellzeit nach Einschwingen','Model time after settling'],['Präparatäquivalenz und systemischer Testlauf','Product equivalence and systemic test run'],['Mathematische Variante','Mathematical variant'],['Quellen und Stoffmengen prüfen','Check sources and substance amounts'],['Systemischen Test berechnen und speichern','Calculate and save systemic test'],['Qualitatives Wirkungsnetz (Quellenbezug)','Qualitative effects network (source-linked)'],['Synthetischen Kalibrierungstest ausführen','Run synthetic calibration test'],
 ['Nur zeitliche Betrachtung, keine mathematische oder klinische Kopplung verschiedener Modellfamilien.','Temporal view only; no mathematical or clinical coupling between different model families.'],['Fest definierte künstliche Ausgangswerte. Szenariorevision dient ausschließlich als Kontext, keine Übernahme persönlicher Laborwerte oder Medikamente. GT-Kapazität ist eine Modellannahme.','Fixed synthetic baseline values. The scenario revision is context only; personal laboratory values or medications are not imported. GT capacity is a model assumption.'],['Modellkurven, keine Blutwertprognose. Keine LT4/LT3-Aufnahmekopplung. Ausgabe stündlich, Integration im Originalraster 100 s.','Model curves, not blood-value forecasts. No LT4/LT3 absorption coupling. Hourly output, integrated on the original 100 s grid.'],['Nur fest definierte künstliche Einheitsimpulse, keine Dosierungsempfehlung. Unskalierte Modellstruktur, nicht p-THYROSIM 2026. Laborwerte und Medikamentenpläne werden nicht übernommen.','Fixed synthetic unit impulses only, not a dosage recommendation. Unscaled model structure, not p-THYROSIM 2026. Laboratory values and medication plans are not imported.'],['Keine Blutkonzentrationen, keine systemische Elimination, keine medizinische Freigabe. Nominale Mengen ohne Salz/Base-Umrechnung.','No blood concentrations, no systemic elimination, no medical approval. Nominal quantities without salt/base conversion.'],['Gespeicherte nominale Zeitereignisse und Quellen anzeigen','Show saved nominal time events and sources'],['Ereignisansicht in diesem Szenario automatisch aktualisieren','Automatically update the event view in this scenario'],['Fünf Startpunkte und 121 Rasterpunkte. Blaue Fläche: nominales punktweises 95-%-Intervall für künstliche Messungen; grau: Training, orange: Holdout. Keine klinische Prognose.','Five starting points and 121 grid points. Blue area: nominal pointwise 95% interval for synthetic measurements; gray: training, orange: holdout. No clinical forecast.'],['Orange umrandet: Rasterpunkte innerhalb der nominalen gemeinsamen Likelihood-Grenze; weißer Punkt: bester Mehrstart-Fit. Kein globaler Nachweis.','Orange outline: grid points within the nominal joint likelihood boundary; white point: best multi-start fit. No global proof.'],['Nur fest vorgegebene künstliche Quellprofile, ohne externe Hormonzufuhr. Gewebekoordinaten mathematisch bilanziert, nicht klinisch validiert.','Fixed synthetic source profiles only, without external hormone input. Tissue coordinates are balanced mathematically, not clinically validated.'],['65 Zoll / 140 lb · weibliches Modell','65 in / 140 lb · female model'],['80 Zoll / 308 lb · männliches Modell','80 in / 308 lb · male model'],['Hypothetischer Sekretionsfaktor (RTF)','Hypothetical secretion factor (RTF)'],['Ausschließlich gespeicherte künstliche Optimierervarianten mit bestätigter Teilbarkeit. Chemische Nominaläquivalenz, keine Bioäquivalenz oder Therapieempfehlung. Keine Patientendaten oder personalisierte Prognose.','Saved synthetic optimizer variants with confirmed divisibility only. Chemical nominal equivalence, no bioequivalence or therapy recommendation. No patient data or personalized forecast.'],['Ich bestätige: künstlicher Testplan, nominale Salzmasse, keine klinische Verwendung.','I confirm: synthetic test plan, nominal salt mass, no clinical use.'],['TSH, fT4, fT3: keine freigegebene Prognose. Nur dimensionslose Testdaten.','TSH, fT4, fT3: no approved forecast. Dimensionless test data only.'],['Nur künstliche Daten. Keine medizinische Freigabe, keine Therapieempfehlung. Zuerst Test-Simulation anlegen.','Synthetic data only. No medical approval or therapy recommendation. Create a test simulation first.'],['Neue Ereignisse zeitlich verschiebbar','New events can be shifted in time'],['Alternative Zeitpunkte für erstes entsperrtes Medikament (je Zeile ISO-Zeit)','Alternative timestamps for the first unlocked medication (ISO time per row)'],['Nur vorhandene künstliche Planvorgaben; keine tatsächlichen Einnahmen oder Verordnungen ändern.','Existing synthetic plan requests only; actual intake or prescriptions are not changed.'],['Erweiterte Suche nur manuell starten; begrenzter Forschungs-Suchraum, keine medizinische Freigabe.','Start the extended search manually only; limited research search space, no medical approval.'],['Stunden für alle sieben Tage (Grenze gemäß Suchumfang)','Hours for all seven days (limit according to search scope)'],['Stunden je Wochentag (Grenze gemäß Suchumfang)','Hours per weekday (limit according to search scope)'],['Zeitmuster: je Zeile sieben ISO-Zeitpunkte mit Offset, getrennt durch Leerzeichen','Time pattern: seven ISO timestamps with offset per row, separated by spaces'],['Vorhandenen Testbestand einhalten','Respect existing test stock'],['Zweiter Wirkstoff (optional)','Second ingredient (optional)'],['Testbestand einhalten','Respect test stock'],['Wirkstoffgruppe 3 (optional)','Ingredient group 3 (optional)'],['Wirkstoffgruppe 4 (optional)','Ingredient group 4 (optional)'],['Wirkstoffgruppe 5 (optional)','Ingredient group 5 (optional)'],['Wirkstoffgruppe 6 (optional)','Ingredient group 6 (optional)'],['Wirkstoffgruppe 7 (optional)','Ingredient group 7 (optional)'],['Wirkstoffgruppe 8 (optional)','Ingredient group 8 (optional)'],['Planungsentwurf mit neuer Revision abgleichen','Reconcile planning draft with new revision'],['Wirkstoffvorgabe aus Simulatorentwurf kopieren','Copy ingredient request from simulator draft'],['Suche im globalen Szenario speichern','Save search in global scenario'],['Gespeicherte Suche laden','Load saved search'],['Nur künstliche Dokumentation. Keine tatsächliche ärztliche Bestätigung, keine medizinische Freigabe. Keine persönlichen Angaben eingeben.','Synthetic documentation only. No actual medical confirmation or medical approval. Do not enter personal information.'],['Künstlicher Modelltest: chemische Annahmen bestätigt','Synthetic model test: chemical assumptions confirmed'],['Vorschau bei Änderung des Modellzeitraums automatisch neu berechnen','Automatically recalculate the preview when the model period changes'],['Nur nach ausdrücklicher Bestätigung derselben gespeicherten Testvariante. Änderungen an Plan oder Revision erfordern eine neue Bestätigung.','Only after explicit confirmation of the same saved test variant. Changes to the plan or revision require new confirmation.'],
 ['Einnahmeplanung – Forschungsentwurf','Intake planning – research draft'],['Zeitzone','Time zone'],['Ereignis','Event'],['Medikament','Medication'],['Frühstück','Breakfast'],['Zeitpunkt mit lokalem UTC-Offset','Timestamp with local UTC offset'],['Präparat','Product'],['Halb-Einheiten (2 = ganze Tablette)','Half-units (2 = one whole tablet)'],['Ereignis hinzufügen','Add event'],['Neuer Entwurf (lokal verwerfen)','New draft (discard locally)'],['Grafische Tagesachsen (Entwurf)','Graphical daily timelines (draft)'],['Zeitvarianten prüfen','Check time variants'],['Gemeinsame Mengen- und Zeitplanung (künstlich)','Combined quantity and time planning (synthetic)'],['Sollmenge in µg','Target amount in µg'],['Bezug','Reference'],['Montag','Monday'],['Aktive Test-Medikationspläne dieser Woche übernehmen','Import active test medication plans for this week'],['Suchumfang','Search scope'],['Standard (8 Muster, 3 Mengenvarianten)','Standard (8 patterns, 3 quantity variants)'],['Erweitert (128 Muster, 6 Mengenvarianten)','Extended (128 patterns, 6 quantity variants)'],['Zeitmuster-Modus','Time-pattern mode'],['Explizite Zeitpunkte','Explicit timestamps'],['Automatische Stunden (hypothetisch)','Automatic hours (hypothetical)'],['Individuelle Wochentage (hypothetisch)','Individual weekdays (hypothetical)'],['Suche bei Eingabeänderungen aktualisieren','Update search when inputs change'],['Mengen und Zeiten berechnen','Calculate quantities and times'],['Bewertung eines gespeicherten Testplans oder einer Testvariante','Review a saved test plan or test variant'],['Test-Bewertung','Test review'],['Medizinisch ungeprüft','Not medically reviewed'],['Nicht ausreichend bewertbar','Insufficient information for assessment'],['Abgelehnt (Test)','Rejected (test)'],['Fiktive ärztliche Bestätigung (Test)','Fictional medical confirmation (test)'],['Künstlicher Beleg (TEST-…)','Synthetic evidence (TEST-…)'],['Dokumentdatum','Document date'],['Begründung (nur Testdaten)','Rationale (synthetic test data only)'],['Bewertungsvoraussetzungen prüfen (ohne Speicherung)','Check review prerequisites (without saving)'],['Test-Bewertung als Revision speichern','Save test review as revision'],['Bewertungshistorie laden','Load review history'],['Modellzeitraum','Model period'],['Forschungsmodell berechnen und speichern','Calculate and save research model'],['Gespeicherte Testvariante ohne Speicherung berechnen','Calculate saved test variant without saving'],['Modellzeit','Model time'],['Geschwindigkeit','Speed'],['Modellstunden/s','Model hours/s'],['Konflikte prüfen','Check conflicts'],['Historie laden','Load history']
 ]));

const DISPLAY_EN_PATTERNS=[
 [/^Synthetischen Bericht \(HTML\)$/,'Synthetic report (HTML)'],
 [/^Synthetischen Bericht \(JSON\)$/,'Synthetic report (JSON)'],
 [/^Synthetischer (HTML|JSON)-Bericht exportiert\. Keine klinische Aussage enthalten\.$/,(m,format)=>`Synthetic ${format} report exported. No clinical statement included.`],
 [/^Version (.+)$/,'Version $1'],
 [/^Lokale Funktionen$/,'Local functions'],
 [/^Einstellungen & Werkzeuge$/,'Settings & tools'],
 [/^Gesundheit & Simulator$/,'Health & simulator'],
 [/^Medikation & Planung$/,'Medication & planning'],
 [/^Wissen & Forschung$/,'Knowledge & research'],
 [/^Offline: Private Daten, Simulator und verschlüsseltes Journal bleiben verfügbar; Server-Testmodule sind pausiert\.$/,'Offline: private data, simulator and encrypted journal remain available; server test modules are paused.'],
 [/^Online: Server-Testmodule können wieder geladen werden\.$/,'Online: server test modules can be loaded again.'],
 [/^Offline-PWA: Private Funktionen laufen lokal; Server-Testmodule sind ausgeblendet\.$/,'Offline PWA: private functions run locally; server test modules are hidden.'],
 [/^Einstellungen (geladen|gespeichert)\.$/,'Settings $1.'],
 [/^Simulator (AN|AUS)(.*)$/,(m,state,rest)=>`Simulator ${state==='AN'?'ON':'OFF'}${rest}`],
 [/^Revision (\d+)(.*)$/,'Revision $1$2'],
 [/^Gespeicherte Revision (\d+)(.*)$/,'Saved revision $1$2'],
 [/^Keine Einträge im ausgewählten Testbereich\.$/,'No entries in the selected test scope.'],
 [/^Testbereich konnte nicht geladen werden\.$/,'The test scope could not be loaded.'],
 [/^Bereich: /,'Scope: '],
 [/^Kein Testbereich vorhanden\.$/,'No test scope available.'],
 [/^Laden …$/,'Loading …'],
 [/^Nur künstliche Testkennungen$/,'Synthetic test identifiers only'],
 [/^Als Korrektur laden$/,'Load as correction'],
 [/^Herkunft und Details$/,'Origin and details'],
 [/^Quellenrevision nicht verfügbar:/,'Source revision unavailable:'],
 [/^Abweichender Modellkontext – gespeicherten Stand neu laden$/,'Model context differs – reload the saved state'],
 [/^Neuere Revision vorhanden – lokalen Entwurf prüfen oder gespeicherten Stand neu laden\.$/,'A newer revision exists – review the local draft or reload the saved state.'],
 [/^Keine gespeicherte Planungsvariante ausgewählt$/,'No saved planning variant selected'],
 [/^Optimierervariante auswählen$/,'Select an optimizer variant'],
 [/^Simulator einschalten und Testszenario auswählen$/,'Turn on the simulator and select a test scenario'],
 [/^Simulator einschalten$/,'Turn on the simulator'],
 [/^Keine medizinische Freigabe/,'No medical approval'],
 [/^Nur Test\/Forschung – keine medizinische Freigabe\.$/,'Test/research only – no medical approval.'],
 [/^Nicht klassifiziert$/,'Unclassified'],
 [/^Interaktionstyp nicht klassifiziert$/,'Interaction type unclassified'],
 [/^Erläuterung nicht hinterlegt\.$/,'Explanation not available.'],
 [/^Hinweis: /,'Note: '],
 [/^Original: /,'Original: '],
 [/^Quelle$/,'Source'],['Quellenart','Source type'],['Fundstelle','Location'],['Erfasst','Recorded'],['Probenentnahme','Sample collection'],['Messzeitpunkt','Measurement time'],['Befunddatum','Report date'],['Vorgänger','Predecessor'],['Snapshot-Quelle','Snapshot source'],['Originaldaten','Original data']
];

const displayTextSources=new WeakMap(),displayAttributeSources=new WeakMap();
const translated=(value,language=displayLanguage())=>{
 if(language!=='en'||typeof value!=='string')return value;
 const leading=value.match(/^\s*/)?.[0]||'',trailing=value.match(/\s*$/)?.[0]||'',body=value.slice(leading.length,value.length-trailing.length);
 if(DISPLAY_EN.has(body))return leading+DISPLAY_EN.get(body)+trailing;
 for(const [pattern,replacement] of DISPLAY_EN_PATTERNS){
  if(pattern instanceof RegExp&&pattern.test(body)){
   const next=typeof replacement==='function'?body.replace(pattern,replacement):body.replace(pattern,replacement);
   if(next!==body)return leading+next+trailing;
  }
 }
 return value;
};
export const translateDisplayText=translated;

function displayNodes(root){
 if(!root)return [];
 if(root.nodeType===3)return [root];
 const documentForRoot=root.nodeType===9?root:root.ownerDocument;
 if(!documentForRoot?.createTreeWalker)return [];
 const walker=documentForRoot.createTreeWalker(root,globalThis.NodeFilter?.SHOW_TEXT??4),nodes=[];let node;
 while((node=walker.nextNode()))if(!node.parentElement?.closest('script,style'))nodes.push(node);
 return nodes;
}
export function renderDisplayLanguage(root=globalThis.document){
 if(!root||typeof document==='undefined')return;
 for(const node of displayNodes(root)){
  if(!displayTextSources.has(node))displayTextSources.set(node,node.nodeValue);
  const source=displayTextSources.get(node),next=translated(source);
  if(node.nodeValue!==next)node.nodeValue=next;
 }
 const elements=root.nodeType===1?[root,...root.querySelectorAll('*')]:root.querySelectorAll?[...root.querySelectorAll('*')]:[];
 for(const el of elements){
  for(const name of ['title','aria-label','placeholder']){
   if(!el.hasAttribute(name))continue;
   let sources=displayAttributeSources.get(el);if(!sources){sources=new Map();displayAttributeSources.set(el,sources);}
   if(!sources.has(name))sources.set(name,el.getAttribute(name));
   const source=sources.get(name),next=translated(source);
   if(el.getAttribute(name)!==next)el.setAttribute(name,next);
  }
 }
}

export function observeDisplayLanguage(root=globalThis.document){
 if(typeof MutationObserver==='undefined'||!root?.body||root.body.dataset.twDisplayObserver)return;
 root.body.dataset.twDisplayObserver='true';
 const observer=new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes)renderDisplayLanguage(node);
 });
 observer.observe(root.body,{childList:true,subtree:true});
}

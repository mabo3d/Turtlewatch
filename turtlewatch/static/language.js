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
 document.documentElement.lang=value==='en'?'en':'de';
 document.documentElement.dataset.twDisplayLanguage=value;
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
// Safety suffix is intentionally identical at every level.
const researchKeys=new Set(['health','medications','optimizer','knowledge','sandbox','research','planning','simthyr','systemic','absorption','timeline','calibration','reference','chemical','knowledge_numeric','knowledge_qualitative']);
export const descriptionKeys=Object.freeze(Object.keys(descriptions));
export function explanation(key,level=currentLanguage()){
 if(!Object.hasOwn(descriptions,key))return 'Erläuterung nicht hinterlegt.';
 return wording(level,...descriptions[key])+(researchKeys.has(key)?' Nur Test/Forschung – keine medizinische Freigabe.':'');
}
export function renderLanguage(root,level=currentLanguage()){
 for(const el of root.querySelectorAll('[data-tw-explanation]'))el.textContent=explanation(el.dataset.twExplanation,level);
}
export function variantLine(summary,explanationText){
 return `${summary.events} Medikamentenereignisse · ${explanationText} · Verbrauch (Halb-Einheiten): ${JSON.stringify(summary.consumption)}`;
}

// The status text describes the implemented test surface, not clinical readiness.
const moduleNotes={
 Gesundheitsakte:['Test-Gesundheitsakte verfügbar','Synthetische Gesundheitsakte verfügbar','Synthetische Ereignisakte mit Revisionen'],
 Medikamente:['Test-Medikamente verwalten','Synthetische Medikamentenverwaltung','Synthetische Präparat-, Plan- und Bestandsverwaltung'],
 Tablettenoptimierung:['Tablettenmengen rechnerisch vergleichen','Mathematische Testvarianten','Diskrete nominale Mengenoptimierung'],
 Simulator:['Getrennte Testbereiche; Modell offen','Revisionsgebundene Testsimulation','Synthetische Szenarien und Forschungsmodelle'],
 Wirkungsdatenbank:['Quellenkatalog – keine Freigabe','Versionierter Forschungswissenskatalog','Versionierter Evidenzkatalog ohne Modellfreigabe'],
 Blutwertprognose:['Nur Rechenforschung; keine persönliche Vorhersage','Forschungsmodelle; keine validierte Prognose','Forschungsmodelle ohne individuelle/klinische Prognosevalidierung'],
 Einnahmeplanung:['Test-Einnahmeplanung verfügbar','Hypothetische Einnahmeplanung verfügbar','Synthetische Mehrwirkstoffplanung mit Screening'],
 Datensicherung:['Testentwürfe lokal sichern; vollständige Sicherung offen','Lokale Testentwürfe; vollständige Datensicherung offen','Lokale Entwurfszwischensicherung; vollständiger Sicherungsworkflow offen'],
};
export function moduleNote(name,level=currentLanguage()){
 return Object.hasOwn(moduleNotes,name)?wording(level,...moduleNotes[name]):'Offen – nicht implementiert';
}
const severities={hard:['Verbindlicher Konflikt','Harte Nebenbedingung','Verletzte harte Nebenbedingung'],evidence:['Belegter Prüfhinweis','Quellenbezogener Konflikt','Evidenzbasierte Screening-Verletzung'],unknown:['Ungeklärter Einfluss','Nicht ausreichend bewertbar','Ungeklärter Regelbefund'],preference:['Rechenwunsch','Optimierungswunsch','Nachrangiges Optimierungsziel']};
const interactionTypes={clinical_effect:['Mögliche Wirkungsänderung (Ursache offen)','Klinischer Wechselwirkungshinweis (Mechanismus offen)','Qualitativer klinischer Interaktionshinweis ohne gesicherten Mechanismus'],pharmacokinetic:['Aufnahme/Verarbeitung','Pharmakokinetik','Pharmakokinetische Interaktion'],pharmacodynamic:['Wirkungsänderung','Pharmakodynamik','Pharmakodynamischer Prüfhinweis'],lab_analytical:['Messwertstörung','Laboranalytische Interferenz','Laboranalytische Interferenz (kein physiologischer Faktor)']};
export function severityLabel(code,level=currentLanguage()){return Object.hasOwn(severities,code)?wording(level,...severities[code]):'Nicht klassifiziert';}
export function interactionLabel(code,level=currentLanguage()){return Object.hasOwn(interactionTypes,code)?wording(level,...interactionTypes[code]):'Interaktionstyp nicht klassifiziert';}

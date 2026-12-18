import {currentLanguage, wording} from './language.js';

const HELP_CONTENT = {
  overview: {
    title: ['Übersicht', 'Modulübersicht', 'Systemübersicht'],
    description: [
      'Hier sehen Sie alle verfügbaren Module und wechseln schnell zwischen den Bereichen.',
      'Dieses Fenster bündelt die verfügbaren Module und ihren aktuellen Teststand.',
      'Die Übersicht zeigt die Modulstruktur der synthetischen Testumgebung und den aktuellen Implementierungsstand.'
    ],
    functions: [
      ['Module über die Hauptnavigation öffnen.', 'Fenster mit „Fenster anordnen“ verschieben und vergrößern.', 'Mit der Verständlichkeitsstufe die Sprache anpassen.'],
      ['Module über die Hauptnavigation aufrufen.', 'Fensterlayout für parallele Ansichten anpassen.', 'Sprachstufe 1–3 für Erläuterungstexte umschalten.'],
      ['Module kontextbezogen über die Hauptnavigation aktivieren.', 'Widget-Layout zur technischen Gegenüberstellung konfigurieren.', 'Terminologie über die globale Sprachstufe konsistent umschalten.']
    ],
    tip: [
      'Tipp: Für neue Durchläufe zuerst mit künstlichen Daten starten.',
      'Tipp: Nutzen Sie für neue Tests zunächst synthetische Datensätze.',
      'Tipp: Beginnen Sie Integrationsläufe mit synthetischen Eingaben und getrennten Testbereichen.'
    ]
  },
  settings: {
    title: ['Einstellungen', 'Einstellungen', 'Systemeinstellungen'],
    description: [
      'Hier stellen Sie Sprachebene, Gerätespeicher und Updateprüfung ein.',
      'Das Modul steuert Sprachstufe, privaten Tresor und lokale Updateabfragen.',
      'Dieses Modul verwaltet globale Verständlichkeitsstufen, den verschlüsselten Gerätespeicher und Updateparameter.'
    ],
    functions: [
      ['Sprachstufe 1 bis 3 auswählen.', 'Privaten Gerätespeicher einrichten, entsperren oder exportieren.', 'Datenspeicherung zulassen und Updateprüfung beim Start steuern.'],
      ['Verständlichkeitsstufe 1–3 ändern und speichern.', 'Verschlüsselten Tresor verwalten (Setup, Entsperren, Export, Import, Reset).', 'Datenspeicherung kann pro Gerät zugelassen werden; letzter Einstellungsstand bleibt lokal verfügbar.'],
      ['Globale Sprachstufe transaktionssicher setzen.', 'Privaten Vault-Lebenszyklus steuern (Provisionierung, Unlock, Export/Import, Reset).', 'Browser-Persistenz explizit zulassen, damit lokale verschlüsselte Daten seltener durch Speicherbereinigung entfernt werden.']
    ],
    tip: [
      'Tipp: Vor Reset oder Update den Tresor sichern. Zum Löschen zuerst entsperren.',
      'Tipp: Vor Reset oder Update exportieren; ein wartendes Update kann unter „Nach Update suchen“ bestätigt werden.',
      'Tipp: Vor Reset und Versionswechsel eine Wiederherstellungssicherung exportieren; ein Update kann nach Bestätigung oder Schließen alter App-Seiten aktiviert werden.'
    ]
  },
  controls: {
    title: ['Bedienelemente', 'Wiederverwendbare Bedienelemente', 'UI-Steuerelemente'],
    description: [
      'Dieses Modul zeigt gemeinsame Eingabebausteine der App.',
      'Hier sehen Sie wiederverwendbare Controls mit Grenzen, Schrittweiten und abhängigen Anzeigen.',
      'Dieses Modul demonstriert die zentralen UI-Controls inklusive Wertebereichs- und Zustandsbindung.'
    ],
    functions: [
      ['Werte per Regler oder Tastatur ändern.', 'Grenzen und Schrittweite prüfen.', 'Abhängige Anzeige direkt beobachten.'],
      ['Regler- und Eingabefelder synchron bedienen.', 'Min-/Max-Grenzen und Schrittweiten testen.', 'Abhängige Ausgabeänderungen nachvollziehen.'],
      ['Numerische Controls mit Tastatur- und Slider-Eingaben testen.', 'Wertebereichs- und Inkrementlogik verifizieren.', 'State-abhängige Folgeanzeigen technisch prüfen.']
    ],
    tip: [
      'Tipp: Diese Werte sind nur technische Demonstrationen.',
      'Tipp: Die gezeigten Werte sind UI-Tests, keine medizinische Aussage.',
      'Tipp: Abhängige Kontrollwerte sind ausschließlich technische UI-Signale ohne klinische Bedeutung.'
    ]
  },
  health: {
    title: ['Test-Gesundheitsakte', 'Test-Gesundheitsakte und Test-Simulation', 'Synthetische Ereignisakte'],
    description: [
      'Hier pflegen Sie nur künstliche Messwerte und Testereignisse.',
      'Dieses Modul verwaltet synthetische Ausgangsdaten, Laborwerte und Testkorrekturen.',
      'Die Akte verwaltet revisionsbezogene synthetische Befunde mit Herkunft, Status und Verlauf.'
    ],
    functions: [
      ['Künstliche Testbereiche erstellen.', 'Laborwerte erfassen oder korrigieren.', 'Korrekturhistorie im Verlauf prüfen.'],
      ['Synthetische Bereiche und Basisakten verwalten.', 'Laborereignisse mit Quelle, Zeitpunkt und Prüfstatus dokumentieren.', 'Korrekturen mit Vorgängerbezug nachvollziehen.'],
      ['Revisionsgebundene Testbereiche anlegen.', 'Laborbefunde mit Provenienz- und Statusfeldern persistieren.', 'Ereignishistorie inklusive Supersedes-Kette nachvollziehen.']
    ],
    tip: [
      'Tipp: Vollständige Angaben erleichtern die Nachvollziehbarkeit.',
      'Tipp: Zeit, Einheit und Quelle möglichst vollständig dokumentieren.',
      'Tipp: Vollständige Provenienz verbessert Reproduzierbarkeit, ersetzt aber keine medizinische Bewertung.'
    ]
  },
  medications: {
    title: ['Medikamente', 'Medikamente', 'Synthetische Medikation'],
    description: [
      'Hier verwalten Sie künstliche Präparate, Pläne und Einzelereignisse.',
      'Das Modul führt den synthetischen Medikamentenkatalog mit Plan- und Einzelereignissen.',
      'Dieses Modul verwaltet präparatspezifische synthetische Medikation, Planrevisionen und Bestandsprojektionen.'
    ],
    functions: [
      ['Wirkstoff und Präparat auswählen.', 'Testpläne und Einzelereignisse erfassen.', 'Reichweite für Testdaten berechnen.'],
      ['Katalogeinträge und Planteile kombinieren.', 'Plan-/Einzelereignisse mit Zeit- und Zustandsangaben speichern.', 'Nominale Bestandsreichweite anzeigen.'],
      ['Wirkstoff- und Präparatparameter revisionsbezogen wählen.', 'Plan- und Eventdaten append-only dokumentieren.', 'Nominale Vorratsprojektion über den gewählten Zeitraum ausgeben.']
    ],
    tip: [
      'Tipp: Änderungen sind Szenarien, keine Einnahmeanweisungen.',
      'Tipp: Planänderungen sind ausschließlich hypothetische Testvarianten.',
      'Tipp: Die Planverwaltung liefert keine Therapieempfehlung und keine persönliche Dosierung.'
    ]
  },
  optimizer: {
    title: ['Tablettenteiler', 'Mathematischer Tablettenteiler', 'Diskrete Mengenoptimierung'],
    description: [
      'Der Tablettenteiler berechnet für Testmengen passende Teilkombinationen.',
      'Dieses Modul sucht mathematische Varianten aus Teilbarkeit, Bestand und Zielmenge.',
      'Der Solver berechnet diskrete, nominale Kombinationsvarianten unter technischen Nebenbedingungen.'
    ],
    functions: [
      ['Zielmenge pro Tag oder Woche festlegen.', 'Teilbarkeit, Bestand und Gewichte einstellen.', 'Berechnete Varianten vergleichen.'],
      ['Zielmenge und Zeitraum konfigurieren.', 'Hypothetische Teilung, Nulltage und Bestandsgrenzen steuern.', 'Variantenrang und Bestandswirkung auswerten.'],
      ['Nominale Zielmenge und Suchraumparameter setzen.', 'Nebenbedingungen (Teilbarkeit/Bestand/Nulltage) gewichten.', 'Diskrete Varianten mit Rang- und Verbrauchsinformationen vergleichen.']
    ],
    tip: [
      'Tipp: Rechnerisch passend heißt nicht medizinisch geeignet.',
      'Tipp: Mathematische Passung ersetzt keine medizinische Bewertung.',
      'Tipp: Solver-Ergebnisse sind numerische Vorschläge ohne klinische Eignungsbewertung.'
    ]
  },
  knowledge: {
    title: ['Wirkungsdatenbank', 'Wissenschaftliche Wirkungsdatenbank', 'Versionierter Evidenzkatalog'],
    description: [
      'Hier sehen Sie Quellen und Annahmen zu möglichen Wirkungszusammenhängen.',
      'Dieses Modul zeigt Quellen, Revisionen, Unsicherheiten und Regelbezüge.',
      'Der Katalog stellt versionierte Evidenz mit Provenienz und Unsicherheitskontext bereit.'
    ],
    functions: [
      ['Nach Themen oder Wirkstoff filtern.', 'Quelle und Fundstelle anzeigen.', 'Zahlenangaben von Textbelegen unterscheiden.'],
      ['Fakten nach Wirkstoff/Subject filtern.', 'Quellenrevisionen und Locator einsehen.', 'Qualitative und quantitative Evidenz getrennt betrachten.'],
      ['Evidenzeinträge nach Scope und Revision prüfen.', 'Provenienzketten bis zur Quelle nachvollziehen.', 'Quantitative Parameter von qualitativen Hinweisen trennen.']
    ],
    tip: [
      'Tipp: Quellen zeigen mögliche Zusammenhänge, keine Einzelfallbeweise.',
      'Tipp: Evidenz ist ein Hinweis, kein direkter Nachweis für eine Person.',
      'Tipp: Quellenbasierte Evidenz ist kontextgebunden und nicht automatisch individualisierbar.'
    ]
  },
  sandbox: {
    title: ['Simulator', 'Simulator', 'Revisionsgebundener Simulator'],
    description: [
      'Der Simulator zeigt hypothetische Testverläufe mit künstlichen Daten.',
      'Dieses Modul berechnet und vergleicht revisionsgebundene Szenarioverläufe unter Testannahmen.',
      'Der Simulator führt synthetische Szenariorevisionen mit getrennten Modellansichten und Entwurfsabgleich.'
    ],
    functions: [
      ['Szenario erstellen und auswählen.', 'Annahmen ändern und Verlauf abspielen.', 'Revisionen speichern oder wiederherstellen.'],
      ['Szenariorevisionen laden, vergleichen und speichern.', 'Labor- und Medikationsentwurf getrennt bearbeiten.', 'Zeitcursor und Modellansichten synchronisiert prüfen.'],
      ['Szenariokontext revisionssicher wechseln.', 'Lokale Entwürfe mit gespeicherten Revisionen abgleichen.', 'Modellansichten inklusive Zeitanker/Status technisch validieren.']
    ],
    tip: [
      'Tipp: Immer nur eine Annahme ändern und dann vergleichen.',
      'Tipp: Schrittweise Änderungen erleichtern die technische Auswertung; bei Konflikt den gespeicherten Stand neu laden.',
      'Tipp: Einzelne Parameteränderungen mit separatem Revisionsvergleich erhöhen die Nachvollziehbarkeit; parallele Änderungen auf einem zweiten Gerät werden per Konflikthinweis abgefangen.'
    ]
  },
  planning: {
    title: ['Einnahmeplanung', 'Einnahmeplanung', 'Hypothetische Einnahmeplanung'],
    description: [
      'Hier planen Sie künstliche Einnahmezeiten und Wirkstoffmengen.',
      'Das Modul verwaltet hypothetische Ereignisse, Zeitmuster und Konfliktabgleiche.',
      'Die Planung kombiniert Mehrwirkstoffentwürfe, Zeitmuster und revisionsgebundene Konfliktauflösung.'
    ],
    functions: [
      ['Ereignisse und Zeitmuster erfassen.', 'Varianten vergleichen.', 'Konflikte vor dem Speichern prüfen.'],
      ['Explizite und wiederkehrende Ereignisse bearbeiten.', 'Mehrwirkstoffentwürfe lokal sichern und rebasen.', 'Konfliktauflösungen ausdrücklich auswählen.'],
      ['Revisionsgebundene Entwürfe mit Historienbasis abgleichen.', 'Zeitmuster, Wirkstoffgruppen und Event-Identitäten konsistent zusammenführen.', 'Konfliktentscheidungen explizit dokumentieren.']
    ],
    tip: [
      'Tipp: Lokaler Entwurf und gespeicherte Revision sind verschieden.',
      'Tipp: Vor dem Speichern immer den aktuellen Revisionsstand prüfen; bei Parallelbearbeitung auf einem zweiten Gerät zuerst neu laden.',
      'Tipp: Konfliktentscheidungen gelten nur für den konkret verglichenen Revisionssatz; bei 409-Konflikt den aktuellen Stand erneut übernehmen und dann speichern.'
    ]
  },
  research: {
    title: ['Prognoseforschung', 'Prognoseforschung', 'Forschungsmodelle'],
    description: [
      'Dieses Modul bündelt reproduzierbare Modelltests mit künstlichen Daten.',
      'Hier werden Forschungsrechnungen, Modellannahmen und Testgrenzen nachvollziehbar gemacht.',
      'Das Modul führt revisionsgebundene Forschungsläufe und Modellvalidierungen ohne klinische Freigabe aus.'
    ],
    functions: [
      ['Künstliche Trainings- und Prüfdaten vergleichen.', 'Modellgrenzen anzeigen.', 'Ergebnisse dokumentieren.'],
      ['Forschungsrechnungen mit Testdaten ausführen.', 'Annahmen, Einschränkungen und Ausgabegrenzen prüfen.', 'Läufe mit Revisionsbezug nachvollziehen.'],
      ['Synthetische Modellläufe reproduzierbar ausführen.', 'Validierungsgrenzen und Annahmen explizit dokumentieren.', 'Ergebnisse revisions- und quellenbezogen einordnen.']
    ],
    tip: [
      'Tipp: Gute Testwerte bedeuten keine Übertragbarkeit auf reale Personen.',
      'Tipp: Modellgüte in Testdaten ersetzt keine klinische Validierung.',
      'Tipp: Forschungsresultate sind nicht für individuelle Prognosen oder Therapieentscheidungen freigegeben.'
    ]
  },
  default: {
    title: ['Modulhilfe', 'Modulhilfe', 'Modulhilfe'],
    description: [
      'Dieses Fenster erklärt das aktuell geöffnete Modul.',
      'Dieses Fenster beschreibt Funktionen und Hinweise des aktuellen Moduls.',
      'Dieses Fenster dokumentiert den Funktionsumfang des aktiven Moduls.'
    ],
    functions: [
      ['Eingaben ändern und Ausgabe beobachten.', 'Hinweise vollständig lesen.', 'Nur Testdaten verwenden.'],
      ['Eingaben und Reaktionen des Moduls nachvollziehen.', 'Warnhinweise und Statusmeldungen beachten.', 'Nur freigegebene synthetische Daten nutzen.'],
      ['Interaktionen und Ausgaben systematisch prüfen.', 'Kontextabhängige Hinweise vollständig auswerten.', 'Ausschließlich synthetische, freigegebene Testdaten verwenden.']
    ],
    tip: [
      'Tipp: Die App ersetzt keine ärztliche Beratung.',
      'Tipp: Die App ist ein Testsystem ohne medizinische Freigabe.',
      'Tipp: Das System dient technischen Tests und ersetzt keine medizinische Entscheidung.'
    ]
  }
};

function resolveHelpContent(entry, level = currentLanguage()) {
  const pick = value => wording(level, ...value);
  return {
    title: pick(entry.title),
    description: pick(entry.description),
    functions: pick(entry.functions),
    tip: pick(entry.tip),
  };
}

export function getHelpContent(id, level = currentLanguage()) {
  return resolveHelpContent(HELP_CONTENT[id] || HELP_CONTENT.default, level);
}
export function initWidgetHelp() {
  const pages = [...document.querySelectorAll('main > section.page')];
  if (!pages.length || document.getElementById('widget-help-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'widget-help-dialog';
  dialog.className = 'widget-help-dialog';
  dialog.innerHTML = '<form method="dialog" class="widget-help-form"><button class="widget-help-close" value="close" aria-label="Hilfe schließen">×</button><h2 id="widget-help-title"></h2><p id="widget-help-description"></p><h3>Funktionen</h3><ul id="widget-help-functions"></ul><p class="widget-help-tip"><strong>Tipp:</strong> <span id="widget-help-tip-text"></span></p></form>';
  document.body.append(dialog);
  const title = dialog.querySelector('#widget-help-title');
  const description = dialog.querySelector('#widget-help-description');
  const functions = dialog.querySelector('#widget-help-functions');
  const tip = dialog.querySelector('#widget-help-tip-text');
  const pageButtons = new Map();
  let activePage = null;
  function show(page) {
    activePage = page;
    const content = getHelpContent(page.id);
    title.textContent = content.title;
    description.textContent = content.description;
    functions.replaceChildren(...content.functions.map(item => { const li = document.createElement('li'); li.textContent = item; return li; }));
    tip.textContent = content.tip.replace(/^Tipp:\s*/i, '');
    dialog.showModal();
  }
  for (const page of pages) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'widget-help-button';
    button.textContent = '!';
    button.title = `Hilfe zu ${getHelpContent(page.id).title}`;
    button.setAttribute('aria-label', `Hilfe zu ${getHelpContent(page.id).title} öffnen`);
    button.addEventListener('click', () => show(page));
    page.prepend(button);
    pageButtons.set(page, button);
  }
  function refreshButtonLabels(level = currentLanguage()) {
    for (const [page, button] of pageButtons) {
      const help = getHelpContent(page.id, level);
      button.title = `Hilfe zu ${help.title}`;
      button.setAttribute('aria-label', `Hilfe zu ${help.title} öffnen`);
    }
    if (activePage && dialog.open) show(activePage);
  }
  document.addEventListener('tw-language-level', event => refreshButtonLabels(Number(event.detail)));
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}

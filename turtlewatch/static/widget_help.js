const HELP_CONTENT = {
  overview: {
    title: 'Übersicht',
    description: 'Hier sehen Sie die verfügbaren Module und deren aktuellen Entwicklungsstand. Die Navigation ist nach Themen gruppiert, damit Sie schnell zwischen Simulator, Medikamenten, Planung und Einstellungen wechseln können.',
    functions: ['Module über die Hauptnavigation öffnen.', 'Fenster mit „Fenster anordnen“ verschieben und vergrößern.', 'Mit dem Verständlichkeitsniveau die Sprache der Erläuterungen anpassen.'],
    tip: 'Tipp: Beginnen Sie bei neuen Tests mit künstlichen Daten. Persönliche Angaben gehören ausschließlich in den verschlüsselten Gerätespeicher.'
  },
  settings: {
    title: 'Einstellungen',
    description: 'Dieses Modul steuert vor allem die Verständlichkeitsstufe der Ausgaben und den privaten Gerätespeicher.',
    functions: ['Ausgabestufe 1 bis 3 auswählen.', 'Den verschlüsselten Gerätespeicher einrichten, entsperren, exportieren oder zurücksetzen.', 'Die lokale Updateprüfung beim Start ein- oder ausschalten.'],
    tip: 'Tipp: Beim Zurücksetzen werden die privaten Daten dieses Geräts gelöscht und das Einrichtungstool startet erneut. Der Vorgang sollte nur mit vorhandener Sicherung ausgeführt werden.'
  },
  controls: {
    title: 'Wiederverwendbare Bedienelemente',
    description: 'Dieses Modul zeigt gemeinsame Steuerelemente der App, zum Beispiel Schieberegler, Schrittweiten und abhängige Anzeigen.',
    functions: ['Werte per Schieberegler oder Tastatur verändern.', 'Grenzen und Schrittweiten beobachten.', 'Die Aktualisierung abhängiger Anzeigen nachvollziehen.'],
    tip: 'Tipp: Ein angezeigter abhängiger Wert ist eine technische Demonstration und keine medizinische Bewertung.'
  },
  health: {
    title: 'Test-Gesundheitsakte und Test-Simulation',
    description: 'Hier werden ausschließlich künstliche Ausgangsdaten, Laborwerte und Testereignisse angelegt. Sie dienen dazu, Datenflüsse und Modellabläufe zu prüfen.',
    functions: ['Künstliche Testbereiche und Laborwerte anlegen.', 'Korrekturen mit Vorgänger und Prüfstatus dokumentieren.', 'Test-Simulationen aus einer künstlichen Ausgangsakte starten.'],
    tip: 'Tipp: Zeitpunkte, Einheiten und Quellenkennungen möglichst vollständig eintragen. Das verbessert die Nachvollziehbarkeit, beweist aber keine Ursache und ersetzt keine ärztliche Auswertung.'
  },
  medications: {
    title: 'Medikamente',
    description: 'Dieses Modul verwaltet den künstlichen Medikamentenkatalog, Testpläne und rechnerische Einnahmeereignisse.',
    functions: ['Wirkstoff, Präparat und Stärke auswählen.', 'Künstliche Pläne, Einzelereignisse und Bestand erfassen.', 'Reichweite und Projektionen für Testdaten anzeigen.'],
    tip: 'Tipp: Änderungen an einem Testplan sind Szenarien. Die App ermittelt daraus keine persönliche Dosis und gibt keine Einnahmeanweisung.'
  },
  optimizer: {
    title: 'Mathematischer Tablettenteiler',
    description: 'Der Tablettenteiler sucht für künstliche Zielmengen rechnerische Kombinationen aus Tabletten, Teilungen und Wochentagen.',
    functions: ['Zielmenge in µg pro Tag oder Woche eingeben.', 'Teilbarkeit, Bestand, Nulltage und Suchgewichte einstellen.', 'Bis zu fünf Bestandselemente und drei Schnell-Szenarien verwalten.', 'Reichweite und rechnerische Tagesmenge anzeigen.'],
    tip: 'Tipp: Eine mathematisch passende Variante ist keine medizinisch geeignete Dosis. Besonders hypothetische Teilungen und Nulltage müssen immer als Annahmen betrachtet werden.'
  },
  knowledge: {
    title: 'Wissenschaftliche Wirkungsdatenbank',
    description: 'Hier werden hinterlegte Quellen, Annahmen und Wirkungszusammenhänge mit ihrer Herkunft und Unsicherheit angezeigt.',
    functions: ['Nach Wirkstoff oder Themenbereich filtern.', 'Quelle, Revision und Fundstelle einsehen.', 'Quantitative Angaben von qualitativen Hinweisen unterscheiden.'],
    tip: 'Tipp: Eine Quelle erklärt einen möglichen Zusammenhang, beweist aber nicht, dass er bei einer einzelnen Person eingetreten ist.'
  },
  sandbox: {
    title: 'Simulator',
    description: 'Der Simulator stellt hypothetische Verläufe aus Dosis, Zeit, Einnahmeintervall und dokumentierten Einflussfaktoren dar. Er ist ausdrücklich nicht klinisch validiert.',
    functions: ['Ausgangs- und Vergleichsdosis in µg eingeben.', 'Verlauf vorwärts und rückwärts abspielen.', 'Laborwerte, Faktoren und Planungsentwürfe getrennt betrachten.', 'Modellrevisionen speichern und vergleichen.'],
    tip: 'Tipp: Ändern Sie immer nur eine Annahme gleichzeitig und vergleichen Sie den Verlauf erst danach. Das erleichtert die technische Interpretation von Zusammenhängen.'
  },
  planning: {
    title: 'Einnahmeplanung',
    description: 'Die Einnahmeplanung ordnet künstliche Wirkstoffmengen und Zeitpunkte und prüft mögliche Konflikte zwischen Entwürfen.',
    functions: ['Einzelne und wiederkehrende Testereignisse erfassen.', 'Zeitmuster und mehrere Wirkstoffgruppen vergleichen.', 'Entwürfe lokal zwischensichern und Revisionen abgleichen.', 'Konflikte vor dem Speichern sichtbar machen.'],
    tip: 'Tipp: Gespeicherte Revisionen und lokale Entwürfe sind unterschiedliche Zustände. Vor dem Überschreiben immer den Revisionsstand prüfen.'
  },
  research: {
    title: 'Prognoseforschung',
    description: 'Dieses Modul enthält reproduzierbare, künstliche Forschungs- und Modelltests. Es ist nicht für individuelle Prognosen freigegeben.',
    functions: ['Künstliche Trainings- und Prüfwerte vergleichen.', 'Modellannahmen und Grenzen anzeigen.', 'Ergebnisse mit ihrer Revision und Herkunft dokumentieren.'],
    tip: 'Tipp: Ein gutes Ergebnis in einem künstlichen Testdatensatz ist kein Nachweis für Übertragbarkeit auf reale Menschen.'
  },
  default: {
    title: 'Modulhilfe',
    description: 'Dieses Fenster erklärt die Funktionen des aktuell geöffneten Moduls.',
    functions: ['Eingaben verändern und die Ausgaben beobachten.', 'Hinweise und Warnungen vollständig lesen.', 'Nur freigegebene Testdaten verwenden.'],
    tip: 'Tipp: Die App arbeitet mit klar gekennzeichneten Annahmen und ersetzt keine ärztliche Beratung.'
  }
};

export function getHelpContent(id) { return HELP_CONTENT[id] || HELP_CONTENT.default; }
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
  function show(page) {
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
  }
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
}

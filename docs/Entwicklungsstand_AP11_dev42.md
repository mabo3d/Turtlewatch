# Turtlewatch AP-11 – Entwicklungsstand dev.42

## Dokumentationsstand

Die Dokumentation wurde nach `dev.39` fortgeführt. Für `dev.41` existiert
`docs/Testprotokoll_AP11_dev41.txt`; außerdem wurden die Integrationsstände im
README und in den fachlichen Dokumenten weitergeführt. Dieser Bericht bündelt
die Reparaturen nach der Codeprüfung und markiert den neuen Stand `dev.42`.

## Behobene Risiken

- Tablettenbestand und gespeicherte Tablettenteiler-Szenarien werden nicht mehr
  in `localStorage` abgelegt. Sie werden über den verschlüsselten Gerätespeicher
  gespeichert; ohne entsperrten Tresor bleiben sie nur flüchtig.
- Ein gespeichertes Szenario übernimmt seine Tagesmenge nur noch für den
  eindeutig gespeicherten Wirkstoff. Ein Zielwert wird nicht mehr gleichzeitig
  als T4- und T3-Dosis eingesetzt.
- Die Versionsprüfung bezeichnet eindeutig den Same-Origin-Service-Worker als
  Updatequelle. Ein beliebiger GitHub-Download wird nicht als automatische
  Installation vorgetäuscht.
- Die ungenutzte Funktion `solver_audit()` wurde entfernt. Der reproduzierbare
  Diagnosepfad `coverage()` bleibt erhalten.

## Abgrenzung

Die App bleibt ein nicht-klinischer Simulator. `dev.42` erzeugt keine
Dosisempfehlung und ersetzt weder ärztliche Einstellung noch Diagnostik.

## Bedienhilfe

Jedes Hauptmodul besitzt nun einen runden `!`-Button. Das berührungstaugliche
Popup erklärt Zweck, Funktionen und einen kontextbezogenen Tipp. Die Hilfe
enthält keine personenbezogenen Daten und ist Teil des Offline-App-Shells.

# Turtlewatch – Konsolidierte Projektreferenz

**Version:** 0.2 | **Stand:** 12.12.2026  
**Status:** Anforderungsdefinition und Bedienungsprototyp; keine medizinisch validierte Anwendung.

## 1. Zweck und Geltungsbereich
Diese Referenz ergänzt die kompakte Projektanweisung und konsolidiert den bisherigen Chat. Sie ist als ausführliche Arbeitsgrundlage für zukünftige Entwicklungsaufgaben vorgesehen. Die Projektanweisung enthält die übergeordneten Regeln; diese Referenz konkretisiert die Anforderungen. Neue Entscheidungen sind versioniert einzupflegen. Bei Konflikten sind die jüngsten ausdrücklichen Nutzerentscheidungen maßgeblich; medizinische Sicherheitsbedingungen dürfen nicht umgangen werden. Ungeklärte Widersprüche sind zu dokumentieren, nicht stillschweigend zu entscheiden.

Turtlewatch ist eine deutschsprachige medizinische Informations-, Analyse- und Simulationssoftware für Menschen ohne medizinische Ausbildung. Erstes Krankheitsmodul ist Hashimoto-Thyreoiditis. Weitere Erkrankungen sollen modular ergänzbar sein. Medizinische Vorgänge werden ähnlich technischen Mess-, Steuerungs- und Regelungssystemen dargestellt: Eingangsgrößen, Zustandsgrößen, Störgrößen, Ausgangsgrößen, Rückkopplungen, Totzeiten und Zeitkonstanten. Ziel ist das Verständnis von Zusammenhängen und die Unterstützung ärztlicher Abstimmung, nicht eine autonome Therapieentscheidung.

## 2. Verbindliche Entwicklungsgrundsätze
- Vor Änderungen Projektstand, Dateien und Anforderungen prüfen; vorhandene Funktionen, Einstellungen und Daten erhalten.
- Anforderungen eindeutig zuordnen, Dubletten zusammenführen und Schnittstellen prüfen. Gemeinsame Funktionalität zentral implementieren.
- Planung, UI-Prototyp, Implementierung, technische Tests, wissenschaftliche Modellprüfung und klinische Validierung ausdrücklich unterscheiden.
- Nach Änderungen Regressionstests durchführen. Besonders kritisch: Wirkstoffauswahl, Tablettenstärken, Teilbarkeit, Tages-/Wochenumschaltung, Zeitsteuerung und Wiederherstellung.
- Fehler, Annahmen, offene Aufgaben, Versionsstände und Testergebnisse nachvollziehbar dokumentieren. Keine nicht geprüfte Funktion als erfolgreich getestet ausgeben.
- Keine erfundenen Daten, Studien, Quellen, medizinischen Faktoren oder Prognosen. Fehlende Informationen als unbekannt kennzeichnen.

## 3. Sprache, Verständlichkeit und Bedienung
Drei global einstellbare, dauerhaft gespeicherte Verständlichkeitsstufen gelten für generierte Texte, Diagrammbeschriftungen, Hilfen, Warnungen und Berichte:
1. Anschaulich: Alltagssprache mit bildhaften Hilfsbegriffen in Klammern (Antreiber, Turbo, Helfer, Transporter, Regulator); medizinische Bezeichnungen und Abkürzungen bleiben erkennbar.
2. Medizinisch verständlich: gebräuchliche medizinische Fachbegriffe mit verständlichen Erläuterungen.
3. Fachlich differenziert: präzise Mechanismen und Terminologie, weiterhin ohne medizinische Ausbildung verständlich.

Informationsumfang und fachliche Richtigkeit sind unabhängig von der Sprachstufe. Fremdsprachige Dokumente möglichst vollständig ins Deutsche übersetzen, soweit rechtlich zulässig. Original, Übersetzung und verständliche Erläuterung getrennt bereitstellen, möglichst mit synchroner Gegenüberstellung. Originale bleiben unverändert.

Die Oberfläche ist kompakt, responsiv und konzentriert sich auf wesentliche Elemente. Details, selten genutzte Einstellungen und längere Erläuterungen sind einklappbar. Dropdowns, direkt anklickbare Grafiken, Schalter, numerische Direkteingaben und Schieberegler sind bevorzugt. Regler besitzen Einheit, Einstellgrenzen, Schrittweite, Originalwert, Rücksetz- und Sperrmöglichkeit; bei Bedarf lineare/logarithmische Skalierung. Benutzeränderungen aktualisieren sämtliche abhängigen Anzeigen konsistent. Die Farbgebung muss durch Text oder Symbole ergänzt werden. Alle medizinischen Fachbegriffe sollen anklickbar sein.

## 4. Modulübersicht und zentrale Zuständigkeiten
| Modul | Hauptzuständigkeit |
|---|---|
| Gesundheitsübersicht | Aktuelle Werte, Auffälligkeiten, dokumentierte Medikation |
| Dokumentenimport | Foto, Scan, OCR, Layoutanalyse und Datenextraktion |
| Gesundheitsdatenbank | Bestätigte persönliche Daten und Historie |
| Verlaufsanalyse | Chronologie, Diagramme, Korrelationen und Wirkungsnetze |
| Medikamentenverwaltung | Präparate, Wirkstoffe, Stärken, Einnahmeereignisse und Bestände |
| Tablettenoptimierer | Zulässige Teilstücke, Kombinationen, Mengen und Wochenverteilungen |
| Simulator | Szenarien, Parameter, Moduswechsel und Zeitsteuerung |
| Wirkungsdatenbank | Geprüfte medizinische Mechanismen, Zeitparameter und Wechselwirkungen |
| Prognosemodul | Quantitative Vorhersagen und Unsicherheiten |
| Einnahmeplanung | Medizinische Bewertung, Alternativen und Freigabe |
| Lexikon | Zentrale Begriffe und Erklärungen in drei Sprachstufen |
| Berichtsgenerator | Arzt-, Patienten- und Simulationsberichte |
| Speicher- und Einstellungsdienst | Versionen, Wiederherstellung, Import/Export und globale Einstellungen |

Die Aufteilung ist eine konsolidierte logische Architektur, keine Festlegung auf separate Anwendungen oder Prozesse. Module greifen auf gemeinsame Daten und Dienste zu.

## 5. Dokumentenimport und automatische Datenpflege
Grundsatz: So wenig manuell wie möglich, so viel wie nötig.
- Fotos, Scans, PDF-Dateien und weitere geeignete Dokumente importieren; manuelle Eingabe als Rückfalloption.
- Bildoptimierung: Ausrichtung, Perspektive, Kontrast, Schatten und Störungen korrigieren, ohne das Original zu verändern.
- OCR für gedruckte Texte und soweit zuverlässig unterstützt Handschriften; Tabellen-, Spalten- und Layoutanalyse.
- Laborwerte, Einheiten, laborbezogene Referenzen, Diagnosen, Medikamente, Dosierungen, Zeitpunkte und sonstige relevante Angaben extrahieren.
- Probenentnahme, Messzeitpunkt, Befunddatum, Dokumentdatum und Importdatum unterscheiden; Einnahmeereignisse zeitlich korrekt zuordnen.
- Automatische Dokumentklassifizierung, Benennung, Archivierung, Dubletten- und Konfliktprüfung. Herkunft bis zur Fundstelle im Original nachvollziehbar halten.
- Unsichere, unvollständige oder widersprüchliche Angaben markieren. Klinisch relevante Unklarheiten vor Verwendung bestätigen lassen; Rückfragen bündeln.
- Wiederkehrende Dokumentstrukturen und bestätigte Zuordnungen wiederverwenden. Keine medizinischen Wahrheiten allein aus Nutzerkorrekturen ableiten.
- Bestätigte Daten in allen abhängigen Modulen aktualisieren. Unbestätigte Daten nicht als gesicherte Eingabe einer medizinischen Prognose verwenden.

Vorgeschlagene Automatisierungsstufen: vollständige Prüfung durch Anwender, intelligente Automatik mit Rückfragen bei Unsicherheit und weitgehende Automatik für unkritische Daten. Medizinische Sicherheitsprüfungen gelten unabhängig von der Stufe.

## 6. Gesundheitsakte und Verlaufsanalyse
Zeitlich verwalten: Laborwerte, Symptome, subjektives Befinden, Diagnosen, Befunde, Maßnahmen, Medikation, Einnahmen und relevante persönliche Eigenschaften. Einheiten eindeutig speichern; Umrechnungen substanz- und einheitenspezifisch durchführen. Originalmesswert und umgerechneter Wert nachvollziehbar halten.

Darstellungen: Tabellen, Linien- und Balkendiagramme, Heatmaps, Korrelationsanalysen, zeitlich synchronisierte Ereignisachsen und Wirkungsnetzwerke. Änderungen von Medikation, Symptomen und Messwerten gemeinsam betrachten. Direkte, sekundäre und tertiäre Einflüsse, Wirkungsrichtung, Stärke, Verzögerung, Evidenz und individuelle Variabilität getrennt kennzeichnen. Korrelation ist keine Kausalität.

Bewertungsbereiche strikt unterscheiden:
- Laborreferenzbereich des konkreten Befundes.
- Medizinischer Zielbereich aus geeigneten Leitlinien.
- Individuell ärztlich bestätigter Zielbereich.
- Beobachteter subjektiver Wohlfühlbereich.
- Medizinische Warn- und kritische Grenzbereiche.

Wohlbefinden allein belegt keine medizinische Sicherheit. Auffälligkeiten und wissenschaftlich begründete Handlungsoptionen erläutern; erforderliche ärztliche Abklärung kenntlich machen.

## 7. Medizinisches Lexikon
Zentrale Begriffsverwaltung mit eindeutigen IDs, alphabetischer deutscher Sortierung, Volltextsuche, Suchvorschlägen, Synonymen, Abkürzungen, alternativen Schreibweisen und fehlertoleranter Suche. Kategorien, Filter, Querverweise und optional Favoriten und Suchhistorie. Verknüpfungen zu Krankheiten, Medikamenten, Hormonen, Laborwerten, Einheiten, Organen, biologischen Prozessen und anschaulichen Hilfsbegriffen. Jeder Begriff besitzt drei Erklärungsstufen sowie Quellen und Versionsstand. Überall anklickbare Begriffe öffnen kompakte Erläuterungen. Neue Begriffe recherchieren und nach Prüfung zentral ergänzen, nicht in jedem Modul separat pflegen.

## 8. Medikamentenverwaltung
Präparate und Wirkstoffe per Dropdown auswählen; für das konkrete Präparat verfügbare Wirkstoffstärken automatisch anbieten. Mehrere Medikamente und mehrere verfügbare Stärken desselben Wirkstoffs unterstützen. Präparat, Wirkstoff, Darreichungsform, Stärke, Einheit, bestätigte Teilbarkeit und Quellen getrennt erfassen.

Unterstützte Einnahmeformen: konstante Tagesmenge, gewünschte Wochenmenge, individuelle Wochentage, mehrere Einnahmen pro Tag, wiederkehrende Intervalle, einmalige Einnahmen, Beginn/Ende einer Phase, stufenweise Dosisänderung und dokumentierte ausgefallene Einnahmen. Einnahmezeitpunkte mit Menge als einzelne Ereignisse speichern. Tagesdurchschnitt und Wochenmenge automatisch umrechnen; eine Wochenmenge allein definiert keinen konkreten Einnahmeplan.

Verordnete, geplante, tatsächlich eingenommene und simulierte Mengen strikt trennen. Modellierte aufgenommene Wirkstoffmenge und Körperbestand sind weitere getrennte Größen. Bestände, Verbrauch und rechnerische Reichweite unterstützen. Importierte Medikationspläne automatisch auswerten, aber unklare Angaben bestätigen lassen.

## 9. Tablettenteilungs- und Dosierungsoptimierer
Ein gemeinsamer Optimierer für Simulation und Umsetzung eines bereits bestätigten Plans. Im Simulator erfolgt Neuberechnung automatisch bei Änderungen der Sollmenge, des Bezugszeitraums, der Tablettenstärken, der Teilbarkeit oder zulässiger Einnahmeintervalle.

Bedienung: Wirkstoff und Tablettenstärke per Dropdown, mehrere Stärken auswählbar; ganze, halbe und viertel Tabletten direkt anklickbar und geometrisch darstellen. Weitere Teilungen nur, wenn präparatspezifisch geeignet. Bruchkerbe und geometrische Gleichheit sind kein Nachweis gleichmäßiger Wirkstoffverteilung. Bestätigte Teilbarkeit aus geprüften Präparateinformationen laden. Hypothetische Teilungen ausschließlich als solche markieren; sie dürfen nicht als geeigneter Einnahmeplan freigegeben werden. Teilstückmenge nominal berechnen, Lagerfähigkeit und Reststückverwendung berücksichtigen.

Optimierung als ganzzahliges Mehrzielproblem: Kombinationen ganzer Tabletten, bestätigter Teilstücke, mehrerer Stärken und medizinisch zulässiger einnahmefreier Tage prüfen. Harte Bedingungen: bestätigte Teilbarkeit, zulässige Dosierungsgrenzen und Intervalle, sonstige medizinische Einschränkungen. Erst danach Sollmengenabweichung, Wirkstoffschwankungen, tägliche Streuung, unnötige Pausen, Teilungsaufwand, Reststücke und Bestände optimieren. Nachrangige Ziele gewichtbar; medizinische Regeln nicht abschaltbar. Bei fehlenden medizinischen Regeln nur klar getrennte mathematische Betrachtung, keine freigegebene Einnahmeempfehlung.

Rechenbeziehungen: Wochenmenge = Summe aller sieben Tagesmengen; Tagesdurchschnitt = Wochenmenge / 7. Absolute und relative Sollabweichung berechnen (relative Abweichung bei Soll = 0 nicht definiert). Nominales Tablettenäquivalent ist nicht identisch mit tatsächlich benötigten ganzen Tabletten. Konkrete Einnahmeverteilungen und Wirkstoffschwankungen als Varianten vergleichen. Mehrere Stärken erfordern echte Kombinationsberechnung, nicht nur Rundung auf das kleinste Teilstück einer Stärke.

Ergebnis: Soll-/Ist-Menge, Abweichung, Wochenplan mit Teilstückgrafiken und Uhrzeiten, Verbrauch, Reststücke, Pausen, Alternativen, modellierte Schwankungen und Freigabestatus. Falls keine zulässige Lösung existiert, dies transparent anzeigen. Einnahmeereignisse an Simulations-Engine übergeben.

## 10. Simulator: Zustände und Interaktion
Der Simulator ist ein zuschaltbarer Modus der bestehenden Oberfläche. Normalmodus zeigt tatsächliche Daten; beim Aktivieren geschützten Ausgangsstand übernehmen und fiktive Bedienelemente einblenden. Simulationen verändern keine realen Befunde oder Medikationspläne.

Fiktive Eingaben können mehrere Laborwerte, Medikamente, Dosierungen, Aufnahme, Umwandlung, Hormonproduktion, Funktionsreserve und weitere Einflussgrößen umfassen, soweit sinnvoll modellierbar. Eingangs-, berechnete Ausgangs- und Zustandsgrößen unterscheiden. Manuell festgelegte und gesperrte Werte kennzeichnen; widersprüchliche Randbedingungen erkennen. Berechenbare Abhängigkeiten nach jeder Änderung sofort aktualisieren. Ohne quantitative Grundlage nur qualitative Aussagen oder Unbestimmtheit anzeigen.

Zwei Darstellungsarten: Sofortdarstellung des berechenbaren theoretischen Endzustandes und optional zeitabhängige Simulation. Sofortige Neuberechnung bedeutet nicht sofortige biologische Wirkung. Zeitliche Ereignisse wie Beginn, Ende, Änderung der Medikation oder Wechselwirkungen innerhalb eines Szenarios abbilden.

Beim Deaktivieren Wiedergabe stoppen, Simulationsbedienelemente und Ergebnisse ausblenden, Originalzustand anzeigen. Fiktives Szenario standardmäßig puffern. Wiederaktivierung ermöglicht Fortsetzung; Szenarien separat benennen, speichern, vergleichen, wiederherstellen, zurücksetzen und exportieren. Ausgangsdaten- und Modellversion mit Szenario speichern.

## 11. Zeitraffer und grafische Wirkungsdarstellung
Play, Pause, Stopp, Anfang/Ende, Vorwärts-/Rückwärtsbetrachtung, Zeitregler, Zeitraum und Geschwindigkeitsregler. Rückwärtswiedergabe ist Betrachtung bereits berechneter Zustände, keine Umkehr biologischer Vorgänge. Optional Wiederholung als ergänzende Bedienfunktion. Wiedergabegeschwindigkeit beeinflusst nur Darstellung, niemals Modellzeitkonstanten. Alle Kurven, Werte, Wirkungsnetze und Ereignismarkierungen verwenden denselben Simulationszeitpunkt.

Wirkungsnetz: Richtung und Art der Einflüsse sichtbar machen. Aktivierung, Hemmung, direkte und indirekte Zusammenhänge, zeitlich verzögerte Wirkungen, Ungewissheit und fiktive Parameter unterscheidbar darstellen. Linienbreite nur bei belegbarer Stärke, Animation passend zum simulierten Verlauf. Erläuterungen zu Prozessen jederzeit aufrufbar. Farbgestaltung und Symbole sind UI-Vorschläge, nicht medizinische Aussagen.

## 12. Wissenschaftliche Wirkungsdatenbank
Für Wirkstoffe, Präparate und biologische Prozesse recherchieren und strukturiert speichern: Freisetzung, Aufnahmebeginn und -geschwindigkeit, Bioverfügbarkeit, Tmax, Cmax, Verteilung, Halbwertszeit, Wirkeintritt, Totzeit, Zeitkonstante, Anstieg, Maximum, Anreicherung, Gleichgewicht, Umwandlung, Abbau, Ausscheidung, Wirkungsdauer, Nachwirkung, Sättigung, Rückkopplung, klinisches Ansprechen und Kontrollintervalle. Pharmakokinetisches Gleichgewicht, biologische Wirkung und klinisches Ansprechen nicht gleichsetzen.

Andere Medikamente, Nährstoffe, Erkrankungen, Organfunktion und Einnahmebedingungen als zeitabhängige Einflussgrößen abbilden. Wechselwirkungen können Aufnahme, Transport, Umwandlung, Abbau, Rezeptorwirkung oder Regelkreis verändern. Mehrere Einflüsse nicht unbesehen addieren; Überlagerung, Verstärkung, Abschwächung und Nichtlinearität prüfen. Labormessstörungen separat vom physiologischen Modell erfassen.

Recherchebeispiele aus dem Chat (keine bereits freigegebenen Modellparameter): Levothyroxin und Liothyronin; Eisen/Calcium und mögliche Aufnahmeinteraktion; Protonenpumpenhemmer und Magen-pH; Amiodaron und Hormonumwandlung; Biotin und messverfahrensabhängige Laborinterferenz. Diese Beispiele sind vor Verwendung anhand konkreter Präparate, Dosierungen, Messmethoden und aktueller Quellen zu überprüfen. Ein zeitlicher Einnahmeabstand garantiert nicht bei jeder Interaktion deren Vermeidung.

Bevorzugte Quellen: aktuelle Fach- und Gebrauchsinformationen, AWMF/DEGAM, BfArM, EMA, PubMed, Cochrane und medizinische Fachgesellschaften. Pro Parameter Quelle, Datum, Version, Population, Untersuchungsbedingungen, Einheit, Dosis, Gültigkeitsbereich, Evidenz, Unsicherheit und Prüfstatus dokumentieren. Fehlende Daten nicht durch erfundene Faktoren ersetzen. Automatische Recherche darf Vorschläge erzeugen, aber neue Parameter erst nach Prüfung produktiv verwenden.

## 13. Quantitative und individuell validierte Blutwertprognose
Verbindliches Ziel: numerische, zeitabhängige Prognosen für TSH, fT4, fT3 und später geeignete weitere Laborwerte. Forschungsmodelle wie THYROSIM/p-THYROSIM sind Kandidaten aus der bisherigen Diskussion; Eignung, Verfügbarkeit, Lizenz, Gleichungen, Parameter und Validierungsdaten müssen gesondert geprüft werden. Keine endgültige Modellauswahl getroffen.

Persönliche Ausgangsdaten: bestätigte Laborhistorie mit Zeitpunkten, Einheiten und Referenzen; dokumentierte Medikation und Einnahmeverlauf; relevante körperliche Eigenschaften, Erkrankungen, Organfunktion und verbleibende Schilddrüsenfunktion, soweit ausreichend bekannt. Fehlende Informationen nicht als normale Werte annehmen. Identifizierbarkeit individueller Parameter prüfen. Modellkalibrierung und unabhängige Validierung getrennt durchführen; spätere tatsächliche Messungen mit versionierten, zuvor erstellten Prognosen vergleichen.

Darstellung: prognostizierter Wert und belastbarer Unsicherheitsbereich, Einheit, zeitlicher Verlauf, Änderung gegenüber Ausgangswert, mögliche Grenzwertüberschreitungen, Modellversion, Datenqualität und Anwendungsgrenzen. Vorhersagefehler dokumentieren und Modellverbesserungen gesondert prüfen. Validierte Zahlen nur innerhalb des nachgewiesenen Anwendungsbereichs ausgeben.

Berechenbarkeit: A = geeignetes quantitatives Modell; B = belastbare Bandbreite; C = qualitative Wirkungsrichtung; D = unzureichende oder widersprüchliche Grundlage. Kategorie A allein bedeutet noch keine klinische Validierung der App. Lernmodelle getrennt kennzeichnen und nicht in persönliche Blutwertprognosen umdeuten. Bei fehlendem Modell Prognose als nicht verfügbar anzeigen und entsprechende Wiedergabefunktion sperren, ohne andere funktionierende Bedienelemente zu entfernen.

## 14. Individuelle Einnahmeplanung und medizinische Freigabe
Medizinisch begründete Vorschläge anhand persönlicher Daten, bestätigter Ziele, bisheriger Medikation, zulässiger Tablettenkombinationen, Einnahmezeiten, Nahrungsaufnahme, Wirkungsmodellen und Wechselwirkungen. Mehrere Varianten mit Begründung, Abweichung, Risiken, Unsicherheiten und Freigabestatus vergleichen. Ausgabe als verständlicher Wochenplan mit Mengen, Teilstücken, Uhrzeiten und nur medizinisch geeigneten Pausen.

Rechnerisch optimale Varianten sind nicht automatisch medizinisch optimal. Fehlende Validierung oder Daten verhindern eine medizinische Freigabe. Therapieänderungen erst ärztlich bestätigen lassen; tatsächlichen Medikationsplan niemals automatisch aus einem Szenario überschreiben. Vorschläge, bestätigte Pläne und tatsächliche Einnahmen separat dokumentieren. Export zur ärztlichen Besprechung ermöglichen.

## 15. Speicherung, Import, Export und Datenschutz
Datenzustände: bestätigter Speicherstand, ungespeicherter Bearbeitungsstand, separate Simulation, historische Versionen und exportierte Sicherung. Speichern, Speichern unter, Änderungen verwerfen, Rückgängig/Wiederholen, Versionsvergleich, Wiederherstellung und automatische Zwischensicherung. Zwischensicherungen überschreiben keine bewusst bestätigten Speicherstände.

Vollständiger und selektiver Import/Export einschließlich Gesundheitsdaten, Originaldokumenten, Medikation, Einstellungen, Berichten, Modellversionen und Szenarien. Verschlüsselte Sicherungen; Import vor Übernahme auf Vollständigkeit, Version, Dubletten und Konflikte prüfen. Wiederherstellung auf anderem Gerät unterstützen. Formate als Vorschläge: eigenes Sicherungsformat, JSON, SQLite, ZIP, CSV, XLSX; PDF/DOCX/HTML für lesbare Berichte. Medizinischer standardisierter Austausch perspektivisch gesondert prüfen.

Lokale Datenhaltung bevorzugen, sensible Daten schützen und externe Verarbeitung nur mit entsprechender Einwilligung. Datenschutz, Zugriffsrechte, Backups, Integrität, Datenlöschung und gegebenenfalls medizinprodukterechtliche Einordnung vor produktiver Nutzung prüfen. Keine regulatorische Konformität behaupten, solange nicht geprüft.

## 16. Berichtsgenerator
Jederzeit Berichte für frei wählbare Zeiträume. Arztbericht kompakt und handlungsorientiert; Patientenbericht ausführlich und verständlich; Simulationsbericht separat als hypothetisch gekennzeichnet. Chronologie, Diagnosen, Laborwerte mit Einheiten und Referenzen, Medikation, Dosisänderungen, Symptome, Maßnahmen, Diagramme, beobachtete Zusammenhänge, Prognosen mit Unsicherheit, offene Fragen und Quellen. Auswahl von Umfang und Sprachstufe unabhängig von globaler Einstellung möglich. PDF, DOCX und HTML; Text als ergänzender Vorschlag. Originaldokumente beziehungsweise Fundstellen nachvollziehbar referenzieren.

## 17. Technische Architektur (Vorschlag)
Lokal betreibbare modulare Browseranwendung. Frontend HTML/CSS/JavaScript, SVG für Tablettengrafiken, geeignete Diagramm- und Netzwerkbibliotheken. Backend Python/FastAPI, SQLite als gemeinsame Datenbasis, NumPy/SciPy für numerische Modelle und geeigneter ganzzahliger Optimierungssolver. OCR und Layoutanalyse als eigener Dienst. JSON für strukturierte Schnittstellen. Raspberry-Pi-Kompatibilität berücksichtigen; Leistungsbedarf, Solverlaufzeiten und OCR-Ressourcen praktisch prüfen.

Vorgeschlagene Datenobjekte: Person/Profil, Dokument/Fundstelle, Laborbefund, Messwert/Einheit/Referenz, Diagnose, Symptomereignis, Maßnahme, Wirkstoff, Präparat, Stärke, Teilbarkeitsregel, Medikationsplan, Einnahmeereignis, Bestand, Interaktion, Quellenbeleg, Modell/Parameter, Szenario, Prognose, Freigabe, Speicherstand und Bericht. Reale und simulierte Daten durch eindeutige Zustands- und Versionszuordnung trennen. Eine gemeinsame Datenbasis verhindert mehrfache Datenpflege. Konkrete Schemata und API-Verträge sind noch festzulegen.

## 18. Kompakte Simulatoransicht – Sollkonzept
1. Kopfzeile: Turtlewatch, AN/AUS, Profil und Ausgangswerte TSH/fT4/fT3.
2. Wirkstoff-/Präparat-Dropdown, Tablettenstärken-Dropdown, Mehrfachauswahl bei Bedarf.
3. Direkt anklickbare Teilbarkeitsgrafiken mit nominalen Teilstückmengen und Prüfstatus.
4. Sollmenge pro Tag/Woche, Regler und numerisches Feld; Tagesdurchschnitt, Wochenmenge und Differenz zum Ausgangsstand.
5. Optimierungsergebnisse, Sollabweichung, Wochenplan und Option für medizinisch geeignete Pausen.
6. Weitere Medikamente und Einflussgrößen einklappbar.
7. Blutwertprognose mit Istwert, prognostiziertem Wert, Unsicherheit und Verlauf; Zeitfunktion mit Play/Pause/Stopp, Zeit- und Geschwindigkeitsregler.
8. Szenarien speichern, wiederherstellen, zurücksetzen und exportieren; Profil- und Experteneinstellungen einklappbar.

Die früheren Chat-Vorschauen verwendeten fiktive Laborwerte und Medikamentenmengen. Sie sind keine persönliche Gesundheitsakte. Interaktive Änderungen innerhalb früherer Vorschauen sind nicht zuverlässig als dauerhaft gespeicherte Daten verfügbar. Keine dieser Beispielkonfigurationen als reale Medikation übernehmen.

## 19. Konsolidierung und Konfliktregeln
| Früherer Konflikt oder Doppelung | Verbindliche Auflösung |
|---|---|
| Freie Teilbarkeit vs. Herstellerangabe | Bestätigte Teilbarkeit verbindlich; hypothetische Varianten separat |
| Wochensumme vs. Tagesdosis | Durchschnitt und einzelne Einnahmeereignisse unterscheiden |
| Mathematisches vs. medizinisches Optimum | Medizinische Bedingungen zuerst, danach Mengenoptimierung |
| Sofortdarstellung vs. verzögerte Wirkung | Sofort rechnen, biologische Zeit erhalten |
| Gleichgewicht vs. klinische Wirkung | Getrennte Modellgrößen |
| Lernmodell vs. validierte Prognose | Getrennte Kennzeichnung und Freigabe |
| Automatik vs. bestätigter Speicherstand | Zwischensicherung getrennt |
| Ausschalten vs. Verwerfen | Wiedergabe stoppen, Szenario puffern, Original anzeigen |
| Wohlfühlbereich vs. sicherer Zielbereich | Getrennte Bereiche, medizinische Bestätigung |
| Automatische Recherche vs. geprüfte Parameter | Prüfung vor produktiver Nutzung |
| Empfehlung vs. reale Medikation | Ärztliche Bestätigung vor Übernahme |
| Laborwert vs. Messinterferenz | Physiologie und Messmodell getrennt |
| Mehrfach implementierte Rechner | Ein zentraler Mengen-/Optimierungsdienst |
| Mehrfache Begriffs- und Quellenpflege | Gemeinsames Lexikon und Wissensbasis |

## 20. Entwicklungsstand und offene Arbeiten
| Bereich | Tatsächlicher Stand |
|---|---|
| Projektanweisung und Lastenheft | Konsolidierte Anforderungen vorhanden |
| UI und kompakter Simulator | Chat-Bedienungsprototypen vorhanden, keine geprüfte eigenständige App |
| Wirkstoff-/Stärkenwahl und Teilmengen | In Chat-Prototypen vorgesehen bzw. rechnerisch dargestellt |
| Mengenoptimierung mehrerer Stärken und Pausen | Vollständiger Solver und medizinische Regeln ausstehend |
| Zeitraffer | Frühere generische Lernmodell-Vorschauen vorhanden; validierte Prognosewiedergabe ausstehend |
| Medizinische Datenbank und Wechselwirkungen | Recherche- und Strukturkonzept; vollständige geprüfte Datenbank ausstehend |
| Blutwertvorhersage und Individualisierung | Modellintegration, Kalibrierung und Validierung ausstehend |
| Individuelle Einnahmeempfehlung | Medizinische Voraussetzungen und Implementierung ausstehend |
| Datenbank, OCR, Berichte, Import/Export | Produktive Implementierung und Tests ausstehend |
| Medizinische, Datenschutz- und regulatorische Prüfung | Ausstehend |

Keine erfolgreichen Regressionstests oder klinische Validierung nachgewiesen. Frühere Studienangaben im Chat werden hier nicht als verifizierte Parameter übernommen. Diese Referenz ist eine Anforderungsquelle, keine medizinische Fachquelle.

## 21. Entwicklungsreihenfolge (Vorschlag)
1. Datenmodell, Zustandsverwaltung, gemeinsame Schnittstellen und Testgrundlage.
2. Kompakte UI und Medikamentenverwaltung mit verifizierten Präparateigenschaften.
3. Mathematischer Optimierer mit harten Sicherheitsbedingungen und nachvollziehbaren Ergebnissen.
4. Geprüfte Wissens- und Wirkungsdatenbank, Literatur- und Modellrecherche.
5. Zeitabhängige Engine, Szenarien, synchronisierte Darstellung und Zeitraffer.
6. Quantitatives Prognosemodell, individuelle Kalibrierung, unabhängige Validierung.
7. Medizinisch begründete Einnahmeplanung mit Freigabeprozess.
8. Dokumentenimport/OCR, Verlaufsanalyse, Lexikon und Berichte ausbauen.
9. Datensicherung, Datenschutzprüfung, Integrationstests, medizinische Prüfung und Freigabe.

## 22. Abnahmekriterien und Regressionstests (abgeleiteter Prüfkatalog)
| Test | Erwartetes Ergebnis |
|---|---|
| Simulator AN/AUS | Zusatzfunktionen sichtbar/unsichtbar, Original unverändert, Wiedergabe stoppt |
| Wirkstoff wechseln | Stärkenliste und Einheit passen, alte inkompatible Auswahl wird nicht übernommen |
| Teilbarkeit anklicken | Grafik, Teilmengen und Optimierung aktualisieren sich; Prüfstatus bleibt sichtbar |
| Tages-/Wochenumschaltung | Mengen bleiben rechnerisch konsistent; kein Informationsverlust durch Rundung |
| Mehrere Stärken | Solver berücksichtigt nur zulässige Teile und meldet unlösbare Vorgaben |
| Einnahmepausen | Nur mit geeigneter medizinischer Grundlage freigabefähig |
| Regleränderung | Abhängige Anzeigen und Szenarien konsistent, keine veralteten Ergebnisse |
| Zeitsteuerung | Einheitlicher Modellzeitpunkt; Geschwindigkeit ändert keine medizinischen Parameter |
| Fehlendes Prognosemodell | Keine erfundenen Zahlen; klare Statusanzeige |
| Speichern/Verwerfen | Letzter bestätigter Zustand exakt wiederherstellbar |
| Import | Konflikte und Dubletten erkannt; Original unverändert |
| OCR-Unsicherheit | Unklare kritische Daten nicht automatisch als bestätigt übernommen |
| Sprachstufe | Verständlichkeit ändert sich, Fakten und Werte bleiben gleich |
| Berichte | Reale und hypothetische Daten eindeutig getrennt |
| Medizinische Empfehlung | Keine automatische Therapieänderung, Freigabestatus nachvollziehbar |

Diese Tests sind geplante Abnahmekriterien und wurden noch nicht ausgeführt. Konkrete numerische Fehlertoleranzen, Leistungsziele und klinische Validierungskriterien sind in der Implementierungsphase festzulegen.

## 23. Herkunft und Pflege dieser Referenz
Grundlage: bereitgestellte Projektanweisung.txt und die bisherigen Chat-Anforderungen einschließlich der konsolidierten Fassung V0.1. Die vorliegende V0.2 fasst diese Inhalte zusammen, trennt Zuständigkeiten und kennzeichnet Vorschläge sowie offene Arbeiten. Sie ergänzt die kurze Projektanweisung, ersetzt jedoch keine geprüfte wissenschaftliche Literatur. Keine neue externe medizinische Recherche durchgeführt. Neue Anforderungen und Entscheidungen mit Datum, betroffenen Modulen und Testbedarf nachtragen; überholte Spezifikationen versioniert ablösen. Die ursprünglichen Chats bleiben unverändert.

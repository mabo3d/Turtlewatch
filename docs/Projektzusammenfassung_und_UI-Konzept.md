# Turtlewatch – Projektzusammenfassung und UI-Konzept

Stand: 14.12.2026. Turtlewatch ist ein lokaler Forschungs- und Simulationsprototyp für Hashimoto-bezogene Verläufe. Die Anwendung ist keine Diagnose-, Therapie- oder Dosierungssoftware.

## Ziel

Die App soll verständlich zeigen, wie sich eine vom Benutzer geänderte Wirkstoffmenge in einem zeitabhängigen Modell auswirken könnte. Zusätzlich sollen persönliche Blutwerte, Symptome, Tagesform, Ernährung, Aktivitäten und Begleitmedikationen als Beobachtungskontext erfasst werden.

Der Simulator darf keine optimale Dosis auswählen oder eine Therapieänderung empfehlen. Er darf ausschließlich vom Benutzer vorgegebene Szenarien vergleichen.

## Aktueller technischer Stand

- verschlüsselter lokaler Gerätespeicher mit AES-GCM und Passwortschutz
- verschlüsselter Export/Import mit Integritätsprüfung
- Reset-Funktion und geräteweise Trennung
- privates Journal für Laborwerte, Medikamente, Symptome, Lebensmittel und Aktivitäten
- einfacher Tagescheck mit Emotion, Energie, Schlaf, Stress und Beschwerden
- Schnellaktionen für wiederkehrende Alltagseinträge
- beobachteter persönlicher Wohlfühlbereich aus zeitnah verknüpften Laborwerten und Tageschecks
- zeitliche Wiedergabe des privaten Simulationsverlaufs mit Play/Pause/Stopp, Richtung, Geschwindigkeit und Positionsmarker
- hypothetischer Ausgangs-/Vergleichsdosisvergleich, ohne gespeicherte Medikationsdaten zu verändern
- privater nominaler LT4-/LT3-Verlauf mit Einflussfaktoren
- Offline-Service-Worker für die lokale Anwendungshülle
- künstliche Servermodule für Gesundheitsakte, Medikamente, Planung und Forschungsmodelle
- GitHub-Repository privat, aktueller Entwicklungsstand auf `main`

## Vorgesehene Bedienung

Die Startseite soll sich auf drei Hauptwege konzentrieren:

1. **Heute dokumentieren:** Tagescheck und Schnellaktionen.
2. **Verlauf ansehen:** Zeitlinie aus Laborwerten, Medikamenten, Einflussfaktoren und Befinden.
3. **Szenario ausprobieren:** Schieberegler für Dosis und Kontextfaktoren mit Ausgangs-/Vergleichskurve.

Technische Details werden nur bei Bedarf geöffnet. Jede Erklärung verwendet ein Symbol plus Text; Farbe allein ist keine Information.

## Dreistufige Verständlichkeit

Die dreistufige Auswahl bleibt Bestandteil der App:

1. **Anschaulich:** kurze Alltagssprache, Symbole, konkrete Hinweise.
2. **Medizinisch verständlich:** TSH, fT4, fT3, Zeitverzögerungen und mögliche Wechselwirkungen.
3. **Fachlich differenziert:** Quellen, Modellannahmen, Datenqualität, Unsicherheit und Alternativerklärungen.

Die Stufe wirkt modulübergreifend, die vollständige Abdeckung aller Detailtexte bleibt eine laufende Aufgabe.

## Daten, die für bessere Erkenntnisse hilfreich sind

- Zeitpunkt, Präparat, verordnete und tatsächlich eingenommene Dosis
- Laborwert, Einheit, Referenzbereich, Labor/Assay und Zeitpunkt der letzten Einnahme
- Dosisänderungen und tatsächliche Einnahmefehler
- Calcium, Eisen, Magnesium, Kaffee, Soja, PPI, Biotin und weitere Supplements
- Schlaf, Stress, emotionale Ereignisse, Infekt, Magen-Darm-Beschwerden
- Gewicht, Puls, Blutdruck und Aktivität, sofern freiwillig erfasst
- Symptome und Nebenwirkungen getrennt von allgemeiner Tagesform
- Zyklus oder Schwangerschaft nur, wenn für die Person relevant

## Individuelle Verlaufsauswertung

Mehrere zeitlich passende Blutwertsätze können als persönliche Kalibrierpunkte verwendet werden. Die App kann daraus eine beobachtete Verlaufskurve und eine unsichere Modellkurve ableiten. Bei unveränderter Dosis kann sie außerdem Veränderungspunkte erkennen und zeitnahe persönliche Ereignisse als mögliche Erklärungen anzeigen.

Die Ausgabe lautet ausdrücklich „mögliche Erklärung“, nicht „nachgewiesene Ursache“. Mögliche Kandidaten werden nach zeitlicher Nähe, wissenschaftlicher Evidenz, persönlichem Wiederholungsmuster und Datenqualität sortiert.

Der persönliche Wohlfühlbereich wird als beobachtete Zone berechnet: Laborwerte werden mit Tageschecks innerhalb eines kleinen Zeitfensters verbunden; gute Beobachtungen werden zusammengefasst und mit einer niedrigen, mittleren oder hohen Vertrauensstufe versehen. Die Zone ist niemals ein medizinischer Zielbereich. Bei zu wenigen oder zeitlich nicht passenden Einträgen bleibt die Auswertung nicht ausreichend bewertbar.

## Sicherheitsgrenzen

- keine automatische Dosierung oder Therapieänderung
- Antikörper, Symptome oder einzelne Laborwerte sind keine direkten Dosisregler
- unbekannte Faktoren werden als Kontext markiert und nicht quantitativ erfunden
- Laborinterferenzen wie Biotin werden als Messqualitätsproblem behandelt
- ein persönlicher Wohlfühlbereich ist eine beobachtete Unsicherheitszone, kein medizinischer Zielbereich
- widersprüchliche oder unvollständige Daten führen zu „nicht ausreichend bewertbar“

## Nächste Meilensteine

1. Zeitlinie für private Einträge mit einfacher Verlaufsgrafik.
2. Szenario-Schieberegler für Dosis, Einnahmeabstand und ausgewählte Faktoren.
3. Vergleich von beobachteten Laborpunkten mit einer klar gekennzeichneten Modellkurve.
4. Regelbasierter Erklärungsassistent mit Quellen- und Unsicherheitsanzeige.
5. RPi-Betrieb mit HTTPS-Zertifikat und iPad-PWA-Abnahme.


# Hashimoto-Simulator – synthetische Analyseansicht

## Zweck

Die Analyseansicht im lokalen Simulator erzeugt fiktive Personen und neue
synthetische Laborwert-Konstellationen. Sie dient zum Testen der Darstellung,
der Regelkonsistenz und der Vergleichsansicht. Es werden keine echten
Gesundheitsdaten benötigt und keine Daten in die Server-Gesundheitsakte
übernommen.

Die Implementierung ist mit `hashimoto-synthetic-rules-v1` versioniert. Ein
Szenario enthält eine fiktive Person, ein Muster, Seed, Zeitstempel, Werte,
Einheiten, interne Testgrenzen und die ausgewählten Kontextfaktoren.

## Werte und Darstellung

Angezeigt werden TSH, fT4, fT3, anti-TPO und anti-Tg. TSH, fT4 und fT3 werden
für eine interne, ausdrücklich synthetische Testgrenzen-Prüfung verwendet.
anti-TPO und anti-Tg werden nur angezeigt und in dieser Version nicht
diagnostisch interpretiert. Die Testgrenzen sind keine Referenzbereiche eines
konkreten Labors.

Der Button „Neue synthetische Blutwerte generieren“ erzeugt mit zufälligem
Seed ein neues Szenario. Die Auswahl der fiktiven Person und der
Wert-Konstellation bleibt sichtbar. Bis zu acht Szenarien können im
verschlüsselten lokalen Gerätespeicher gehalten und in der 📉
Vergleichsdarstellung gegenübergestellt werden.

## Gesamtpaket-Ausarbeitung

Der Ist-Zustand der fiktiven Person und ein Vergleichskandidat werden immer
als vollständiges Paket aus TSH, fT4, fT3, anti-TPO und anti-Tg verglichen.
Die Funktion „Zutreffendstes Gesamtpaket wählen“ berechnet für jedes andere
synthetische Szenario eine normalisierte mathematische Distanz über alle fünf
Werte und wählt die kleinste Distanz. Das ist eine Ähnlichkeitsauswahl für
Testzwecke, keine medizinische Eignung oder Diagnose.

Die Graphik verwendet Rot für den Ist-Zustand, Grün für den ausgewählten
Vergleichskandidaten und Blau für das mathematisch ähnlichste Gesamtpaket.
„Ausarbeitung erstellen“ erzeugt zusätzlich eine Rangliste der
Vergleichspakete mit Distanz und Ähnlichkeitswert.

## Regelverhalten

Die Analyse verwendet nur qualitative, im Projektkatalog vorhandene Hinweise:

| Kontext | Darstellung im Simulator | Wissensbasis-Bezug |
|---|---|---|
| Calcium, Eisen, Kaffee, Soja | möglicher Einnahme-/Aufnahmekontext | `eta-calcium`, `eta-iron`, `eta-coffee`, `henning50-soy` / `calcium`, `iron`, `soy` |
| PPI | möglicher Aufnahme-Kontext über Magen-pH | `henning50-ppi`, `ppi` |
| Biotin | möglicher Laborassay-Kontext; keine physiologische Kurvenänderung | `henning50-biotin`, `biotin` |
| Iod/Amiodaron | möglicher Funktions-/Umwandlungskontext, ohne Richtung oder Stärke | `henning50-iodine-thyroid` |
| Östrogen | möglicher Hormonkontext; keine Bedarfs- oder Dosisberechnung | `henning50-estrogen` |

Die Musterprüfung unterscheidet intern regelkonsistente und widersprüchliche
synthetische Kombinationen. „Stimmig“ bedeutet nur, dass die Werte zu einem
hinterlegten Testmuster passen. „Unstimmig / klärungsbedürftig“ bedeutet, dass
das Muster nicht zu den Testmustern passt. Die Ansicht nennt keine Diagnose
und beweist keine Ursache.

## Datenschutz und Grenzen

Die Szenarien werden, sofern der private Gerätespeicher entsperrt ist, zusammen
mit der Historie verschlüsselt lokal gespeichert. Ohne Entsperrung bleibt die
Ansicht eine nicht persistierte Vorschau. Die Funktion ist nicht klinisch
validiert und liefert keine Blutwertprognose, Dosisempfehlung,
Therapieentscheidung oder medizinische Freigabe. Fehlende, nicht verknüpfte
oder widersprüchliche Informationen bleiben ausdrücklich offen.

## Tests

Automatisiert geprüft werden deterministische Seed-Erzeugung,
synthetische Kennzeichnung, konsistente und widersprüchliche Muster,
qualitative Kontextverknüpfung, getrennte Laborassay-Hinweise und die
Differenzbildung der Vergleichsansicht. Eine echte medizinische Validierung
oder Geräteabnahme ist nicht enthalten.

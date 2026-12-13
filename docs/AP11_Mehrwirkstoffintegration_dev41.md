# AP-11 – dev.41: Mehrwirkstoffintegration

Die bisherige Editorgrenze von zwei Gruppen wurde mit dem bestehenden Suchkern (acht Gruppen) abgeglichen. Der Editor hält die bisherigen IDs für die ersten zwei Gruppen und ergänzt sechs optionale Positionen. Nur vorhandene Katalogeinträge sind auswählbar, Dopplungen werden ausgeschlossen. Nicht darstellbare Präparate und Teilungen bleiben gesperrt. Die lokale Entwurfssicherung, Wiederherstellung gespeicherter Suchvorgaben, gemeinsame Suchanfrage und Revisionsabgleich behalten alle Gruppen. Bei voller Kapazität wird eine zusätzliche Übernahme verweigert. Der Einzelwirkstoff-Simulator bleibt ein Einzelwirkstoff-Editor; eine passende Vorgabe kann gezielt in die Planung übernommen werden.

Tests: 114/114 JavaScript, 4/4 Strukturprüfungen. Künstlicher Katalog mit acht Gruppen im DOM-Testdouble; Prüfung von Suche, lokalem Wiederanlauf und gespeicherter Szenariowiederherstellung. Revisionsabgleich mit acht Gruppen und Ablehnung von neun. Protokoll: Testprotokoll_AP11_dev41.txt.

Grenzen: kein neuer medizinischer Wirkstoff, keine Änderung der Modelle oder medizinischen Freigabesperren. Kein echter Browser-, Mobil- oder Raspberry-Pi-Test; Python-Gesamtregression nicht erneut ausgeführt. AP-11 bleibt offen. Der Funktionsblock ist auf Controller-Ebene umgesetzt, praktische Abnahme bleibt ausstehend.

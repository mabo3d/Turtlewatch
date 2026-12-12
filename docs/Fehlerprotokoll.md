# Fehler- und Risikoregister
| ID | Befund | Status | Nachweis/Abnahme |
|---|---|---|---|
| F001 | Wirkstoffauswahl im früheren Chat-Prototyp nicht bedienbar | Historisch gemeldet, nicht reproduziert | T02 |
| F002 | Tablettenteilbarkeit im früheren Chat-Prototyp nicht bedienbar | Historisch gemeldet, nicht reproduziert | T03 |
| R001 | Kein eigenständiger Anwendungscode in bereitgestellten Dateien | Offen | AP-02 |
| R002 | Fehlende validierte medizinische Modelle | Offen, Freigabesperre | T09, AP-10 |
| R003 | OCR-Fehlübernahme klinisch relevanter Daten | Risiko, kein beobachteter Fehler | T12 |
| R004 | Überschreiben realer Daten durch Simulation | Risiko, kein beobachteter Fehler | T01, T10 |

Neue Einträge: ID, Datum, Version, Modul, Reproduktionsschritte, Soll/Ist, Schweregrad, Status, Korrektur, Testnachweis.

## V0.3.0
- R001: Grundanwendung vorhanden; Risiko für fehlenden Anwendungscode auf Basisniveau geschlossen (API- und Starttest), fachliche Module weiterhin offen.
- R005: ARM/Raspberry-Pi nicht praktisch getestet; AP-02.09 offen.
- R006: Kein vollständiger Datenschutz für Gesundheitsdaten; keine echten Gesundheitsdaten verwenden, keine Netzwerkfreigabe. AP-16.
- R007: Browserinteraktion und responsive Darstellung nicht mit echtem Browser getestet; AP-04/17.
- R008: Abhängigkeiten direkt versioniert, transitive Abhängigkeiten noch nicht vollständig eingefroren; frische Installation und Lizenzprüfung offen.
F001/F002 und R002–R004 bleiben unverändert offen bzw. präventiv erfasst.

## AP-03 V0.3.1
- R009 (offen, kritisch): Kennzeichnung synthetic=true ist eine bewusste Testdatenerklärung, keine automatische Erkennung persönlicher Daten. Keine echten Daten eingeben; keine Authentifizierung oder Verschlüsselung. Freitext kann personenbezogene Daten enthalten.
- R010 (offen): Einheitenkatalog begrenzt; unbekannte Einheiten werden original gespeichert, nicht umgerechnet. Keine analytspezifische Umrechnung, Plausibilitäts- oder medizinische Grenzwertprüfung.
- R011 (offen): Prüfstatus ist eine synthetische Benutzereingabe, keine ärztliche Freigabe. Kein Benutzer-/Rollenmodell, keine manipulationssichere Auditierung.
- R012 (offen): GUI für Gesundheitsakte, Dublettenerkennung, Dokumentenarchiv, vollständige Löschung und Export fehlen. Append-only Historie braucht einen expliziten Löschprozess vor Realbetrieb.
- R013 (offen): Isolation ist logische Trennung innerhalb derselben SQLite-Datei; kein Schutz gegen direkten privilegierten Datenbankzugriff. Keine Übernahme von Simulationen in Akte.

## V0.4.0
- R007 weiterhin offen: Chromium startet, Navigation zu lokalem Testserver scheitert mit ERR_BLOCKED_BY_ADMINISTRATOR. Keine Umgehung; Browserabnahme auf Zielgerät erforderlich.
- R014 offen: Offset-Paginierung kann bei parallelen Änderungen Einträge verschieben; Aktualisieren lädt neu. Kein konsistenter paginierter Snapshot garantiert.
- R015 offen: GUI bietet ausschließlich feste künstliche Laborbeispiele; freie Erfassung und Korrekturmasken fehlen. API unverändert.

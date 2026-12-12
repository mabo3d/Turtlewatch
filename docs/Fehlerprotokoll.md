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

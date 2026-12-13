# AP-11 dev.21 – Quellen und Gültigkeitsgrenzen

Recherche am 13.12.2026. **Ausschließlich regelbasiertes Screening künstlicher Testpläne; keine medizinische Freigabe und keine individuellen Therapieempfehlungen.** Hersteller-Gebrauchsinformationen sind nicht mit einer vollständigen Fachinformation, systematischen Literaturrecherche oder unabhängigen medizinischen Prüfung gleichzusetzen.

## Quellenrevisionen

| Quellen-ID | Neue interne Revision | Dokumentstand | Quelle |
|---|---:|---|---|
| pil-henning50 | 2 | September 2026 | https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-50 |
| pil-henning100 | 2 | September 2026 | https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-100 |
| pil-thybon20 | 2 | September 2026 | https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning |

Die einschlägigen Abschnitte und die Revisionshinweise waren im Web-Suchindex verfügbar. Direkte Find-/Volltextaufrufe der untersuchten Ansichts-URLs scheiterten. Der Dokumentstand ist aus dem Revisionshinweis der indexierten Herstellerseite abgeleitet, nicht aus einem vollständig archivierten PDF. Ansichtsvarianten lieferten teils ältere Fassungen. Die Prüfung umfasst die nachstehenden Textstellen, keine vollständige Prüfung aller Änderungen der September-Fassung. Alte Quellenrevisionen und bisherige aktive Regeln bleiben unverändert und auf ihre bisherigen Quellen gepinnt. Eine unabhängige fachliche Prüfung der neuen Fakten steht aus. Quellenart: Hersteller-Gebrauchsinformation, Abschnitt 2. Die geprüften URLs sind keine Zusicherung dauerhafter Verfügbarkeit derselben Fassung.

## Neue Fakten und Screening-Regeln

| Fakten-ID (jeweils Revision 1) | Betroffene Präparate | Quellenabschnitt | Typ | Prüfregel |
|---|---|---|---|---|
| `<pid>-ion-exchanger` | henning50, henning100, thybon20 | Ionenaustauscherharze | PK | Herstellerzeitfenster 4–5 h für nachfolgende Colestyramin-, Colestipol-, Sevelamer- bzw. Calcium-/Natriumpolystyrolsulfonat-Ereignisse. Quantitativ wird nur die untere Grenze geprüft. Bei Thybon nennt die Quelle die Aufnahmehemmung durch Kalium-/Phosphatbinder als möglich. |
| `<pid>-sucralfate` | henning50, henning100, thybon20 | Aluminiumhaltige magensäurebindende Arzneimittel | PK | Nachfolgendes Sucralfat, untere Prüfgrenze 2 h. |
| `<pid>-ppi` | henning50, henning100 | Protonenpumpenhemmer | PK | Mögliche Aufnahmebeeinträchtigung; ärztliche Kontrolle. Kein zeitlicher Grenzwert aus dieser Quelle. |
| `<pid>-biotin` | henning50, henning100, thybon20 | Warnhinweise / Biotin | Laboranalytisch | Aktuelle/kürzliche Einnahme dem Arzt und Labor mitteilen. Keine pauschale Absetzzeit oder Messwertkorrektur. |
| `<pid>-coumarin` | henning50, henning100, thybon20 | Cumarinderivate | PD-Prüfhinweis | Mögliche Verstärkung der Gerinnungshemmung; ärztliche Kontrolle. Kein zeitlicher Grenzwert, keine Dosierungsänderung. |

14 neue Fakten, 3 neue Quellenrevisionen; 25 aktive Regeln einschließlich der 11 bisherigen. Datenbasis insgesamt 16 Quellenrevisionen, 48 aktuelle Fakten, 51 Faktenrevisionen. Alle neuen Fakten `source_extracted`, `clinical_release=false`, `model_release=false`. Die Prüfregeln sind explizit auf die genannten Präparate und unveränderlichen Quellenrevisionen beschränkt. Keine Übertragung der PPI-Regel auf LT3; dort bleibt der generische ungeklärte Kontext. Keine Übertragung auf alle Antikoagulanzien, alle Säurebinder oder andere Produkte. Die gerinnungshemmende Wirkungsänderung ist eine klinische/PD-Klassifizierung des Prüfhinweises, kein nachgewiesener isolierter molekularer Mechanismus.

## Technische Interpretation

- Untere Grenzen sind gerichtete Screening-Grenzen, keine individuell validierten Einnahmeintervalle. Verstrichene UTC-Zeit verwenden, auch über Mitternacht und Sommerzeit. Bei 0 <= Abstand < untere Grenze wird ein evidenzbezogener Befund erzeugt und die entsprechende Optimierungsvariante ausgeschlossen. Die 5-h-Obergrenze der Herstellerangabe wird gespeichert, aber nicht als maximale zulässige Zeit interpretiert. Ein vor dem Hormon liegendes Ereignis oder ein Abstand ab der Prüfgrenze belegt keine Sicherheit; der ungeklärte, mit derselben Quelle verknüpfte Kontext bleibt erhalten.
- Qualitative `context_only`-Regeln haben keine Zahlen und bleiben im gesamten erfassten künstlichen Plan als ungeklärte Befunde sichtbar. Das ist keine Annahme unbegrenzter biologischer Wirkungsdauer. Biotin ist eine laboranalytische Messstörung, keine physiologische Modulation. Der Hinweis bleibt an Medikament-/Kontextereignispaare gebunden; ein assay-, dosis- und probenspezifisches Labormodell ist nicht implementiert.
- Neue Regeln verwenden bestehende Paarbefundcodes, sodass die additive monotone Konfliktschranke des Mehrzielsolvers erhalten bleibt. Keine neue unbekannte Regel stillschweigend in die Schranke aufnehmen. Alle ausgegebenen Varianten werden weiterhin vollständig geprüft. Modellkopplung mit ungeklärten Einflüssen bleibt gesperrt.
- Keine numerischen Resorptionsfaktoren, Wirkungsstärken, Washout-Zeiten, Therapieänderungen oder Pausenfreigaben. Es fehlen insbesondere vollständige präparatspezifische Regeln für weitere Medikamente, Magnesium, Mahlzeiten, Kombinationen, Wechselwirkungsdauer, Kontraindikationen und besondere Patientengruppen. Keine umfassende Prüfung von Wechselwirkungen zwischen Kontextmedikamenten. Volltexte und wissenschaftliche unabhängige Validierung weiterhin offen.

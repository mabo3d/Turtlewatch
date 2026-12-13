# AP-11 dev.22 – zusätzliche klinische Interaktionshinweise

Recherche am 13.12.2026. Nur Screening künstlicher Testpläne. Keine klinische Freigabe, individuelle Therapieempfehlung oder quantitativ validierte Wirkungsaussage.

## Quellen und Grenzen

| Präparat | Quellen-ID / interne Revision | tatsächlich recherchierter Indexauszug |
|---|---|---|
| L-Thyroxin Henning 50 | pil-henning50 / 3 | https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-50?schrift=1.0 |
| L-Thyroxin Henning 100 | pil-henning100 / 3 | https://www.patienteninfo-service.de/a-z-liste/l/l-thyroxin-henningR-100?schrift=1.2 |
| Thybon 20 Henning | pil-thybon20 / 3 | https://www.patienteninfo-service.de/a-z-liste/t/thybon-20-henning?schrift=0.5 |

Die indexierten Abschnitte nennen für alle drei Präparate eine mögliche Verminderung der Schilddrüsenhormonwirkung bei den nachstehend aufgeführten Arzneimitteln. Der direkte Abruf der exakten Seitenvarianten und die Suche nach ihrem jeweiligen Revisionshinweis lieferten Zugriffsfehler. Ein separater Indexhinweis zur September-2026-Fassung von Henning 100 ist kein Beweis, dass genau alle drei ausgewerteten Ausschnitte diese Version darstellen. Daher wird der Dokumentstand der neuen internen Revisionen ausdrücklich als nicht separat bestätigt gespeichert. Alte Quellenrevisionen bleiben unverändert. Keine vollständige Fachinformationsprüfung, keine unabhängige medizinische Begutachtung.

## Fakten und Regeln

| Fakten-ID je Präparat (Revision 1) | explizit unterstützte Ereignisarten | Fundstelle |
|---|---|---|
| `<pid>-reduced-effect` | sertraline, chloroquine_proguanil | Abschnitt 2: Sertralin, Chloroquin/Proguanil |
| `<pid>-other-reduced-effect` | rifampicin, carbamazepine, phenytoin, barbiturates, st_johns_wort | Abschnitt 2: Rifampicin, Carbamazepin, Phenytoin, Barbiturate, Johanniskraut |

Die sieben Kontextarten sind keine vollständige Verwaltung der jeweiligen Arzneimittel (keine Dosen, konkreten Produkte oder Therapieverläufe). Zwei Regeln pro Präparat, sechs zusätzliche Fakten. Katalog AP11-research-5: 31 aktive Regeln, 54 aktuelle Fakten, 57 Faktenrevisionen und 19 Quellenrevisionen. Alle neuen Fakten `source_extracted`, `clinical_release=false`, `model_release=false`.

- `clinical_effect` kennzeichnet ausschließlich einen klinischen Wirkungs-/Interaktionshinweis ohne gesicherten Mechanismus aus dem vorliegenden Indexauszug. Weder eine isolierte pharmakodynamische Wirkung noch ein bestimmter kinetischer Parameter wird unterstellt. Vorhandene PK-, PD- und Laborinterferenzregeln bleiben unverändert.
- `context_only`, `severity=unknown`, Code `unresolved_context`: pro erfasstem Medikament-/Kontextereignispaar ein Befund. Zeitverschiebung hebt diesen Befund nicht auf. Das ist keine Annahme über eine unbegrenzte Wirkungsdauer. Keine numerischen Mindestabstände, Wirkungsfaktoren, Dosisänderungen oder Pausenempfehlungen.
- Die bestehende paarweise additive Solver-Schranke bleibt an dieselbe Semantik gebunden. Ausgegebene Varianten werden weiterhin vollständig geprüft. Ein künstlicher Exhaustivvergleich prüft die Rangfolge im begrenzten Kandidatenraum. Kein globaler Optimalitätsnachweis.
- Modellkopplung mit ungeklärten Einflüssen bleibt gesperrt. Auch eine fiktive Bestätigung darf ungelöste Konflikte nicht übergehen. Keine Ausweitung auf andere Präparate, andere Substanzen der jeweiligen Klassen oder nicht erfasste Kombinationen.
- Volltextabgleich, unabhängige medizinische Prüfung, wissenschaftliche Mechanismen, Dosierungs-/Zeitabhängigkeiten, weitere Wechselwirkungen, individuelle Kontraindikationen und AP-10-Validierungen bleiben offen.

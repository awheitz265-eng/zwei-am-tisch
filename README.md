# Zwei am Tisch · Katalog 4.2
Öffentliche Ausgabe vom 12. Dezember 2026. 1’000 Rezepte, 200 je Kategorie; ohne Foto-Beta. Diese Ausgabe enthält keine persönlichen Pläne, Favoriten oder Nutzerdaten.

## Start

Den vollständigen App-Ordner entpacken und index.html öffnen. Diese eigenständige Ausgabe enthält den Katalog und die manuelle Vorratssuche. Sie enthält weder Bildmodell noch Kamera- oder Fotoauswahl. Die Anwendung läuft im Browser. Für dauerhaftes Speichern ist ein gleichbleibender Ursprung im gleichen Browserprofil erforderlich.

Für eine lokale Prüfung auf einem eigenen Rechner mit Python 3 im entpackten App-Ordner ausführen.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Im Browser http://127.0.0.1:8765/ öffnen. Mit Strg+C beenden. Keine Nutzerdateien auf einen Testserver kopieren. Kein Konto, kein Abonnement und kein Backend nötig.

## Bedienung

- Die farbigen Tasten wählen eine Küche. Unter „Filter“ lassen sich Lebensmittel mit Komma kombinieren, ausschliessen sowie Mindest- und Höchstwerte pro Person setzen. Minuten schliessen Vorbereitung und die aufgeführten Wartezeiten ein. Vorgekochte Lebensmittel sind ausdrücklich als solche gewogen. Die Zubereitung aus Trockenware erfordert zusätzliche Zeit.
- Über „Portionen“ lassen sich die Anzeigenamen festlegen. Der Katalog hat je Gericht zwei abgewogene Portionsprofile. „Für zwei“ addiert die Zutaten, die Kalorien bleiben einzeln lesbar. Der Wochenplan plant für beide. Die getrennte Tagesfilterung betrifft nur vollständige Tage. Milde Küche bleibt aus der automatischen Planung herausgenommen. Der alte Link #fasten führt zur milden Küche, #darmgesundheit zur entsprechenden Kategorie. Es gibt keine Fasten- oder Abnehmautomatik.
- Über „Vorrat“ Zutaten direkt eintippen oder in der Schnellauswahl antippen. Durch ein zweites Antippen oder das × lässt sich eine Zutat wieder entfernen. Freie Eingaben mit Komma trennen. Öl ist als bearbeitbarer Grundvorrat voreingetragen, Wasser gilt als vorhanden. Die App vergleicht passende Kataloggerichte, bevorzugt viele Treffer und wenig Fehlendes. Wenn eine passende weitere frische Zutat verfügbar ist, kommt sie als abgewogene Beilage dazu. Der Energie- und Zeitaufwand wird neu berechnet. Sonst wird ein passender Katalogvorschlag mit dem persönlichen Vorratsabgleich gespeichert. „Andere Idee“ schaltet weiter. Eigene Vorschläge erscheinen in „Meine“ mit ihrem Rezeptstand. Es gibt kein generatives Fernmodell.
- Das Herz spart erneutes Suchen. Der Kochmodus zeigt einen Schritt mit Mengen und pausierbarem Richtzeit-Timer, damit die Hände beim Kochen seltener zum Bildschirm müssen. Der Timer läuft in der offenen Schrittansicht und ist kein Betriebssystemalarm. Gemerkte Häkchen entlasten beim Einkauf. Sie gelten für dieselbe Zutat und Menge im gewählten Tages- oder Wochenzeitraum. Sortieren verkürzt die Suche nach schnellen Gerichten. Optional gemerkte Ausschlüsse ersparen die wiederholte Eingabe.
- Favoriten, Pläne, eigene Vorschläge, Häkchen, Ausschlüsse und Einstellungen bleiben im Browserprofil für diesen Ursprung. Private Fenster, entfernte Website-Daten und Speicherbeschränkungen können die Dauerhaftigkeit beschränken. Keine geräteübergreifende Synchronisation. 

- Die Schätzwerte dienen der Einordnung. Tagesbedarf und Essmuster sind individuell. Bei Allergien Packung und Kreuzkontakt prüfen. Kein Foto und kein Filter belegen Allergensicherheit, Frische oder Eignung einer Speise. Rohwaren getrennt verarbeiten und Garzustand kontrollieren.

## Herkunft und Quellen

Der Build verwendet die Schweizer Nährwertdatenbank V7.1 vom 1. Juli 2026 des Bundesamts für Lebensmittelsicherheit und Veterinärwesen BLV. Die App nennt die Quelle und die BLV-ID je Zutat. Pro Portion werden die Gramm jeder Zutat mit ihrem Tabellenwert pro 100 g multipliziert und durch 100 geteilt. Erst die Summe wird auf ganze kcal bzw. 0,1 g gerundet. Bei beiden Tofusorten mit weniger als 0,5 g Ballaststoffen pro 100 g ist die Summe vorsichtig ohne diese Spuren ausgewiesen. Bohnen verwenden den generischen BLV-Durchschnitt. Schwankungen nach Hersteller und Garverlusten bleiben möglich. Die Einteilung bei unter 250 und ab 600 kcal dient als redaktionelle Orientierung für einzelne Portionen, ohne Tagesziel.

- [BLV Ernährungsempfehlungen für Erwachsene](https://www.blv.admin.ch/de/ernaehrung-erwachsene)
- [BLV Nährwertdatenbank](https://www.blv.admin.ch/de/schweizer-naehrwertdatenbank) und [Download](https://naehrwertdaten.ch/de/downloads/)
- [NIDDK Ernährung und Gewichtsmanagement](https://www.niddk.nih.gov/health-information/weight-management/adult-overweight-obesity/eating-physical-activity)
- [BLV Küchenhygiene](https://www.blv.admin.ch/de/hygiene-im-umgang-mit-lebensmitteln) und [BfR Infektionsschutz im Haushalt](https://www.bfr.bund.de/fragen-und-antworten/thema/lebensmittelinfektionen-im-privathaushalt-quellen-erkennen-risiken-vermeiden/)
- [BfR2GO 1/2025, Hinweis zu frischen grünen Bohnen](https://www.bfr.bund.de/assets/01_Ver%C3%B6ffentlichungen/BfR2GO_deutsch/bfr-2-go-ausgabe-1-2025.pdf#page=17)

Die Zeichnungen sind eigenständige symbolische SVG-Illustrationen. Sie zeigen keine verbindlichen Zutaten. Die Rezepte sind eigene Kochideen und Kücheninspirationen. Sie wurden technisch und stichprobenweise redaktionell geprüft, ohne Probekochen und ohne klinische Validierung.


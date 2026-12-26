# Stand

Version 1.0.0 vom 26.12.2026. Alle geforderten Module sind fertig und getestet. Was fehlt oder vereinfacht ist, steht unter [Bekannte Grenzen](#bekannte-grenzen).

## Umfang

| Bereich | Inhalt |
| --- | --- |
| Themen | 46 in zehn Bereichen, jedes in zwei Ebenen, mit Versuchen, Formeln, typischen Fehlern, Quiz und Quellen |
| Simulationen | 41, dazu 180 vorbereitete Versuche |
| Periodensystem | 118 Elemente mit eigener Seite, Filter, Färbung, Temperaturregler |
| Moleküle | 51 in 3D, mit Struktur- und Skelettformel |
| Reaktionen | 6, einzeln schrittweise vor und zurück |
| Rechner | 11, jeder mit sieben Schritten |
| Lernen | 8 Lernpfade, 201 Fragen (85 zum Rechnen), 98 Formeln, 17 Herleitungen, 88 Fachbegriffe |

## Geforderte Punkte

| Punkt | Stand |
| --- | --- |
| Anwendung startet lokal | Erfüllt, direkt und mit Docker geprüft |
| Übersicht vorhanden | Erfüllt, Startseite und Lernseite |
| Gestaltung erkennbar mit Physics verwandt | Erfüllt, siehe [Design-Referenz](design-reference.md) |
| Periodensystem bedienbar | Erfüllt |
| Elementdaten richtig | Erfüllt, aus PubChem und NIST abgerufen, Prüfungen in den Tests |
| Atommodelle | Erfüllt: Schalen, Orbitale, Kästchenschema, Isotope |
| Moleküle in 3D | Erfüllt: drehen, zoomen, verschieben, Atome und Bindungen auswählen |
| Reaktionen bewegt | Erfüllt, die Atombilanz wird getestet |
| Berechnungen richtig | Erfüllt, mit bekannten Ergebnissen getestet |
| Formeln sauber dargestellt | Erfüllt, mit KaTeX |
| Lernfunktionen | Erfüllt: Quiz, Tests, Lernpfade, Fortschritt |
| Handy bis Desktop | Erfüllt, in vier Größen geprüft |
| Wichtige Tests laufen | Erfüllt, siehe unten |
| Dokumentation vollständig | Erfüllt |
| Dateien nur im Projektordner | Erfüllt, siehe [Speicherkonzept](speicherkonzept.md) |
| Nichts Unzulässiges auf C: | Das Projekt schreibt dort nichts hin. Browser, Docker Desktop und Claude Code führen eigene Dateien im Benutzerordner. |
| Physics-Projekt unverändert | Erfüllt, vorher und nachher verglichen |

## Geprüft

| Prüfung | Ergebnis |
| --- | --- |
| Typprüfung | ohne Fehler |
| Tests für Chemie, Rechner, Inhalte, Suche, Speicherung | 145 von 145 bestanden |
| Browsertests in Chrome 159 | 77 von 77 bestanden, darunter jedes Thema mit allen Versuchen |
| Edge 159 | 13 Seiten ohne Fehler geöffnet, keine Anfragen nach außen |
| Versuche | bei allen 180 die beschriebene Beobachtung mit den angezeigten Messwerten verglichen |
| Quellenadressen | 65, davon 51 erreichbar, 14 lassen automatische Anfragen nicht zu, keine fehlerhaft |
| Tabellenwerte | mit öffentlichen Quellen abgeglichen, siehe [Datenquellen](datenquellen.md) |
| Docker | gebaut und gestartet, der Lernstand übersteht einen Neustart |
| Speicherort | keine Verweise auf C:, keine Verknüpfung nach außen |
| Physics-Projekt | 3136 Dateien mit gleicher Prüfsumme, 10 600 Dateien in `node_modules` mit gleicher Größe und Änderungszeit |

## Bekannte Grenzen

- **Keine freie Moleküleingabe.** Es gibt die 51 vorbereiteten Moleküle.
- **Keine Konten und kein Abgleich zwischen Geräten.** Die Schnittstelle dafür ist vorbereitet, mehr nicht.
- **Bewegungen in Reaktionen** sind zwischen den Schritten gezeichnet, nicht berechnet.
- **Größere Moleküle** haben berechnete Formen, siehe [Datenquellen](datenquellen.md#genauigkeit-der-modelle).
- **Texte und Aufgaben** hat ein KI-Programm geschrieben. Eine Chemielehrkraft hat sie noch nicht durchgesehen.
- **Nicht getestet:** Firefox, Safari, echte Handys, Vorleseprogramme, das Startskript unter Linux und macOS. Die Browsertests rechnen 3D ohne Grafikkarte, sie sagen nichts über die Geschwindigkeit.
- **14 Quellenadressen** (vor allem das IUPAC Gold Book) lassen sich nur von Hand prüfen.

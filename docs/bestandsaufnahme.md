# Bestandsaufnahme

Ausgangslage am 26.12.2026, bevor die erste Zeile geschrieben wurde.

## Arbeitsumgebung

Der Projektordner war leer. Diese Programme waren vorhanden und reichten aus:

| Programm | Version | Zweck |
| --- | --- | --- |
| Windows | 11 Pro | |
| Node.js | 26.13.0 | Bauen, Testen, Server |
| Git | vorhanden | Versionsverwaltung |
| Chrome und Edge | 159 | Browsertests |
| Docker | 29.9.3 | Container |

## Das Vorbild

Der [Physics Explorer](https://github.com/githubTh3o2211/physicsExplorer) wurde nur gelesen. Vor Beginn entstand eine Liste aller seiner Dateien mit Größe und Änderungszeit, außerhalb von `node_modules` auch mit SHA-256-Prüfsumme. Am Ende wurde sie neu erstellt und verglichen, das Ergebnis steht im [Stand](status.md).

| Frage | Befund |
| --- | --- |
| Oberfläche | React 19 mit TypeScript, gebaut mit Vite |
| 3D | Three.js mit React Three Fiber und Drei |
| Formeln | KaTeX |
| Inhalte | YAML-Dateien, beim Bauen geprüft |
| Server | kleines Node-Programm ohne fremde Pakete |
| Lernstand | JSON-Datei im Projektordner |
| Tests | Vitest und Playwright mit dem installierten Chrome |
| Gestaltung | eine zentrale CSS-Datei, Schriften liegen im Projekt |

## Entscheidungen daraus

- **Gleiche Technik.** Sie erfüllt alle Anforderungen und macht beide Projekte gleich wartbar.
- **Eigenständige Kopie.** Gemeinsame Bausteine wurden übernommen und angepasst. Es gibt keine Abhängigkeit und keine Verknüpfung zum Physics-Projekt.
- **Neu gebaut** wurden alle chemischen Berechnungen, Daten, Texte und Simulationen, dazu Periodensystem, Molekülseite, Reaktionen, Rechner und Lernseite.
- **Keine weiteren Installationen.** 3Dmol.js und RDKit.js wurden erwogen und verworfen, die Gründe stehen in der [Architektur](architektur.md).

Was von der Gestaltung übernommen wurde, steht in der [Design-Referenz](design-reference.md).

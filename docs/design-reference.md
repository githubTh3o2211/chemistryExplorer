# Design-Referenz

Vorbild für Gestaltung und Aufbau ist der [Physics Explorer](https://github.com/githubTh3o2211/physicsExplorer). Er wurde nur gelesen und nicht verändert. Diese Seite hält fest, was untersucht wurde, was übernommen ist und wo der Chemistry Explorer bewusst abweicht.

## Untersuchte Merkmale

| Merkmal | Physics Explorer |
| --- | --- |
| Farben | Dunkles Petrol (`#0c2028`, Bühnen `#07161c`, Flächen `#13303a`), Text fast weiß, Natriumgelb `#f5b94a` für alles Bedienbare |
| Schrift | Archivo Variable für Bedienung und Überschriften (breit gesetzt, 118 %), STIX Two Text zum Lesen |
| Bereiche | Jeder Bereich hat einen Farbton, die Bereiche bilden zusammen ein Spektrum aus Linien |
| Kopf | Feste Leiste mit Marke, Hauptmenü und Suche, auf schmalen Bildschirmen ein Menüknopf |
| Startseite | Raumfüllende 3D-Szene, die auf den Zeiger reagiert, darüber Titel, Suche und ein Einstieg |
| Themenseite | Kopf mit Lernstufe, Bühne, Versuche, dann der Text mit mitlaufendem Inhaltsverzeichnis |
| Bühne | Bild links, Regler und Messwerte rechts, darunter immer der Hinweis auf das vereinfachte Modell |
| Bedienung | Start, Pause, Zurücksetzen, Vollbild, Vorher-Nachher-Vergleich, Blickwinkel bei 3D |
| Karten | Kaum Kästen. Listen mit Linien, Weißraum und einem Farbstrich |
| Bewegung | Kurz und selten, gezeichnet wird vor allem in den Simulationen |

## Übernommen

- **Farbwerte, Schriften, Abstände und Größenstufen** mit denselben Werten und Namen. Sie stehen in `src/styles/app.css`.
- **Bausteine:** Knöpfe, Kopf- und Fußleiste, Suche, Themenlisten, Formelansicht mit eingebautem Rechner, Quiz, Bühne und Messwerttabelle.
- **Seiten:** Start, Themen, Bereich, Thema, Landkarte, Formeln und Labor haben denselben Aufbau.
- **Technik dahinter:** Inhalte als YAML, geprüft beim Bauen, Simulationen als einzelne Dateien, Lernstand über den lokalen Server, keine Anfragen nach außen.
- **Haltung:** Erst ausprobieren, dann erklären. Unter jeder Simulation steht, was am Modell nicht stimmt.

## Nur im Chemistry Explorer

| Komponente | Datei | Zweck |
| --- | --- | --- |
| Periodensystem und Elementseite | `src/modules/periodic-table/` | Filter, Färbung nach Eigenschaften, Temperaturregler |
| Molekülseite mit Strukturformel | `src/modules/molecules/` | 3D-Modell und flache Formel nebeneinander |
| Reaktionen | `src/modules/reactions/` | Schrittweise Abläufe, Bilanz der Atome |
| Rechner mit Lösungsweg | `src/modules/calculations/` | sieben feste Schritte je Rechnung |
| Lernseite | `src/pages/Lernen.tsx` | Lernpfade und gemischte Tests |
| Eisgitter | `src/components/Eis.tsx` | Startbild, der Zeiger erwärmt das Gitter |
| Molekülmodell | `src/simulations/MolekuelModell.tsx` | Kugel-Stab, raumfüllend, Stäbchen |

Atome in Modellen haben die üblichen CPK-Farben (Sauerstoff rot, Stickstoff blau, Kohlenstoff grau). Sie sind für den dunklen Hintergrund leicht aufgehellt. Die Elementfamilien im Periodensystem nutzen zehn Farbtöne gleicher Helligkeit, damit keine Familie wichtiger wirkt als andere.

## Abweichungen und Gründe

| Abweichung | Grund |
| --- | --- |
| **Helle Darstellung** zusätzlich zur dunklen | War gefordert. Die Bühnen bleiben auch hell dunkel, weil leuchtende Farben und 3D-Körper darauf besser zu erkennen sind. Gelb als Schriftfarbe wird im Hellen dunkler, sonst wäre es nicht lesbar. |
| **Zwei Ebenen statt drei** (einfach, wissenschaftlich) | War gefordert. Die Herleitungen stehen bei der wissenschaftlichen Ebene. |
| **Keine Kennzeichnung „gesichert“ oder „offen“** | Der Physics Explorer behandelt offene Forschungsfragen. Hier geht es um gesicherten Schulstoff, die Kennzeichnung wäre überall gleich. |
| **Menüknopf schon unter 1240 Pixeln** | Das Hauptmenü hat acht statt fünf Einträge und passt sonst nicht in die Leiste. |
| **Themen in kürzeren Abschnitten** | Die geforderten Fragen (Was, Warum, Vorstellung, Alltag, Fehler) sind eigene Überschriften. |
| **Schrittleiste auf der Bühne** | Reaktionen brauchen „Schritt vor“ und „Schritt zurück“. Knöpfe und Stil sind dieselben. |
| **Tempo wählbar** | War gefordert, im Physics Explorer gibt es das nur bei einzelnen Simulationen. |
| **Quellcode in `src/` statt `frontend/src/`** | Folgt der vorgegebenen Projektstruktur. |

## Kontrast und Bedienbarkeit

- Alle Bedienelemente sind mit der Tastatur erreichbar und haben einen sichtbaren Fokus. Im Periodensystem wandern die Pfeiltasten von Element zu Element.
- Farbe ist nie der einzige Hinweis: Familien stehen im Text, Antworten beginnen mit „Richtig“ oder „Nicht ganz“, Ladungen tragen Vorzeichen.
- Simulationen haben eine Beschreibung für Vorleseprogramme. Die Messwerte stehen als Tabelle im Text.

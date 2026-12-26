# Architektur

```text
content/*.yaml ──► Prüfung mit zod beim Bauen ──► dist/ ──► backend/server.mjs ──► Browser
src/data/*     ──► Tests prüfen Stöchiometrie                     │
                                                                  └── data/fortschritt.json
```

Die Anwendung läuft vollständig im Browser. Ein kleiner Node-Server liefert die fertigen Dateien aus und speichert den Lernstand. Eine Datenbank gibt es nicht. Der Aufbau folgt dem [Physics Explorer](https://github.com/githubTh3o2211/physicsExplorer).

## Ordner

| Ordner | Inhalt |
| --- | --- |
| `content/` | Ein Unterordner je Bereich, eine YAML-Datei je Thema, dazu Bereiche, Lernpfade und Glossar |
| `src/chemistry/` | Chemische Funktionen ohne Oberfläche: Formeln lesen und ausgleichen, pH, Elektrochemie, Energie, Geometrie |
| `src/data/` | Elemente, Moleküle, Reaktionen |
| `src/modules/` | Die vier großen Werkzeuge: Periodensystem, Moleküle, Reaktionen, Rechner |
| `src/simulations/` | Bühne, 2D- und 3D-Grundlagen. In `sim/` liegt je Simulation eine Datei |
| `src/content/` | Schema und Laden der Inhalte |
| `src/services/` | Suche und Speicherschnittstelle |
| `src/app/` | Navigation, Fehlergrenze, Lernstand |
| `src/pages/`, `components/`, `learning/` | Seiten, Bausteine, Quiz |
| `backend/` | Server und Speicherschnittstelle, ohne fremde Pakete |
| `content-plugin.ts` | Vite-Erweiterung, die Inhalte prüft und bereitstellt |

## Technik

React 19, TypeScript 7, Vite 8, Three.js mit React Three Fiber und Drei, Canvas 2D, KaTeX, d3-force für die Landkarte, zod und yaml für die Inhalte. Tests mit Vitest und Playwright. Genaue Versionen stehen in `package-lock.json`.

## Entscheidungen

**Eigenes Molekülmodell statt 3Dmol.js.** 3Dmol.js ist auf große Biomoleküle ausgelegt und bringt eine zweite 3D-Bibliothek mit eigener Bedienung mit. Für 51 kleine Moleküle reicht Three.js, das ohnehin gebraucht wird. So sehen alle Bühnen gleich aus und werden gleich bedient.

**Kein RDKit.js.** Es rechnet im Browser mit einem mehrere Megabyte großen WebAssembly-Modul. Gebraucht würden davon nur Strukturformeln, funktionelle Gruppen und molare Massen. Die Koordinaten liegen fertig im Projekt, den Rest übernehmen kurze, getestete Funktionen in `src/chemistry/`. Freie Eingabe beliebiger Moleküle ist damit nicht möglich.

**Reaktionen Atom für Atom.** Jedes Atom hat eine feste Nummer und bekommt in jedem Schritt einen Platz. Damit ist die Erhaltung der Atome keine Behauptung, sondern wird getestet. Die Bewegung zwischen den Schritten ist gezeichnet und nicht berechnet. Das steht unter der Bühne.

**Rechnen an einer Stelle.** Simulationen, Rechner und Tests benutzen dieselben Funktionen aus `src/chemistry/`. Der pH-Wert kommt aus der vollständigen Ladungsbilanz, nicht aus Näherungsformeln. Deshalb stimmt er auch bei starker Verdünnung und bei mehrprotonigen Säuren.

**YAML und Prüfung beim Bauen.** Lange deutsche Texte mit LaTeX lassen sich in YAML ohne Maskierung schreiben. Fehlt ein Feld oder zeigt ein Verweis ins Leere, bricht der Bau mit Datei und Grund ab. Der Browser lädt zuerst nur Kurzangaben, den vollen Text erst beim Öffnen.

**Lernstand als Datei, erweiterbar.** Der Browserspeicher läge im Browserprofil auf C:. Deshalb speichert der Server nach `data/fortschritt.json`. Die Oberfläche kennt nur die Schnittstelle `Speicher` in `src/services/speicher.ts` mit `lade` und `sichere`. Für Konten oder einen Abgleich genügt eine zweite Umsetzung davon. `version`, `profil` und der Zeitpunkt der letzten Änderung werden schon mitgespeichert, vorhanden sind Konten und Abgleich aber nicht.

**Nur lokal erreichbar.** Der Server lauscht auf 127.0.0.1. Die Speicherschnittstelle prüft den Rechnernamen und verlangt einen eigenen Kopfeintrag, damit fremde Webseiten sie nicht ansprechen können.

**Keine Laufzeitanfragen nach außen.** Schriften, Daten und Programme liegen im Projekt. Die Browsertests schlagen fehl, sobald eine Seite eine fremde Adresse aufruft.

## Simulationen

Eine Simulation beschreibt Regler, Messwerte, Modellannahmen und Ansicht (`src/simulations/types.ts`). Die Bühne `SimStage` baut daraus Bedienung, Start, Pause, Tempo, Schritte, Zurücksetzen, Messwerte und den Vorher-Nachher-Vergleich. Vereinfachungen stehen im Feld `modell` und sind immer sichtbar.

## Leistung

Seiten, 3D-Bibliothek, Themen und Simulationen werden erst bei Bedarf geladen. Die größte Datei ist die 3D-Bibliothek mit 945 kB (249 kB komprimiert). Atomkerne und Gitter werden mit Instanzen gezeichnet. „Einfachere Grafik“ im Seitenfuß senkt Auflösung und Detailstufen.

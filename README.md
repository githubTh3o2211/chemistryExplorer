# Chemistry Explorer

**Ein Labor für alles, woraus die Welt besteht.** Schmilz Eis, spalte Wasser, bau Atome und dreh Moleküle. 46 Themen aus zehn Bereichen, vom Atom bis zum Akku, mit 41 Simulationen zum Selbstverstellen. Die Erklärungen sind auf Deutsch, richten sich an Jugendliche und setzen kein Vorwissen voraus.

![Periodensystem mit 118 Elementen, eingefärbt nach Elementfamilien](docs/bilder/periodensystem.png)

| Moleküle in 3D | Reaktionen Schritt für Schritt |
| --- | --- |
| ![Koffein als Kugel-Stab-Modell, daneben Regler und Messwerte](docs/bilder/molekuel.png) | ![Eisen, Sauerstoff und Wasser werden zu Rost](docs/bilder/reaktion.png) |

Der Chemistry Explorer ist die Schwester des [Physics Explorer](https://github.com/githubTh3o2211/physicsExplorer) und teilt dessen Gestaltung und Aufbau.

## Voraussetzungen

- [Node.js](https://nodejs.org/) ab Version 22
- ein aktueller Browser mit WebGL (Chrome, Edge oder Firefox)

## Installation

```sh
git clone https://github.com/githubTh3o2211/chemistryExplorer.git
cd chemistryExplorer
npm ci
npm run build
```

Statt mit Git geht es auch über „Code“ und „Download ZIP“. Die beiden npm-Befehle sind nur beim ersten Mal nötig und wenn sich Dateien geändert haben.

## Starten

- **Windows:** Doppelklick auf `Chemistry Explorer starten.cmd`. Zum Beenden das schwarze Fenster schließen.
- **Linux und macOS:** `sh chemistry-explorer-starten.sh`. Beenden mit Strg+C.

Der Browser öffnet sich von selbst. Falls nicht: <http://127.0.0.1:4273>. Alles läuft auf deinem Rechner, ohne Anmeldung und ohne Internet.

## Was es kann

- **Periodensystem** mit allen 118 Elementen: Filter nach Familie und Aggregatzustand, Färbung nach Familie, Zustand oder fünf Messgrößen, ein Temperaturregler und zu jedem Element eine eigene Seite mit Atommodell.
- **Moleküle:** 51 Moleküle in 3D, mit Bindungswinkeln, Polarität, funktionellen Gruppen, Struktur- und Skelettformel.
- **Reaktionen:** sechs Reaktionen zum Abspielen, Anhalten und schrittweisen Vor- und Zurückgehen. Jedes Atom bleibt vom ersten bis zum letzten Bild dasselbe.
- **Rechner:** elf Rechner, die den ganzen Weg zeigen, von den gegebenen Werten über Formel und Einsetzen bis zur Erklärung.
- **Themen** mit gleichem Aufbau: Was passiert hier, Simulation, Versuche, Warum, Vorstellung, Alltag, Wissenschaft, Formeln, typische Fehler, Quiz und Quellen. Zwei Ebenen: einfach und wissenschaftlich erklärt.
- **Lernen:** acht Lernpfade, 201 Fragen (85 davon zum Rechnen) in drei Schwierigkeiten, gemischte Tests, die falsch Beantwortetes öfter zeigen.
- **Labor** mit allen Simulationen, **Formelsammlung** mit 98 Formeln zum Ausrechnen, **Landkarte** der Zusammenhänge, Glossar und Suche in Alltagssprache (Strg+K).
- **Helle und dunkle Darstellung**, nutzbar vom Handy bis zum großen Bildschirm.

Unter jeder Simulation steht, was am Modell vereinfacht ist. Ruckelt eine 3D-Ansicht, hilft im Seitenfuß die einfachere Grafik.

**Sicherheit:** Die Anwendung ersetzt keinen Laborunterricht. Gefährliche Reaktionen zeigt sie nur als Modell, ohne Versuchsanleitungen. Führe keine Versuche ohne eine fachkundige Person durch.

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm start` | fertige Anwendung starten (Port 4273) |
| `npm run dev` | Entwicklungsmodus mit sofortiger Aktualisierung (Port 5273) |
| `npm run build` | Typen prüfen und `dist` neu erzeugen |
| `npm test` | Tests für Chemie, Rechner, Inhalte, Suche und Speicherung |
| `npm run test:e2e` | Bedienung im installierten Chrome testen (vorher `npm run build`) |
| `npm run check:quellen` | Quellenadressen prüfen (braucht Internet) |
| `npm run check:speicherort` | prüfen, ob das Projekt außerhalb von C: liegt und nichts dorthin verweist |
| `npm run daten:holen` | Element- und Moleküldaten neu aus den Quellen holen (braucht Internet) |

Wer unter Windows verhindern will, dass npm einen kleinen Zwischenspeicher auf C: anlegt, führt vorher einmal je Fenster `. .\scripts\env.ps1` in PowerShell aus.

## Docker

```sh
docker compose -f docker/compose.yaml up --build
```

Danach ist die Anwendung unter <http://127.0.0.1:4273> erreichbar. Der Lernstand liegt im Ordner `data/`. Beenden mit Strg+C, entfernen mit `docker compose -f docker/compose.yaml down`.

## Verzeichnisstruktur

```text
content/            Texte, Formeln, Versuche und Fragen als YAML, ein Ordner je Bereich
src/
  app/              Navigation, Fehlergrenze, Lernstand
  chemistry/        chemische Berechnungen ohne Oberfläche, einzeln getestet
  data/             Elemente, Moleküle, Reaktionen
  modules/          Periodensystem, Moleküle, Reaktionen, Rechner
  simulations/      Bühne und Zeichenhilfen, in sim/ eine Datei je Simulation
  pages/  components/  learning/  services/  content/  styles/  utils/
backend/            kleiner Server ohne fremde Pakete
scripts/            Start, Datenabruf und Prüfungen
tests/unit/         Vitest
tests/e2e/          Playwright
docker/             Dockerfile und Compose-Datei
docs/               Dokumentation
```

## Erweitern

Ein neues Thema ist eine YAML-Datei in `content/`, eine neue Simulation eine Datei in `src/simulations/sim/`. Beide werden von selbst gefunden und beim Bauen geprüft. Die Anleitung steht in [docs/neue-inhalte.md](docs/neue-inhalte.md).

## Dokumentation

- [Architektur](docs/architektur.md): Aufbau und Entscheidungen
- [Design-Referenz](docs/design-reference.md): was vom Physics Explorer übernommen wurde und was nicht
- [Datenquellen](docs/datenquellen.md): Herkunft und Genauigkeit der Werte
- [Neue Inhalte](docs/neue-inhalte.md): Themen, Simulationen, Moleküle und Rechner ergänzen
- [Speicherkonzept](docs/speicherkonzept.md): wo Dateien liegen
- [Bestandsaufnahme](docs/bestandsaufnahme.md): Ausgangslage vor dem Bau
- [Stand](docs/status.md): was fertig ist, was getestet wurde und was fehlt

## Lizenz

- **Code:** [MIT](LICENSE)
- **Texte:** [CC BY 4.0](LICENSE-CONTENT). Das sind alle Inhalte im Ordner `content/` und die Dokumentation.

Daten, Bibliotheken und Schriften behalten ihre eigenen Bedingungen, siehe [Datenquellen](docs/datenquellen.md).

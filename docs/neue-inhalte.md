# Neue Inhalte anlegen

Neue Themen und Simulationen brauchen keine Anmeldung in einer Liste. Dateien im richtigen Ordner werden gefunden. Nach jeder Änderung: `npm test`.

## Ein Thema

1. Datei `content/<bereich>/<id>.yaml` anlegen. Der Dateiname ist die ID, erlaubt sind Kleinbuchstaben, Ziffern und Bindestriche. Am schnellsten geht es, `content/atome/atombau.yaml` zu kopieren.
2. Das Thema in mindestens einen Lernpfad in `content/lernpfade.yaml` eintragen.
3. Prüfen, für einen Ordner allein: `THEMA=<bereich> npx vitest run tests/unit/inhalte.test.ts`. Unter PowerShell: `$env:THEMA='<bereich>'; npm test`.

Das vollständige Schema steht in `src/content/schema.ts`. Die wichtigsten Felder:

| Feld | Inhalt |
| --- | --- |
| `titel`, `bereich`, `grad`, `teaser` | Überschrift, Bereich aus `content/bereiche.yaml`, Schwierigkeit 1 bis 3, ein Satz für Listen |
| `stichworte`, `fragen`, `personen` | Futter für die Suche. `fragen` sind Alltagsfragen, so wie jemand sie eintippt |
| `simulationen` | eine oder mehrere, die erste ist beim Öffnen zu sehen |
| `was`, `warum`, `vorstellung`, `alltag` | einfache Ebene |
| `wissenschaft`, `formeln`, `herleitung` | wissenschaftliche Ebene, `herleitung` ist freiwillig |
| `fehler` | Irrtum und Richtigstellung, mindestens zwei |
| `gefahr` | sachlicher Sicherheitshinweis, wenn Stoffe oder Vorgänge gefährlich sind |
| `versuche` | Reglerstellungen mit Auftrag und Beobachtung, mindestens zwei |
| `quiz` | drei bis sechs Fragen, mindestens zwei Quellen in `quellen` |
| `verbindungen` | verwandte Themen mit Begründung, daraus entsteht die Landkarte |

**Schreibweise in Texten:** `**fett**`, `$LaTeX$`, `[Text](thema:id)` für Verweise, Listen mit `- `. Dezimalkomma in LaTeX als `0{,}1`. In `{ … }` gehören Texte in einfache Anführungszeichen, sonst trennt YAML am Komma.

**Rechner einer Formel:** `rechner.ausdruck` benutzt die `key` der Variablen. Erlaubt sind Grundrechenarten, Potenzen, übliche Funktionen wie `sqrt`, `exp`, `lg` sowie `pi` und die Konstanten aus `src/chemistry/constants.ts` (`R`, `NA`, `Far`, `kB`, `h`, `c`, `e`). Hat das Ergebnis keine Einheit, bleibt `einheit` leer (`''`).

**Regeln für den Inhalt:** Keine Zahl ohne Quelle. Vereinfachungen benennen. Keine Anleitungen für Versuche mit gefährlichen Stoffen, keine Mengen und keine Bezugsquellen.

## Eine Simulation

Datei `src/simulations/sim/<id>.tsx` mit `export default` vom Typ `SimDefinition` (`src/simulations/types.ts`):

```tsx
const sim: SimDefinition = {
  modell: 'Was ist vereinfacht? Steht immer sichtbar unter der Bühne.',
  params: [{ typ: 'regler', key: 'T', label: 'Temperatur', min: 250, max: 400, start: 298, einheit: 'K' }],
  werte: (p) => [{ label: 'Druck', wert: `${fmt(druck(p.T))} bar` }],
  Ansicht: ({ p, laeuft, melde }) => <Canvas2D laeuft={laeuft} beschreibung="…" zeichne={(ctx, w, h, dt) => { /* … */ }} />,
};
export default sim;
```

- `params`: `regler`, `auswahl` oder `schalter`. `wenn` blendet einen Regler nur bei Bedarf ein.
- `werte`: Messwerte, die sich direkt aus den Reglern ergeben. Laufende Werte meldet die Ansicht mit `melde`.
- `schritte`: macht daraus eine Abfolge mit „Schritt vor“ und „Schritt zurück“.
- `statisch: true`: ohne Start und Pause.
- 2D zeichnet `Canvas2D`, 3D stellt `Stage3D` bereit, mit Drehen, Zoomen, Verschieben und festen Blickwinkeln.

Gerechnet wird in `src/chemistry/`, nicht in der Ansicht. Dort gehört zu jeder Funktion ein Test mit einem bekannten Wert. Jede Simulation muss von mindestens einem Thema benutzt werden, das prüft `npm test`.

## Ein Molekül

1. PubChem-Nummer (CID) in `scripts/molekuel-liste.mjs` eintragen. Gibt es gemessene Abstände und Winkel, zusätzlich unter `GEMESSEN`.
2. `npm run daten:holen` schreibt `src/data/strukturen.json` neu.
3. Name, Gruppe, Form, Polarität und Text in `src/data/molekuele.ts` ergänzen.

Die Tests prüfen Summenformel, Bindigkeit und Bindungslängen von allen Molekülen.

## Eine Reaktion

In `src/data/reaktionen.ts` hat jedes Atom eine Nummer. Jeder Schritt ordnet alle Nummern Teilchen zu. Die Tests verlangen, dass kein Atom fehlt oder doppelt vorkommt und dass das Bild zur Gleichung passt.

## Ein Rechner

In `src/modules/calculations/loesungswege.ts` einen Eintrag in `RECHNER` ergänzen. `loese` gibt die sieben Teile zurück und wirft bei falschen Eingaben einen `Error` mit einem Satz, der sagt, was zu ändern ist. Dazu gehört ein von Hand nachgerechneter Fall in `tests/unit/rechner.test.ts`.

## Ein neuer Bereich

Eintrag in `content/bereiche.yaml`, Ordner gleichen Namens unter `content/`. Der Farbton ergibt sich aus der Reihenfolge.

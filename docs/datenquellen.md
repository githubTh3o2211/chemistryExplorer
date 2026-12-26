# Datenquellen

Die Anwendung fragt beim Benutzen nichts im Internet ab. Alle Daten liegen im Projekt. Diese Seite sagt, woher sie kommen, wie sie geprüft wurden und wo sie ungenau sind.

## Automatisch abgerufen

`scripts/hole-daten.mjs` holt diese Daten und schreibt sie nach `src/data/`. Es bricht ab, wenn etwas nicht zusammenpasst, etwa die Zahl der Elektronen.

| Daten | Quelle |
| --- | --- |
| Elektronenkonfiguration, Elektronegativität, Ionisierungsenergie, Elektronenaffinität, Oxidationszahlen, Schmelz- und Siedepunkt, Dichte, Aggregatzustand | [PubChem Periodic Table](https://pubchem.ncbi.nlm.nih.gov/periodic-table/) |
| Atommassen, Isotope und ihre Häufigkeit | [NIST Atomic Weights and Isotopic Compositions](https://www.nist.gov/pml/atomic-weights-and-isotopic-compositions-relative-atomic-masses) |
| Kovalenzradien | [Cordero u. a. 2008](https://doi.org/10.1039/B801115J), übernommen aus der Tabelle im Projekt [ASE](https://gitlab.com/ase/ase) |
| Bindungen, flache und räumliche Koordinaten der meisten Moleküle | [PubChem Compound](https://pubchem.ncbi.nlm.nih.gov/) |

Abweichungen von PubChem:

- Lawrencium hat die Konfiguration [Rn] 5f¹⁴ 7s² 7p¹ nach NIST.
- Polonium zählt hier zu den Metallen.
- Ab Ordnungszahl 104 stehen keine Oxidationszahlen und kein Aggregatzustand da, weil sie nur vorhergesagt sind.
- Für Elemente, deren Masse je nach Herkunft schwankt, gelten die gerundeten Werte der IUPAC.

## Von Hand eingetragen und abgeglichen

Diese Werte sind übliche Tabellenwerte. Sie wurden am 26.12.2026 mit den genannten Quellen verglichen. Kleine Unterschiede zwischen Tabellen sind normal, weil Messungen und Bezugswerte verschieden sind.

| Daten | Verglichen mit | Ergebnis |
| --- | --- | --- |
| Bindungslängen und Winkel von 18 kleinen Molekülen | [NIST CCCBDB](https://cccbdb.nist.gov/) | Alle stimmen überein. SO₂ und BF₃ wurden dabei angeglichen. |
| Dipolmomente | NIST CCCBDB | Stimmen auf 0,03 D. H₂S und Propen wurden angeglichen. Für Toluol und Styrol gab es keinen Vergleich. |
| Zweiatomige Moleküle: Länge, Schwingung | [NIST WebBook](https://webbook.nist.gov/chemistry/) | Die Schwingungen stimmen auf 1 cm⁻¹. |
| Zweiatomige Moleküle: Bindungsenergie | berechnet aus [OpenStax, Anhang G](https://openstax.org/books/chemistry-2e/pages/g-standard-thermodynamic-properties-for-selected-substances) | Stimmen auf 1 kJ/mol. |
| Siedepunkte (56 Werte) | PubChem, für Alkine NIST WebBook, für zwei Hydride Wikipedia | Stimmen auf etwa 1 °C. Bei 1-Butin liegt der WebBook-Wert knapp 2 °C höher, mit einer Unsicherheit von 7 °C. |
| Reaktions- und Lösungsenthalpien, Entropien | berechnet aus OpenStax, Anhang G, für festes Calciumchlorid Wikipedia | Stimmen auf 1 kJ/mol, bis auf die beiden Fälle unten. |
| Standardpotenziale | [OpenStax, Anhang L](https://openstax.org/books/chemistry-2e/pages/l-standard-electrode-half-cell-potentials) | Gleich, nur Kupfer hat dort +0,337 V statt +0,342 V. |
| pKs-Werte | [OpenStax, Anhang H](https://openstax.org/books/chemistry-2e/pages/h-ionization-constants-of-weak-acids) und I, Citronensäure Wikipedia | Stimmen auf 0,05. |
| Löslichkeiten | [Wikipedia, Solubility table](https://en.wikipedia.org/wiki/Solubility_table) | Salze stimmen auf 0,2 g je 100 g Wasser. Kupfersulfat ist aus dem Tabellenwert umgerechnet und auf 300 g/L gerundet. |
| Kantenlängen der Kristallgitter | [Wikipedia, Lattice constant](https://en.wikipedia.org/wiki/Lattice_constant) | Stimmen auf 0,5 %. |
| Naturkonstanten | [CODATA 2022, NIST](https://physics.nist.gov/cuu/Constants/) | |

Zwei Werte weichen von OpenStax ab, weil dort andere Bildungsenthalpien stehen:

- **Kalk brennen:** hier 179 kJ/mol, nach OpenStax 192. Für Calcit steht dort −1220 kJ/mol, verbreitet ist −1207.
- **N₂O₄ zerfällt:** hier 57,2 kJ/mol, nach OpenStax 55,3.

Nicht einzeln abgeglichen sind Ionenradien, Umschlagsbereiche der Indikatoren und die Dichten in der Simulation zur Stoffmenge.

## Texte

Die Erklärungen sind neu geschrieben. Jedes Thema nennt am Ende seine Quellen, vor allem [OpenStax Chemistry 2e](https://openstax.org/details/books/chemistry-2e), das [IUPAC Gold Book](https://goldbook.iupac.org/) und NIST. Geschrieben hat sie ein KI-Programm (Claude). Eine Chemielehrkraft hat sie noch nicht durchgesehen.

`npm run check:quellen` prüft, ob die Adressen erreichbar sind. Das Gold Book lehnt automatische Anfragen ab, diese Verweise lassen sich nur von Hand prüfen.

## Genauigkeit der Modelle

- **Räumliche Formen:** 18 kleine Moleküle sind nach Messwerten gebaut. Die übrigen Formen hat PubChem mit dem Kraftfeld MMFF94 berechnet. Bindungslängen weichen dort um einige Pikometer ab, bei Ethan zum Beispiel 151 statt gemessen etwa 153 pm.
- **Teilladungen** sind aus der Elektronegativität geschätzt. Sie zeigen Richtung und Vorzeichen, keine Messwerte.
- **Konzentration statt Aktivität:** pH-Wert, Puffer und Zellspannung rechnen ohne Wechselwirkung der Ionen. Bei konzentrierten Lösungen weicht die Wirklichkeit ab.
- **Freie Enthalpie** rechnet mit ΔH und ΔS bei 25 °C, auch bei anderen Temperaturen.
- **Gase** folgen der idealen Gasgleichung.
- **Reaktionsabläufe:** Die Schritte sind fachlich begründet, die Bewegung dazwischen ist gezeichnet.
- **Farben** von Lösungen und Indikatoren sind angenähert.

Was an einer Simulation vereinfacht ist, steht immer unter der Bühne.

## Bedingungen der Quellen

| Bestandteil | Bedingungen |
| --- | --- |
| PubChem und NIST | Daten von US-Behörden, frei nutzbar, Nennung erwünscht |
| Kovalenzradien | Zahlenwerte aus der genannten Veröffentlichung |
| React, Three.js, React Three Fiber, Drei, KaTeX, React Router, zod | MIT |
| d3-force, yaml | ISC |
| Archivo, STIX Two Text | SIL Open Font License 1.1 |

Die vollständigen Lizenztexte liegen nach `npm ci` in `node_modules`.

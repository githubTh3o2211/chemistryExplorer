import { schwerpunkt } from '../chemistry/molekuel';
import { molekuelById } from './molekuele';

type V3 = [number, number, number];
/** Ein Teilchen in einem Schritt: welche Atome (Nummern über die ganze Reaktion fest), welche Gestalt, wo es steht */
export interface Fragment { form: string; atome: number[]; pos: V3; dreh?: number; name?: string }
export interface RSchritt { titel: string; text: string; teile: Fragment[]; /** Höhe im Energieprofil, schematisch 0 bis 1 */ E: number; extra?: string }
export interface Reaktion {
  id: string; titel: string; gleichung: string; anmerkung?: string; atome: string[]; schritte: RSchritt[];
  /** Reaktionsenthalpie in kJ, bezogen auf die Gleichung, 25 °C */ dH: number; energie: string; art: string;
  einfach: string; wissenschaft: string; alltag: string; gefahr?: string; edukte: [string, string][]; produkte: [string, string][]; themen: string[];
  buehne?: 'elektroden' | 'licht'; /** Atome, deren Weg farblich verfolgt wird */ spur?: { atome: number[]; farbe: string; text: string }; weite?: number;
}
/** Gestalt eines Teilchens: Lagen in Å in der Reihenfolge der Atome und Bindungen */
export interface Form { p: V3[]; b: [number, number, number][]; q?: string }
const aus = (id: string, folge?: number[]): Form => { const m = molekuelById.get(id)!, s = schwerpunkt(m.raum), f = folge ?? m.el.map((_, i) => i); return { p: f.map((i) => m.raum[i].map((v, k) => v - s[k]) as V3), b: m.bindungen.map(([a, b, o]) => [f.indexOf(a), f.indexOf(b), o]) }; };
const g = Math.PI / 180, stern = (n: number, r: number, start = 90): V3[] => Array.from({ length: n }, (_, i) => [r * Math.cos((start + (i * 360) / n) * g), r * Math.sin((start + (i * 360) / n) * g), 0]);
/** Hydroxid und Oxidhydroxid als einzelne Formeleinheiten, in Wirklichkeit sind es ausgedehnte Feststoffe */
const FeOH = (n: number): Form => { const o = stern(n, 1.95, n === 2 ? 0 : 90), h = stern(n, 2.75, n === 2 ? 12 : 100); return { p: [[0, 0, 0], ...o, ...h], b: [...o.map((_, i) => [0, 1 + i, 1] as [number, number, number]), ...o.map((_, i) => [1 + i, 1 + n + i, 1] as [number, number, number])] }; };
export const FORMEN_R: Record<string, Form> = {
  H: { p: [[0, 0, 0]], b: [] }, 'H+': { p: [[0, 0, 0]], b: [], q: 'H⁺' }, O: { p: [[0, 0, 0]], b: [] }, C: { p: [[0, 0, 0]], b: [] }, Fe: { p: [[0, 0, 0]], b: [] }, 'Fe2+': { p: [[0, 0, 0]], b: [], q: 'Fe²⁺' }, 'Na+': { p: [[0, 0, 0]], b: [], q: 'Na⁺' }, 'Cl-': { p: [[0, 0, 0]], b: [], q: 'Cl⁻' },
  H2: aus('h2'), O2: aus('o2'), H2O: aus('h2o'), CO2: aus('co2', [2, 0, 1]), CH4: aus('ch4'), CO: aus('co', [1, 0]),
  'OH-': { p: [[-0.4, 0, 0], [0.57, 0, 0]], b: [[0, 1, 1]], q: 'OH⁻' }, OH: { p: [[-0.4, 0, 0], [0.57, 0, 0]], b: [[0, 1, 1]] },
  'H3O+': { p: [[0, 0.1, 0], ...stern(3, 0.95, 30).map(([x, y]) => [x, y - 0.1, 0.25] as V3)], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], q: 'H₃O⁺' },
  /** Übergang: Das Proton liegt zwischen zwei Sauerstoffatomen. Reihenfolge O, H, H, H(wandernd), O, H */
  Zundel: { p: [[-1.2, 0, 0], [-1.6, 0.8, 0.3], [-1.6, -0.8, 0.3], [0, 0, 0], [1.2, 0, 0], [1.6, 0.85, 0]], b: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [3, 4, 1], [4, 5, 1]] },
  'Fe(OH)2': FeOH(2), 'Fe(OH)3': FeOH(3), FeOOH: { p: [[0, 0, 0], [-1.7, 0, 0], [1.9, 0, 0], [2.5, 0.75, 0]], b: [[0, 1, 2], [0, 2, 1], [2, 3, 1]] },
  Glucose: aus('glucose'),
};
const f = (form: string, atome: number[], x: number, y: number, z = 0, dreh = 0, name?: string): Fragment => ({ form, atome, pos: [x, y, z], dreh, name });
const reihe = (n: number, fn: (i: number) => Fragment) => Array.from({ length: n }, (_, i) => fn(i));
const kreisum = (i: number, n: number, r: number, h = 1): [number, number] => [r * Math.cos((i / n) * 2 * Math.PI), r * h * Math.sin((i / n) * 2 * Math.PI)];

/* ---------- Fotosynthese: 6 CO₂ + 12 H₂O → C₆H₁₂O₆ + 6 O₂ + 6 H₂O. Nummern: C 0–5, O aus CO₂ 6–17, O aus Wasser 18–29, H 30–53 ---------- */
const glu = molekuelById.get('glucose')!, gluAtome = (() => { const z = { C: 0, O: 6, H: 30 } as Record<string, number>; return glu.el.map((e) => z[e]++); })();
const foto = { co2: (i: number) => [i, 6 + i, 12 + i], w: (i: number) => [18 + i, 30 + 2 * i, 31 + 2 * i] };
const raster = (i: number, n: number, dx: number, dy: number): [number, number] => [((i % n) - (n - 1) / 2) * dx, -Math.floor(i / n) * dy];

export const reaktionen: Reaktion[] = [
  {
    id: 'wasser', titel: 'Wasser entsteht', gleichung: '2 H2 + O2 -> 2 H2O', atome: ['H', 'H', 'H', 'H', 'O', 'O'], dH: -571.7, energie: 'Stark exotherm. Beim Entstehen der vier O-H-Bindungen je zwei Wassermoleküle wird mehr Energie frei, als das Trennen der Ausgangsstoffe kostet.', art: 'Synthese und Redoxreaktion',
    edukte: [['H2', 'Wasserstoff, farbloses Gas'], ['O2', 'Sauerstoff, farbloses Gas']], produkte: [['H2O', 'Wasser']],
    schritte: [
      { titel: 'Ausgangsstoffe', text: 'Zwei Wasserstoffmoleküle und ein Sauerstoffmolekül. Bei Raumtemperatur passiert nichts.', E: 0.62, teile: [f('H2', [0, 1], -3.6, 1.3), f('H2', [2, 3], -3.6, -1.3), f('O2', [4, 5], 3, 0)] },
      { titel: 'Energie zuführen', text: 'Ein Funke macht die Teilchen schnell. Nur heftige Stöße können Bindungen lockern.', E: 0.8, extra: 'schnell', teile: [f('H2', [0, 1], -1.5, 1.2, 0, 0.6), f('H2', [2, 3], -1.5, -1.2, 0, -0.6), f('O2', [4, 5], 1.2, 0, 0, 1.2)] },
      { titel: 'Alte Bindungen brechen', text: 'Vereinfacht: Alle Bindungen sind getrennt. In Wirklichkeit reagieren einzelne Bruchstücke nacheinander.', E: 1, extra: 'schnell', teile: [f('H', [0], -2, 1.7), f('H', [1], -1.7, -0.3), f('H', [2], 2, -1.7), f('H', [3], 1.7, 0.4), f('O', [4], -0.5, 1), f('O', [5], 0.5, -1)] },
      { titel: 'Neue Bindungen entstehen', text: 'Jedes Sauerstoffatom verbindet sich mit zwei Wasserstoffatomen. Dabei wird viel Energie frei.', E: 0.35, extra: 'warm', teile: [f('H2O', [4, 0, 1], -1.3, 0.5), f('H2O', [5, 2, 3], 1.3, -0.4)] },
      { titel: 'Produkte', text: 'Zwei Wassermoleküle. Vier H-Atome und zwei O-Atome, genau wie am Anfang.', E: 0.12, teile: [f('H2O', [4, 0, 1], -2.2, 0), f('H2O', [5, 2, 3], 2.2, 0)] },
    ],
    einfach: 'Wasserstoff und Sauerstoff tauschen ihre Partner. Vorher hält jedes Atom einen gleichen Partner fest. Danach hält jedes Sauerstoffatom zwei Wasserstoffatome. Die neuen Bindungen sind stabiler, die übrige Energie wird als Wärme und Licht frei. Damit es losgeht, braucht es einen Funken.',
    wissenschaft: 'Die Reaktion ist eine Radikalkettenreaktion. Ein Startschritt erzeugt Radikale wie H· und OH·. Schritte wie $\\mathrm{H\\cdot + O_2 \\rightarrow OH\\cdot + O\\cdot}$ machen aus einem Radikal zwei, die Kette verzweigt sich. Wasserstoff wird von 0 zu +1 oxidiert, Sauerstoff von 0 zu −2 reduziert. Für flüssiges Wasser gilt $\\Delta_\\mathrm{r}H^\\circ = -571{,}7\\ \\mathrm{kJ/mol}$, bezogen auf die Gleichung.',
    alltag: 'In Brennstoffzellen läuft dieselbe Gesamtreaktion kontrolliert ab und liefert Strom statt einer Flamme. Einziges Produkt ist Wasser.', gefahr: 'Gemische aus Wasserstoff und Luft (Knallgas) explodieren schon durch einen kleinen Funken.', themen: ['aktivierungsenergie', 'energie-waerme', 'elektrolyse'],
  },
  {
    id: 'methan', titel: 'Methan verbrennt', gleichung: 'CH4 + 2 O2 -> CO2 + 2 H2O', atome: ['C', 'H', 'H', 'H', 'H', 'O', 'O', 'O', 'O'], dH: -890.8, energie: 'Stark exotherm. Diese Wärme heizt mit Erdgas Wohnungen. Der Wert gilt, wenn das Wasser flüssig wird.', art: 'Verbrennung, Redoxreaktion',
    edukte: [['CH4', 'Methan, Hauptbestandteil von Erdgas'], ['O2', 'Sauerstoff aus der Luft']], produkte: [['CO2', 'Kohlenstoffdioxid'], ['H2O', 'Wasser, als Dampf']],
    schritte: [
      { titel: 'Ausgangsstoffe', text: 'Ein Methanmolekül und zwei Sauerstoffmoleküle.', E: 0.62, teile: [f('CH4', [0, 1, 2, 3, 4], -3, 0), f('O2', [5, 6], 2.6, 1.4), f('O2', [7, 8], 2.6, -1.4)] },
      { titel: 'Zünden', text: 'Die Flamme liefert die Energie für die ersten Bindungsbrüche. Danach hält sich die Reaktion selbst in Gang.', E: 0.8, extra: 'schnell', teile: [f('CH4', [0, 1, 2, 3, 4], -0.8, 0, 0, 0.5), f('O2', [5, 6], 1.9, 1.2, 0, 0.8), f('O2', [7, 8], 1.9, -1.2, 0, -0.8)] },
      { titel: 'Bindungen brechen', text: 'Vereinfacht: Alle C-H- und O=O-Bindungen sind gelöst. Echte Flammen haben viele Zwischenstufen.', E: 1, extra: 'schnell', teile: [f('C', [0], 0, 0), f('H', [1], -2.4, 1.2), f('H', [2], -2.4, -1.2), f('H', [3], 2.4, 1.2), f('H', [4], 2.4, -1.2), f('O', [5], -0.9, 0.9), f('O', [6], 0.9, -0.9), f('O', [7], -1.9, 0), f('O', [8], 1.9, 0)] },
      { titel: 'Neue Bindungen entstehen', text: 'Kohlenstoff bindet zwei O-Atome, die übrigen zwei O-Atome holen sich je zwei H-Atome.', E: 0.35, extra: 'warm', teile: [f('CO2', [0, 5, 6], 0, 1.1), f('H2O', [7, 1, 2], -1.8, -0.9), f('H2O', [8, 3, 4], 1.8, -0.9)] },
      { titel: 'Produkte', text: 'Ein CO₂ und zwei H₂O. Das Methan ist nicht verschwunden, seine Atome stecken in neuen Stoffen.', E: 0.1, teile: [f('CO2', [0, 5, 6], 0, 1.8), f('H2O', [7, 1, 2], -2.5, -1.1), f('H2O', [8, 3, 4], 2.5, -1.1)] },
    ],
    einfach: 'Beim Verbrennen verschwindet nichts. Der Kohlenstoff aus dem Gas verlässt die Flamme als unsichtbares Kohlenstoffdioxid, der Wasserstoff als Wasserdampf. Beide enthalten jetzt Sauerstoff aus der Luft. Die Abgase wiegen deshalb zusammen mehr als das Gas, das du verbrannt hast.',
    wissenschaft: 'Kohlenstoff wird von −4 zu +4 oxidiert, Sauerstoff von 0 zu −2 reduziert. Acht Elektronen wechseln je Formelumsatz den Partner. Die Flamme enthält Radikale wie CH₃·, CHO· und OH·, Kohlenstoffmonoxid ist ein Zwischenprodukt. Fehlt Sauerstoff, bleibt die Oxidation stehen: $\\mathrm{2\\,CH_4 + 3\\,O_2 \\rightarrow 2\\,CO + 4\\,H_2O}$.',
    alltag: 'Gasherd, Gasheizung, Biogasanlage. Eine blaue Flamme zeigt eine vollständige Verbrennung, eine gelbe enthält glühende Rußteilchen.', gefahr: 'Methan bildet mit Luft explosionsfähige Gemische. Bei schlechter Luftzufuhr entsteht giftiges Kohlenstoffmonoxid, das man nicht riecht.', themen: ['energie-waerme', 'reaktionsgleichungen', 'redoxreaktionen'],
  },
  {
    id: 'rost', titel: 'Eisen rostet', gleichung: '4 Fe + 3 O2 + 2 H2O -> 4 FeO(OH)', anmerkung: 'Auf der Bühne sind sechs Wassermoleküle zu sehen. Vier davon werden am Ende wieder frei und fallen in der gekürzten Gleichung weg.', dH: -1664, energie: 'Exotherm, aber so langsam, dass man die Wärme nicht spürt. Der Wert ist aus Bildungsenthalpien berechnet (Goethit).', art: 'Korrosion, Redoxreaktion', weite: 1.75,
    atome: ['Fe', 'Fe', 'Fe', 'Fe', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', ...Array<string>(12).fill('H')],
    edukte: [['Fe', 'Eisen'], ['O2', 'Sauerstoff aus der Luft'], ['H2O', 'Wasser']], produkte: [['FeO(OH)', 'Eisenoxidhydroxid, ein Hauptbestandteil von Rost']],
    schritte: [
      { titel: 'Eisen, Luft und Wasser', text: 'Ohne Wasser oder ohne Sauerstoff rostet Eisen bei Raumtemperatur nicht.', E: 0.8, teile: [...reihe(4, (i) => f('Fe', [i], -3.3 + i * 2.2, -3.2)), ...reihe(3, (i) => f('O2', [4 + 2 * i, 5 + 2 * i], -4 + i * 4, 3.6)), ...reihe(6, (i) => f('H2O', [10 + i, 16 + 2 * i, 17 + 2 * i], -5.5 + i * 2.2, 0.6))] },
      { titel: 'Eisen gibt Elektronen ab', text: '4 Fe werden zu 4 Fe²⁺. Die acht Elektronen gehen an zwei O₂. Mit vier Wassermolekülen entstehen acht OH⁻.', E: 0.62, teile: [...reihe(4, (i) => f('Fe2+', [i], -4.2 + i * 2.8, -3)), f('O2', [8, 9], 0, 4.3), f('H2O', [14, 24, 25], -3.6, 4), f('H2O', [15, 26, 27], 3.6, 4), ...reihe(8, (i) => f('OH-', [i < 4 ? 4 + i : 6 + i, 16 + i], -5.6 + i * 1.6, i % 2 ? 1.4 : -0.2))] },
      { titel: 'Eisen(II)-hydroxid', text: 'Je ein Fe²⁺ und zwei OH⁻ finden sich zu Fe(OH)₂ zusammen.', E: 0.5, teile: [...reihe(4, (i) => f('Fe(OH)2', [i, i < 2 ? 4 + 2 * i : 6 + 2 * i, i < 2 ? 5 + 2 * i : 7 + 2 * i, 16 + 2 * i, 17 + 2 * i], i % 2 ? 3.4 : -3.4, i < 2 ? 0.8 : -2.4)), f('O2', [8, 9], 0, 4.3), f('H2O', [14, 24, 25], -3.6, 4), f('H2O', [15, 26, 27], 3.6, 4)] },
      { titel: 'Weiter oxidieren', text: 'Das letzte O₂ holt je ein weiteres Elektron. Aus Fe²⁺ wird Fe³⁺, es entstehen vier Fe(OH)₃.', E: 0.3, teile: reihe(4, (i) => f('Fe(OH)3', [i, i < 2 ? 4 + 2 * i : 6 + 2 * i, i < 2 ? 5 + 2 * i : 7 + 2 * i, [8, 9, 14, 15][i], 16 + 2 * i, 17 + 2 * i, 24 + i], i % 2 ? 3.6 : -3.6, i < 2 ? 2.5 : -2.9)) },
      { titel: 'Rost', text: 'Jedes Fe(OH)₃ gibt ein Wassermolekül ab. Übrig bleibt braunes FeO(OH).', E: 0.12, teile: [...reihe(4, (i) => f('FeOOH', [i, i < 2 ? 4 + 2 * i : 6 + 2 * i, i < 2 ? 5 + 2 * i : 7 + 2 * i, 17 + 2 * i], i % 2 ? 2.7 : -3.2, i < 2 ? -0.8 : -3)), ...reihe(4, (i) => f('H2O', [[8, 9, 14, 15][i], 16 + 2 * i, 24 + i], -4.5 + 3 * i, 2.8))] },
    ],
    einfach: 'Eisen gibt Elektronen an Sauerstoff ab. Wasser hilft dabei: In ihm können sich die geladenen Teilchen bewegen und zusammenfinden. Am Ende steckt das Eisen in einem braunen, bröckeligen Stoff. Weil Rost porös ist, kommt immer neues Wasser an das Metall, und es rostet weiter.',
    wissenschaft: 'Rosten ist elektrochemisch. An einer Stelle löst sich Eisen: $\\mathrm{Fe \\rightarrow Fe^{2+} + 2\\,e^-}$. An einer anderen wird Sauerstoff reduziert: $\\mathrm{O_2 + 2\\,H_2O + 4\\,e^- \\rightarrow 4\\,OH^-}$. Rost ist kein einheitlicher Stoff, sondern ein Gemisch aus Oxidhydroxiden wie FeO(OH), Fe₂O₃ mit gebundenem Wasser und Fe₃O₄. Salz beschleunigt den Vorgang, weil es die Leitfähigkeit erhöht. Die Hydroxide sind hier als einzelne Einheiten gezeichnet, in Wirklichkeit sind es ausgedehnte Feststoffe.',
    alltag: 'Fahrräder, Autos, Brücken. Schutz bieten Lack, Öl und Zink.', themen: ['korrosion', 'redoxreaktionen'],
  },
  {
    id: 'neutralisation', titel: 'Säure trifft Base', gleichung: 'HCl + NaOH -> NaCl + H2O', anmerkung: 'In Wasser liegen alle Stoffe als Ionen vor. Das eigentliche Geschehen ist: H₃O⁺ + OH⁻ → 2 H₂O. Ein Wassermolekül trägt das Proton der Säure und ist deshalb zusätzlich zu sehen.', atome: ['O', 'H', 'H', 'H', 'O', 'H', 'Na', 'Cl'], dH: -55.8, energie: 'Exotherm. Bei starken Säuren und Basen ist der Wert fast immer gleich, weil immer dieselbe Reaktion abläuft.', art: 'Protonenübertragung (keine Redoxreaktion)',
    edukte: [['HCl', 'Salzsäure, in Wasser als H₃O⁺ und Cl⁻'], ['NaOH', 'Natronlauge, in Wasser als Na⁺ und OH⁻']], produkte: [['NaCl', 'Kochsalz, gelöst als Na⁺ und Cl⁻'], ['H2O', 'Wasser']],
    schritte: [
      { titel: 'Zwei Lösungen', text: 'Links Salzsäure mit H₃O⁺ und Cl⁻, rechts Natronlauge mit Na⁺ und OH⁻.', E: 0.7, teile: [f('H3O+', [0, 1, 2, 3], -3.2, 0.8), f('Cl-', [7], -3.4, -1.9), f('OH-', [4, 5], 3.1, 0.8), f('Na+', [6], 3.4, -1.9)] },
      { titel: 'Zusammengießen', text: 'Entgegengesetzte Ladungen ziehen sich an. H₃O⁺ und OH⁻ finden sich sehr schnell.', E: 0.7, teile: [f('H3O+', [0, 1, 2, 3], -1.7, 0.8), f('Cl-', [7], -2.8, -1.9), f('OH-', [4, 5], 1.7, 0.8), f('Na+', [6], 2.8, -1.9)] },
      { titel: 'Das Proton wandert', text: 'Ein H⁺ wechselt vom H₃O⁺ zum OH⁻. Hier liegt es genau dazwischen.', E: 0.74, teile: [f('Zundel', [0, 1, 2, 3, 4, 5], 0, 0.8, 0, 0, 'Übergang'), f('Cl-', [7], -2.6, -1.9), f('Na+', [6], 2.6, -1.9)] },
      { titel: 'Zwei Wassermoleküle', text: 'Aus beiden Ionen ist Wasser geworden. Na⁺ und Cl⁻ haben nur zugesehen und bleiben gelöst.', E: 0.25, extra: 'warm', teile: [f('H2O', [0, 1, 2], -2, 1), f('H2O', [4, 3, 5], 2, 1), f('Cl-', [7], -1.6, -1.9), f('Na+', [6], 1.6, -1.9)] },
    ],
    einfach: 'Eine Säure hat zu viele Protonen (H⁺), eine Base nimmt gern welche auf. Treffen sie sich, wandert das Proton hinüber, und beide werden zu Wasser. Übrig bleiben Teilchen, die zusammen ein Salz ergeben. Mit Salzsäure und Natronlauge ist das gewöhnliches Kochsalz.',
    wissenschaft: 'Die Nettoreaktion ist $\\mathrm{H_3O^+ + OH^- \\rightarrow 2\\,H_2O}$ mit $K = 1/K_\\mathrm{W} \\approx 10^{14}$. Sie ist eine der schnellsten Reaktionen in Lösung und wird nur dadurch begrenzt, wie schnell sich die Ionen finden. Die Oxidationszahlen ändern sich nicht, es ist also keine Redoxreaktion. Neutral ist die Mischung nur, wenn gleiche Stoffmengen starker Säure und starker Base zusammenkommen.',
    alltag: 'Mittel gegen Sodbrennen neutralisieren Magensäure. Landwirte kalken saure Böden, Klärwerke stellen Abwasser neutral.', gefahr: 'Säuren und Laugen ätzen. Beim Mischen konzentrierter Lösungen wird so viel Wärme frei, dass es spritzen kann.', themen: ['neutralisation', 'saeuren-und-basen', 'ph-wert'],
  },
  {
    id: 'fotosynthese', titel: 'Fotosynthese', gleichung: '6 CO2 + 6 H2O -> C6H12O6 + 6 O2', anmerkung: 'Auf der Bühne sind zwölf Wassermoleküle zu sehen, denn der gesamte frei werdende Sauerstoff stammt aus dem Wasser. Sechs neue Wassermoleküle entstehen am Ende und kürzen sich in der Gleichung heraus.', dH: 2803, energie: 'Stark endotherm. Die Energie kommt vom Sonnenlicht und steckt danach im Zucker. Beim Atmen holst du sie wieder heraus.', art: 'Redoxreaktion, von Licht angetrieben', weite: 2.55, buehne: 'licht',
    atome: [...Array<string>(6).fill('C'), ...Array<string>(24).fill('O'), ...Array<string>(24).fill('H')], spur: { atome: Array.from({ length: 12 }, (_, i) => 18 + i), farbe: '#ffb04a', text: 'Orange: Sauerstoffatome aus dem Wasser' },
    edukte: [['CO2', 'Kohlenstoffdioxid aus der Luft'], ['H2O', 'Wasser aus dem Boden']], produkte: [['C6H12O6', 'Glucose (Traubenzucker)'], ['O2', 'Sauerstoff']],
    schritte: [
      { titel: 'Ausgangsstoffe', text: 'Sechs CO₂ aus der Luft und zwölf H₂O aus den Wurzeln.', E: 0.15, teile: [...reihe(6, (i) => { const [x, y] = raster(i, 2, 3.4, 2); return f('CO2', foto.co2(i), x - 4.6, y + 2.2); }), ...reihe(12, (i) => { const [x, y] = raster(i, 4, 2.1, 2.2); return f('H2O', foto.w(i), x + 4.2, y + 2.2); })] },
      { titel: 'Licht spaltet Wasser', text: 'Im Blattgrün liefert Licht die Energie. Aus zwölf H₂O werden sechs O₂. 24 H⁺ und 24 Elektronen bleiben für später.', E: 0.55, extra: 'licht', teile: [...reihe(6, (i) => { const [x, y] = raster(i, 2, 3.4, 2); return f('CO2', foto.co2(i), x - 5.2, y + 2.2); }), ...reihe(6, (i) => { const [x, y] = raster(i, 3, 2, 1.4); return f('O2', [18 + 2 * i, 19 + 2 * i], x + 5.2, y + 4.1); }), ...reihe(24, (i) => { const [x, y] = raster(i, 6, 1.25, 1.2); return f('H+', [30 + i], x + 3.6, y - 0.2); })] },
      { titel: 'CO₂ wird eingebaut', text: 'In vielen Schritten (Calvin-Zyklus) übernimmt der Kohlenstoff die Elektronen und Protonen. Hier ist nur die Bilanz gezeigt.', E: 0.95, teile: [...reihe(6, (i) => { const [x, y] = kreisum(i, 6, 1.7); return f('C', [i], x, y); }), ...reihe(12, (i) => { const [x, y] = kreisum(i, 12, 3.3); return f('O', [6 + i], x, y); }), ...reihe(24, (i) => { const [x, y] = kreisum(i, 24, 4.7, 0.95); return f('H', [30 + i], x, y); }), ...reihe(6, (i) => { const [x, y] = raster(i, 1, 2, 1.7); return f('O2', [18 + 2 * i, 19 + 2 * i], x + 7.6, y + 4.2); })] },
      { titel: 'Zucker entsteht', text: 'Sechs C, sechs O und zwölf H bilden Glucose. Die übrigen sechs O verbinden sich mit zwölf H zu neuem Wasser.', E: 0.82, teile: [f('Glucose', gluAtome, -1.6, 0.4, 0, 0), ...reihe(6, (i) => { const [x, y] = raster(i, 6, 2.1, 2); return f('H2O', [12 + i, 42 + 2 * i, 43 + 2 * i], x - 1.6, y - 4.2); }), ...reihe(6, (i) => { const [x, y] = raster(i, 1, 2, 1.7); return f('O2', [18 + 2 * i, 19 + 2 * i], x + 6.4, y + 4.2); })] },
      { titel: 'Produkte', text: 'Die Pflanze behält den Zucker, der Sauerstoff entweicht in die Luft.', E: 0.82, teile: [f('Glucose', gluAtome, -3.6, 0.3), ...reihe(6, (i) => { const [x, y] = raster(i, 3, 2.2, 1.8); return f('H2O', [12 + i, 42 + 2 * i, 43 + 2 * i], x + 3.8, y - 2.4); }), ...reihe(6, (i) => { const [x, y] = raster(i, 3, 2.4, 1.6); return f('O2', [18 + 2 * i, 19 + 2 * i], x + 3.8, y + 3.4); })] },
    ],
    einfach: 'Pflanzen bauen aus Luft und Wasser Zucker. Das geht nicht von allein, es braucht Energie. Die liefert die Sonne. Der Sauerstoff, den du atmest, ist dabei ein Nebenprodukt. Er stammt aus dem Wasser und nicht aus dem Kohlenstoffdioxid. Verfolge die orangefarbenen Atome.',
    wissenschaft: 'Vollständig geschrieben: $\\mathrm{6\\,CO_2 + 12\\,H_2O}$ $\\rightarrow \\mathrm{C_6H_{12}O_6 + 6\\,O_2 + 6\\,H_2O}$. Versuche mit dem Isotop ¹⁸O zeigten, dass O₂ aus dem Wasser kommt. Die Lichtreaktionen oxidieren Wasser und bilden ATP und NADPH. Der Calvin-Zyklus reduziert damit CO₂. Kohlenstoff geht im Mittel von +4 zu 0. Die freie Enthalpie steigt um etwa 2880 kJ/mol, ohne Licht wäre die Reaktion nicht möglich.',
    alltag: 'Fast alles, was du isst, geht auf diese Reaktion zurück. Auch Kohle, Öl und Gas sind gespeicherte Sonnenenergie früherer Pflanzen.', themen: ['gibbs-energie', 'redoxreaktionen', 'energie-waerme'],
  },
  {
    id: 'elektrolyse', titel: 'Wasser wird zerlegt', gleichung: '2 H2O -> 2 H2 + O2', anmerkung: 'Gezeigt ist die Elektrolyse in saurer Lösung. H⁺ ist in Wirklichkeit an Wasser gebunden (H₃O⁺).', atome: ['O', 'O', 'H', 'H', 'H', 'H'], dH: 571.7, energie: 'Endotherm. Strom liefert die Energie, mindestens 1,23 V sind nötig. Es ist genau die Umkehrung der Wasserbildung.', art: 'Erzwungene Redoxreaktion', buehne: 'elektroden',
    edukte: [['H2O', 'Wasser, mit Säure oder Salz leitfähig gemacht']], produkte: [['H2', 'Wasserstoff am Minuspol'], ['O2', 'Sauerstoff am Pluspol']],
    schritte: [
      { titel: 'Wasser zwischen zwei Elektroden', text: 'Zwei Wassermoleküle. Links der Pluspol (Anode), rechts der Minuspol (Kathode).', E: 0.12, teile: [f('H2O', [0, 2, 3], -1.4, 0.9), f('H2O', [1, 4, 5], -0.6, -1.3)] },
      { titel: 'Am Pluspol', text: 'Die Anode nimmt vier Elektronen auf. Zurück bleiben O₂ und vier H⁺.', E: 0.75, extra: 'anode', teile: [f('O2', [0, 1], -3, 0.6), f('H+', [2], -1.4, 1.5), f('H+', [3], -1.1, 0.4), f('H+', [4], -1.4, -0.7), f('H+', [5], -1.1, -1.8)] },
      { titel: 'Protonen wandern', text: 'Die positiven Ionen ziehen zum Minuspol. Außen herum fließen die Elektronen durch das Kabel.', E: 0.75, extra: 'draht', teile: [f('O2', [0, 1], -3, 1.9), f('H+', [2], 1.5, 1.4), f('H+', [3], 1.9, 0.4), f('H+', [4], 1.5, -0.7), f('H+', [5], 1.9, -1.8)] },
      { titel: 'Am Minuspol', text: 'Vier Elektronen kommen an. Je zwei H⁺ und zwei Elektronen ergeben ein H₂.', E: 0.88, extra: 'kathode', teile: [f('O2', [0, 1], -3, 2.6), f('H2', [2, 3], 2.8, 0.9), f('H2', [4, 5], 2.8, -1)] },
      { titel: 'Produkte', text: 'Zwei H₂ und ein O₂. Am Minuspol sammelt sich doppelt so viel Gas.', E: 0.88, teile: [f('O2', [0, 1], -2.6, 2.4), f('H2', [2, 3], 2.6, 2.6), f('H2', [4, 5], 2.6, 1.4)] },
    ],
    einfach: 'Strom kann Wasser in seine Bestandteile zerlegen. Am Pluspol steigt Sauerstoff auf, am Minuspol Wasserstoff, und zwar doppelt so viel. Das passt zur Formel H₂O: zwei Teile Wasserstoff, ein Teil Sauerstoff. Die elektrische Energie steckt danach in den Gasen.',
    wissenschaft: 'Anode (Oxidation): $\\mathrm{2\\,H_2O \\rightarrow O_2 + 4\\,H^+ + 4\\,e^-}$ mit $E^\\circ = +1{,}23\\ \\mathrm{V}$. Kathode (Reduktion): $\\mathrm{4\\,H^+ + 4\\,e^- \\rightarrow 2\\,H_2}$ mit $E^\\circ = 0\\ \\mathrm{V}$. Aus $\\Delta G^\\circ = +474\\ \\mathrm{kJ/mol}$ für die Gleichung folgt die Zersetzungsspannung von 1,23 V. In der Praxis sind wegen der Überspannung 1,8 bis 2,0 V nötig.',
    alltag: 'Mit Strom aus Wind und Sonne entsteht so grüner Wasserstoff für Industrie und Verkehr.', gefahr: 'Die beiden Gase bilden zusammen explosives Knallgas. Industrieanlagen halten sie streng getrennt.', themen: ['elektrolyse', 'gibbs-energie'],
  },
];
export const reaktionById = new Map(reaktionen.map((r) => [r.id, r]));

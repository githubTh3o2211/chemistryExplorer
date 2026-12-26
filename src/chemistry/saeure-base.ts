import { pKw } from './constants';

/** Eine schwache Säure mit allen pKs-Werten. `z0` ist die Ladung der vollständig protonierten Form. */
export interface SchwacheSaeure { c: number; pKs: number[]; z0: number }
/** `stark`: Überschuss starker Basen (positiv, z. B. Na⁺ aus NaOH) oder starker Säuren (negativ) in mol/L. */
export interface Loesung { stark: number; schwach: SchwacheSaeure[] }

/** Anteile der Protonierungsstufen bei gegebenem pH, beginnend mit der protonierten Form. */
export function anteile(pKs: number[], pH: number) {
  const g = [1]; for (const k of pKs) g.push(g[g.length - 1] * 10 ** (pH - k));
  const s = g.reduce((a, b) => a + b, 0);
  return g.map((x) => x / s);
}
/** pH aus der Ladungsbilanz (Bisektion). Aktivitäten sind den Konzentrationen gleichgesetzt, 25 °C. */
export function berechnePH({ stark, schwach }: Loesung) {
  const bilanz = (pH: number) => {
    let q = 10 ** -pH - 10 ** (pH - pKw) + stark;
    for (const s of schwach) anteile(s.pKs, pH).forEach((a, i) => { q += s.c * a * (s.z0 - i); });
    return q;
  };
  let lo = -2, hi = 16;
  for (let i = 0; i < 70; i++) { const m = (lo + hi) / 2; if (bilanz(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const verduenne = (l: Loesung, f: number): Loesung => ({ stark: l.stark / f, schwach: l.schwach.map((s) => ({ ...s, c: s.c / f })) });
/** Anteil der abgegebenen Protonen einer einprotonigen Säure (Protolysegrad α) */
export const protolysegrad = (c: number, pKs: number) => { const K = 10 ** -pKs; return (-K + Math.sqrt(K * K + 4 * K * c)) / (2 * c); };

/** pKs-Werte bei 25 °C: Tabellenwerte, Abgleich siehe docs/datenquellen.md */
export const PKS = { essig: [4.756], ameisen: [3.75], kohlen: [6.35, 10.33], phosphor: [2.16, 7.21, 12.32], citronen: [3.13, 4.76, 6.4], ammonium: [9.25] };

export interface Probe extends Loesung { id: string; name: string; info: string; gefahr?: string }
export const PROBEN: Probe[] = [
  { id: 'salzsaeure', name: 'Salzsäure, 0,1 mol/L', stark: -0.1, schwach: [], info: 'Starke Säure, vollständig in Ionen zerfallen.', gefahr: 'Ätzend' },
  { id: 'magensaft', name: 'Magensaft, etwa 0,03 mol/L HCl', stark: -0.03, schwach: [], info: 'Salzsäure im Magen, tötet Keime ab.' },
  { id: 'citronensaeure', name: 'Citronensäure, 0,3 mol/L', stark: 0, schwach: [{ c: 0.3, pKs: PKS.citronen, z0: 0 }], info: 'Etwa so viel wie in Zitronensaft. Echter Saft enthält auch Salze der Säure und liegt etwas höher.' },
  { id: 'essig', name: 'Haushaltsessig, 0,87 mol/L', stark: 0, schwach: [{ c: 0.87, pKs: PKS.essig, z0: 0 }], info: 'Fünf Prozent Essigsäure, eine schwache Säure.' },
  { id: 'cola', name: 'Phosphorsäure wie in Cola, 0,005 mol/L', stark: 0, schwach: [{ c: 0.005, pKs: PKS.phosphor, z0: 0 }], info: 'Modell nur mit Phosphorsäure, ohne Kohlensäure und Zucker.' },
  { id: 'sprudel', name: 'Kohlensäure in reinem Wasser, 0,1 mol/L', stark: 0, schwach: [{ c: 0.1, pKs: PKS.kohlen, z0: 0 }], info: 'Echtes Mineralwasser enthält Hydrogencarbonat und ist weniger sauer.' },
  { id: 'regen', name: 'Sauberer Regen', stark: 0, schwach: [{ c: 1.4e-5, pKs: PKS.kohlen, z0: 0 }], info: 'Regen löst Kohlenstoffdioxid aus der Luft.' },
  { id: 'wasser', name: 'Reines Wasser', stark: 0, schwach: [], info: 'Gleich viele Oxonium- und Hydroxidionen.' },
  { id: 'natron', name: 'Natron, 0,1 mol/L', stark: 0.1, schwach: [{ c: 0.1, pKs: PKS.kohlen, z0: 0 }], info: 'Natriumhydrogencarbonat, bekannt aus Backpulver.' },
  { id: 'ammoniak', name: 'Ammoniaklösung, 0,1 mol/L', stark: 0, schwach: [{ c: 0.1, pKs: PKS.ammonium, z0: 1 }].map((s) => s), info: 'Schwache Base aus manchen Reinigern.', gefahr: 'Reizend' },
  { id: 'soda', name: 'Soda, 0,1 mol/L', stark: 0.2, schwach: [{ c: 0.1, pKs: PKS.kohlen, z0: 0 }], info: 'Natriumcarbonat, in Waschmitteln enthalten.', gefahr: 'Reizt die Augen' },
  { id: 'natronlauge', name: 'Natronlauge, 0,1 mol/L', stark: 0.1, schwach: [], info: 'Starke Base, vollständig in Ionen zerfallen.', gefahr: 'Ätzend' },
];

/* ---------- Indikatoren ---------- */
type RGB = [number, number, number];
export interface Indikator { id: string; name: string; bereich: string; punkte: [number, RGB, number][] }
/** Farbpunkte: [pH, Farbe, Deckkraft]. Umschlagsbereiche nach üblichen Tabellen, Farbtöne angenähert. */
export const INDIKATOREN: Indikator[] = [
  { id: 'universal', name: 'Universalindikator', bereich: 'ganze Skala', punkte: [[1, [214, 48, 49], 1], [3, [235, 94, 52], 1], [5, [243, 170, 48], 1], [6, [226, 211, 62], 1], [7, [104, 178, 72], 1], [8, [44, 150, 110], 1], [9, [38, 128, 160], 1], [11, [52, 80, 170], 1], [13, [98, 48, 140], 1]] },
  { id: 'rotkohl', name: 'Rotkohlsaft', bereich: 'ganze Skala', punkte: [[1, [216, 38, 72], 1], [4, [200, 80, 140], 1], [6, [140, 90, 175], 1], [8, [70, 95, 185], 1], [10, [40, 140, 130], 1], [12, [110, 165, 60], 1], [14, [220, 200, 60], 1]] },
  { id: 'lackmus', name: 'Lackmus', bereich: '5,0 bis 8,0', punkte: [[5, [214, 60, 80], 1], [6.5, [150, 80, 150], 1], [8, [60, 90, 190], 1]] },
  { id: 'methylorange', name: 'Methylorange', bereich: '3,1 bis 4,4', punkte: [[3.1, [224, 62, 48], 1], [3.75, [240, 130, 40], 1], [4.4, [245, 200, 60], 1]] },
  { id: 'bromthymolblau', name: 'Bromthymolblau', bereich: '6,0 bis 7,6', punkte: [[6, [238, 200, 50], 1], [6.8, [90, 165, 80], 1], [7.6, [40, 100, 190], 1]] },
  { id: 'phenolphthalein', name: 'Phenolphthalein', bereich: '8,2 bis 10,0', punkte: [[8.2, [235, 90, 165], 0], [10, [225, 40, 140], 1]] },
];
export function indikatorFarbe(id: string, pH: number): { rgb: RGB; a: number } {
  const p = (INDIKATOREN.find((i) => i.id === id) ?? INDIKATOREN[0]).punkte;
  if (pH <= p[0][0]) return { rgb: p[0][1], a: p[0][2] };
  for (let i = 1; i < p.length; i++) if (pH <= p[i][0]) {
    const t = (pH - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
    return { rgb: p[i][1].map((x, k) => Math.round(p[i - 1][1][k] + t * (x - p[i - 1][1][k]))) as RGB, a: p[i - 1][2] + t * (p[i][2] - p[i - 1][2]) };
  }
  return { rgb: p[p.length - 1][1], a: p[p.length - 1][2] };
}
export const indikatorCSS = (id: string, pH: number, deck = 0.85) => { const { rgb, a } = indikatorFarbe(id, pH); return `rgb(${rgb.join(' ')} / ${(a * deck).toFixed(3)})`; };
export const einstufung = (pH: number) => (pH < 3 ? 'stark sauer' : pH < 6.5 ? 'schwach sauer' : pH <= 7.5 ? 'etwa neutral' : pH < 11 ? 'schwach basisch' : 'stark basisch');

/* ---------- Titration ---------- */
export interface Titrand { id: string; name: string; mitSaeure?: boolean; loesung: (c: number) => Loesung; stufen: number }
export const TITRANDEN: Titrand[] = [
  { id: 'hcl', name: 'Salzsäure (stark) mit Natronlauge', loesung: (c) => ({ stark: -c, schwach: [] }), stufen: 1 },
  { id: 'essig', name: 'Essigsäure (schwach) mit Natronlauge', loesung: (c) => ({ stark: 0, schwach: [{ c, pKs: PKS.essig, z0: 0 }] }), stufen: 1 },
  { id: 'phosphor', name: 'Phosphorsäure (dreiprotonig) mit Natronlauge', loesung: (c) => ({ stark: 0, schwach: [{ c, pKs: PKS.phosphor, z0: 0 }] }), stufen: 3 },
  { id: 'ammoniak', name: 'Ammoniak (schwache Base) mit Salzsäure', mitSaeure: true, loesung: (c) => ({ stark: 0, schwach: [{ c, pKs: PKS.ammonium, z0: 0 + 1 }] }), stufen: 1 },
];
/** pH nach Zugabe von `v` mL Maßlösung (Konzentration cM) zu v0 mL Probe (Konzentration c0). */
export function titriere(t: Titrand, c0: number, v0: number, cM: number, v: number) {
  const l = t.loesung(c0), f = v0 / (v0 + v), zugabe = ((t.mitSaeure ? -1 : 1) * cM * v) / (v0 + v);
  return berechnePH({ stark: l.stark * f + zugabe, schwach: l.schwach.map((s) => ({ ...s, c: s.c * f })) });
}

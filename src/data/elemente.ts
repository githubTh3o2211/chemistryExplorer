import roh from './elemente.json';
import { TEXTE } from './elemente-texte';

export type Kategorie = 'alkalimetall' | 'erdalkalimetall' | 'uebergangsmetall' | 'metall' | 'halbmetall' | 'nichtmetall' | 'halogen' | 'edelgas' | 'lanthanoid' | 'actinoid';
export type Zustand = 'fest' | 'fluessig' | 'gasfoermig' | 'unbekannt';
export interface Element {
  z: number; symbol: string; name: string;
  /** molare Masse in g/mol; bei `massenzahl` die Massenzahl des langlebigsten bekannten Isotops */
  masse: number; massenzahl: boolean; radioaktiv: boolean;
  konfig: { kern: string | null; rest: string[] }; voll: string[];
  kategorie: Kategorie; gruppe: number | null; periode: number;
  /** Elektronegativität nach Pauling */ en: number | null;
  /** erste Ionisierungsenergie in eV */ ie: number | null; ea: number | null;
  /** Kovalenzradius in pm */ radius: number | null;
  ox: number[]; zustand: Zustand; schmelz: number | null; siede: number | null; dichte: number | null;
  /** [Massenzahl, natürlicher Anteil]; Anteil null bei künstlichen Elementen */ isotope: [number, number | null][];
  schalen: number[]; valenz: number;
  verbindungen: string; eigenschaften: string; verwendung: string;
}

const EDEL = [0, 2, 10, 18, 36, 54, 86, 118];
/** Gruppe 1 bis 18; Lanthanoide und Actinoide stehen außerhalb der Gruppen. */
function platz(z: number): { gruppe: number | null; periode: number } {
  const periode = EDEL.findIndex((e) => z <= e), n = z - EDEL[periode - 1], laenge = EDEL[periode] - EDEL[periode - 1];
  if (z === 2) return { gruppe: 18, periode };
  if (laenge <= 8) return { gruppe: n <= 2 ? n : n + 10, periode };
  if (laenge === 18) return { gruppe: n, periode };
  return { gruppe: n <= 2 ? n : n <= 17 ? null : n - 14, periode };
}

export const elemente: Element[] = (roh as unknown as Omit<Element, 'name'>[]).map((e, i) => {
  const schalen: number[] = [];
  for (const t of e.voll) { const n = Number(t[0]); schalen[n - 1] = (schalen[n - 1] ?? 0) + Number(t.slice(2)); }
  const p = platz(e.z), [name, verbindungen, eigenschaften, verwendung] = TEXTE[i];
  const valenz = e.z === 2 ? 2 : p.gruppe === null ? 3 : p.gruppe <= 12 ? p.gruppe : p.gruppe - 10;
  return { ...e, ...p, name, schalen, valenz, verbindungen, eigenschaften, verwendung };
});
export const elementVon = new Map(elemente.map((e) => [e.symbol, e]));
export const masseVon = (symbol: string) => {
  const e = elementVon.get(symbol);
  if (!e) throw new Error(`Unbekanntes Element „${symbol}“`);
  return e.masse;
};

export const KATEGORIEN: Record<Kategorie, { name: string; ton: number }> = {
  alkalimetall: { name: 'Alkalimetall', ton: 24 }, erdalkalimetall: { name: 'Erdalkalimetall', ton: 55 }, uebergangsmetall: { name: 'Übergangsmetall', ton: 85 },
  metall: { name: 'Metall der p-Gruppen', ton: 118 }, halbmetall: { name: 'Halbmetall', ton: 150 }, nichtmetall: { name: 'Nichtmetall', ton: 185 },
  halogen: { name: 'Halogen', ton: 220 }, edelgas: { name: 'Edelgas', ton: 255 }, lanthanoid: { name: 'Lanthanoid', ton: 290 }, actinoid: { name: 'Actinoid', ton: 325 },
};
export const ZUSTAENDE: Record<Zustand, string> = { fest: 'fest', fluessig: 'flüssig', gasfoermig: 'gasförmig', unbekannt: 'nicht gemessen' };
export const istMetall = (e: Element) => !['halbmetall', 'nichtmetall', 'halogen', 'edelgas'].includes(e.kategorie);
export const katFarbe = (k: Kategorie) => `oklch(0.79 0.115 ${KATEGORIEN[k].ton})`;

const HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const hoch = (n: number | string) => String(n).replace(/\d/g, (d) => HOCH[+d]).replace('-', '⁻').replace('+', '⁺');
export const tief = (n: number | string) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]);
export const konfigText = (e: Pick<Element, 'konfig'>) => `${e.konfig.kern ? `[${e.konfig.kern}] ` : ''}${e.konfig.rest.map((t) => t.slice(0, 2) + hoch(t.slice(2))).join(' ')}`;
export const oxText = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** Übliche Farben der Atome in Molekülmodellen (CPK-Schema), für den dunklen Hintergrund leicht angepasst. */
const CPK: Record<string, string> = {
  H: '#f2f4f2', C: '#6d7a80', N: '#5a86f2', O: '#ee5a4a', F: '#9be07a', Cl: '#5fcf62', Br: '#b5583a', I: '#a057c8', S: '#f0d040', P: '#f09a3c', B: '#f0b59c',
  Na: '#a980ec', K: '#8f62d6', Mg: '#8adf52', Ca: '#6fd65a', Fe: '#d9793f', Cu: '#d08a5c', Zn: '#8f95b8', Al: '#b9a9a9', Ag: '#ccd2d6', Li: '#cc86f2', Si: '#e0c09a', Cs: '#6a3fa8', Ti: '#b8bcc2', Co: '#e58aa0', Ni: '#5fc46a', Pb: '#7a8088',
};
export const atomFarbe = (s: string) => CPK[s] ?? '#c98bb8';

import type { Element } from '../data/elemente';
import { slater } from './quantum';

export const REIHENFOLGE = ['1s', '2s', '2p', '3s', '3p', '4s', '3d', '4p', '5s', '4d', '5p', '6s', '4f', '5d', '6p', '7s', '5f', '6d', '7p'];
export const PLATZ: Record<string, number> = { s: 2, p: 6, d: 10, f: 14 };
export type Besetzung = Record<string, number>;
export const besetzung = (voll: string[]): Besetzung => Object.fromEntries(voll.map((t) => [t.slice(0, 2), Number(t.slice(2))]));

/** Elektronen eines Ions. Beim Entfernen geht zuerst die äußerste Schale (4s vor 3d), beim Aufnehmen füllt sich die nächste freie Unterschale. */
export function ionisiere(e: Pick<Element, 'voll' | 'z'>, ladung: number): Besetzung {
  const b = besetzung(e.voll);
  for (let i = 0; i < ladung && Object.keys(b).length; i++) {
    const k = Object.keys(b).sort((x, y) => Number(y[0]) - Number(x[0]) || 'spdf'.indexOf(y[1]) - 'spdf'.indexOf(x[1]))[0];
    if (--b[k] === 0) delete b[k];
  }
  for (let i = 0; i < -ladung; i++) { const k = REIHENFOLGE.find((u) => (b[u] ?? 0) < PLATZ[u[1]]); if (k) b[k] = (b[k] ?? 0) + 1; }
  return b;
}
export const schalen = (b: Besetzung) => { const s: number[] = []; for (const [k, n] of Object.entries(b)) s[Number(k[0]) - 1] = (s[Number(k[0]) - 1] ?? 0) + n; return s; };
/** Edelgaskonfiguration: alle Schalen wie bei He, Ne, Ar, Kr, Xe oder Rn */
export const istEdelgas = (b: Besetzung) => { const n = Object.values(b).reduce((a, c) => a + c, 0); if (![2, 10, 18, 36, 54, 86].includes(n)) return false; const a = Math.max(...Object.keys(b).map((k) => Number(k[0]))); return n === 2 || (b[a + 's'] === 2 && b[a + 'p'] === 6); };
/** Pfeile in den Kästchen einer Unterschale nach der Hundschen Regel: 1 = ein Elektron, 2 = Paar */
export const kaestchen = (art: string, n: number) => { const k = PLATZ[art] / 2; return Array.from({ length: k }, (_, i) => (i < n ? 1 : 0) + (i < n - k ? 1 : 0)); };
export const effektiveLadung = (z: number, b: Besetzung, ziel: string) => slater(z, Object.entries(b).map(([k, n]) => k + n), ziel);

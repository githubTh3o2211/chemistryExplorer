import type { Struktur } from '../data/molekuele';
import { elementVon } from '../data/elemente';
import { winkel, type V3 } from './bindung';

export type Geruest = Pick<Struktur, 'el' | 'raum' | 'bindungen'> & { ladung?: Record<string, number> };
export const nachbarn = (m: Pick<Geruest, 'bindungen'>, i: number) => m.bindungen.filter((b) => b[0] === i || b[1] === i).map((b) => ({ j: b[0] === i ? b[1] : b[0], ordnung: b[2] }));
const minus = (a: number[], b: number[]): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const abstand = (m: Geruest, i: number, j: number) => Math.hypot(...minus(m.raum[i], m.raum[j]));
export const bindungswinkel = (m: Geruest, mitte: number, a: number, b: number) => winkel(minus(m.raum[a], m.raum[mitte]), minus(m.raum[b], m.raum[mitte]));

/** Sechsringe mit abwechselnden Doppelbindungen: Dort sind die Elektronen über den Ring verteilt. */
export function aromatischeRinge(m: Geruest): number[][] {
  const ringe = new Map<string, number[]>(), sechs = new Map<string, number[]>(), ord = new Map(m.bindungen.map((b) => [Math.min(b[0], b[1]) + '-' + Math.max(b[0], b[1]), b[2]]));
  const o = (a: number, b: number) => ord.get(Math.min(a, b) + '-' + Math.max(a, b)) ?? 0;
  const geh = (weg: number[]) => {
    for (const { j } of nachbarn(m, weg[weg.length - 1])) {
      if (weg.length === 6 && j === weg[0]) {
        const k = weg.map((a, i) => o(a, weg[(i + 1) % 6]));
        const name = [...weg].sort((a, b) => a - b).join();
        sechs.set(name, weg);
        if (k.every((x, i) => x + k[(i + 1) % 6] === 3)) ringe.set(name, weg);
      } else if (weg.length < 6 && !weg.includes(j) && m.el[j] === 'C') geh([...weg, j]);
    }
  };
  m.el.forEach((e, i) => { if (e === 'C') geh([i]); });
  // In einer Grenzformel verbundener Ringe (Naphthalin) enthält oft nur einer alle drei Doppelbindungen.
  // Aromatisch ist auch der Nachbarring, wenn jedes seiner Atome eine Doppelbindung innerhalb beider Ringe hat.
  for (let neu = true; neu;) {
    neu = false;
    const drin = new Set([...ringe.values()].flat());
    for (const [name, r] of sechs) if (!ringe.has(name) && r.filter((a) => drin.has(a)).length >= 2 && r.every((a) => nachbarn(m, a).some((b) => b.ordnung === 2 && (drin.has(b.j) || r.includes(b.j))))) { ringe.set(name, r); neu = true; }
  }
  return [...ringe.values()];
}
/** Bindungen, deren Elektronen über einen aromatischen Ring verteilt sind. */
export function verteilteBindungen(m: Geruest): Set<number> {
  const aus = new Set<number>(), ringe = aromatischeRinge(m);
  m.bindungen.forEach((b, i) => { if (ringe.some((r) => { const k = r.indexOf(b[0]); return k >= 0 && (r[(k + 1) % 6] === b[1] || r[(k + 5) % 6] === b[1]); })) aus.add(i); });
  return aus;
}

export interface Funktionell { name: string; atome: number[] }
/** Findet die funktionellen Gruppen der organischen Schulchemie im Bindungsnetz. */
export function funktionelleGruppen(m: Geruest): Funktionell[] {
  const aus: Funktionell[] = [], weg = new Set<number>(), H = (i: number) => nachbarn(m, i).filter((x) => m.el[x.j] === 'H').map((x) => x.j);
  if (!m.el.includes('C')) return aus;
  const arom = new Set(aromatischeRinge(m).flat());
  m.el.forEach((e, c) => {
    if (e !== 'C') return;
    const n = nachbarn(m, c), dopp = n.find((x) => m.el[x.j] === 'O' && x.ordnung === 2);
    if (!dopp) return;
    const o = n.find((x) => m.el[x.j] === 'O' && x.ordnung === 1), N = n.filter((x) => m.el[x.j] === 'N'), h = H(c);
    const add = (name: string, atome: number[]) => { aus.push({ name, atome }); atome.forEach((a) => weg.add(a)); };
    if (o && H(o.j).length) add('Carboxygruppe (Carbonsäure)', [c, dopp.j, o.j, ...H(o.j)]);
    else if (o) add('Estergruppe', [c, dopp.j, o.j]);
    else if (N.length) add('Amidgruppe', [c, dopp.j, ...N.flatMap((x) => [x.j, ...H(x.j)])]);
    else if (h.length) add('Aldehydgruppe', [c, dopp.j, ...h]);
    else add('Ketogruppe (Keton)', [c, dopp.j]);
  });
  m.el.forEach((e, i) => {
    if (weg.has(i)) return;
    const n = nachbarn(m, i), h = H(i), cs = n.filter((x) => m.el[x.j] === 'C');
    if (e === 'O' && h.length && cs.length === 1) aus.push({ name: arom.has(cs[0].j) ? 'Hydroxygruppe am Ring (Phenol)' : 'Hydroxygruppe (Alkohol)', atome: [i, ...h] });
    else if (e === 'O' && cs.length === 2) aus.push({ name: 'Ethergruppe', atome: [i, ...cs.map((x) => x.j)] });
    else if (e === 'N' && h.length === 2) aus.push({ name: 'Aminogruppe', atome: [i, ...h] });
  });
  m.bindungen.forEach(([a, b, o]) => { if (m.el[a] === 'C' && m.el[b] === 'C' && o > 1 && !(arom.has(a) && arom.has(b))) aus.push({ name: o === 2 ? 'Doppelbindung (Alken)' : 'Dreifachbindung (Alkin)', atome: [a, b] }); });
  if (arom.size) aus.push({ name: 'Aromatischer Ring', atome: [...arom] });
  return aus;
}

/** Teilladungen als grobe Schätzung aus den Elektronegativitäten der Bindungspartner. Nur für Vorzeichen und Farbstärke. */
export const teilladungen = (m: Geruest) => m.el.map((e, i) => nachbarn(m, i).reduce((s, { j }) => s + ((elementVon.get(m.el[j])?.en ?? 0) - (elementVon.get(e)?.en ?? 0)) * 0.16, 0) + (m.ladung?.[i] ?? 0) * 0.35);
/** Richtung vom positiven zum negativen Ende. Freie Elektronenpaare sind nur über die Geometrie berücksichtigt. */
export function dipolRichtung(m: Geruest): V3 {
  const q = teilladungen(m), d: V3 = [0, 0, 0];
  m.raum.forEach((r, i) => { for (let k = 0; k < 3; k++) d[k] -= q[i] * r[k]; });
  return d;
}
export const schwerpunkt = (raum: number[][]) => [0, 1, 2].map((k) => raum.reduce((s, r) => s + r[k], 0) / raum.length) as V3;

/* ---------- Homologe Reihen ---------- */
export type Kettenart = 'alkan' | 'alken' | 'alkin' | 'alkohol';
const einheit = (v: number[]): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const kreuz = (a: number[], b: number[]): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Baut eine unverzweigte Kette mit idealen Winkeln: sp³ 109,5° (Kette 112°), sp² 120° (Kette 124°), sp 180°. Doppel- und Dreifachbindung am Anfang, OH am Ende. */
export function kette(n: number, art: Kettenart): Geruest {
  const el: string[] = [], raum: number[][] = [], bindungen: number[][] = [], hyb = (i: number) => (art === 'alken' && i < 2 ? 2 : art === 'alkin' && i < 2 ? 1 : 3);
  let x = 0, y = 0, a = 34, vz = -1;
  const glieder = art === 'alkohol' ? n + 1 : n;
  for (let i = 0; i < glieder; i++) {
    el.push(art === 'alkohol' && i === n ? 'O' : 'C'); raum.push([x, y, 0]);
    if (i === glieder - 1) break;
    const o = i === 0 && art === 'alken' ? 2 : i === 0 && art === 'alkin' ? 3 : 1, l = el[i] === 'C' && art === 'alkohol' && i === n - 1 ? 1.43 : o === 2 ? 1.34 : o === 3 ? 1.2 : 1.53;
    if (i > 0) { const w = hyb(i) === 1 ? 0 : hyb(i) === 2 ? 56 : 68; a += vz * w; if (w) vz = -vz; }
    x += l * Math.cos((a * Math.PI) / 180); y += l * Math.sin((a * Math.PI) / 180);
    bindungen.push([i, i + 1, o]);
  }
  for (let i = 0; i < glieder; i++) {
    const nb = nachbarn({ bindungen: bindungen.filter((b) => b[1] < glieder) }, i).map((q) => einheit(minus(raum[q.j], raum[i]))), dir: V3[] = [];
    const T = (109.47 * Math.PI) / 180;
    if (el[i] === 'O') { const u = nb[0], t = kreuz(u, [0, 0, 1]), s = i > 1 && kreuz(u, einheit(minus(raum[i - 2], raum[i - 1])))[2] > 0 ? 1 : -1; dir.push(einheit([0, 1, 2].map((k) => u[k] * Math.cos((108.5 * Math.PI) / 180) + s * t[k] * Math.sin((108.5 * Math.PI) / 180)))); }
    else if (hyb(i) === 1) { if (nb.length === 1) dir.push(nb[0].map((v) => -v) as V3); }
    else if (hyb(i) === 2) { if (nb.length === 2) dir.push(einheit([0, 1, 2].map((k) => -nb[0][k] - nb[1][k]))); else { const t = kreuz(nb[0], [0, 0, 1]); for (const s of [1, -1]) dir.push(einheit([0, 1, 2].map((k) => -0.5 * nb[0][k] + s * 0.866 * t[k]))); } }
    else if (nb.length === 0) for (const v of [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]]) dir.push(einheit(v));
    else if (nb.length === 2) { const m = einheit([0, 1, 2].map((k) => -nb[0][k] - nb[1][k])), q = kreuz(nb[0], nb[1]), e = einheit(q); for (const s of [1, -1]) dir.push(einheit([0, 1, 2].map((k) => m[k] * Math.cos(T / 2) + s * e[k] * Math.sin(T / 2)))); }
    else {
      // Endgruppe gestaffelt: ein H gegenüber der Kette in der Ebene, zwei davor und dahinter
      const j = nachbarn({ bindungen }, i)[0].j, weiter = nachbarn({ bindungen: bindungen.filter((b) => b[0] < glieder && b[1] < glieder) }, j).map((q) => q.j).find((q) => q !== i);
      const u = nb[0], ref = weiter === undefined ? kreuz(u, [0, 0, 1]) : einheit(minus(raum[j], raum[weiter])), quer = einheit([0, 1, 2].map((k) => ref[k] - (ref[0] * u[0] + ref[1] * u[1] + ref[2] * u[2]) * u[k])), b = kreuz(u, quer);
      for (const w of [0, 120, 240]) { const c = Math.cos((w * Math.PI) / 180), s = Math.sin((w * Math.PI) / 180); dir.push(einheit([0, 1, 2].map((k) => u[k] * Math.cos(T) + Math.sin(T) * (c * quer[k] + s * b[k])))); }
    }
    for (const d of dir) { const r = el[i] === 'O' ? 0.96 : 1.09; raum.push([0, 1, 2].map((k) => raum[i][k] + d[k] * r)); el.push('H'); bindungen.push([i, el.length - 1, 1]); }
  }
  const s = schwerpunkt(raum);
  return { el, raum: raum.map((r) => r.map((v, k) => v - s[k])), bindungen };
}
export const summenformel = (el: string[]) => { const z: Record<string, number> = {}; for (const e of el) z[e] = (z[e] ?? 0) + 1; const k = Object.keys(z).sort((a, b) => (a === 'C' ? -2 : b === 'C' ? 2 : a === 'H' ? -1 : b === 'H' ? 1 : a.localeCompare(b))); return k.map((e) => e + (z[e] > 1 ? z[e] : '')).join(''); };
/** Siedepunkte in °C bei Normaldruck, C1 bis C10: Tabellenwerte, Abgleich siehe docs/datenquellen.md */
export const SIEDEPUNKTE: Record<Kettenart, (number | null)[]> = {
  alkan: [-161.5, -88.6, -42.1, -0.5, 36.1, 68.7, 98.4, 125.7, 150.8, 174.1], alken: [null, -103.8, -47.7, -6.3, 30, 63.5, 93.6, 121.3, 146.9, 170.5],
  alkin: [null, -84.7, -23.2, 8.1, 40.1, 71.3, 99.7, 126.3, 150.8, 174], alkohol: [64.6, 78.2, 97.2, 117.7, 137.9, 157.6, 176.4, 195.1, 213.3, 231.1],
};

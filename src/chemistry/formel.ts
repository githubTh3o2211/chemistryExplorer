import { elementVon, hoch, masseVon, tief } from '../data/elemente';

export type Zaehlung = Record<string, number>;
const TIEF = '₀₁₂₃₄₅₆₇₈₉';
/** Vereinheitlicht Schreibweisen: tiefgestellte Ziffern, Mittelpunkte, eckige Klammern. Eine Ladung wie ^2+ bleibt am Ende stehen. */
export const normalisiere = (s: string) => s.trim().replace(/[₀-₉]/g, (d) => String(TIEF.indexOf(d))).replace(/[·•*]/g, '.').replace(/\[/g, '(').replace(/\]/g, ')').replace(/−/g, '-').replace(/\s+/g, '');

/** Zerlegt „Ca(OH)2“, „CuSO4·5H2O“ oder „SO4^2-“ in Atomanzahlen. Wirft bei Fehlern eine verständliche Meldung. */
export function zaehle(formel: string): Zaehlung {
  const roh = normalisiere(formel);
  if (!roh) throw new Error('Gib eine Formel ein, zum Beispiel H2O.');
  const ohne = roh.replace(/\^?\d*[+-]$/, (m) => (m.startsWith('^') || !/^\d/.test(m) ? '' : m.slice(0, -1))), aus: Zaehlung = {};
  for (const teil of ohne.split('.')) {
    const v = /^(\d+)(?=\D)/.exec(teil), faktor = v ? Number(v[1]) : 1;
    const t = teil.slice(v ? v[1].length : 0), stapel: Zaehlung[] = [{}];
    let i = 0;
    const zahl = () => { const m = /^\d+/.exec(t.slice(i)); if (!m) return 1; i += m[0].length; if (Number(m[0]) === 0) throw new Error('Die Zahl 0 ist als Index nicht möglich.'); return Number(m[0]); };
    if (!t) throw new Error(`In „${formel}“ fehlt etwas.`);
    while (i < t.length) {
      if (t[i] === '(') { stapel.push({}); i++; continue; }
      if (t[i] === ')') {
        i++; const n = zahl(), innen = stapel.pop()!;
        if (!stapel.length) throw new Error(`In „${formel}“ ist eine Klammer zu viel.`);
        for (const [k, a] of Object.entries(innen)) stapel[stapel.length - 1][k] = (stapel[stapel.length - 1][k] ?? 0) + a * n;
        continue;
      }
      const m = /^[A-Z][a-z]?/.exec(t.slice(i));
      if (!m) throw new Error(`„${t[i]}“ passt nicht in eine Formel. Achte auf Groß- und Kleinschreibung, zum Beispiel NaCl.`);
      let s = m[0];
      if (!elementVon.has(s)) { if (s.length === 2 && elementVon.has(s[0])) s = s[0]; else throw new Error(`Es gibt kein Element „${s}“.`); }
      i += s.length;
      const o = stapel[stapel.length - 1]; o[s] = (o[s] ?? 0) + zahl();
    }
    if (stapel.length > 1) throw new Error(`In „${formel}“ fehlt eine schließende Klammer.`);
    for (const [k, a] of Object.entries(stapel[0])) aus[k] = (aus[k] ?? 0) + a * faktor;
  }
  return aus;
}
export const molareMasse = (formel: string) => Object.entries(zaehle(formel)).reduce((s, [k, n]) => s + n * masseVon(k), 0);
export const massenanteile = (formel: string) => {
  const M = molareMasse(formel);
  return Object.entries(zaehle(formel)).map(([symbol, n]) => ({ symbol, n, masse: n * masseVon(symbol), anteil: (n * masseVon(symbol)) / M }));
};

/** Formel für KaTeX: Ca(OH)2 wird \mathrm{Ca(OH)_{2}} */
export function texFormel(f: string) {
  const s = normalisiere(f), l = /\^(\d*[+-])$/.exec(s), k = l ? s.slice(0, l.index) : s;
  const t = k.split('.').map((x) => { const v = /^\d+(?=\D)/.exec(x)?.[0] ?? ''; return `${v ? v + '\\,' : ''}\\mathrm{${x.slice(v.length).replace(/\d+/g, (d) => `_{${d}}`)}}`; }).join(' \\cdot ');
  return t + (l ? `^{${l[1]}}` : '');
}
/** Formel für Fließtext: H2O wird H₂O, SO4^2- wird SO₄²⁻ */
export function schoen(f: string) {
  const s = normalisiere(f), l = /\^(\d*[+-])$/.exec(s), k = l ? s.slice(0, l.index) : s;
  return k.split('.').map((x) => { const v = /^\d+(?=\D)/.exec(x)?.[0] ?? ''; return v + tief(x.slice(v.length)); }).join(' · ') + (l ? hoch(l[1]) : '');
}

/* ---------- Reaktionsgleichungen ---------- */
export interface Glied { n: number; f: string }
export interface Gleichung { links: Glied[]; rechts: Glied[] }
export function leseGleichung(s: string): Gleichung {
  const seiten = s.split(/->|→|⟶|=|⇌/);
  if (seiten.length !== 2) throw new Error('Trenne Ausgangsstoffe und Produkte mit einem Pfeil, zum Beispiel H2 + O2 -> H2O.');
  const [links, rechts] = seiten.map((x) => x.split(/\s\+\s|\+(?=\s*\d*\s*[A-Z(])/).map((g) => {
    const m = /^\s*(\d*)\s*(.+?)\s*$/.exec(g);
    if (!m) throw new Error('Zwischen zwei Pluszeichen fehlt ein Stoff.');
    return { n: m[1] ? Number(m[1]) : 1, f: normalisiere(m[2]) };
  }));
  return { links, rechts };
}
export const summe = (g: Glied[]) => { const a: Zaehlung = {}; for (const { n, f } of g) for (const [k, v] of Object.entries(zaehle(f))) a[k] = (a[k] ?? 0) + n * v; return a; };
export const istAusgeglichen = (g: Gleichung) => { const l = summe(g.links), r = summe(g.rechts); return new Set([...Object.keys(l), ...Object.keys(r)]).values().every((k) => l[k] === r[k]); };

const ggt = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : ggt(b, a % b));
/** Kleinste ganzzahlige Faktoren über das homogene Gleichungssystem der Atomanzahlen, exakt mit Brüchen gerechnet. */
export function gleicheAus(g: Gleichung): Gleichung {
  const alle = [...g.links, ...g.rechts], el = [...new Set(alle.flatMap((x) => Object.keys(zaehle(x.f))))];
  type Q = [bigint, bigint];
  const kurz = ([a, b]: Q): Q => { const t = ggt(a, b) || 1n, s = b < 0n ? -1n : 1n; return [(s * a) / t, (s * b) / t]; };
  const M: Q[][] = el.map((e) => alle.map((x, j) => [BigInt((zaehle(x.f)[e] ?? 0) * (j < g.links.length ? 1 : -1)), 1n]));
  const pivot: number[] = []; let zeile = 0;
  for (let s = 0; s < alle.length && zeile < M.length; s++) {
    const p = M.findIndex((r, i) => i >= zeile && r[s][0] !== 0n);
    if (p < 0) continue;
    [M[zeile], M[p]] = [M[p], M[zeile]];
    const d = M[zeile][s]; M[zeile] = M[zeile].map(([a, b]) => kurz([a * d[1], b * d[0]]));
    M.forEach((r, i) => { if (i !== zeile && r[s][0] !== 0n) { const f = r[s]; M[i] = r.map(([a, b], k) => { const [c, dd] = M[zeile][k]; return kurz([a * f[1] * dd - f[0] * c * b, b * f[1] * dd]); }); } });
    pivot.push(s); zeile++;
  }
  const frei = alle.map((_, i) => i).filter((i) => !pivot.includes(i));
  if (frei.length === 0) throw new Error('Diese Gleichung lässt sich nicht ausgleichen. Kommt jedes Element auf beiden Seiten vor?');
  if (frei.length > 1) throw new Error('Hier gibt es mehrere Möglichkeiten zum Ausgleichen. Teile die Reaktion in einzelne Schritte auf.');
  const x: Q[] = alle.map(() => [1n, 1n]);
  pivot.forEach((s, i) => { const [a, b] = M[i][frei[0]]; x[s] = [-a, b]; });
  const kgv = x.reduce((k, [, b]) => (k * b) / ggt(k, b), 1n), ganz = x.map(([a, b]) => (a * kgv) / b), teiler = ganz.reduce((t, a) => ggt(t, a), 0n), n = ganz.map((a) => Number(a / teiler));
  if (n.some((a) => a <= 0)) throw new Error('Diese Gleichung lässt sich nicht mit positiven Zahlen ausgleichen. Steht jeder Stoff auf der richtigen Seite?');
  return { links: g.links.map((y, i) => ({ f: y.f, n: n[i] })), rechts: g.rechts.map((y, i) => ({ f: y.f, n: n[g.links.length + i] })) };
}
const seite = (g: Glied[], fn: (f: string) => string, luft: string) => g.map((x) => (x.n > 1 ? x.n + luft : '') + fn(x.f)).join(' + ');
export const texGleichung = (g: Gleichung, pfeil = '\\longrightarrow') => `${seite(g.links, texFormel, '\\,')} ${pfeil} ${seite(g.rechts, texFormel, '\\,')}`;
export const schoeneGleichung = (g: Gleichung) => `${seite(g.links, schoen, ' ')} → ${seite(g.rechts, schoen, ' ')}`;

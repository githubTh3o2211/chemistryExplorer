import { RyE, c, e, h } from './constants';

export const hydrogenEnergy = (n: number) => -RyE / (n * n); // eV
/** Wellenlänge in nm beim Übergang von n2 nach n1. */
export const hydrogenLine = (n1: number, n2: number) => (h * c) / ((hydrogenEnergy(n2) - hydrogenEnergy(n1)) * e) * 1e9;

const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));

function laguerre(k: number, alpha: number, x: number) {
  let a = 1, b = 1 + alpha - x;
  if (k === 0) return a;
  for (let i = 1; i < k; i++) [a, b] = [b, ((2 * i + 1 + alpha - x) * b - (i + alpha) * a) / (i + 1)];
  return b;
}

/** Radialfunktion R_nl des Wasserstoffatoms; r in Bohrradien, Ergebnis in a0^(-3/2). */
export function radial(n: number, l: number, r: number) {
  const rho = (2 * r) / n;
  const N = Math.sqrt((2 / n) ** 3 * (fact(n - l - 1) / (2 * n * fact(n + l))));
  return N * Math.exp(-rho / 2) * rho ** l * laguerre(n - l - 1, 2 * l + 1, rho);
}

function legendre(l: number, m: number, x: number) {
  let pmm = 1;
  const s = Math.sqrt(Math.max(0, 1 - x * x));
  for (let i = 1; i <= m; i++) pmm *= (2 * i - 1) * s;
  if (l === m) return pmm;
  let p = x * (2 * m + 1) * pmm;
  for (let ll = m + 2; ll <= l; ll++) [pmm, p] = [p, ((2 * ll - 1) * x * p - (ll + m - 1) * pmm) / (ll - m)];
  return p;
}

/** Reelle Kugelflächenfunktion Y_lm. */
export function sphericalHarmonic(l: number, m: number, cosTheta: number, phi: number) {
  const M = Math.abs(m);
  const N = Math.sqrt(((2 * l + 1) / (4 * Math.PI)) * (fact(l - M) / fact(l + M)));
  const P = N * legendre(l, M, cosTheta);
  if (m === 0) return P;
  return Math.SQRT2 * P * (m > 0 ? Math.cos(M * phi) : Math.sin(M * phi));
}

/**
 * Effektive Kernladung nach den Regeln von Slater (Phys. Rev. 36, 57, 1930).
 * `voll` ist die Elektronenkonfiguration wie ['1s2','2s2','2p4'], `ziel` die betrachtete Unterschale wie '2p'.
 */
export function slater(z: number, voll: string[], ziel: string): number {
  const n = Number(ziel[0]), l = 'spdf'.indexOf(ziel[1]);
  let s = 0;
  for (const t of voll) {
    const m = Number(t[0]), k = 'spdf'.indexOf(t[1]), anzahl = Number(t.slice(2));
    const gleich = m === n && (l <= 1 ? k <= 1 : k === l);
    if (gleich) s += (anzahl - (t.startsWith(ziel) ? 1 : 0)) * (n === 1 ? 0.3 : 0.35);
    else if (l <= 1) s += m === n - 1 ? anzahl * 0.85 : m < n - 1 ? anzahl : 0;
    else if (m < n || (m === n && k < l)) s += anzahl;
  }
  return z - s;
}

/** Zieht Punkte nach |ψ|² eines wasserstoffähnlichen Orbitals mit Kernladung `zEff`. Längen in Bohrradien, `f` ist das Vorzeichen von ψ. */
export function orbitalPunkte(n: number, l: number, m: number, zEff: number, anzahl: number, zufall = Math.random) {
  const rMax = 2.6 * n * n + 9, K = 1500, cdf = new Float64Array(K + 1);
  for (let i = 0; i < K; i++) { const r = (rMax * (i + 0.5)) / K; cdf[i + 1] = cdf[i] + radial(n, l, r) ** 2 * r * r; }
  let yMax = 0;
  for (let i = 0; i < 4000; i++) yMax = Math.max(yMax, sphericalHarmonic(l, m, -1 + ((i % 63) + 0.5) / 31.5, (Math.floor(i / 63) / 63) * 6.2832) ** 2);
  const pos = new Float32Array(anzahl * 3), f = new Int8Array(anzahl);
  for (let i = 0; i < anzahl; i++) {
    const w = zufall() * cdf[K]; let lo = 0, hi = K;
    while (hi - lo > 1) { const q = (lo + hi) >> 1; if (cdf[q] <= w) lo = q; else hi = q; }
    const r = (rMax * (lo + zufall())) / K; let ct = 0, phi = 0, y = 0;
    do { ct = zufall() * 2 - 1; phi = zufall() * 2 * Math.PI; y = sphericalHarmonic(l, m, ct, phi); } while (zufall() * yMax * 1.02 > y * y);
    const st = Math.sqrt(1 - ct * ct), k = r / zEff;
    pos.set([k * st * Math.cos(phi), k * ct, k * st * Math.sin(phi)], 3 * i);
    f[i] = radial(n, l, r) * y > 0 ? 1 : -1;
  }
  return { pos, f };
}

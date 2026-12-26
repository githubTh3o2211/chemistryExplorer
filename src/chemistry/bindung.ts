/** Bindungsdaten zweiatomiger Moleküle: Länge r0 in pm, Dissoziationsenergie D in kJ/mol (D0, 298 K), Wellenzahl we in 1/cm. NIST WebBook, Huber und Herzberg. */
export const ZWEIATOMIG: Record<string, { a: string; b: string; r0: number; D: number; we: number; ordnung: number; name: string }> = {
  h2: { a: 'H', b: 'H', r0: 74.1, D: 436, we: 4401, ordnung: 1, name: 'Wasserstoff H₂' },
  n2: { a: 'N', b: 'N', r0: 109.8, D: 945, we: 2359, ordnung: 3, name: 'Stickstoff N₂' },
  o2: { a: 'O', b: 'O', r0: 120.8, D: 498, we: 1580, ordnung: 2, name: 'Sauerstoff O₂' },
  f2: { a: 'F', b: 'F', r0: 141.2, D: 159, we: 917, ordnung: 1, name: 'Fluor F₂' },
  cl2: { a: 'Cl', b: 'Cl', r0: 198.8, D: 243, we: 560, ordnung: 1, name: 'Chlor Cl₂' },
  hcl: { a: 'H', b: 'Cl', r0: 127.5, D: 431, we: 2991, ordnung: 1, name: 'Chlorwasserstoff HCl' },
};
/** Steilheit a des Morse-Potenzials in 1/pm aus der Schwingungsfrequenz; mu in g/mol */
export function morseA(D: number, we: number, mu: number) {
  const w = 2 * Math.PI * 2.99792458e10 * we, m = mu * 1.66053907e-27, De = (D * 1000) / 6.02214076e23;
  return w * Math.sqrt(m / (2 * De)) * 1e-12;
}
/** Energie in kJ/mol gegenüber getrennten Atomen */
export const morse = (r: number, D: number, a: number, r0: number) => D * ((1 - Math.exp(-a * (r - r0))) ** 2 - 1);

/** Ionischer Anteil einer Bindung nach Pauling (Näherung) */
export const ionischerAnteil = (dEN: number) => 1 - Math.exp(-((dEN / 2) ** 2));
export const bindungsart = (dEN: number, beideMetall: boolean) => (beideMetall ? 'Metallbindung' : dEN < 0.4 ? 'unpolare Atombindung' : dEN < 1.7 ? 'polare Atombindung' : 'überwiegend Ionenbindung');

/* ---------- Elektronenpaarabstoßung ---------- */
export type V3 = [number, number, number];
/** Gewicht freier Paare und Abstandsgesetz sind so gewählt, dass die Winkel von NH₃ und H₂O gut getroffen werden. */
export const FREI = 1.47, EXP = 6;
const STAERKE = 60;
export const abstossungsEnergie = (p: V3[], bindend: number) => {
  let E = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) E += ((i < bindend ? 1 : FREI) * (j < bindend ? 1 : FREI)) / Math.max(0.05, Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1], p[i][2] - p[j][2])) ** EXP;
  return E;
};
/** Günstigste Anordnung aus mehreren zufälligen Starts. Bei fünf und sechs Paaren gibt es auch ungünstige Zwischenlagen. */
export function besteAnordnung(bindend: number, frei: number, zufall = Math.random): V3[] {
  let beste: V3[] = [], E = Infinity;
  for (let s = 0; s < 14; s++) {
    const p = zufallsPunkte(bindend + frei, zufall); let w = 0.06;
    for (let i = 0; i < 700; i++) { abstossen(p, bindend, w); if (i > 150) w *= 0.988; }
    const e = abstossungsEnergie(p, bindend);
    if (e < E - 1e-9) { E = e; beste = p; }
  }
  return beste;
}
/** Ein Schritt: Punkte auf der Kugel stoßen sich ab. Gibt die größte Verschiebung zurück. */
export function abstossen(p: V3[], bindend: number, weite: number) {
  const w = (i: number) => (i < bindend ? 1 : FREI), kraft = p.map(() => [0, 0, 0] as V3);
  for (let i = 0; i < p.length; i++) for (let j = 0; j < p.length; j++) if (i !== j) {
    const d = [0, 1, 2].map((k) => p[i][k] - p[j][k]), r = Math.max(0.05, Math.hypot(...d)), f = (w(i) * w(j) * STAERKE) / r ** (EXP + 2);
    for (let k = 0; k < 3; k++) kraft[i][k] += d[k] * f;
  }
  let max = 0;
  p.forEach((q, i) => {
    const f = kraft[i], s = f[0] * q[0] + f[1] * q[1] + f[2] * q[2], t = f.map((x, k) => x - s * q[k]), n = Math.hypot(...t), schritt = Math.min(weite, n * weite);
    if (n < 1e-9) return;
    const neu = q.map((x, k) => x + (t[k] / n) * schritt), l = Math.hypot(...neu);
    p[i] = neu.map((x) => x / l) as V3; max = Math.max(max, schritt);
  });
  return max;
}
export const winkel = (a: V3, b: V3) => (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b))))) * 180) / Math.PI;
export const zufallsPunkte = (n: number, zufall = Math.random): V3[] => Array.from({ length: n }, () => { const z = zufall() * 2 - 1, a = zufall() * 6.283, s = Math.sqrt(1 - z * z); return [s * Math.cos(a), z, s * Math.sin(a)]; });
/** [bindende Paare, freie Paare] → Name, ideale Winkel, Beispiel */
export const FORMEN: Record<string, { name: string; ideal: string; beispiel: string }> = {
  '2-0': { name: 'linear', ideal: '180°', beispiel: 'CO₂ (zwei Doppelbindungen zählen wie zwei Paare)' }, '3-0': { name: 'trigonal planar', ideal: '120°', beispiel: 'BF₃' }, '2-1': { name: 'gewinkelt', ideal: 'unter 120°', beispiel: 'SO₂, O₃' },
  '4-0': { name: 'tetraedrisch', ideal: '109,5°', beispiel: 'CH₄' }, '3-1': { name: 'trigonal pyramidal', ideal: 'unter 109,5°', beispiel: 'NH₃ mit 106,7°' }, '2-2': { name: 'gewinkelt', ideal: 'unter 109,5°', beispiel: 'H₂O mit 104,5°' },
  '5-0': { name: 'trigonal bipyramidal', ideal: '90° und 120°', beispiel: 'PCl₅' }, '4-1': { name: 'wippenförmig', ideal: 'unter 90° und 120°', beispiel: 'SF₄' }, '3-2': { name: 'T-förmig', ideal: 'unter 90°', beispiel: 'ClF₃' }, '2-3': { name: 'linear', ideal: '180°', beispiel: 'XeF₂' },
  '6-0': { name: 'oktaedrisch', ideal: '90°', beispiel: 'SF₆' }, '5-1': { name: 'quadratisch pyramidal', ideal: 'unter 90°', beispiel: 'BrF₅' }, '4-2': { name: 'quadratisch planar', ideal: '90°', beispiel: 'XeF₄' },
};

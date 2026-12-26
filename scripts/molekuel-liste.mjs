/** Moleküle mit ihrer PubChem-Kennung (CID). */
export const MOLEKUEL_CIDS = {
  h2: 783, o2: 977, n2: 947, cl2: 24526, hcl: 313, hf: 14917, co: 281, h2o: 962, h2s: 402, co2: 280, so2: 1119, o3: 24823, nh3: 222, ch4: 297, bf3: 6356, ccl4: 5943, pcl5: 24819, sf6: 17358,
  ethan: 6324, propan: 6334, butan: 7843, isobutan: 6360, cyclohexan: 8078, ethen: 6325, propen: 8252, 'cis-2-buten': 5287573, 'trans-2-buten': 62695, ethin: 6326,
  benzol: 241, toluol: 1140, phenol: 996, naphthalin: 931, styrol: 7501,
  methanol: 887, ethanol: 702, glycerin: 753, dimethylether: 8254, methanal: 712, ethanal: 177, aceton: 180, ameisensaeure: 284, essigsaeure: 176, ethylacetat: 8857,
  glucose: 5793, 'l-alanin': 5950, 'd-alanin': 71080, glycin: 750, harnstoff: 1176, koffein: 2519, acetylsalicylsaeure: 2244, vanillin: 1183,
};
const G = Math.PI / 180;
const gewinkelt = (m, l, r, w) => [[m, 0, 0, 0], [l, r * Math.sin((w / 2) * G), -r * Math.cos((w / 2) * G), 0], [l, -r * Math.sin((w / 2) * G), -r * Math.cos((w / 2) * G), 0]];
const zwei = (a, b, r) => [[a, -r / 2, 0, 0], [b, r / 2, 0, 0]];
const tetra = (m, l, r) => { const k = r / Math.sqrt(3); return [[m, 0, 0, 0], [l, k, k, k], [l, -k, -k, k], [l, -k, k, -k], [l, k, -k, -k]]; };
/** Pyramide aus Bindungslänge und Bindungswinkel: sin(Neigung zur Achse) = 2/√3 · sin(w/2) */
const pyramide = (m, l, r, w) => { const s = (2 / Math.sqrt(3)) * Math.sin((w / 2) * G), c = Math.sqrt(1 - s * s); return [[m, 0, 0, 0], ...[0, 120, 240].map((a) => [l, r * s * Math.cos(a * G), -r * c, r * s * Math.sin(a * G)])]; };
/** Gemessene Bindungslängen (Å) und Winkel kleiner Moleküle: NIST CCCBDB, Experimental Geometries. Reihenfolge der Atome wie bei PubChem. */
export const GEMESSEN = {
  h2: zwei('H', 'H', 0.741), o2: zwei('O', 'O', 1.208), n2: zwei('N', 'N', 1.098), cl2: zwei('Cl', 'Cl', 1.988), hcl: zwei('Cl', 'H', 1.275), hf: zwei('F', 'H', 0.917), co: zwei('O', 'C', 1.128),
  h2o: gewinkelt('O', 'H', 0.958, 104.5), h2s: gewinkelt('S', 'H', 1.336, 92.1), so2: gewinkelt('S', 'O', 1.432, 119.5),
  o3: gewinkelt('O', 'O', 1.278, 116.8),
  co2: [['O', -1.162, 0, 0], ['O', 1.162, 0, 0], ['C', 0, 0, 0]],
  bf3: [[1, 90], [1, 210], [1, 330]].map(([, a]) => ['F', 1.307 * Math.cos(a * G), 1.307 * Math.sin(a * G), 0]).concat([['B', 0, 0, 0]]),
  pcl5: [['Cl', 0, 2.124, 0], ['Cl', 0, -2.124, 0], ...[0, 120, 240].map((a) => ['Cl', 2.02 * Math.cos(a * G), 0, 2.02 * Math.sin(a * G)]), ['P', 0, 0, 0]],
  sf6: [['S', 0, 0, 0], ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v) => ['F', ...v.map((x) => x * 1.561)])],
  nh3: pyramide('N', 'H', 1.012, 106.7), ch4: tetra('C', 'H', 1.087), ccl4: (([m, ...l]) => [...l, m])(tetra('C', 'Cl', 1.767)),
};

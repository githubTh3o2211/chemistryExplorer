// Holt Stoffdaten aus öffentlichen Quellen und legt sie als JSON unter src/data ab.
// Nur nötig, wenn Elemente oder Moleküle dazukommen: Die Anwendung selbst stellt keine Netzanfragen.
//  - PubChem Periodic Table und PUG REST (NIH): Elementdaten, 2D- und 3D-Strukturen
//  - NIST Atomic Weights and Isotopic Compositions: Atommassen und Isotope
//  - Kovalenzradien: Cordero et al., Dalton Trans. 2008, 2832 (übernommen aus der Tabelle im Projekt ASE)
// Es werden keine persönlichen Daten gesendet.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MOLEKUEL_CIDS, GEMESSEN } from './molekuel-liste.mjs';

const CACHE = '.cache/daten';
mkdirSync(CACHE, { recursive: true });
const AGENT = 'Mozilla/5.0 (compatible; chemistry-explorer-data/1.0)';
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
async function hole(url, datei) {
  const p = `${CACHE}/${datei}`;
  if (existsSync(p)) return readFileSync(p, 'utf8');
  for (let v = 0; ; v++) {
    const r = await fetch(url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(30_000) });
    if (r.ok) { const t = await r.text(); writeFileSync(p, t); await warte(500); return t; }
    if (r.status === 404) return null;
    if (v >= 4) throw new Error(`${r.status} ${url}`);
    await warte(800 * 2 ** v);
  }
}

/* ---------- Elemente ---------- */
const tabelle = JSON.parse(await hole('https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON', 'pt.json'));
const spalten = tabelle.Table.Columns.Column;
const nist = (await hole('https://physics.nist.gov/cgi-bin/Compositions/stand_alone.pl?ele=&ascii=ascii2&isotype=some', 'nist.txt')).replace(/<[^>]*>|&nbsp;/g, ' ');
const ase = await hole('https://gitlab.com/ase/ase/-/raw/master/ase/data/__init__.py', 'ase.py');

const isotope = {}, massen = {};
for (const block of nist.split(/Atomic Number = /).slice(1)) {
  const f = (n) => new RegExp(`${n} = *([^\\n]*)`).exec(block)?.[1].trim() ?? '';
  const z = parseInt(block), zahl = (s) => parseFloat(s.replace(/\(.*/, ''));
  massen[z] ??= f('Standard Atomic Weight');
  const anteil = zahl(f('Isotopic Composition'));
  if (anteil > 0) (isotope[z] ??= []).push([parseInt(f('Mass Number')), anteil]);
}
// Für Elemente mit Massenintervall gelten die gerundeten IUPAC-Werte.
const GERUNDET = { 1: 1.008, 3: 6.94, 5: 10.81, 6: 12.011, 7: 14.007, 8: 15.999, 12: 24.305, 14: 28.085, 16: 32.06, 17: 35.45, 18: 39.95, 35: 79.904, 81: 204.38, 82: 207.2 };
const radienText = /covalent_radii = np\.array\(\s*\[([\s\S]*?)\]\s*,?\s*\)/.exec(ase)?.[1] ?? '';
const radien = radienText.split('\n').map((z) => /^\s*(_R_\w+|missing|[\d.]+)/.exec(z)?.[1]).filter(Boolean).map((x) => (/^[_m]/.test(x) ? null : Math.round(parseFloat(x) * 100)));

if (radien[1] !== 31 || radien[92] !== 196) throw new Error('Radientabelle nicht lesbar');
const EDEL = { He: '1s2', Ne: '1s2 2s2 2p6' };
EDEL.Ar = EDEL.Ne + ' 3s2 3p6'; EDEL.Kr = EDEL.Ar + ' 3d10 4s2 4p6'; EDEL.Xe = EDEL.Kr + ' 4d10 5s2 5p6'; EDEL.Rn = EDEL.Xe + ' 4f14 5d10 6s2 6p6';
/* Korrekturen an der PubChem-Tabelle, jeweils nach NIST (Ground Levels and Ionization Energies) */
const KONFIG = { 103: '[Rn]5f14 7s2 7p1' };
const KATEGORIE = {
  'Alkali metal': 'alkalimetall', 'Alkaline earth metal': 'erdalkalimetall', 'Transition metal': 'uebergangsmetall', 'Post-transition metal': 'metall',
  Metalloid: 'halbmetall', Nonmetal: 'nichtmetall', Halogen: 'halogen', 'Noble gas': 'edelgas', Lanthanide: 'lanthanoid', Actinide: 'actinoid',
};
const elemente = tabelle.Table.Row.map(({ Cell }) => {
  const c = Object.fromEntries(spalten.map((s, i) => [s, Cell[i]])), z = Number(c.AtomicNumber), num = (s) => (s === '' ? null : Number(s));
  const roh = (KONFIG[z] ?? c.ElectronConfiguration).replace(/\(.*\)/, '').trim();
  const kern = /^\[(\w+)\]/.exec(roh)?.[1];
  const rest = roh.replace(/^\[\w+\]/, '').trim().split(/\s+/).sort((a, b) => a[0] - b[0] || 'spdf'.indexOf(a[1]) - 'spdf'.indexOf(b[1]));
  const iso = isotope[z]?.sort((a, b) => b[1] - a[1]) ?? null;
  const m = GERUNDET[z] ?? parseFloat((massen[z] ?? '').replace(/^\[.*/, '').replace(/\(.*/, ''));
  const masse = Number.isFinite(m) && iso ? m : null;
  return {
    z, symbol: c.Symbol, masse: masse ?? Math.round(Number(c.AtomicWeight)), radioaktiv: masse === null || [83].includes(z) || (z >= 84 && z !== 90 && z !== 92 && z !== 91 ? true : [90, 91, 92].includes(z)),
    massenzahl: masse === null, konfig: { kern: kern ?? null, rest }, voll: [...(kern ? EDEL[kern].split(' ') : []), ...rest],
    kategorie: z === 84 ? 'metall' : KATEGORIE[c.GroupBlock], en: num(c.Electronegativity), ie: num(c.IonizationEnergy), ea: num(c.ElectronAffinity),
    radius: radien[z] ?? null, ox: z >= 104 ? [] : c.OxidationStates.split(',').map((x) => Number(x.trim().replace('+', ''))),
    zustand: z >= 104 ? 'unbekannt' : { Solid: 'fest', Liquid: 'fluessig', Gas: 'gasfoermig' }[c.StandardState], schmelz: num(c.MeltingPoint), siede: num(c.BoilingPoint), dichte: num(c.Density),
    isotope: iso ?? [[Math.round(Number(c.AtomicWeight)), null]],
  };
});
for (const e of elemente) {
  const n = e.voll.reduce((s, t) => s + Number(t.slice(2)), 0);
  if (n !== e.z) throw new Error(`${e.symbol}: Konfiguration hat ${n} Elektronen`);
}
writeFileSync('src/data/elemente.json', '[\n' + elemente.map((e) => JSON.stringify(e)).join(',\n') + '\n]\n');

/* ---------- Moleküle ---------- */
function sdf(t) {
  const z = t.split('\n'), na = parseInt(z[3].slice(0, 3)), nb = parseInt(z[3].slice(3, 6));
  const atome = z.slice(4, 4 + na).map((l) => ({ el: l.slice(31, 34).trim(), p: [l.slice(0, 10), l.slice(10, 20), l.slice(20, 30)].map(Number) }));
  const bindungen = z.slice(4 + na, 4 + na + nb).map((l) => [parseInt(l.slice(0, 3)) - 1, parseInt(l.slice(3, 6)) - 1, parseInt(l.slice(6, 9)), parseInt(l.slice(9, 12)) || 0]);
  const ladung = {};
  for (const l of z) if (l.startsWith('M  CHG')) { const w = l.trim().split(/\s+/).slice(3).map(Number); for (let i = 0; i < w.length; i += 2) ladung[w[i] - 1] = w[i + 1]; }
  return { atome, bindungen, ladung };
}
const aus = {}, liste = Object.entries(MOLEKUEL_CIDS), r3 = (x) => Math.round(x * 1e4) / 1e4;
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let e; (e = liste.shift());) {
    const [id, cid] = e, u = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cid}/SDF?record_type=`;
    const flach = sdf(await hole(u + '2d', `${cid}-2d.sdf`));
    let raum = GEMESSEN[id] ? { atome: GEMESSEN[id].map(([el, ...p]) => ({ el, p })) } : null;
    if (!raum) { const t = await hole(u + '3d', `${cid}-3d.sdf`); if (!t) throw new Error(`${id}: keine 3D-Struktur`); raum = sdf(t); }
    if (raum.atome.map((a) => a.el).join() !== flach.atome.map((a) => a.el).join()) throw new Error(`${id}: Atomfolge ${raum.atome.map((a) => a.el)} / ${flach.atome.map((a) => a.el)}`);
    aus[id] = {
      cid, gemessen: !!GEMESSEN[id], el: flach.atome.map((a) => a.el), raum: raum.atome.map((a) => a.p.map(r3)), flach: flach.atome.map((a) => a.p.slice(0, 2).map(r3)),
      bindungen: flach.bindungen, ...(Object.keys(flach.ladung).length ? { ladung: flach.ladung } : {}),
    };
  }
}));
writeFileSync('src/data/strukturen.json', '{\n' + Object.keys(MOLEKUEL_CIDS).map((k) => `${JSON.stringify(k)}:${JSON.stringify(aus[k])}`).join(',\n') + '\n}\n');
console.log(`${elemente.length} Elemente, ${Object.keys(aus).length} Moleküle`);

import { describe, expect, it } from 'vitest';
import { besetzung, ionisiere, istEdelgas, kaestchen, schalen } from '@/chemistry/atom';
import { bindungsart, besteAnordnung, ionischerAnteil, winkel, ZWEIATOMIG, morse, morseA } from '@/chemistry/bindung';
import { Far, NA, R, kB } from '@/chemistry/constants';
import { gleicheAus, istAusgeglichen, leseGleichung, massenanteile, molareMasse, schoen, schoeneGleichung, summe, texFormel, zaehle } from '@/chemistry/formel';
import { AUFGABEN } from '@/chemistry/gleichungen';
import { SIEDEPUNKTE, abstand, aromatischeRinge, bindungswinkel, funktionelleGruppen, kette, nachbarn, summenformel } from '@/chemistry/molekuel';
import { HALBZELLEN, PROZESSE, boltzmannAnteil, faraday, gibbs, halbzelle, idealerDruck, n2o4Gleichgewicht, nernst, umschlagT } from '@/chemistry/prozesse';
import { PKS, PROBEN, TITRANDEN, anteile, berechnePH, protolysegrad, titriere, verduenne } from '@/chemistry/saeure-base';
import { hydrogenLine } from '@/chemistry/quantum';
import { elementVon, elemente, konfigText } from '@/data/elemente';
import { molekuele, molekuelById } from '@/data/molekuele';
import { FORMEN_R, reaktionen } from '@/data/reaktionen';
import { zustandBei, FILTER } from '@/modules/periodic-table/filter';

const el = (s: string) => elementVon.get(s)!;

describe('Periodensystem', () => {
  it('118 Elemente mit vollständigen, stimmigen Grunddaten', () => {
    expect(elemente.map((e) => e.z)).toEqual(Array.from({ length: 118 }, (_, i) => i + 1));
    expect(new Set(elemente.map((e) => e.symbol)).size).toBe(118);
    expect(new Set(elemente.map((e) => e.name)).size).toBe(118);
    for (const e of elemente) {
      expect(e.schalen.reduce((a, b) => a + b, 0), e.symbol).toBe(e.z);
      expect(e.schalen.length, e.symbol).toBe(e.symbol === 'Pd' ? 4 : e.periode);
      for (const t of [e.name, e.verbindungen, e.eigenschaften, e.verwendung]) expect(t.length, e.symbol).toBeGreaterThan(1);
      if (e.schmelz && e.siede && !['C', 'As'].includes(e.symbol)) expect(e.siede, e.symbol).toBeGreaterThan(e.schmelz);
      const h = e.isotope.reduce((s, [, x]) => s + (x ?? 0), 0);
      if (h > 0) { expect(h, e.symbol).toBeCloseTo(1, 2); if (!e.massenzahl) expect(Math.abs(e.isotope.reduce((s, [A, x]) => s + A * (x ?? 0), 0) - e.masse), e.symbol).toBeLessThan(0.15); }
    }
  });
  it('Stichproben gegen Tabellenwerte', () => {
    expect(el('Fe')).toMatchObject({ z: 26, name: 'Eisen', gruppe: 8, periode: 4, kategorie: 'uebergangsmetall', zustand: 'fest' });
    expect(el('Fe').masse).toBeCloseTo(55.845, 3);
    expect(konfigText(el('Fe'))).toBe('[Ar] 3d⁶ 4s²');
    expect(konfigText(el('Cr'))).toBe('[Ar] 3d⁵ 4s¹');
    expect(el('F').en).toBeCloseTo(3.98, 2);
    expect(el('Cl').masse).toBeCloseTo(35.45, 1);
    expect(el('W').schmelz!).toBeGreaterThan(3600);
    expect([el('Hg').zustand, el('Br').zustand, el('N').zustand]).toEqual(['fluessig', 'fluessig', 'gasfoermig']);
    expect([el('La').gruppe, el('Lu').gruppe, el('He').gruppe, el('Og').gruppe]).toEqual([null, null, 18, 18]);
  });
  it('Filter liefern die bekannten Familien', () => {
    const f = (k: string) => elemente.filter(FILTER.find(([id]) => id === k)![2]).map((e) => e.symbol);
    expect(f('alkali')).toEqual(['Li', 'Na', 'K', 'Rb', 'Cs', 'Fr']);
    expect(f('erdalkali')).toEqual(['Be', 'Mg', 'Ca', 'Sr', 'Ba', 'Ra']);
    for (const s of ['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn']) expect(f('edelgas')).toContain(s);
    for (const s of ['F', 'Cl', 'Br', 'I']) expect(f('halogen')).toContain(s);
    expect(f('metall').length + f('nichtmetall').length + f('halbmetall').length).toBe(118);
  });
  it('Aggregatzustand folgt der Temperatur', () => {
    expect([zustandBei(el('Fe'), 298), zustandBei(el('Fe'), 2000), zustandBei(el('Fe'), 4000)]).toEqual(['fest', 'fluessig', 'gasfoermig']);
    expect(zustandBei(el('Hg'), 200)).toBe('fest');
    for (const e of elemente) if (e.zustand !== 'unbekannt') expect(zustandBei(e, 298), e.symbol).toBe(e.zustand);
  });
});

describe('Atome', () => {
  it('Ionen verlieren zuerst die äußersten Elektronen', () => {
    expect(schalen(ionisiere(el('Na'), 1))).toEqual([2, 8]);
    expect(istEdelgas(ionisiere(el('Cl'), -1))).toBe(true);
    expect(ionisiere(el('Fe'), 2)['4s'] ?? 0).toBe(0);
    expect(ionisiere(el('Fe'), 2)['3d']).toBe(6);
    expect(besetzung(el('O').voll)).toEqual({ '1s': 2, '2s': 2, '2p': 4 });
  });
  it('Hundsche Regel', () => { expect(kaestchen('p', 3)).toEqual([1, 1, 1]); expect(kaestchen('p', 4)).toEqual([2, 1, 1]); expect(kaestchen('d', 6)).toEqual([2, 1, 1, 1, 1]); });
  it('Balmer-Linie H-alpha', () => expect(Math.abs(hydrogenLine(2, 3) - 656.3)).toBeLessThan(0.5));
});

describe('Formeln und Gleichungen', () => {
  it('zählt Atome auch in Klammern, Hydraten und Ionen', () => {
    expect(zaehle('Ca(OH)2')).toEqual({ Ca: 1, O: 2, H: 2 });
    expect(zaehle('CuSO4·5H2O')).toEqual({ Cu: 1, S: 1, O: 9, H: 10 });
    expect(zaehle('SO4^2-')).toEqual({ S: 1, O: 4 });
    expect(zaehle('Fe₄[Fe(CN)₆]₃')).toEqual({ Fe: 7, C: 18, N: 18 });
    expect(zaehle('Na+')).toEqual({ Na: 1 });
  });
  it('molare Massen', () => {
    for (const [f, M] of [['H2O', 18.015], ['CO2', 44.009], ['NaCl', 58.44], ['C6H12O6', 180.156], ['CuSO4·5H2O', 249.68], ['Ca(OH)2', 74.093], ['H2SO4', 98.07]] as const) expect(molareMasse(f), f).toBeCloseTo(M, 1);
    expect(massenanteile('H2O').find((x) => x.symbol === 'O')!.anteil).toBeCloseTo(0.888, 3);
  });
  it('meldet Fehler verständlich', () => {
    expect(() => zaehle('Xx2')).toThrow(/kein Element/); expect(() => zaehle('Ca(OH2')).toThrow(/Klammer/); expect(() => zaehle('')).toThrow(/Formel/); expect(() => zaehle('h2o')).toThrow(/Groß/);
    expect(() => leseGleichung('H2 + O2')).toThrow(/Pfeil/); expect(() => gleicheAus(leseGleichung('H2 -> O2'))).toThrow(/ausgleichen/);
  });
  it('gleicht aus, mit kleinsten ganzen Zahlen', () => {
    for (const [a, b] of [['H2 + O2 -> H2O', '2 H₂ + O₂ → 2 H₂O'], ['C3H8 + O2 -> CO2 + H2O', 'C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O'], ['Fe2O3 + CO -> Fe + CO2', 'Fe₂O₃ + 3 CO → 2 Fe + 3 CO₂'], ['KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2', '2 KMnO₄ + 16 HCl → 2 KCl + 2 MnCl₂ + 8 H₂O + 5 Cl₂'], ['CO2 + H2O -> C6H12O6 + O2', '6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂']]) expect(schoeneGleichung(gleicheAus(leseGleichung(a)))).toBe(b);
    for (const a of AUFGABEN) { const g = leseGleichung(a.text); expect(istAusgeglichen(gleicheAus(g)), a.id).toBe(true); expect(istAusgeglichen(g), a.id).toBe(false); }
  });
  it('schreibt Formeln sauber', () => { expect(schoen('SO4^2-')).toBe('SO₄²⁻'); expect(texFormel('Ca(OH)2')).toBe('\\mathrm{Ca(OH)_{2}}'); });
});

describe('Moleküle', () => {
  it('Atome, Formel und Bindungen passen bei allen 51 zusammen', () => {
    expect(molekuele).toHaveLength(51);
    const V: Record<string, number> = { H: 1, C: 4, F: 1 };
    for (const m of molekuele) {
      const z: Record<string, number> = {}; for (const e of m.el) z[e] = (z[e] ?? 0) + 1;
      expect(z, m.id).toEqual(zaehle(m.formel));
      expect([m.raum.length, m.flach.length], m.id).toEqual([m.el.length, m.el.length]);
      m.el.forEach((e, i) => { const n = nachbarn(m, i).reduce((s, b) => s + b.ordnung, 0); if (V[e] && !m.ladung?.[i]) expect(n, `${m.id} ${e}${i}`).toBe(V[e]); });
      // Abstände gebundener Atome liegen nahe der Summe der Kovalenzradien
      for (const [a, b, o] of m.bindungen) { const soll = (el(m.el[a]).radius! + el(m.el[b]).radius!) / 100, d = abstand(m, a, b); expect(d / soll, `${m.id} ${m.el[a]}–${m.el[b]} (${o})`).toBeGreaterThan(0.72); expect(d / soll, `${m.id} ${m.el[a]}–${m.el[b]} (${o})`).toBeLessThan(1.45); }
      for (let i = 0; i < m.el.length; i++) for (let j = i + 1; j < m.el.length; j++) expect(abstand(m, i, j), `${m.id}: Atome ${i} und ${j}`).toBeGreaterThan(0.7);
    }
  });
  it('gemessene Geometrien', () => {
    const w = (id: string) => { const m = molekuelById.get(id)!, mitte = m.el.findIndex((_, i) => nachbarn(m, i).length > 1), n = nachbarn(m, mitte); return bindungswinkel(m, mitte, n[0].j, n[1].j); };
    expect(w('h2o')).toBeCloseTo(104.5, 0); expect(w('nh3')).toBeCloseTo(106.7, 0); expect(w('ch4')).toBeCloseTo(109.47, 1); expect(w('co2')).toBeCloseTo(180, 0); expect(w('bf3')).toBeCloseTo(120, 1); expect(w('so2')).toBeCloseTo(119.3, 0);
  });
  it('erkennt Aromaten und funktionelle Gruppen', () => {
    expect(aromatischeRinge(molekuelById.get('benzol')!)).toHaveLength(1); expect(aromatischeRinge(molekuelById.get('naphthalin')!)).toHaveLength(2); expect(funktionelleGruppen(molekuelById.get('naphthalin')!).map((x) => x.name)).toEqual(['Aromatischer Ring']); expect(aromatischeRinge(molekuelById.get('cyclohexan')!)).toHaveLength(0);
    const g = (id: string) => funktionelleGruppen(molekuelById.get(id)!).map((x) => x.name).join(' ');
    expect(g('ethanol')).toMatch(/Hydroxy|Alkohol/); expect(g('essigsaeure')).toMatch(/Carbox/); expect(g('ethylacetat')).toMatch(/Ester/); expect(g('aceton')).toMatch(/Keto|Carbonyl/); expect(g('ethanal')).toMatch(/Aldehyd/);
  });
  it('homologe Reihen haben die richtige Summenformel', () => {
    for (let n = 2; n <= 10; n++) { expect(summenformel(kette(n, 'alkan').el)).toBe(`C${n}H${2 * n + 2}`); expect(summenformel(kette(n, 'alken').el)).toBe(`C${n}H${2 * n}`); expect(summenformel(kette(n, 'alkin').el)).toBe(`C${n}H${2 * n - 2}`); }
    for (const r of Object.values(SIEDEPUNKTE)) { const v = r.filter((x): x is number => x !== null); for (let i = 1; i < v.length; i++) expect(v[i]).toBeGreaterThan(v[i - 1]); }
  });
});

describe('Bindungen und Geometrie', () => {
  it('Bindungsart nach Elektronegativität', () => {
    expect(bindungsart(0, false)).toMatch(/unpolar/); expect(bindungsart(el('Cl').en! - el('H').en!, false)).toMatch(/^polare/); expect(bindungsart(el('Cl').en! - el('Na').en!, false)).toMatch(/Ionen/);
    expect(ionischerAnteil(el('Cl').en! - el('Na').en!)).toBeGreaterThan(0.6);
  });
  it('Morse-Kurve hat ihr Minimum bei der Bindungslänge', () => { for (const m of Object.values(ZWEIATOMIG)) { const f = (r: number) => morse(r, m.D, 0.02, m.r0); expect(f(m.r0)).toBeCloseTo(-m.D, 6); expect(f(m.r0 * 1.1)).toBeGreaterThan(-m.D); expect(morseA(m.D, m.we, 1)).toBeGreaterThan(0); } });
  it('VSEPR-Modell trifft Lehrbuchwinkel', () => {
    const kleinster = (b: number, f: number) => { const p = besteAnordnung(b, f), w: number[] = []; for (let i = 0; i < b; i++) for (let j = i + 1; j < b; j++) w.push(winkel(p[i], p[j])); return Math.min(...w); };
    expect(kleinster(2, 0)).toBeCloseTo(180, 0); expect(kleinster(3, 0)).toBeCloseTo(120, 0); expect(kleinster(4, 0)).toBeCloseTo(109.5, 0); expect(kleinster(6, 0)).toBeCloseTo(90, 0);
    expect(Math.abs(kleinster(3, 1) - 106.7)).toBeLessThan(1.5); expect(Math.abs(kleinster(2, 2) - 104.5)).toBeLessThan(1.5);
  });
});

describe('Reaktionen', () => {
  for (const r of reaktionen) it(`${r.id}: Gleichung ausgeglichen, kein Atom geht verloren`, () => {
    const g = leseGleichung(r.gleichung), l = summe(g.links);
    expect(istAusgeglichen(g)).toBe(true);
    const z: Record<string, number> = {}; for (const a of r.atome) z[a] = (z[a] ?? 0) + 1;
    r.schritte.forEach((s, i) => {
      const a = s.teile.flatMap((t) => t.atome);
      expect([...a].sort((x, y) => x - y), `Schritt ${i + 1}`).toEqual(r.atome.map((_, k) => k));
      for (const t of s.teile) { expect(FORMEN_R[t.form], t.form).toBeDefined(); expect(FORMEN_R[t.form].p.length, `${t.form} in Schritt ${i + 1}`).toBe(t.atome.length); }
    });
    // Das Bild zeigt ein Vielfaches der Gleichung, dazu ganze Wassermoleküle, die auf beiden Seiten stehen
    const passt = [1, 2, 3].some((f) => { const k = ((z.O ?? 0) - f * (l.O ?? 0)); return k >= 0 && Object.keys(z).every((e) => z[e] - f * (l[e] ?? 0) === (e === 'O' ? k : e === 'H' ? 2 * k : 0)); });
    expect(passt, JSON.stringify([z, l])).toBe(true);
    expect(Math.sign(r.dH)).toBe(['fotosynthese', 'elektrolyse'].includes(r.id) ? 1 : -1);
  });
});

describe('Säuren und Basen', () => {
  const pH = (id: string, f = 1) => berechnePH(verduenne(PROBEN.find((p) => p.id === id)!, f));
  it('bekannte pH-Werte', () => {
    expect(pH('salzsaeure')).toBeCloseTo(1, 2); expect(pH('natronlauge')).toBeCloseTo(13, 2); expect(pH('wasser')).toBeCloseTo(7, 6); expect(pH('regen')).toBeCloseTo(5.6, 1); expect(pH('ammoniak')).toBeCloseTo(11.1, 1); expect(pH('natron')).toBeCloseTo(8.3, 1); expect(pH('soda')).toBeCloseTo(11.65, 1);
    expect(berechnePH({ stark: 0, schwach: [{ c: 0.1, pKs: PKS.essig, z0: 0 }] })).toBeCloseTo(2.88, 2);
  });
  it('Verdünnen nähert sich 7, ohne darüber zu springen', () => { expect(pH('salzsaeure', 10)).toBeCloseTo(2, 2); expect(pH('salzsaeure', 1e7)).toBeLessThan(7); expect(pH('salzsaeure', 1e7)).toBeGreaterThan(6.9); expect(pH('natronlauge', 1e7)).toBeGreaterThan(7); });
  it('Titration', () => {
    const t = (id: string, v: number) => titriere(TITRANDEN.find((x) => x.id === id)!, 0.1, 25, 0.1, v);
    expect(t('hcl', 25)).toBeCloseTo(7, 2); expect(t('essig', 12.5)).toBeCloseTo(4.76, 1); expect(t('essig', 25)).toBeCloseTo(8.73, 1); expect(t('ammoniak', 25)).toBeCloseTo(5.28, 1);
  });
  it('Anteile summieren sich zu eins', () => { expect(anteile(PKS.phosphor, 7.21).reduce((a, b) => a + b)).toBeCloseTo(1, 12); expect(anteile(PKS.phosphor, 7.21)[1]).toBeCloseTo(0.5, 2); expect(protolysegrad(0.1, 4.756)).toBeCloseTo(0.0132, 3); });
});

describe('Energie, Gleichgewicht, Elektrochemie', () => {
  it('Gibbs-Energie', () => { const p = (id: string) => PROZESSE.find((x) => x.id === id)!; expect(umschlagT(p('eis').dH, p('eis').dS)).toBeCloseTo(273.2, 0); expect(umschlagT(p('verdampfen').dH, p('verdampfen').dS)).toBeCloseTo(373.2, 0); expect(gibbs(p('knallgas').dH, p('knallgas').dS, 298.15)).toBeCloseTo(-474.3, 0); expect(umschlagT(-100, 100)).toBeNull(); });
  it('Reaktionsenthalpien stimmen zwischen Reaktionen und Prozessen überein', () => expect(reaktionen.find((r) => r.id === 'wasser')!.dH).toBeCloseTo(PROZESSE.find((p) => p.id === 'knallgas')!.dH, 1));
  it('N₂O₄-Gleichgewicht: Le Chatelier und Massenwirkungsgesetz', () => {
    const a = n2o4Gleichgewicht(298.15, 5, 0.1), RT = (R * 298.15) / 100; expect(a.K).toBeCloseTo(0.147, 1); expect(((a.nNO2 * RT) / 5) ** 2 / ((a.nN2O4 * RT) / 5)).toBeCloseTo(a.K, 6);
    expect(n2o4Gleichgewicht(298, 1, 0.1).alpha).toBeLessThan(a.alpha); expect(n2o4Gleichgewicht(350, 5, 0.1).alpha).toBeGreaterThan(a.alpha);
  });
  it('Daniell-Element, Nernst, Faraday', () => {
    expect(halbzelle('Cu').E0 - halbzelle('Zn').E0).toBeCloseTo(1.104, 3); expect(nernst(0.342, 2, 0.1)).toBeCloseTo(0.342 - 0.0296, 4); expect(nernst(0.8, 1, 1)).toBe(0.8);
    expect(faraday(1, 3600, 2) * 63.546).toBeCloseTo(1.186, 2);
    const E = HALBZELLEN.map((h) => h.E0); expect([...E].sort((a, b) => a - b)).toEqual(E);
  });
  it('Gase und Konstanten', () => { expect(idealerDruck(1, 273.15, 22.414)).toBeCloseTo(1.01325, 4); expect(NA * kB).toBeCloseTo(R, 6); expect(Far).toBeCloseTo(NA * 1.602176634e-19, 2); expect(boltzmannAnteil(50, 310) / boltzmannAnteil(50, 300)).toBeCloseTo(1.91, 1); });
});

import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { RECHNER, rechnerById, startEingaben, type Eingaben } from '@/modules/calculations/loesungswege';

const loese = (id: string, e: Eingaben = {}) => { const r = rechnerById.get(id)!; return r.loese({ ...startEingaben(r), ...e }); };
/** [Rechner, Eingaben, erwarteter Wert] von Hand nachgerechnet */
const FAELLE: [string, Eingaben, number][] = [
  ['stoffmenge', { art: 'n', formel: 'H2O', m: '36' }, 1.9983], ['stoffmenge', { art: 'm', formel: 'NaCl', n: '0,5' }, 29.22], ['stoffmenge', { art: 'M', m: '88', n: '2' }, 44],
  ['molare-masse', { formel: 'Ca(OH)2' }, 74.093], ['molare-masse', { formel: 'CuSO4·5H2O' }, 249.68],
  ['teilchenzahl', { art: 'N', n: '0,5' }, 3.011e23], ['teilchenzahl', { art: 'n', N: '1,2e24' }, 1.9926],
  ['konzentration', { art: 'c', n: '0,25', V: '500' }, 0.5], ['konzentration', { art: 'n', c: '0,5', V: '200' }, 0.1], ['konzentration', { art: 'V', n: '0,1', c: '2' }, 50],
  ['massenkonzentration', { art: 'b', m: '4,5', V: '500' }, 9], ['massenkonzentration', { art: 'm', b: '9', V: '250' }, 2.25], ['massenkonzentration', { art: 'c', b: '9', formel: 'NaCl' }, 0.154],
  ['verduennung', { art: 'V1', c1: '2', c2: '0,1', V2: '500' }, 25], ['verduennung', { art: 'c2', c1: '2', V1: '50', V2: '500' }, 0.2],
  ['gasvolumen', { art: 'V', n: '1', t: '0', p: '1013,25' }, 22.414], ['gasvolumen', { art: 'n', V: '24', t: '20', p: '1013,25' }, 0.99768], ['gasvolumen', { art: 'p', n: '1', V: '22,414', t: '0' }, 1013.25],
  ['reaktionsgleichungen', { gleichung: 'C3H8 + O2 -> CO2 + H2O' }, 13], ['stoechiometrie', { gleichung: 'Mg + O2 -> MgO', von: '0', m: '10', zu: '2' }, 16.58], ['stoechiometrie', { gleichung: 'CH4 + O2 -> CO2 + H2O', von: '0', m: '16', zu: '1' }, 63.83],
  ['ph-wert', { art: 'ss', c: '0,01' }, 2], ['ph-wert', { art: 'ss', c: '1e-8' }, 6.978], ['ph-wert', { art: 'sb', c: '0,01' }, 12], ['ph-wert', { art: 'ws', c: '0,1', pK: '4,76' }, 2.883], ['ph-wert', { art: 'wb', c: '0,1', pKb: '4,75' }, 11.12], ['ph-wert', { art: 'h', pH: '3' }, 0.001],
  ['zusammensetzung', { formel: 'C6H12O6' }, 53.28],
];
describe('Rechner', () => {
  it('es sind elf', () => expect(RECHNER).toHaveLength(11));
  for (const [id, e, soll] of FAELLE) it(`${id} ${JSON.stringify(e)}`, () => {
    const l = loese(id, e);
    expect(Math.abs(l.wert / soll - 1), `${l.wert}`).toBeLessThan(0.002);
    // Alle sieben Teile sind gefüllt, und jeder LaTeX-Ausdruck lässt sich setzen
    expect(l.gegeben.length).toBeGreaterThan(0); expect(l.schritte.length).toBeGreaterThan(0);
    for (const t of [l.gesucht, l.formel, l.einsetzen, l.ergebnis, l.erklaerung]) { expect(t.length).toBeGreaterThan(1); expect(t).not.toMatch(/NaN|undefined/); }
    const tex = [l.formel, l.einsetzen, ...l.schritte.flatMap((s) => (s.latex ? [s.latex] : [])), ...[...l.gegeben, l.gesucht].flatMap((t) => [...t.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]))];
    for (const t of tex) expect(() => katex.renderToString(t, { throwOnError: true, strict: false }), t).not.toThrow();
  });
  it('erklärt falsche Eingaben, statt falsche Zahlen zu liefern', () => {
    for (const [id, e, m] of [['stoffmenge', { m: 'abc' }, /Zahl/], ['stoffmenge', { m: '-3' }, /größer als null/], ['stoffmenge', { formel: 'Qq' }, /kein Element/], ['konzentration', { V: '0' }, /größer als null/], ['verduennung', { c2: '5' }, /kleiner/], ['verduennung', { art: 'c2', V1: '900' }, /mindestens/], ['gasvolumen', { t: '-300' }, /absolute Nullpunkt/], ['ph-wert', { c: '500' }, /höchstens/], ['stoechiometrie', { zu: '0' }, /verschiedene/], ['reaktionsgleichungen', { gleichung: 'H2 + O2' }, /Pfeil/]] as [string, Eingaben, RegExp][]) expect(() => loese(id, e), id).toThrow(m);
  });
});

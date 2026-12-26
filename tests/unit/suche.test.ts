import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadAll } from '@/content/load';
import type { ThemaMeta } from '@/content/schema';
import { elemente } from '@/data/elemente';
import { Suche } from '@/services/suche';

const all = loadAll(resolve('content'));
const suche = new Suche(all.themen.map((t) => ({ ...t, versuche: t.versuche.map((v) => v.titel) })) as unknown as ThemaMeta[], all.bereiche, elemente);
const ids = (q: string, n = 5) => suche.suche(q).slice(0, n).map((t) => t.url.split('/').pop());

describe('Suche in Alltagssprache', () => {
  const faelle: [string, string][] = [
    ['Warum schwimmt Eis auf Wasser?', 'zwischenmolekulare-kraefte'], ['warum rostet mein Fahrrad', 'korrosion'], ['wie funktioniert ein Akku', 'batterien-akkus'], ['Batterie', 'batterien-akkus'],
    ['Warum ist Zitrone sauer', 'saeuren-und-basen'], ['ph wert', 'ph-wert'], ['pH-Wret', 'ph-wert'], ['Rotkohl', 'ph-wert'], ['plastik', 'polymere'], ['Kunststoff', 'polymere'], ['Kochsalz', 'ionenbindung'],
    ['mol', 'stoffmenge'], ['Avogadro', 'stoffmenge'], ['Katalysator', 'aktivierungsenergie'], ['Unordnung', 'entropie'], ['Benzol', 'aromaten'], ['Titration', 'neutralisation'], ['VSEPR', 'molekuelgeometrie'],
    ['Daniell', 'galvanische-zelle'], ['Wasser spalten mit Strom', 'elektrolyse'], ['Le Chatelier', 'gleichgewicht'], ['Kristallgitter', 'mineralien-kristalle'], ['Radiokarbon', 'isotope'], ['Warum leitet Metall Strom', 'metallbindung'],
  ];
  for (const [q, id] of faelle) it(q, () => { const t = ids(q); expect(t, JSON.stringify(t)).toContain(id); });
  it('findet Elemente über Namen, Symbol und mit Tippfehler', () => {
    expect(suche.suche('Eisen')[0]).toMatchObject({ art: 'Element', url: '/element/Fe' });
    expect(suche.suche('Au').map((t) => t.url)).toContain('/element/Au');
    expect(suche.suche('Natirum').map((t) => t.url)).toContain('/element/Na');
  });
  it('findet Formeln, Personen und Bereiche', () => {
    expect(suche.suche('Nernst-Gleichung').map((t) => t.art)).toContain('Formel');
    expect(suche.suche('Rutherford')[0]).toMatchObject({ art: 'Person', titel: 'Ernest Rutherford' });
    expect(suche.suche('Elektrochemie').map((t) => t.url)).toContain('/bereich/elektrochemie');
  });
  it('bleibt bei Unsinn und leerer Eingabe ruhig', () => { expect(suche.suche('xqzzv')).toEqual([]); expect(suche.suche('  ')).toEqual([]); });
});

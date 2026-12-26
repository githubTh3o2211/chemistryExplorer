import type { Bereich, ThemaMeta } from '../content/schema';
import type { Element } from '../data/elemente';

export interface Treffer { art: 'Thema' | 'Element' | 'Formel' | 'Person' | 'Bereich'; titel: string; info: string; url: string; bereich: string; punkte: number }
interface Eintrag extends Omit<Treffer, 'punkte'> { felder: { w: number; worte: string[] }[] }

const stopp = new Set(
  `aber alle allen alles als also am an anders auch auf aus bei beim bin bis bitte da damit dann das dass dein dem den der des die dies diese diesen dieser dieses dir doch du durch ein eine einem einen einer eines er erklaer erklaere erklaeren es etwas fuer gibt habe haben hat hier ich ihr im immer in ins ist ja kann kannst kein keine koennen macht man mehr mein mich mir mit muss nach nicht noch nur ob oder ohne sein sehr sich sie sind so soll ueber um und uns unser unsere unter viel vom von vor wann warum was weil welche welcher welches wenn wer werden weshalb wie wieso wieviel wir wird wo woher wohin zu zum zur funktioniert passiert eigentlich genau einfach`.split(/\s+/),
);
/** Alltagswörter, die in den Texten anders heißen. */
const synonyme: Record<string, string[]> = {
  schwimmt: ['wasserstoffbruecke'], eis: ['wasserstoffbruecke', 'gitter'], rost: ['korrosion'], rostet: ['korrosion', 'rost'], batterie: ['akku', 'galvanisch'], akku: ['batterie'], handy: ['akku'],
  sauer: ['saeure', 'ph'], essig: ['saeure'], zitrone: ['saeure', 'ph'], seife: ['base', 'lauge'], lauge: ['base'], magen: ['saeure'], feuer: ['verbrennung', 'aktivierungsenergie'], brennt: ['verbrennung'], flamme: ['verbrennung'],
  plastik: ['polymer', 'kunststoff'], kunststoff: ['polymer'], salz: ['ion', 'natriumchlorid'], kochsalz: ['ion', 'salz'], zucker: ['glucose'], alkohol: ['ethanol'], gold: ['edelmetall'], bunt: ['komplex', 'indikator'], farbe: ['indikator', 'komplex'],
  warm: ['exotherm'], kalt: ['endotherm'], waerme: ['enthalpie'], strom: ['elektronen', 'spannung'], luft: ['gas'], schneller: ['geschwindigkeit', 'katalysator'], berg: ['aktivierungsenergie'], unordnung: ['entropie'], kristall: ['gitter'],
  duft: ['ester', 'aromaten'], pflanze: ['fotosynthese'], photosynthese: ['fotosynthese'], blut: ['puffer'], loest: ['loeslichkeit'], mol: ['stoffmenge'],
};

export const normal = (s: string) =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/²/g, '2').replace(/³/g, '3').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const stamm = (w: string) => {
  for (const e of ['ungen', 'enden', 'ens', 'ern', 'ung', 'est', 'en', 'er', 'es', 'em', 'e', 'n', 's', 't'])
    if (w.length - e.length >= 4 && w.endsWith(e)) return w.slice(0, -e.length);
  return w;
};
export const worte = (s: string) => normal(s).split(' ').filter((w) => w && !stopp.has(w)).map(stamm);

/** Höchstens ein Tippfehler: einfügen, löschen, ersetzen oder zwei Nachbarn vertauschen. */
function fastGleich(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const passung = (q: string, w: string) => {
  if (q === w) return 1;
  if (q.length >= 3 && w.startsWith(q)) return 0.75;
  if (q.length >= 4 && w.includes(q)) return 0.55;
  if (w.length >= 5 && q.includes(w)) return 0.5;
  if (q.length >= 5 && w.length >= 5 && fastGleich(q, w)) return 0.45;
  return 0;
};

export class Suche {
  private index: Eintrag[] = [];
  private haeufigkeit = new Map<string, number>();
  constructor(themen: ThemaMeta[], bereiche: Bereich[], elemente: Element[] = []) {
    const personen = new Map<string, { rollen: string[]; thema: ThemaMeta }>();
    const add = (e: Omit<Eintrag, 'felder'>, felder: [number, string][]) =>
      this.index.push({ ...e, felder: felder.map(([w, t]) => ({ w, worte: [...new Set(worte(t))] })) });
    for (const t of themen) {
      add({ art: 'Thema', titel: t.titel, info: t.teaser, url: `/thema/${t.id}`, bereich: t.bereich }, [
        [6, t.titel], [4, t.stichworte.join(' ')], [3.2, t.fragen.join(' ')], [1.6, t.teaser], [1, t.was],
        [1.5, t.personen.map((p) => p.name).join(' ')], [1.4, [...t.versuche, ...t.simulationen.map((s) => s.titel)].join(' ')],
      ]);
      for (const f of t.formeln)
        add({ art: 'Formel', titel: f.name, info: f.aussage, url: `/formeln?f=${f.id}`, bereich: t.bereich }, [
          [5, f.name], [3, f.latex.replace(/\\(?:frac|cdot|left|right|text|mathrm|sqrt|,|;)/g, ' ').replace(/[{}_^]/g, '')], [1.2, f.aussage],
        ]);
      for (const p of t.personen) {
        const e = personen.get(p.name) ?? { rollen: [], thema: t };
        e.rollen.push(p.rolle);
        personen.set(p.name, e);
      }
    }
    for (const [name, { rollen, thema }] of personen)
      add({ art: 'Person', titel: name, info: rollen.join(' '), url: `/thema/${thema.id}`, bereich: thema.bereich }, [[6, name], [0.8, rollen.join(' ')]]);
    for (const e of elemente)
      add({ art: 'Element', titel: `${e.name} (${e.symbol})`, info: e.verwendung, url: `/element/${e.symbol}`, bereich: 'periodensystem' }, [[6, `${e.name} ${e.symbol}`], [0.8, `${e.eigenschaften} ${e.verwendung}`]]);
    for (const b of bereiche)
      add({ art: 'Bereich', titel: b.titel, info: b.beschreibung, url: `/bereich/${b.id}`, bereich: b.id }, [[5, b.titel], [1, b.beschreibung]]);
    for (const e of this.index)
      for (const w of new Set(e.felder.flatMap((f) => f.worte))) this.haeufigkeit.set(w, (this.haeufigkeit.get(w) ?? 0) + 1);
  }
  suche(text: string, max = 9): Treffer[] {
    let q = worte(text);
    if (!q.length) q = normal(text).split(' ').filter((w) => w.length > 2).map(stamm);
    if (!q.length) return [];
    const roh = new Set(normal(text).split(' '));
    const begriffe = [
      ...[...new Set(q)].map((w) => ({ w, faktor: 1 })),
      ...Object.entries(synonyme).filter(([k]) => roh.has(k)).flatMap(([, v]) => v.map((w) => ({ w: stamm(w), faktor: 0.55 }))),
    ];
    const N = this.index.length;
    const ganz = normal(text);
    return this.index
      .map(({ felder, ...e }) => {
        let punkte = 0, gefunden = 0;
        for (const { w, faktor } of begriffe) {
          let best = 0;
          for (const f of felder) for (const x of f.worte) {
            const p = passung(w, x);
            if (p) best = Math.max(best, p * f.w * Math.log(1 + N / (this.haeufigkeit.get(x) ?? 1)));
          }
          if (best && faktor === 1) gefunden++;
          punkte += best * faktor;
        }
        punkte *= 0.45 + 0.55 * (gefunden / new Set(q).size);
        if (normal(e.titel) === ganz) punkte *= 2;
        if (e.art === 'Thema') punkte *= 1.15;
        return { ...e, punkte };
      })
      .filter((t) => t.punkte > 2.2)
      .sort((a, b) => b.punkte - a.punkte)
      .slice(0, max);
  }
}

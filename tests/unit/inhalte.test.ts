import { existsSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { loadAll, parseYaml, topicFiles } from '@/content/load';
import { Thema } from '@/content/schema';
import { RECHNER } from '@/modules/calculations/loesungswege';
import { elementVon } from '@/data/elemente';
import { molekuelById } from '@/data/molekuele';
import { reaktionById, reaktionen } from '@/data/reaktionen';
import { startwerte, type SimDefinition } from '@/simulations/types';
import { evaluate } from '@/utils/expression';

const sims = import.meta.glob<{ default: SimDefinition }>('../../src/simulations/sim/*.tsx');
const lade = async (id: string) => (await sims[`../../src/simulations/sim/${id}.tsx`]()).default;
/** Mit THEMA=organik lassen sich einzelne Ordner oder Themen prüfen, ohne dass alle Querverweise schon stehen. */
const nur = process.env.THEMA?.split(',');
const dateien = topicFiles(resolve('content')).filter((f) => !nur || nur.includes(basename(dirname(f))) || nur.includes(basename(f, '.yaml')));

describe('Themen einzeln', () => {
  for (const datei of dateien) {
    const id = basename(datei, '.yaml');
    it(id, async () => {
      const t = parseYaml(datei, Thema), texte: string[] = [], links: [string, string][] = [];
      expect(t.id).toBe(id);
      expect(t.bereich).toBe(basename(dirname(datei)));
      // LaTeX und Verweise in allen Texten
      const sammle = (v: unknown): void => {
        if (typeof v === 'string') {
          for (const m of v.matchAll(/\$([^$]+)\$/g)) texte.push(m[1]);
          for (const m of v.matchAll(/\]\(([a-z]+):([^)]+)\)/g)) links.push([m[1], m[2]]);
          expect((v.match(/\$/g) ?? []).length % 2, `Dollarzeichen: ${v}`).toBe(0);
          expect(v, 'keine Gedankenstriche im Fließtext').not.toMatch(/ [–—] /);
        } else if (v && typeof v === 'object') Object.values(v).forEach(sammle);
      };
      sammle(t);
      for (const f of t.formeln) texte.push(f.latex, ...f.variablen.map((v) => v.s), ...(f.rechner ? [f.rechner.s] : []));
      for (const s of t.herleitung?.schritte ?? []) if (s.latex) texte.push(s.latex);
      for (const s of texte) expect(() => katex.renderToString(s, { throwOnError: true, strict: false }), s).not.toThrow();
      for (const [art, ziel] of links) {
        if (art === 'thema') { if (!nur) expect(topicFiles(resolve('content')).some((f) => basename(f, '.yaml') === ziel), `Thema ${ziel}`).toBe(true); }
        else if (art === 'element') expect(elementVon.has(ziel), `Element ${ziel}`).toBe(true);
        else if (art === 'molekuel') expect(molekuelById.has(ziel), `Molekül ${ziel}`).toBe(true);
        else if (art === 'reaktion') expect(reaktionById.has(ziel), `Reaktion ${ziel}`).toBe(true);
        else if (art === 'rechner') expect(RECHNER.some((r) => r.id === ziel), `Rechner ${ziel}`).toBe(true);
        else throw new Error(`Unbekannter Verweis ${art}:${ziel}`);
      }
      // Rechner in Formeln
      for (const f of t.formeln) if (f.rechner) {
        const v = Object.fromEntries(f.variablen.filter((x) => x.key).map((x) => [x.key!, x.wert!]));
        expect(Number.isFinite(evaluate(f.rechner.ausdruck, v) * f.rechner.faktor), f.id).toBe(true);
      }
      // Simulationen und Versuche
      for (const s of t.simulationen) expect(existsSync(resolve(`src/simulations/sim/${s.id}.tsx`)), s.id).toBe(true);
      for (const v of t.versuche) {
        const sim = v.sim ?? t.simulationen[0].id;
        expect(t.simulationen.some((s) => s.id === sim), v.titel).toBe(true);
        const d = await lade(sim), werte = { ...startwerte(d), ...v.werte };
        for (const [k, w] of Object.entries(v.werte)) {
          const p = d.params.find((x) => x.key === k);
          expect(p, `${v.titel}: Regler ${k} fehlt in ${sim}`).toBeDefined();
          if (p!.typ === 'regler') { expect(w, `${v.titel}: ${k}`).toBeTypeOf('number'); expect(w as number, `${v.titel}: ${k}`).toBeGreaterThanOrEqual(p!.min); expect(w as number, `${v.titel}: ${k}`).toBeLessThanOrEqual(p!.max); }
          if (p!.typ === 'auswahl') expect(p!.optionen.map((o) => o.wert), `${v.titel}: ${k}`).toContain(w);
          if (p!.typ === 'schalter') expect(w, `${v.titel}: ${k}`).toBeTypeOf('boolean');
          if (p!.wenn) expect(p!.wenn(werte), `${v.titel}: Regler ${k} ist bei diesen Werten unsichtbar`).toBe(true);
        }
        for (const m of d.werte?.(werte) ?? []) expect(m.wert, `${v.titel}: ${m.label}`).not.toMatch(/NaN|undefined|Infinity/);
      }
    });
  }
});

describe.skipIf(!!nur)('Inhalte im Ganzen', () => {
  it('Querverweise, Bereiche, Glossar und Lernpfade passen zusammen', () => {
    const { themen, bereiche, glossar, lernpfade } = loadAll(resolve('content')), ids = new Set(themen.map((t) => t.id));
    expect(bereiche).toHaveLength(10);
    for (const b of bereiche) expect(themen.filter((t) => t.bereich === b.id).length, b.id).toBeGreaterThanOrEqual(2);
    expect(glossar.length).toBeGreaterThan(60);
    expect(new Set(glossar.map((g) => g.begriff)).size).toBe(glossar.length);
    const imPfad = new Set(lernpfade.flatMap((l) => l.themen));
    for (const t of themen) expect(imPfad.has(t.id), `${t.id} steht in keinem Lernpfad`).toBe(true);
    const formeln = themen.flatMap((t) => t.formeln.map((f) => f.id));
    expect(new Set(formeln).size).toBe(formeln.length);
    for (const r of reaktionen) for (const t of r.themen) expect(ids.has(t), `Reaktion ${r.id}: ${t}`).toBe(true);
    for (const r of RECHNER) expect(ids.has(r.thema), `Rechner ${r.id}: ${r.thema}`).toBe(true);
  });
  it('jede Simulation wird von einem Thema benutzt', () => {
    const benutzt = new Set(loadAll(resolve('content')).themen.flatMap((t) => t.simulationen.map((s) => s.id)));
    expect(Object.keys(sims).map((p) => basename(p, '.tsx')).filter((id) => !benutzt.has(id))).toEqual([]);
  });
});

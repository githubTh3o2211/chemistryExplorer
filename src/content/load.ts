import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { Bereich, GlossarEintrag, Lernpfad, Thema } from './schema.ts';

/** Liest und prüft Inhalte. Läuft nur in Node (Build, Dev-Server, Tests), nie im Browser. */
export function parseYaml<T extends z.ZodType>(file: string, schema: T): z.output<T> {
  const result = schema.safeParse(parse(readFileSync(file, 'utf8')));
  if (!result.success) throw new Error(`Inhaltsfehler in ${file}\n${z.prettifyError(result.error)}`);
  return result.data;
}
export const topicFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(join(dir, d.name)).filter((f) => f.endsWith('.yaml')).map((f) => join(dir, d.name, f)));

export function loadAll(dir: string) {
  const bereiche = parseYaml(join(dir, 'bereiche.yaml'), z.array(Bereich));
  const glossar = parseYaml(join(dir, 'glossar.yaml'), z.array(GlossarEintrag));
  const lernpfade = parseYaml(join(dir, 'lernpfade.yaml'), z.array(Lernpfad));
  const order = new Map(bereiche.map((b, i) => [b.id, i]));
  const themen = topicFiles(dir).map((f) => parseYaml(f, Thema));
  themen.sort((a, b) => (order.get(a.bereich) ?? 99) - (order.get(b.bereich) ?? 99) || a.grad - b.grad || a.titel.localeCompare(b.titel, 'de'));

  const ids = new Set(themen.map((t) => t.id)), fehler: string[] = [];
  if (ids.size !== themen.length) fehler.push('Doppelte Themen-ID');
  for (const t of themen) {
    if (!order.has(t.bereich)) fehler.push(`${t.id}: unbekannter Bereich "${t.bereich}"`);
    for (const v of t.verbindungen) if (!ids.has(v.zu)) fehler.push(`${t.id}: Verbindung zu unbekanntem Thema "${v.zu}"`);
  }
  for (const g of glossar) if (g.thema && !ids.has(g.thema)) fehler.push(`Glossar "${g.begriff}": unbekanntes Thema "${g.thema}"`);
  for (const l of lernpfade) for (const t of l.themen) if (!ids.has(t)) fehler.push(`Lernpfad "${l.id}": unbekanntes Thema "${t}"`);
  if (fehler.length) throw new Error('Inhaltsfehler:\n' + fehler.join('\n'));
  return { bereiche, themen, glossar, lernpfade };
}

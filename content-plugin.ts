import { normalizePath, type Plugin } from 'vite';
import { handleProgress } from './backend/progress-api.mjs';
import { loadAll, parseYaml } from './src/content/load.ts';
import { Thema, type ThemaMeta } from './src/content/schema.ts';

/**
 * Macht aus content/**\/*.yaml geprüfte JavaScript-Module.
 * Ein ungültiges Modul bricht den Build mit einer lesbaren Meldung ab.
 *  - virtual:inhalte   Metadaten aller Themen (klein, sofort geladen)
 *  - virtual:formeln   vollständige Formelsammlung (bei Bedarf geladen)
 *  - virtual:wissen    Glossar (bei Bedarf geladen)
 *  - virtual:fragen    alle Quizfragen für den gemischten Test (bei Bedarf geladen)
 */
export function contentPlugin(dir: string): Plugin {
  const virtual = ['virtual:inhalte', 'virtual:formeln', 'virtual:wissen', 'virtual:fragen'];
  const root = normalizePath(dir);
  return {
    name: 'chemie-content',
    enforce: 'pre',
    resolveId: (id) => (virtual.includes(id) ? '\0' + id : undefined),
    load(id) {
      const js = (o: object) => Object.entries(o).map(([k, v]) => `export const ${k} = ${JSON.stringify(v)};`).join('\n');
      if (id.startsWith('\0virtual:')) {
        const all = loadAll(dir);
        if (id.endsWith('inhalte')) {
          const themen: ThemaMeta[] = all.themen.map((t) => ({
            id: t.id, titel: t.titel, bereich: t.bereich, grad: t.grad, teaser: t.teaser, stichworte: t.stichworte, fragen: t.fragen,
            personen: t.personen, simulationen: t.simulationen, verbindungen: t.verbindungen, was: t.was,
            formeln: t.formeln.map(({ id, name, latex, aussage }) => ({ id, name, latex, aussage })),
            versuche: t.versuche.map((v) => v.titel), anzahlFragen: t.quiz.length,
          }));
          return js({ bereiche: all.bereiche, themen, lernpfade: all.lernpfade });
        }
        if (id.endsWith('formeln'))
          return js({ formeln: all.themen.flatMap((t) => t.formeln.map((f) => ({ ...f, thema: t.id, bereich: t.bereich }))) });
        if (id.endsWith('fragen')) return js({ fragen: all.themen.flatMap((t) => t.quiz.map((q, i) => ({ ...q, id: `${t.id}-${i}`, thema: t.id, bereich: t.bereich }))) });
        return js({ glossar: all.glossar });
      }
      const file = normalizePath(id.split('?')[0]);
      if (file.endsWith('.yaml') && file.startsWith(root)) return `export default ${JSON.stringify(parseYaml(file, Thema))};`;
    },
    configureServer(server) {
      server.watcher.add(dir);
      server.watcher.on('all', (_e, file) => {
        if (!normalizePath(file).startsWith(root)) return;
        server.moduleGraph.invalidateAll();
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}

/** Im Entwicklungsmodus übernimmt Vite die Speicher-Schnittstelle des Produktionsservers. */
export function progressPlugin(file: string): Plugin {
  return {
    name: 'chemie-progress',
    configureServer(server) {
      server.middlewares.use('/api/fortschritt', (req, res) => void handleProgress(req, res, file));
    },
  };
}

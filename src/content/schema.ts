import { z } from 'zod';

/** Einheitliches Datenformat aller Inhaltsmodule. Beschreibung: docs/neue-inhalte.md */
const slug = z.string().regex(/^[a-z0-9-]+$/, 'nur Kleinbuchstaben, Ziffern und Bindestriche');
const text = z.string().trim().min(1);
/** Leer bei Zahlen ohne Einheit, etwa beim pH-Wert */
const einheit = z.string().trim();

export const Quelle = z.strictObject({ titel: text, url: z.url({ protocol: /^https$/ }), hinweis: text.optional() });

export const Variable = z.strictObject({
  s: text.describe('Formelzeichen in LaTeX'),
  name: text,
  einheit: text.default('ohne Einheit'),
  key: z.string().regex(/^[a-zA-Z_]\w*$/).optional().describe('Name im Rechenausdruck'),
  wert: z.number().optional().describe('Startwert im Rechner'),
});

export const Formel = z.strictObject({
  id: slug, name: text, latex: text, aussage: text,
  variablen: z.array(Variable).min(1),
  gueltig: text.describe('Wann gilt die Formel, und was ist die genauere Definition?'),
  beispiel: text,
  rechner: z.strictObject({ ausdruck: text, s: text, einheit, faktor: z.number().default(1) }).optional(),
});

/** 1 leicht, 2 mittel, 3 schwer */
export const Grad = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export const Antwort = z.strictObject({ t: text, richtig: z.boolean().default(false), weil: text });
export const Frage = z.union([
  z.strictObject({ frage: text, grad: Grad.default(1), antworten: z.array(Antwort).min(2) }).refine((f) => f.antworten.filter((a) => a.richtig).length === 1, 'genau eine Antwort muss richtig sein'),
  z.strictObject({ frage: text, grad: Grad.default(2), ergebnis: z.number(), einheit, toleranz: z.number().positive().default(0.03), weil: text }),
]);
export const ParamWert = z.union([z.number(), z.string(), z.boolean()]);

export const Thema = z.strictObject({
  id: slug, titel: text, bereich: slug, grad: Grad, teaser: text,
  stichworte: z.array(text).min(3),
  fragen: z.array(text).min(1).describe('Alltagsfragen für die Suche'),
  personen: z.array(z.strictObject({ name: text, rolle: text })).default([]),
  simulationen: z.array(z.strictObject({ id: slug, titel: text })).min(1),
  was: text, warum: text, vorstellung: text, alltag: text, wissenschaft: text,
  formeln: z.array(Formel).min(1),
  herleitung: z.strictObject({
    titel: text, annahmen: z.array(text).min(1),
    schritte: z.array(z.strictObject({ text, latex: text.optional() })).min(2),
    ergebnis: text,
  }).optional(),
  fehler: z.array(z.strictObject({ falsch: text, richtig: text })).min(2),
  gefahr: text.optional().describe('Sachlicher Sicherheitshinweis'),
  versuche: z.array(z.strictObject({ titel: text, sim: slug.optional(), auftrag: text, werte: z.record(z.string(), ParamWert), beobachtung: text })).min(2),
  quiz: z.array(Frage).min(3).max(6),
  quellen: z.array(Quelle).min(2),
  verbindungen: z.array(z.strictObject({ zu: slug, warum: text })).min(1),
});

export const Bereich = z.strictObject({ id: slug, titel: text, beschreibung: text });
export const GlossarEintrag = z.strictObject({ begriff: text, erklaerung: text, thema: slug.optional() });
export const Lernpfad = z.strictObject({ id: slug, titel: text, grad: Grad, beschreibung: text, themen: z.array(slug).min(3) });

export type Thema = z.infer<typeof Thema>;
export type Formel = z.infer<typeof Formel>;
export type Frage = z.infer<typeof Frage>;
export type Grad = z.infer<typeof Grad>;
export type Bereich = z.infer<typeof Bereich>;
export type GlossarEintrag = z.infer<typeof GlossarEintrag>;
export type Lernpfad = z.infer<typeof Lernpfad>;
export type ParamWert = z.infer<typeof ParamWert>;

/** Leichtgewichtige Metadaten, die beim Start der Anwendung geladen werden. */
export type ThemaMeta = Pick<Thema, 'id' | 'titel' | 'bereich' | 'grad' | 'teaser' | 'stichworte' | 'fragen' | 'personen' | 'simulationen' | 'verbindungen' | 'was'>
  & { formeln: Pick<Formel, 'id' | 'name' | 'latex' | 'aussage'>[]; versuche: string[]; anzahlFragen: number };
export type FormelMitThema = Formel & { thema: string; bereich: string };
export type FrageMitThema = Frage & { id: string; thema: string; bereich: string };

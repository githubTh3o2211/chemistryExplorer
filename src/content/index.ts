import type { CSSProperties } from 'react';
import { bereiche, lernpfade, themen } from 'virtual:inhalte';
import type { Grad, Thema } from './schema';

export { bereiche, lernpfade, themen };
export const themaById = new Map(themen.map((t) => [t.id, t]));
export const bereichById = new Map(bereiche.map((b) => [b.id, b]));
export const REFERENZ = ['atombau', 'atombindung', 'reaktionsablauf', 'ph-wert', 'galvanische-zelle'];
export const GRAD: Record<Grad, string> = { 1: 'Einstieg', 2: 'Aufbau', 3: 'Vertiefung' };

const files = import.meta.glob<{ default: Thema }>('../../content/*/*.yaml');
const byId = new Map(Object.entries(files).map(([p, f]) => [p.split('/').pop()!.replace('.yaml', ''), f]));
export const ladeThema = async (id: string) => (await byId.get(id)?.())?.default;

/** Jeder Bereich bekommt eine feste Linie im Spektrum, von Rot bis Violett. Die Helligkeit folgt der Darstellung (hell oder dunkel). */
export const farbe = (bereich: string) => {
  const i = bereiche.findIndex((b) => b.id === bereich);
  return `oklch(var(--tonhell) 0.125 ${24 + (Math.max(0, i) / Math.max(1, bereiche.length - 1)) * 288})`;
};
export const ton = (bereich: string) => ({ '--ton': farbe(bereich) }) as CSSProperties;

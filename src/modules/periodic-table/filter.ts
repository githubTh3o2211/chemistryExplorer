import { istMetall, type Element, type Zustand } from '../../data/elemente';

/** Filter der Elementgruppen. „Nichtmetall“ schließt Halogene und Edelgase ein, „Metall“ alle Metallfamilien. */
export const FILTER: [string, string, (e: Element) => boolean][] = [
  ['metall', 'Metall', istMetall],
  ['nichtmetall', 'Nichtmetall', (e) => ['nichtmetall', 'halogen', 'edelgas'].includes(e.kategorie)],
  ['halbmetall', 'Halbmetall', (e) => e.kategorie === 'halbmetall'],
  ['edelgas', 'Edelgas', (e) => e.kategorie === 'edelgas'],
  ['alkali', 'Alkalimetall', (e) => e.kategorie === 'alkalimetall'],
  ['erdalkali', 'Erdalkalimetall', (e) => e.kategorie === 'erdalkalimetall'],
  ['halogen', 'Halogen', (e) => e.kategorie === 'halogen'],
  ['uebergang', 'Übergangsmetall', (e) => e.kategorie === 'uebergangsmetall'],
];
/** Aggregatzustand bei beliebiger Temperatur und Normaldruck. Ohne Messwerte bleibt er unbekannt. */
export function zustandBei(e: Element, T: number): Zustand {
  if (e.zustand === 'unbekannt') return 'unbekannt';
  // Kohlenstoff und Arsen sublimieren: Ihr Siedepunkt liegt unter oder gleich dem Schmelzpunkt
  if (e.siede !== null && T >= e.siede) return 'gasfoermig';
  if (e.schmelz !== null && T < e.schmelz) return 'fest';
  if (e.schmelz === null && e.siede === null) return T > 288 && T < 303 ? e.zustand : 'unbekannt';
  if (e.schmelz === null) return e.zustand === 'fest' ? 'unbekannt' : 'fluessig';
  if (e.siede === null) return e.zustand === 'fest' && T < e.schmelz ? 'fest' : 'fluessig';
  return 'fluessig';
}

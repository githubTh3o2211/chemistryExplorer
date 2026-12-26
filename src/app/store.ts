import { useSyncExternalStore } from 'react';
import { dateiSpeicher } from '../services/speicher';

export type Stufe = 'einfach' | 'wissenschaftlich';
export type Qualitaet = 'hoch' | 'reduziert';
export type Darstellung = 'dunkel' | 'hell';
/** Alles, was über einen Lernenden gespeichert wird. `version`, `profil` und `geaendert` sind für spätere Konten und Abgleich vorgesehen. */
export interface Fortschritt {
  version: 1; profil: string; geaendert: number;
  stufe: Stufe; qualitaet: Qualitaet; darstellung: Darstellung;
  /** Themen-ID → Zeitpunkt des letzten Besuchs */ besucht: Record<string, number>;
  /** Themen-ID → Nummern der aufgebauten Versuche */ versuche: Record<string, number[]>;
  /** Themen-ID → bestes Testergebnis */ quiz: Record<string, { richtig: number; gesamt: number }>;
  /** Fragen-ID → Trefferzahl in gemischten Tests */ fragen: Record<string, { richtig: number; falsch: number }>;
}

const leer: Fortschritt = { version: 1, profil: 'lokal', geaendert: 0, stufe: 'einfach', qualitaet: 'hoch', darstellung: 'dunkel', besucht: {}, versuche: {}, quiz: {}, fragen: {} };
let state: Fortschritt = leer;
/** Falsch, wenn der lokale Server fehlt oder die Datei unlesbar ist. Dann wird nichts überschrieben. */
let speicherbar = false;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;
const speicher = dateiSpeicher<Fortschritt>();
const objekt = <T,>(v: unknown) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? v : {}) as T;
const zeige = () => { if (typeof document !== 'undefined') document.documentElement.dataset.darstellung = state.darstellung; };

export async function ladeFortschritt() {
  try {
    const d = await speicher.lade();
    if (!d) return;
    state = {
      ...leer, profil: typeof d.profil === 'string' ? d.profil : leer.profil, geaendert: Number(d.geaendert) || 0,
      stufe: d.stufe === 'wissenschaftlich' ? d.stufe : 'einfach', qualitaet: d.qualitaet === 'reduziert' ? 'reduziert' : 'hoch', darstellung: d.darstellung === 'hell' ? 'hell' : 'dunkel',
      besucht: objekt(d.besucht), versuche: objekt(d.versuche), quiz: objekt(d.quiz), fragen: objekt(d.fragen),
    };
    speicherbar = true;
  } catch {
    // Ohne Server läuft die Anwendung weiter, der Fortschritt gilt dann nur für diese Sitzung.
  } finally { zeige(); }
}
function speichern() {
  clearTimeout(timer); timer = undefined;
  if (speicherbar) void speicher.sichere(state).catch(() => {});
}
export function aendere(patch: Partial<Fortschritt> | ((s: Fortschritt) => Partial<Fortschritt>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch), geaendert: Date.now() };
  zeige();
  listeners.forEach((l) => l());
  clearTimeout(timer);
  timer = setTimeout(speichern, 500);
}
if (typeof window !== 'undefined') window.addEventListener('pagehide', () => timer && speichern());

const subscribe = (l: () => void) => { listeners.add(l); return () => void listeners.delete(l); };
export const useFortschritt = () => useSyncExternalStore(subscribe, () => state);
export const istSpeicherbar = () => speicherbar;

import type { FC } from 'react';
import type { ParamWert } from '../content/schema';

export type Werte = Record<string, ParamWert>;
interface Basis { key: string; label: string; hinweis?: string; /** Regler nur anzeigen, wenn erfüllt */ wenn?: (p: any) => boolean; /** Beschriftung, die von anderen Werten abhängt */ name?: (p: any) => string }
export type Param =
  | (Basis & { typ: 'regler'; min: number; max: number; schritt?: number; start: number; einheit?: string; log?: boolean; zeige?: (v: number) => string })
  | (Basis & { typ: 'auswahl'; optionen: { wert: string; label: string }[]; start: string })
  | (Basis & { typ: 'schalter'; start: boolean });

/** Ablaufgeschwindigkeit der einen sichtbaren Bühne. Zeichenschleifen lesen den Wert in jedem Bild. */
export const zeit = { tempo: 1 };
export interface Schritt { titel: string; text: string }
export interface Messwert { label: string; wert: string }

export interface SimProps {
  /** aktuelle Parameterwerte; Schlüssel wie in `params` */
  p: any;
  setze: (patch: Werte) => void;
  laeuft: boolean;
  /** steigt bei jedem Zurücksetzen */
  neustart: number;
  /** meldet laufend gemessene Werte an das Pult */
  melde: (m: Messwert[]) => void;
}

/** Jede Simulation exportiert genau eine Definition. Regler, Messwerte und Vergleich baut die Bühne selbst. */
export interface SimDefinition {
  params: Param[];
  /** direkt aus den Parametern berechnete Werte */
  werte?: (p: any) => Messwert[];
  /** Modellannahmen und Grenzen, immer sichtbar unter der Bühne */
  modell: string;
  /** Bedienhinweis im Pult */
  hilfe?: string;
  /** Ablauf in einzelnen Schritten. Der Regler `schritt` (ab 0) wird dann von der Bühne bedient. */
  schritte?: (p: any) => Schritt[];
  /** Ohne Zeitablauf gibt es keinen Start/Pause-Knopf */
  statisch?: boolean;
  Ansicht: FC<SimProps>;
}

export const startwerte = (d: SimDefinition): Werte => Object.fromEntries(d.params.map((p) => [p.key, p.start]));

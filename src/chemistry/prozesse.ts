import { Far, R, T0 } from './constants';

/* ---------- Thermodynamik ---------- */
/** Standardwerte bei 25 °C: ΔH in kJ/mol, ΔS in J/(mol·K), bezogen auf die Gleichung. Tabellenwerte, Abgleich siehe docs/datenquellen.md. */
export interface Prozess { id: string; name: string; gleichung: string; dH: number; dS: number; hinweis: string }
export const PROZESSE: Prozess[] = [
  { id: 'eis', name: 'Eis schmilzt', gleichung: 'H₂O (fest) → H₂O (flüssig)', dH: 6.01, dS: 22.0, hinweis: 'Werte bei 0 °C.' },
  { id: 'verdampfen', name: 'Wasser siedet', gleichung: 'H₂O (flüssig) → H₂O (gasförmig)', dH: 40.65, dS: 108.9, hinweis: 'Werte bei 100 °C und 1 atm.' },
  { id: 'kalk', name: 'Kalk brennen', gleichung: 'CaCO₃ → CaO + CO₂', dH: 179.2, dS: 160.2, hinweis: 'So entsteht Branntkalk für Zement.' },
  { id: 'knallgas', name: 'Wasser bildet sich', gleichung: '2 H₂ + O₂ → 2 H₂O (flüssig)', dH: -571.7, dS: -326.6, hinweis: 'Freiwillig, braucht aber einen Zündfunken.' },
  { id: 'ammoniak', name: 'Ammoniak bildet sich', gleichung: 'N₂ + 3 H₂ → 2 NH₃', dH: -91.8, dS: -198.1, hinweis: 'Haber-Bosch-Verfahren.' },
  { id: 'rost', name: 'Eisen oxidiert', gleichung: '4 Fe + 3 O₂ → 2 Fe₂O₃', dH: -1648.4, dS: -549.4, hinweis: 'Freiwillig, aber langsam.' },
  { id: 'fotosynthese', name: 'Fotosynthese', gleichung: '6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂', dH: 2803, dS: -259, hinweis: 'Läuft nur, weil Licht Energie liefert.' },
  { id: 'no2', name: 'N₂O₄ zerfällt', gleichung: 'N₂O₄ → 2 NO₂', dH: 57.2, dS: 175.8, hinweis: 'Farblos wird zu braun.' },
];
/** Freie Enthalpie in kJ/mol */
export const gibbs = (dH: number, dS: number, T: number) => dH - (T * dS) / 1000;
export const umschlagT = (dH: number, dS: number) => { const T = (dH * 1000) / dS; return T > 0 ? T : null; };
export const gleichgewichtsK = (dG: number, T: number) => Math.exp((-dG * 1000) / (R * T));

/* ---------- Kinetik ---------- */
/** Anteil der Stöße mit mindestens der Energie Ea (kJ/mol), Arrhenius-Faktor */
export const boltzmannAnteil = (Ea: number, T: number) => Math.exp((-Ea * 1000) / (R * T));
/** Dichte der Energieverteilung von Gasteilchen, E in kJ/mol */
export const energieVerteilung = (E: number, T: number) => { const k = (R * T) / 1000; return 2 * Math.sqrt(E / Math.PI) * k ** -1.5 * Math.exp(-E / k); };

/** N₂O₄ ⇌ 2 NO₂: Zerfallsgrad α und Partialdrücke im Gleichgewicht. Kp in bar, V in L, n0 in mol N₂O₄. */
export function n2o4Gleichgewicht(T: number, V: number, n0: number) {
  const K = gleichgewichtsK(gibbs(57.2, 175.8, T), T), RT = (R * T) / 100; // L·bar/mol
  // Kp = (2αn0)² / ((1−α) n0) · RT/V
  const q = (K * V) / (4 * n0 * RT), alpha = (-q + Math.sqrt(q * q + 4 * q)) / 2;
  return { K, alpha, nN2O4: n0 * (1 - alpha), nNO2: 2 * n0 * alpha, p: (n0 * (1 + alpha) * RT) / V };
}

/* ---------- Gase ---------- */
/** Druck in bar aus n (mol), T (K), V (L) */
export const idealerDruck = (n: number, T: number, V: number) => (n * R * T) / V / 100;

/* ---------- Elektrochemie ---------- */
/** Standardpotenziale bei 25 °C in Volt gegen die Standard-Wasserstoffelektrode: Tabellenwerte, Abgleich siehe docs/datenquellen.md */
export interface Halbzelle { id: string; ion: string; z: number; E0: number; name: string; metall: string; farbe: string; loesung: string; M: number }
export const HALBZELLEN: Halbzelle[] = [
  { id: 'Mg', ion: 'Mg²⁺', z: 2, E0: -2.372, name: 'Magnesium', metall: 'Mg', farbe: '#c9ced1', loesung: 'rgb(140 190 200 / 0.28)', M: 24.305 },
  { id: 'Al', ion: 'Al³⁺', z: 3, E0: -1.662, name: 'Aluminium', metall: 'Al', farbe: '#c2ccd0', loesung: 'rgb(140 190 200 / 0.28)', M: 26.982 },
  { id: 'Zn', ion: 'Zn²⁺', z: 2, E0: -0.762, name: 'Zink', metall: 'Zn', farbe: '#9fb0c0', loesung: 'rgb(140 190 200 / 0.28)', M: 65.38 },
  { id: 'Fe', ion: 'Fe²⁺', z: 2, E0: -0.447, name: 'Eisen', metall: 'Fe', farbe: '#9a8f88', loesung: 'rgb(150 200 150 / 0.4)', M: 55.845 },
  { id: 'Ni', ion: 'Ni²⁺', z: 2, E0: -0.257, name: 'Nickel', metall: 'Ni', farbe: '#b9b5a5', loesung: 'rgb(80 190 110 / 0.5)', M: 58.693 },
  { id: 'Sn', ion: 'Sn²⁺', z: 2, E0: -0.138, name: 'Zinn', metall: 'Sn', farbe: '#c4c6c4', loesung: 'rgb(140 190 200 / 0.28)', M: 118.71 },
  { id: 'Pb', ion: 'Pb²⁺', z: 2, E0: -0.126, name: 'Blei', metall: 'Pb', farbe: '#7a8088', loesung: 'rgb(140 190 200 / 0.28)', M: 207.2 },
  { id: 'Cu', ion: 'Cu²⁺', z: 2, E0: 0.342, name: 'Kupfer', metall: 'Cu', farbe: '#d08a5c', loesung: 'rgb(50 140 230 / 0.55)', M: 63.546 },
  { id: 'Ag', ion: 'Ag⁺', z: 1, E0: 0.8, name: 'Silber', metall: 'Ag', farbe: '#dfe4e6', loesung: 'rgb(140 190 200 / 0.28)', M: 107.868 },
  { id: 'Au', ion: 'Au³⁺', z: 3, E0: 1.498, name: 'Gold', metall: 'Au', farbe: '#e7bd4b', loesung: 'rgb(230 200 70 / 0.45)', M: 196.967 },
];
export const halbzelle = (id: string) => HALBZELLEN.find((h) => h.id === id)!;
/** Nernst-Gleichung für Mᶻ⁺ + z e⁻ → M, Konzentration statt Aktivität */
export const nernst = (E0: number, z: number, c: number, T = T0 + 25) => E0 + ((R * T) / (z * Far)) * Math.log(c);
/** Umgesetzte Stoffmenge in mol nach Faraday */
export const faraday = (I: number, t: number, z: number) => (I * t) / (z * Far);

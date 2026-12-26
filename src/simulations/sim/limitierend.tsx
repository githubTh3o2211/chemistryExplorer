import { molareMasse, schoen, zaehle } from '../../chemistry/formel';
import { atomFarbe } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

interface G { name: string; a: [number, string]; b: [number, string]; p: [number, string][] }
const R: Record<string, G> = { wasser: { name: 'Wasser: 2 H₂ + O₂ → 2 H₂O', a: [2, 'H2'], b: [1, 'O2'], p: [[2, 'H2O']] }, ammoniak: { name: 'Ammoniak: N₂ + 3 H₂ → 2 NH₃', a: [1, 'N2'], b: [3, 'H2'], p: [[2, 'NH3']] }, methan: { name: 'Methan: CH₄ + 2 O₂ → CO₂ + 2 H₂O', a: [1, 'CH4'], b: [2, 'O2'], p: [[1, 'CO2'], [2, 'H2O']] }, magnesium: { name: 'Magnesiumoxid: 2 Mg + O₂ → 2 MgO', a: [2, 'Mg'], b: [1, 'O2'], p: [[2, 'MgO']] } };
const daten = (p: any) => { const g = R[p.reaktion], k = Math.min(Math.floor(p.nA / g.a[0]), Math.floor(p.nB / g.b[0])), restA = p.nA - k * g.a[0], restB = p.nB - k * g.b[0], x = p.nA / g.a[0], y = p.nB / g.b[0]; return { g, k, restA, restB, knapp: x < y ? g.a[1] : x > y ? g.b[1] : null }; };
function molekuel(ctx: CanvasRenderingContext2D, f: string, x: number, y: number) { const a = Object.entries(zaehle(f)).flatMap(([e, n]) => Array<string>(n).fill(e)).sort((p, q) => (p === 'H' ? 1 : 0) - (q === 'H' ? 1 : 0)), H = a.filter((e) => e === 'H'), S = a.filter((e) => e !== 'H'); if (!S.length) { H.forEach((_, i) => kreis(ctx, x + (i - 0.5) * 11, y, 7, atomFarbe('H'))); return; } const reihe = f === 'CO2' ? ['O', 'C', 'O'] : S; H.forEach((_, i) => { const w = 0.6 + (i / H.length) * 6.28; kreis(ctx, x + Math.cos(w) * 11, y + Math.sin(w) * 11, 6, atomFarbe('H')); }); reihe.forEach((e, i) => kreis(ctx, x + (i - (reihe.length - 1) / 2) * 13, y, 9, atomFarbe(e))); }
function Ansicht({ p }: SimProps) {
  return (
    <Canvas2D laeuft={false} beschreibung="Teilchen vor und nach der Reaktion, der knappe Stoff ist aufgebraucht"
      zeichne={(ctx, w, h) => {
        const { g, k, restA, restB, knapp } = daten(p), feld = (liste: [string, number, string][], y0: number, titel: string) => { text(ctx, titel, 24, y0, F.leise, 15); let y = y0 + 34; for (const [f, n, farbe] of liste) { const sp = Math.max(4, Math.floor((w - 150) / 40)); text(ctx, `${n} ${schoen(f)}`, 24, y + 6, farbe, 16); for (let i = 0; i < n; i++) molekuel(ctx, f, 130 + (i % sp) * 40, y + Math.floor(i / sp) * 32); y += Math.max(1, Math.ceil(n / sp)) * 32 + 12; } return y; };
        const y = feld([[g.a[1], p.nA, F.text], [g.b[1], p.nB, F.text]], 36, 'Vorher'); pfeil(ctx, w / 2, y - 8, w / 2, y + 26, F.gelb, 4); feld([...g.p.map(([n, f]) => [f, n * k, F.gruen] as [string, number, string]), ...(restA ? [[g.a[1], restA, F.gelb] as [string, number, string]] : []), ...(restB ? [[g.b[1], restB, F.gelb] as [string, number, string]] : [])], y + 50, knapp ? `Nachher: ${schoen(knapp)} ist aufgebraucht oder reicht nicht mehr` : 'Nachher: beides passt genau'); void h;
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'reaktion', label: 'Reaktion', start: 'wasser', optionen: Object.entries(R).map(([wert, g]) => ({ wert, label: g.name })) }, { typ: 'regler', key: 'nA', label: 'Erster Stoff', name: (p) => schoen(R[p.reaktion].a[1]), min: 0, max: 12, schritt: 1, start: 6, einheit: 'Teilchen' }, { typ: 'regler', key: 'nB', label: 'Zweiter Stoff', name: (p) => schoen(R[p.reaktion].b[1]), min: 0, max: 12, schritt: 1, start: 5, einheit: 'Teilchen' }],
  werte: (p) => { const { g, k, restA, restB, knapp } = daten(p), mA = p.nA * molareMasse(g.a[1]), mB = p.nB * molareMasse(g.b[1]), mP = g.p.reduce((s, [n, f]) => s + n * k * molareMasse(f), 0); return [{ label: 'Begrenzender Stoff', wert: knapp ? schoen(knapp) : 'keiner, passt genau' }, ...g.p.map(([n, f]) => ({ label: `Produkt ${schoen(f)}`, wert: String(n * k) })), { label: `Übrig ${schoen(g.a[1])}`, wert: String(restA) }, { label: `Übrig ${schoen(g.b[1])}`, wert: String(restB) }, { label: 'Masse vorher, je mol', wert: `${fmt(mA + mB)} g` }, { label: 'Masse nachher, je mol', wert: `${fmt(mP + restA * molareMasse(g.a[1]) + restB * molareMasse(g.b[1]))} g` }]; },
  modell: 'Jedes gezeichnete Teilchen kann auch für ein Mol stehen, die Verhältnisse bleiben gleich. Angenommen ist ein vollständiger Umsatz. Echte Reaktionen erreichen oft nur ein Gleichgewicht, Ammoniak zum Beispiel deutlich weniger. Metalle und Magnesiumoxid bestehen aus Gittern und nicht aus einzelnen Teilchen.',
  Ansicht,
};
export default sim;

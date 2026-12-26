import { NA, Vm } from '../../chemistry/constants';
import { molareMasse, schoen, zaehle } from '../../chemistry/formel';
import { atomFarbe } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** Dichten bei 20 °C in g/cm³: Tabellenwerte, Abgleich siehe docs/datenquellen.md. null: Gas bei 0 °C und 1013 hPa */
const S: Record<string, { name: string; f: string; rho: number | null; farbe: string }> = { wasser: { name: 'Wasser', f: 'H2O', rho: 0.998, farbe: '#5fb0d8' }, kohlenstoff: { name: 'Kohlenstoff (Graphit)', f: 'C', rho: 2.2, farbe: '#5b666b' }, zucker: { name: 'Haushaltszucker', f: 'C12H22O11', rho: 1.58, farbe: '#eef2f0' }, salz: { name: 'Kochsalz', f: 'NaCl', rho: 2.17, farbe: '#dfe9ee' }, eisen: { name: 'Eisen', f: 'Fe', rho: 7.87, farbe: '#9a8f88' }, gold: { name: 'Gold', f: 'Au', rho: 19.3, farbe: '#e7bd4b' }, co2: { name: 'Kohlenstoffdioxid (Gas)', f: 'CO2', rho: null, farbe: '#a9c0c2' }, h2: { name: 'Wasserstoff (Gas)', f: 'H2', rho: null, farbe: '#d8e4e6' } };
const V = (p: any) => { const q = S[p.stoff]; return q.rho ? (p.n * molareMasse(q.f)) / q.rho : p.n * Vm * 1000; };
function Ansicht({ p }: SimProps) {
  return (
    <Canvas2D laeuft={false} beschreibung={`Würfel mit dem Volumen von ${fmt(p.n)} Mol ${S[p.stoff].name} auf einer Waage`}
      zeichne={(ctx, w, h) => {
        const q = S[p.stoff], v = V(p), a = Math.cbrt(v), max = Math.min(w * 0.4, h * 0.46), feld = [5, 10, 20, 50, 100].find((x) => x >= Math.max(a, 4)) ?? 100, k = max / feld, g = a * k, y0 = h * 0.62, x0 = w * 0.42 - g / 2, t = g * 0.35;
        ctx.globalAlpha = q.rho ? 1 : 0.35; ctx.fillStyle = q.farbe; ctx.fillRect(x0, y0 - g, g, g); ctx.globalAlpha *= 0.7; ctx.beginPath(); ctx.moveTo(x0, y0 - g); ctx.lineTo(x0 + t, y0 - g - t); ctx.lineTo(x0 + g + t, y0 - g - t); ctx.lineTo(x0 + g, y0 - g); ctx.fill(); ctx.globalAlpha *= 0.7; ctx.beginPath(); ctx.moveTo(x0 + g, y0 - g); ctx.lineTo(x0 + g + t, y0 - g - t); ctx.lineTo(x0 + g + t, y0 - t); ctx.lineTo(x0 + g, y0); ctx.fill(); ctx.globalAlpha = 1;
        const wb = Math.max(g + 60, 180); ctx.fillStyle = '#23434e'; ctx.fillRect(w * 0.42 - wb / 2, y0 + 2, wb, 10); ctx.fillStyle = '#17333d'; ctx.fillRect(w * 0.42 - 80, y0 + 14, 160, 44); text(ctx, `${fmt(p.n * molareMasse(q.f))} g`, w * 0.42, y0 + 44, F.gelb, 22, 'center'); text(ctx, `Würfel mit ${fmt(a, 2)} cm Kante`, w * 0.42, y0 + 80, F.leise, 14, 'center');
        // Größenvergleich: Ein-Euro-Münze, 23,25 mm Durchmesser
        const mx = Math.min(w - 60, w * 0.42 + Math.max(wb / 2 + 20, max / 2 + 50)), r = 1.1625 * k; if (r > 1.5) { kreis(ctx, mx, y0 - r, r, '#c9a24a'); kreis(ctx, mx, y0 - r, r * 0.7, '#c9d0d2'); } text(ctx, '1-Euro-Münze', mx, y0 + 18, F.leise, 12, 'center');
        const at = Object.entries(zaehle(q.f)); let x = w - 24 - at.length * 58; at.forEach(([e, n]) => { kreis(ctx, x + 14, 40, 12, atomFarbe(e)); text(ctx, `${n} ${e}`, x + 30, 45, F.leise, 13); x += 58; }); text(ctx, schoen(q.f), 24, 50, F.text, 26); void linie;
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'stoff', label: 'Stoff', start: 'wasser', optionen: Object.entries(S).map(([wert, q]) => ({ wert, label: q.name })) }, { typ: 'regler', key: 'n', label: 'Stoffmenge', min: 0.01, max: 10, start: 1, log: true, einheit: 'mol' }],
  werte: (p) => { const q = S[p.stoff], M = molareMasse(q.f), v = V(p); return [{ label: 'Molare Masse', wert: `${fmt(M, 4)} g/mol` }, { label: 'Masse', wert: `${fmt(p.n * M)} g` }, { label: q.f === 'NaCl' ? 'Ionenpaare' : q.f === 'C' || q.f === 'Fe' || q.f === 'Au' ? 'Atome' : 'Moleküle', wert: fmt(p.n * NA) }, { label: 'Volumen', wert: v > 1000 ? `${fmt(v / 1000)} L` : `${fmt(v)} mL` }]; },
  modell: 'Volumen aus der Dichte bei 20 °C, Gase als ideales Gas bei 0 °C und 1013 hPa. Der Würfel und die Münze haben denselben Maßstab, der sich mit der Menge ändert.',
  Ansicht,
};
export default sim;

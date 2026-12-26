import { useMemo } from 'react';
import { molareMasse, schoen } from '../../chemistry/formel';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** Löslichkeit bei 20 °C in g/L Lösung, gerundet: Tabellenwerte, Abgleich siehe docs/datenquellen.md */
const S: Record<string, { name: string; f: string; rgb: string; max: number }> = { cuso4: { name: 'Kupfersulfat-Pentahydrat', f: 'CuSO4·5H2O', rgb: '40 130 235', max: 300 }, kmno4: { name: 'Kaliumpermanganat', f: 'KMnO4', rgb: '150 25 130', max: 63 }, nacl: { name: 'Kochsalz', f: 'NaCl', rgb: '190 215 220', max: 318 }, zucker: { name: 'Haushaltszucker', f: 'C12H22O11', rgb: '225 215 190', max: 890 } };
const daten = (p: any) => { const q = S[p.stoff], M = molareMasse(q.f), V = p.V / 1000, geloest = Math.min(p.m, q.max * V); return { q, M, V, geloest, c: geloest / M / V, rest: p.m - geloest }; };
function Ansicht({ p, laeuft, neustart }: SimProps) {
  const s = useMemo(() => ({ t: 0 }), [neustart]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Messkolben mit gelöstem Stoff, die Farbe zeigt die Konzentration"
      zeichne={(ctx, w, h, dt) => {
        s.t += dt; const { q, c, geloest, rest, V } = daten(p), H = h * 0.62, y0 = 50, B = Math.min(300, w * 0.62), x0 = (w - B) / 2, hoch = (H - 20) * (p.V / 1000), yF = y0 + H - hoch;
        const deck = p.stoff === 'kmno4' ? Math.min(0.92, (geloest / V / 63) ** 0.5) : p.stoff === 'cuso4' ? Math.min(0.85, geloest / V / 200) : 0.05; ctx.fillStyle = 'rgb(130 190 210 / 0.14)'; ctx.fillRect(x0, yF, B, hoch); ctx.fillStyle = `rgb(${q.rgb} / ${deck})`; ctx.fillRect(x0, yF, B, hoch);
        // Ein Punkt steht für 0,5 g; die Zahl der Punkte bleibt beim Verdünnen gleich
        const n = Math.min(240, Math.round(geloest / 0.5)); for (let i = 0; i < n; i++) { const x = x0 + 10 + ((i * 0.7548777) % 1) * (B - 20) + Math.sin(s.t * 1.1 + i) * 4, y = yF + 10 + ((i * 0.5698403) % 1) * Math.max(1, hoch - 20) + Math.cos(s.t * 0.9 + i * 2) * 4; kreis(ctx, x, y, 4.4, '#07161c'); kreis(ctx, x, y, 3.4, F.gelb); }
        for (let i = 0; i < Math.min(80, Math.round(rest)); i++) kreis(ctx, x0 + 12 + ((i % 20) / 19) * (B - 24), y0 + H - 6 - Math.floor(i / 20) * 8, 5, `rgb(${q.rgb})`);
        ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.lineTo(x0 + B, y0); ctx.stroke(); for (let v = 250; v <= 1000; v += 250) { const y = y0 + H - (H - 20) * (v / 1000); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + B, y); ctx.lineTo(x0 + B - 14, y); ctx.stroke(); text(ctx, `${v} mL`, x0 + B + 8, y + 4, F.leise, 12); }
        text(ctx, `c = ${fmt(c)} mol/L`, w / 2, y0 + H + 32, F.text, 20, 'center'); if (rest > 0.01) text(ctx, 'gesättigt, der Rest bleibt am Boden', w / 2, y0 + H + 54, F.gelb, 14, 'center');
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'stoff', label: 'Stoff', start: 'cuso4', optionen: Object.entries(S).map(([wert, q]) => ({ wert, label: q.name })) }, { typ: 'regler', key: 'm', label: 'Masse des Stoffs', min: 0, max: 100, schritt: 0.5, start: 25, einheit: 'g' }, { typ: 'regler', key: 'V', label: 'Volumen der Lösung', min: 100, max: 1000, schritt: 10, start: 250, einheit: 'mL' }],
  werte: (p) => { const { q, M, V, geloest, c } = daten(p); return [{ label: 'Formel', wert: schoen(q.f) }, { label: 'Molare Masse', wert: `${fmt(M, 4)} g/mol` }, { label: 'Gelöste Stoffmenge', wert: `${fmt(geloest / M)} mol` }, { label: 'Stoffmengenkonzentration', wert: `${fmt(c)} mol/L` }, { label: 'Massenkonzentration', wert: `${fmt(geloest / V)} g/L` }]; },
  modell: 'Das Volumen ist das der fertigen Lösung, so wie im Messkolben aufgefüllt. Ein gelber Punkt steht für ein halbes Gramm gelösten Stoff. Die Farbtiefe ist angenähert. Die Löslichkeit gilt für 20 °C und ist gerundet.',
  Ansicht,
};
export default sim;

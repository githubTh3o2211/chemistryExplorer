import { INDIKATOREN, TITRANDEN, indikatorCSS, indikatorFarbe, titriere } from '../../chemistry/saeure-base';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const V0 = 25, CM = 0.1;
const daten = (p: any) => { const t = TITRANDEN.find((x) => x.id === p.probe)!, vA = (p.c * V0) / CM; return { t, vA, pH: titriere(t, p.c, V0, CM, p.v), pHA: titriere(t, p.c, V0, CM, vA) }; };
function Ansicht({ p, setze }: SimProps) {
  const bereich = (w: number, h: number) => ({ x: w < 560 ? 48 : w * 0.34, y: 44, w: w < 560 ? w - 66 : w * 0.66 - 34, h: h * (w < 560 ? 0.42 : 0.68) });
  return (
    <Canvas2D laeuft={false} beschreibung="Titration: Bürette, Becherglas und Kurve des pH-Werts gegen das zugegebene Volumen"
      onZeiger={(art, x, y, w, h) => { const r = bereich(w, h); if (art !== 'up' && x > r.x - 10 && y < r.y + r.h + 20) setze({ v: Math.round(Math.min(80, Math.max(0, ((x - r.x) / r.w) * 80)) * 10) / 10 }); }}
      zeichne={(ctx, w, h) => {
        const { t, vA, pH, pHA } = daten(p), r = bereich(w, h), { X, Y } = achsen(ctx, r, [0, 80], [0, 14], 'Zugegebenes Volumen in mL', 'pH-Wert', 34);
        const ind = INDIKATOREN.find((i) => i.id === p.ind)!, u = [ind.punkte[0][0], ind.punkte[ind.punkte.length - 1][0]]; if (ind.bereich !== 'ganze Skala') { for (let q = u[0]; q < u[1]; q += 0.1) { const f = indikatorFarbe(p.ind, q); ctx.fillStyle = `rgb(${f.rgb.join(' ')} / ${0.12 + 0.4 * f.a})`; ctx.fillRect(r.x, Y(q + 0.1), r.w, Y(q) - Y(q + 0.1) + 1); } text(ctx, 'Umschlag', r.x + r.w - 6, Y(u[1]) + 15, F.text, 12, 'right'); }
        for (const q of [0, 7, 14]) text(ctx, String(q), r.x - 8, Y(q) + 5, F.leise, 12, 'right'); for (const q of [0, 20, 40, 60, 80]) text(ctx, String(q), X(q), r.y + r.h + 16, F.leise, 12, 'center');
        ctx.setLineDash([3, 6]); linie(ctx, [[r.x, Y(7)], [r.x + r.w, Y(7)]], F.linie, 1.5); linie(ctx, [[X(vA), r.y], [X(vA), r.y + r.h]], F.leise, 1.5); ctx.setLineDash([]); if (vA < 78) { text(ctx, 'Äquivalenzpunkt', X(vA) + (vA > 55 ? -6 : 6), r.y + r.h - 8, F.leise, 12, vA > 55 ? 'right' : 'left'); kreis(ctx, X(vA), Y(pHA), 5, F.text); }
        const K: [number, number][] = []; for (let v = 0; v <= 80; v += 0.4) K.push([X(v), Y(Math.max(0, Math.min(14, titriere(t, p.c, V0, CM, v))))]); linie(ctx, K, F.blau, 3); kreis(ctx, X(p.v), Y(pH), 8, F.gelb);
        const s = w < 560 ? { x: w / 2, y: h * 0.62, b: 110, hh: h * 0.17 } : { x: w * 0.15, y: h * 0.52, b: Math.min(130, w * 0.2), hh: h * 0.26 }, voll = s.hh * (0.4 + (0.5 * p.v) / 80);
        if (w >= 560) { ctx.strokeStyle = F.leise; ctx.lineWidth = 2; ctx.strokeRect(s.x - 9, 34, 18, h * 0.38); ctx.fillStyle = 'rgb(150 200 215 / 0.4)'; const l = h * 0.38 * (1 - p.v / 85); ctx.fillRect(s.x - 8, 34 + h * 0.38 - l, 16, l); linie(ctx, [[s.x, 34 + h * 0.38], [s.x, 34 + h * 0.38 + 14]], F.leise, 3); }
        ctx.fillStyle = 'rgb(150 200 215 / 0.15)'; ctx.fillRect(s.x - s.b / 2, s.y + s.hh - voll, s.b, voll); ctx.fillStyle = indikatorCSS(p.ind, pH); ctx.fillRect(s.x - s.b / 2, s.y + s.hh - voll, s.b, voll); ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s.x - s.b / 2, s.y); ctx.lineTo(s.x - s.b / 2, s.y + s.hh); ctx.lineTo(s.x + s.b / 2, s.y + s.hh); ctx.lineTo(s.x + s.b / 2, s.y); ctx.stroke(); text(ctx, `pH ${fmt(pH)}`, s.x, s.y + s.hh + 22, F.text, 16, 'center');
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [
    { typ: 'auswahl', key: 'probe', label: 'Titration', start: 'hcl', optionen: TITRANDEN.map((t) => ({ wert: t.id, label: t.name })) }, { typ: 'regler', key: 'v', label: 'Zugegebenes Volumen', min: 0, max: 80, schritt: 0.1, start: 0, einheit: 'mL' }, { typ: 'regler', key: 'c', label: 'Konzentration der Probe', min: 0.02, max: 0.2, schritt: 0.01, start: 0.1, einheit: 'mol/L' },
    { typ: 'auswahl', key: 'ind', label: 'Indikator', start: 'phenolphthalein', optionen: INDIKATOREN.filter((i) => i.id !== 'rotkohl').map((i) => ({ wert: i.id, label: `${i.name} (${i.bereich})` })) },
  ],
  werte: (p) => { const { vA, pH, pHA } = daten(p); return [{ label: 'pH-Wert', wert: fmt(pH) }, { label: 'Äquivalenzpunkt bei', wert: `${fmt(vA)} mL` }, { label: 'pH am Äquivalenzpunkt', wert: fmt(pHA) }, { label: 'Stand', wert: Math.abs(p.v - vA) < 0.15 ? 'genau umgesetzt' : p.v < vA ? `${fmt((p.v / vA) * 100, 2)} % umgesetzt` : 'Maßlösung im Überschuss' }]; },
  modell: 'Probe: 25 mL. Maßlösung: 0,1 mol/L. Die Kurve ist für jeden Punkt aus der Ladungsbilanz berechnet, 25 °C, Aktivitäten gleich Konzentrationen. Der Äquivalenzpunkt gilt für das erste Proton, Phosphorsäure hat weitere. Farben sind angenähert.',
  hilfe: 'Zieh im Diagramm, um Maßlösung zuzugeben.',
  Ansicht,
};
export default sim;

import { useMemo } from 'react';
import { NA } from '../../chemistry/constants';
import { idealerDruck } from '../../chemistry/prozesse';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const nMol = (p: any) => p.n, T = (p: any) => p.t + 273.15;
function Ansicht({ p, laeuft, neustart, setze }: SimProps) {
  const s = useMemo(() => ({ q: Array.from({ length: 200 }, () => { const a = Math.random() * 6.283; return { x: Math.random(), y: Math.random(), dx: Math.cos(a), dy: Math.sin(a), v: Math.sqrt((-2 * Math.log(1 - Math.random() * 0.98)) / 2) }; }) }), [neustart]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Gasteilchen in einem Zylinder mit beweglichem Kolben und Druck-Volumen-Diagramm"
      onZeiger={(art, x, _y, w) => { const B = w < 560 ? w - 60 : w * 0.52; if (art !== 'up' && x < 30 + B + 20) setze({ V: Math.round(Math.min(50, Math.max(5, ((x - 26) / B) * 50))) }); }}
      zeichne={(ctx, w, h, dt) => {
        const schmal = w < 560, B = schmal ? w - 60 : w * 0.52, x0 = 26, y0 = 50, H = h * (schmal ? 0.3 : 0.5), L = (B * p.V) / 50, P = idealerDruck(nMol(p), T(p), p.V), v = 0.45 * Math.sqrt(T(p) / 300), n = Math.round(p.n * 80);
        for (const q of s.q.slice(0, n)) { q.x += (q.dx * q.v * v * dt * B) / L; q.y += (q.dy * q.v * v * dt * B) / H; if (q.x < 0 || q.x > 1) { q.dx = -q.dx; q.x = Math.min(1, Math.max(0, q.x)); } if (q.y < 0 || q.y > 1) { q.dy = -q.dy; q.y = Math.min(1, Math.max(0, q.y)); } kreis(ctx, x0 + 8 + q.x * (L - 16), y0 + 8 + q.y * (H - 16), 4.5, F.blau); }
        ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 + B, y0); ctx.lineTo(x0, y0); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.stroke(); ctx.fillStyle = '#8d979b'; ctx.fillRect(x0 + L, y0 + 2, 12, H - 4); ctx.fillRect(x0 + L + 12, y0 + H / 2 - 6, Math.max(0, B - L + 6), 12);
        text(ctx, `${fmt(P)} bar`, x0, y0 - 14, P > 5 ? F.rot : F.gelb, 22); text(ctx, `${fmt(p.V)} L`, x0 + L / 2, y0 + H + 22, F.leise, 14, 'center');
        const r = schmal ? { x: 48, y: h * 0.55, w: w - 70, h: h * 0.24 } : { x: x0 + B + 74, y: y0, w: w - x0 - B - 104, h: h * 0.5 }, pm = Math.max(4, P * 1.25), { X, Y } = achsen(ctx, r, [0, 50], [0, pm], 'Volumen in L', 'Druck in bar'); const K: [number, number][] = []; for (let q = 1; q <= 50; q += 0.5) { const y = idealerDruck(nMol(p), T(p), q); if (y <= pm) K.push([X(q), Y(y)]); } linie(ctx, K, F.gelb, 3); kreis(ctx, X(p.V), Y(P), 7, F.text); text(ctx, fmt(pm, 2), r.x - 6, r.y + 8, F.leise, 12, 'right');
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'regler', key: 'V', label: 'Volumen', min: 5, max: 50, schritt: 1, start: 22, einheit: 'L' }, { typ: 'regler', key: 't', label: 'Temperatur', min: -100, max: 500, schritt: 5, start: 0, einheit: '°C' }, { typ: 'regler', key: 'n', label: 'Stoffmenge', min: 0.1, max: 2.5, schritt: 0.1, start: 1, einheit: 'mol' }],
  werte: (p) => [{ label: 'Druck', wert: `${fmt(idealerDruck(p.n, T(p), p.V))} bar` }, { label: 'Temperatur absolut', wert: `${fmt(T(p))} K` }, { label: 'Teilchen', wert: fmt(p.n * NA) }, { label: 'Volumen bei 1 bar', wert: `${fmt((p.n * 8.314462618 * T(p)) / 100)} L` }],
  modell: 'Ideales Gas: Die Teilchen sind Punkte ohne Anziehung. Ein Punkt im Bild steht für etwa 7,5 · 10²¹ Teilchen. Bei hohem Druck und nahe am Siedepunkt weichen echte Gase ab.',
  hilfe: 'Zieh den Kolben, um das Volumen zu ändern.',
  Ansicht,
};
export default sim;

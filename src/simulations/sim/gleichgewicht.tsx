import { useMemo } from 'react';
import { n2o4Gleichgewicht } from '../../chemistry/prozesse';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const N = 60; // Teilchenpaare im Bild, stehen für 0,1 mol N₂O₄
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ a: p.start === 'n2o4' ? 0 : 1, t: 0, spur: [] as [number, number, number][], P: Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28, dx: Math.random() - 0.5, dy: Math.random() - 0.5 })) }), [neustart, p.start]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Zylinder mit farblosem Distickstofftetroxid und braunem Stickstoffdioxid im Gleichgewicht"
      zeichne={(ctx, w, h, dt) => {
        const g = n2o4Gleichgewicht(p.T, p.V, 0.1), k = 0.55 * Math.exp((p.T - 298) / 45);
        // Hin- und Rückreaktion: Geschwindigkeit hin ~ (1−α), zurück ~ α²; im Gleichgewicht gleich
        const kR = (k * (1 - g.alpha)) / Math.max(1e-6, g.alpha ** 2); for (let i = 0; i < 8; i++) s.a = Math.min(1, Math.max(0, s.a + ((k * (1 - s.a) - Math.min(kR, 60) * s.a ** 2) * dt) / 8));
        if (dt) { s.t += dt; if (!s.spur.length || s.t - s.spur[s.spur.length - 1][0] > 0.12) s.spur.push([s.t, 1 - s.a, 2 * s.a]); if (s.spur.length > 260) s.spur.shift(); }
        const B = Math.min(w * 0.4, 300), x0 = w < 560 ? (w - B) / 2 : 30, H = h * (w < 560 ? 0.42 : 0.74), y0 = 26, hoch = (H - 20) * (p.V / 10), yK = y0 + H - hoch;
        const c = (2 * s.a * 0.1) / p.V; ctx.fillStyle = `rgb(178 84 32 / ${Math.min(0.75, c * 14)})`; ctx.fillRect(x0, yK, B, hoch); ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.lineTo(x0 + B, y0); ctx.stroke(); ctx.fillStyle = '#8d979b'; ctx.fillRect(x0 + 2, yK - 10, B - 4, 10); ctx.fillRect(x0 + B / 2 - 5, y0 - 14, 10, yK - y0 + 4);
        const v = Math.sqrt(p.T / 300) * 0.25;
        s.P.forEach((q, i) => {
          q.a += dt * 2; for (const k2 of ['x', 'y'] as const) { const d = k2 === 'x' ? 'dx' : 'dy'; q[k2] += q[d] * v * dt * 2; if (q[k2] < 0.03 || q[k2] > 0.97) { q[d] = -q[d]; q[k2] = Math.min(0.97, Math.max(0.03, q[k2])); } }
          const X = x0 + 8 + q.x * (B - 16), Y = yK + 8 + q.y * Math.max(4, hoch - 16), frei = i / N < s.a, d = frei ? 13 : 4.5; for (const z of [1, -1]) kreis(ctx, X + z * d * Math.cos(q.a), Y + (frei ? z * d * Math.sin(q.a) : z * d * Math.sin(q.a)), 5, frei ? '#d9793f' : '#cfdcdc');
        });
        const r = w < 560 ? { x: 48, y: h * 0.6, w: w - 66, h: h * 0.2 } : { x: x0 + B + 74, y: 50, w: w - x0 - B - 104, h: h * 0.52 }, t0 = Math.max(0, s.t - 30), { X, Y } = achsen(ctx, r, [t0, t0 + 31], [0, 2.05], 'Zeit', 'Stoffmenge, Vielfache von 0,1 mol');
        linie(ctx, s.spur.map((q) => [X(q[0]), Y(q[1])]), '#cfdcdc', 3); linie(ctx, s.spur.map((q) => [X(q[0]), Y(q[2])]), '#d9793f', 3); text(ctx, 'N₂O₄ farblos', r.x + 10, r.y + 14, '#cfdcdc', 13); text(ctx, 'NO₂ braun', r.x + 10, r.y + 32, '#e58a50', 13); for (const q of [0, 1, 2]) text(ctx, String(q), r.x - 8, Y(q) + 4, F.leise, 12, 'right');
        const fertig = Math.abs(s.a - g.alpha) < 0.004; melde([{ label: 'NO₂ jetzt', wert: `${fmt(0.2 * s.a)} mol` }, { label: 'N₂O₄ jetzt', wert: `${fmt(0.1 * (1 - s.a))} mol` }, { label: 'Gleichgewicht', wert: fertig ? 'erreicht, beide Richtungen gleich schnell' : s.a < g.alpha ? 'verschiebt sich zu NO₂' : 'verschiebt sich zu N₂O₄' }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'regler', key: 'T', label: 'Temperatur', min: 260, max: 380, schritt: 2, start: 298, einheit: 'K' }, { typ: 'regler', key: 'V', label: 'Volumen', min: 1, max: 10, schritt: 0.5, start: 5, einheit: 'L', hinweis: 'Kleines Volumen bedeutet hoher Druck.' }, { typ: 'auswahl', key: 'start', label: 'Am Anfang nur', start: 'n2o4', optionen: [{ wert: 'n2o4', label: 'N₂O₄ (farblos)' }, { wert: 'no2', label: 'NO₂ (braun)' }] }],
  werte: (p) => { const g = n2o4Gleichgewicht(p.T, p.V, 0.1); return [{ label: 'Gleichgewichtskonstante Kp', wert: fmt(g.K) }, { label: 'Zerfallen im Gleichgewicht', wert: `${fmt(g.alpha * 100)} %` }, { label: 'Druck im Gleichgewicht', wert: `${fmt(g.p)} bar` }]; },
  modell: 'Reaktion: N₂O₄ ⇌ 2 NO₂, endotherm mit ΔH = +57,2 kJ/mol und ΔS = +175,8 J/(mol·K). Die Lage des Gleichgewichts ist daraus für ideale Gase berechnet. Wie schnell es sich einstellt, ist frei gewählt, in Wirklichkeit dauert es nur Mikrosekunden. Die Braunfärbung folgt der Konzentration von NO₂. Unterhalb von 294 K würde ein Teil des N₂O₄ flüssig, das ist nicht berücksichtigt.',
  Ansicht,
};
export default sim;

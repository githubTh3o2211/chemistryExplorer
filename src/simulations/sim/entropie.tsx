import { useMemo } from 'react';
import { kB } from '../../chemistry/constants';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const lnBinom = (n: number, k: number) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i); return s; };
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ t: 0, spur: [] as [number, number][], q: Array.from({ length: p.N }, () => { const a = Math.random() * 6.283; return { x: 0.03 + Math.random() * 0.44, y: 0.04 + Math.random() * 0.92, dx: Math.cos(a), dy: Math.sin(a), v: 0.7 + Math.random() * 0.6 }; }) }), [neustart, p.N]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Teilchen verteilen sich von einer Hälfte auf den ganzen Kasten"
      zeichne={(ctx, w, h, dt) => {
        const x0 = 24, y0 = 34, W = w - 48, H = h * 0.44, v = 0.2 * Math.sqrt(p.T / 300); s.t += dt;
        for (const q of s.q) { const alt = q.x; q.x += q.dx * q.v * v * dt; q.y += (q.dy * q.v * v * dt * W) / H; if (q.x < 0.012 || q.x > 0.988) { q.dx = -q.dx; q.x = Math.min(0.988, Math.max(0.012, q.x)); } if (q.y < 0.03 || q.y > 0.97) { q.dy = -q.dy; q.y = Math.min(0.97, Math.max(0.03, q.y)); } if (p.wand && (alt - 0.5) * (q.x - 0.5) <= 0 && alt !== q.x) { q.x = alt; q.dx = -q.dx; } kreis(ctx, x0 + q.x * W, y0 + q.y * H, 5, q.x < 0.5 ? F.gelb : F.blau); }
        ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, W, H); if (p.wand) linie(ctx, [[x0 + W / 2, y0], [x0 + W / 2, y0 + H]], F.text, 5); else { ctx.setLineDash([3, 7]); linie(ctx, [[x0 + W / 2, y0], [x0 + W / 2, y0 + H]], F.linie, 2); ctx.setLineDash([]); }
        const L = s.q.filter((q) => q.x < 0.5).length, S = lnBinom(p.N, L), Sm = lnBinom(p.N, Math.floor(p.N / 2)); text(ctx, `${L} links`, x0, y0 - 10, F.gelb, 15); text(ctx, `${p.N - L} rechts`, x0 + W, y0 - 10, F.blau, 15, 'right');
        if (dt && (!s.spur.length || s.t - s.spur[s.spur.length - 1][0] > 0.15)) { s.spur.push([s.t, S]); if (s.spur.length > 300) s.spur.shift(); }
        const a = s.spur[0]?.[0] ?? 0, r = { x: 40, y: h * 0.62, w: w - 64, h: h * 0.18 }, { X, Y } = achsen(ctx, r, [a, Math.max(a + 45, s.t)], [0, Sm * 1.08], 'Zeit', 'Entropie der Verteilung'); ctx.setLineDash([4, 5]); linie(ctx, [[r.x, Y(Sm)], [r.x + r.w, Y(Sm)]], F.linie, 1.5); ctx.setLineDash([]); linie(ctx, s.spur.map(([t, q]) => [X(t), Y(q)]), F.gelb, 2.5);
        const e = S / Math.LN10; melde([{ label: 'Möglichkeiten für diese Verteilung', wert: e < 6 ? fmt(Math.round(Math.exp(S))) : `10 hoch ${fmt(e)}` }, { label: 'Entropie der Verteilung', wert: `${fmt(S * kB)} J/K` }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'schalter', key: 'wand', label: 'Trennwand eingesetzt', start: true, hinweis: 'Entferne die Wand und beobachte.' }, { typ: 'regler', key: 'N', label: 'Anzahl der Teilchen', min: 4, max: 200, schritt: 2, start: 60 }, { typ: 'regler', key: 'T', label: 'Temperatur', min: 100, max: 900, schritt: 10, start: 300, einheit: 'K' }],
  werte: (p) => [{ label: 'Chance: alle links', wert: p.N < 20 ? `1 zu ${fmt(2 ** p.N)}` : `1 zu 10 hoch ${fmt(p.N * Math.log10(2), 2)}` }],
  modell: 'Punktförmige Teilchen, die sich nicht stoßen. Gezählt wird nur, wie viele Teilchen links und rechts sind: S = kB · ln W. Die Entropie echter Gase enthält zusätzlich die genauen Orte und Geschwindigkeiten. Bei wenigen Teilchen schwankt die Verteilung stark, bei 10²³ Teilchen ist von Schwankungen nichts mehr zu merken.',
  Ansicht,
};
export default sim;

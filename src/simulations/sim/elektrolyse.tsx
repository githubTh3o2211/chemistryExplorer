import { useMemo } from 'react';
import { faraday } from '../../chemistry/prozesse';
import { Vm } from '../../chemistry/constants';
import { fmt, fmtTime } from '../../utils/format';
import { Canvas2D, F, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

interface Z { name: string; min: number; kat: { f: string; z: number; M: number; gas: boolean; gl: string; farbe: string }; an: { f: string; z: number; M: number; gas: boolean; gl: string; farbe: string }; ionen: [string, string, string, string]; loesung: string; info: string }
const ZELLEN: Record<string, Z> = {
  wasser: { name: 'Wasser mit etwas Schwefelsäure', min: 1.23, kat: { f: 'H₂', z: 2, M: 2.016, gas: true, gl: '4 H₃O⁺ + 4 e⁻ → 2 H₂ + 4 H₂O', farbe: '#f2f4f2' }, an: { f: 'O₂', z: 4, M: 31.998, gas: true, gl: '6 H₂O → O₂ + 4 H₃O⁺ + 4 e⁻', farbe: '#ee5a4a' }, ionen: ['H₃O⁺', '#ee7a5a', 'SO₄²⁻', '#f0d040'], loesung: 'rgb(90 170 200 / 0.2)', info: 'Doppelt so viel Wasserstoff wie Sauerstoff' },
  cucl2: { name: 'Kupferchloridlösung', min: 1.02, kat: { f: 'Cu', z: 2, M: 63.546, gas: false, gl: 'Cu²⁺ + 2 e⁻ → Cu', farbe: '#d08a5c' }, an: { f: 'Cl₂', z: 2, M: 70.9, gas: true, gl: '2 Cl⁻ → Cl₂ + 2 e⁻', farbe: '#b9d94a' }, ionen: ['Cu²⁺', '#5aa7ee', 'Cl⁻', '#5fcf62'], loesung: 'rgb(60 170 190 / 0.4)', info: 'Chlorgas ist giftig' },
  kupfer: { name: 'Kupfer reinigen (Kupfersulfat)', min: 0.01, kat: { f: 'Cu', z: 2, M: 63.546, gas: false, gl: 'Cu²⁺ + 2 e⁻ → Cu', farbe: '#d08a5c' }, an: { f: 'Cu löst sich', z: 2, M: 63.546, gas: false, gl: 'Cu → Cu²⁺ + 2 e⁻', farbe: '#a06a48' }, ionen: ['Cu²⁺', '#5aa7ee', 'SO₄²⁻', '#f0d040'], loesung: 'rgb(50 140 230 / 0.4)', info: 'So entsteht Reinkupfer für Kabel' },
};
const an = (p: any) => p.U > ZELLEN[p.zelle].min;
/** Strom im Modell: steigt oberhalb der Zersetzungsspannung geradlinig */
const strom = (p: any) => (an(p) ? (p.U - ZELLEN[p.zelle].min) / 1.5 : 0);
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ t: 0, Q: 0, zeit: 0 }), [neustart, p.zelle]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Elektrolysezelle mit zwei Elektroden, wandernden Ionen und entstehenden Stoffen"
      zeichne={(ctx, w, h, dt) => {
        const z = ZELLEN[p.zelle], I = strom(p), ein = I > 0; s.t += dt; s.zeit += dt * p.raffer; s.Q += I * dt * p.raffer; const nK = s.Q / 96485 / z.kat.z, nA = s.Q / 96485 / z.an.z;
        const B = Math.min(480, w - 60), x0 = (w - B) / 2, y0 = h * 0.24, H = h * 0.46, xk = x0 + B * 0.24, xa = x0 + B * 0.76; ctx.fillStyle = z.loesung; ctx.fillRect(x0, y0 + 26, B, H - 26); ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.lineTo(x0 + B, y0); ctx.stroke();
        const yb = 44; linie(ctx, [[xk, y0 - 20], [xk, yb], [w / 2 - 40, yb]], F.leise, 3); linie(ctx, [[xa, y0 - 20], [xa, yb], [w / 2 + 40, yb]], F.leise, 3); ctx.fillStyle = '#1b3a45'; ctx.fillRect(w / 2 - 40, yb - 20, 80, 40); text(ctx, `${fmt(p.U, 3)} V`, w / 2, yb + 6, F.text, 16, 'center'); text(ctx, '−', xk - 20, yb + 22, F.blau, 28, 'center'); text(ctx, '+', xa + 20, yb + 22, F.rot, 28, 'center');
        const mk = z.kat.gas ? 0 : Math.min(12, nK * 260), ma = p.zelle === 'kupfer' ? Math.min(9, nA * 260) : 0; ctx.fillStyle = p.zelle === 'kupfer' ? z.an.farbe : '#4c5558'; ctx.fillRect(xa - 11 + ma, y0 - 20, 22 - ma, H * 0.84 + 20); ctx.fillStyle = z.kat.gas || p.zelle !== 'kupfer' ? '#4c5558' : z.kat.farbe; ctx.fillRect(xk - 11, y0 - 20, 22, H * 0.84 + 20); if (mk) { ctx.fillStyle = z.kat.farbe; ctx.fillRect(xk - 11 - mk, y0 + 30, mk, H * 0.84 - 30); ctx.fillRect(xk + 11, y0 + 30, mk, H * 0.84 - 30); }
        for (let i = 0; i < 22; i++) { const plus = i % 2 === 0, v = ein ? s.t * 0.09 * Math.min(2, 0.4 + I) : 0, f = (i * 0.7548777 + v) % 1, q = plus ? 1 - f : f, x = xk + 34 + q * (xa - xk - 68) + Math.sin(s.t * 1.3 + i) * 3, y = y0 + 44 + ((i * 0.5698403) % 1) * (H - 70) + Math.cos(s.t + i) * 3; kreis(ctx, x, y, 9, plus ? z.ionen[1] : z.ionen[3]); text(ctx, plus ? '+' : '−', x, y + 4, '#07161c', 13, 'center'); }
        const blasen = (x: number, farbe: string, menge: number, sd: number) => { for (let i = 0; i < menge; i++) { const q = (s.t * 0.35 + (i * 0.618 + sd)) % 1; kreis(ctx, x + (i % 2 ? 1 : -1) * (15 + ((i * 7) % 9)) + Math.sin(q * 9 + i) * 2, y0 + H * 0.82 - q * (H * 0.82 - 30), 2.5 + (i % 3), farbe); } }; if (ein) { const k = Math.min(16, 3 + I * 9); if (z.kat.gas) blasen(xk, z.kat.farbe, Math.round(k), 0); if (z.an.gas) blasen(xa, z.an.farbe, Math.round(p.zelle === 'wasser' ? k / 2 : k), 0.4); for (let i = 0; i < 6; i++) { const q = (s.t * 0.4 + i / 6) % 1, l = [y0 - 20 - yb, w / 2 - 40 - xk]; for (const seite of [0, 1]) { const d = q * (l[0] + l[1]), [x, y] = seite ? (d < l[0] ? [xa, y0 - 20 - d] : [xa - (d - l[0]), yb]) : d < l[1] ? [w / 2 - 40 - d, yb] : [xk, yb + d - l[1]]; kreis(ctx, x, y, 5, F.blau); } } }
        text(ctx, `Kathode: ${z.kat.f}`, x0, y0 + H + 24, F.blau, w < 520 ? 13 : 16); text(ctx, `Anode: ${z.an.f}`, x0 + B, y0 + H + 24, F.rot, w < 520 ? 13 : 16, 'right'); const yL = y0 + H + 48; kreis(ctx, x0 + 8, yL - 5, 7, z.ionen[1]); text(ctx, z.ionen[0], x0 + 22, yL, F.leise, 13); kreis(ctx, x0 + 92, yL - 5, 7, z.ionen[3]); text(ctx, z.ionen[2], x0 + 106, yL, F.leise, 13); if (!ein) text(ctx, 'Spannung zu klein, nichts passiert', w / 2, y0 - 6, F.gelb, 14, 'center');
        const menge = (n: number, k: Z['kat']) => (k.gas ? `${fmt(n * Vm * 1000)} mL` : `${fmt(n * k.M)} g`); melde([{ label: 'Vergangene Zeit', wert: fmtTime(s.zeit) }, { label: `Kathode, ${z.kat.f}`, wert: menge(nK, z.kat) }, { label: `Anode, ${z.an.f}`, wert: menge(nA, z.an) }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'zelle', label: 'Zelle', start: 'wasser', optionen: Object.entries(ZELLEN).map(([wert, z]) => ({ wert, label: z.name })) }, { typ: 'regler', key: 'U', label: 'Spannung', min: 0, max: 6, schritt: 0.1, start: 3, einheit: 'V' }, { typ: 'regler', key: 'raffer', label: 'Zeitraffer', min: 1, max: 600, start: 60, log: true, zeige: (v) => `${fmt(v)}-fach` }],
  werte: (p) => { const z = ZELLEN[p.zelle], I = strom(p); return [{ label: 'Mindestspannung', wert: `${fmt(z.min)} V` }, { label: 'Stromstärke', wert: `${fmt(I)} A` }, { label: 'Kathode', wert: z.kat.gl }, { label: 'Anode', wert: z.an.gl }, { label: `${z.kat.f} je Stunde`, wert: z.kat.gas ? `${fmt(faraday(I, 3600, z.kat.z) * Vm * 1000)} mL` : `${fmt(faraday(I, 3600, z.kat.z) * z.kat.M)} g` }, { label: 'Hinweis', wert: z.info }]; },
  modell: 'Stoffmengen nach dem Faradayschen Gesetz bei 100 % Ausbeute, Gase bei 0 °C und 1013 hPa. Die Mindestspannung ist aus Standardpotenzialen berechnet. Echte Zellen brauchen wegen der Überspannung mehr, Wasser zum Beispiel meist 1,6 bis 2 V. Der Zellwiderstand von 1,5 Ω ist angenommen.',
  Ansicht,
};
export default sim;

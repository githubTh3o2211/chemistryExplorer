import { useMemo } from 'react';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** Typische Ruhespannung einer Zelle mit Graphit und Lithiumcobaltoxid, geglättete Kurve */
const U = (q: number) => 3 + 0.62 * (1 - Math.exp(-q / 0.05)) + 0.5 * q + 0.08 * q ** 8;
const N = 24;
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ q: p.start / 100, t: 0 }), [neustart, p.start]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Lithium-Ionen-Akku: Lithium-Ionen wandern zwischen Graphit und Cobaltoxid, Elektronen fließen außen"
      zeichne={(ctx, w, h, dt) => {
        const laden = p.modus === 'laden', ri = laden ? 1 : -1, leer = laden ? s.q >= 1 : s.q <= 0, aktiv = !leer && laeuft; if (dt && !leer) { s.q = Math.min(1, Math.max(0, s.q + (ri * dt * p.I) / 40)); s.t += dt; }
        const x0 = 26, W = w - 52, y0 = h * 0.24, H = h * 0.42, b = W * 0.33, xg = x0, xc = x0 + W - b; ctx.fillStyle = 'rgb(90 170 200 / 0.12)'; ctx.fillRect(x0, y0, W, H); ctx.strokeStyle = F.leise; ctx.lineWidth = 2.5; ctx.strokeRect(x0, y0, W, H); ctx.setLineDash([5, 6]); linie(ctx, [[w / 2, y0], [w / 2, y0 + H]], F.leise, 3); ctx.setLineDash([]);
        const E = 5, d = H / (E + 1); for (let i = 1; i <= E; i++) { const y = y0 + i * d; linie(ctx, [[xg + 12, y], [xg + b, y]], '#7f8c91', 5); for (let k = 0; k < b / 22; k++) { const x = xc + 10 + k * 22; if (x > x0 + W - 8) break; ctx.fillStyle = '#3d62d8'; ctx.fillRect(x - 6, y - 5, 12, 10); kreis(ctx, x + 9, y - 6, 3, F.rot); kreis(ctx, x + 9, y + 6, 3, F.rot); } } ctx.fillStyle = '#d08a5c'; ctx.fillRect(x0, y0, 7, H); ctx.fillStyle = '#c2ccd0'; ctx.fillRect(x0 + W - 7, y0, 7, H);
        const platz = (i: number, links: boolean): [number, number] => { const z = i % (E - 1), sp = Math.floor(i / (E - 1)), n = Math.ceil(N / (E - 1)); return [(links ? xg + 22 : xc + 14) + ((sp + 0.5) / n) * (b - 34), y0 + (z + 1.5) * d]; }, nL = s.q * N;
        for (let i = 0; i < N; i++) { const t = Math.max(0, Math.min(1, nL - i)), A = platz(N - 1 - i, false), G = platz(i, true), [x, y] = [A[0] + (G[0] - A[0]) * t, A[1] + (G[1] - A[1]) * t + Math.sin(t * Math.PI) * 10]; kreis(ctx, x, y, 7.5, '#cc86f2'); text(ctx, '+', x, y + 4, '#07161c', 12, 'center'); }
        const yk = 46, a = xg + b / 2, c = xc + b / 2; linie(ctx, [[a, y0], [a, yk], [w / 2 - 44, yk]], F.leise, 3); linie(ctx, [[c, y0], [c, yk], [w / 2 + 44, yk]], F.leise, 3); ctx.fillStyle = laden ? '#1f4a3a' : aktiv ? '#4b431d' : '#1b3a45'; ctx.fillRect(w / 2 - 44, yk - 22, 88, 44); text(ctx, laden ? 'Ladegerät' : 'Handy', w / 2, yk + 5, F.text, 14, 'center');
        if (!leer) for (let i = 0; i < 9; i++) { const L = y0 - yk, g = 2 * L + c - a, q = ((((i / 9 - s.t * 0.12 * p.I * ri) % 1) + 1) % 1) * g, [x, y] = q < L ? [a, y0 - q] : q < L + c - a ? [a + q - L, yk] : [c, yk + q - L - c + a]; if (Math.abs(x - w / 2) < 46) continue; kreis(ctx, x, y, 6, F.blau); }
        text(ctx, 'Graphit (−)', x0, y0 - 10, F.text, w < 520 ? 12 : 14); text(ctx, 'Cobaltoxid (+)', x0 + W, y0 - 10, F.text, w < 520 ? 12 : 14, 'right'); text(ctx, 'Separator', w / 2, y0 + H + 18, F.leise, 12, 'center'); if (!leer) pfeil(ctx, w / 2 + ri * 34, y0 + H + 34, w / 2 - ri * 34, y0 + H + 34, '#cc86f2'); text(ctx, leer ? (laden ? 'voll' : 'leer') : 'Li⁺', w / 2, y0 + H + 56, '#cc86f2', 14, 'center');
        const by = h - 100; linie(ctx, [[34, by], [w - 34, by]], F.linie, 12); linie(ctx, [[34, by], [34 + (w - 68) * Math.max(0.001, s.q), by]], s.q < 0.2 ? F.rot : F.gruen, 12); melde([{ label: 'Ladezustand', wert: `${fmt(s.q * 100, 2)} %` }, { label: 'Spannung', wert: `${fmt(U(s.q))} V` }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'modus', label: 'Betrieb', start: 'entladen', optionen: [{ wert: 'entladen', label: 'Entladen: Gerät benutzen' }, { wert: 'laden', label: 'Laden: Netzteil angeschlossen' }] }, { typ: 'regler', key: 'I', label: 'Stromstärke', min: 0.5, max: 4, schritt: 0.5, start: 1, zeige: (v) => `${fmt(v)}-fach` }, { typ: 'regler', key: 'start', label: 'Ladezustand am Anfang', min: 0, max: 100, schritt: 5, start: 80, einheit: '%' }],
  werte: (p) => { const l = p.modus === 'laden'; return [{ label: 'Am Graphit', wert: l ? 'C₆ + Li⁺ + e⁻ → LiC₆' : 'LiC₆ → C₆ + Li⁺ + e⁻' }, { label: 'Am Cobaltoxid', wert: l ? 'LiCoO₂ → CoO₂ + Li⁺ + e⁻' : 'CoO₂ + Li⁺ + e⁻ → LiCoO₂' }, { label: 'Energie', wert: l ? 'elektrisch → chemisch' : 'chemisch → elektrisch' }]; },
  modell: 'Schema einer Zelle mit Graphit und Lithiumcobaltoxid. Die Spannungskurve ist an typische Werte angenähert, etwa 3,7 V im Mittel. In echten Zellen darf nur etwa die Hälfte des Lithiums aus dem Cobaltoxid heraus, sonst nimmt es Schaden. Alterung und Wärme sind nicht dargestellt. Laden dauert in Wirklichkeit Stunden.',
  Ansicht,
};
export default sim;

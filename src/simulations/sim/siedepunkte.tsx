import { useMemo } from 'react';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** Siedepunkte der Wasserstoffverbindungen in °C: Tabellenwerte, Abgleich siehe docs/datenquellen.md */
const REIHE: Record<string, { name: string; farbe: string; f: string[]; T: number[]; kraft: string[] }> = {
  g14: { name: 'Gruppe 14', farbe: F.leise, f: ['CH₄', 'SiH₄', 'GeH₄', 'SnH₄'], T: [-161.5, -111.9, -88.1, -51.8], kraft: ['nur Van-der-Waals-Kräfte', '', '', ''] },
  g15: { name: 'Gruppe 15', farbe: F.gruen, f: ['NH₃', 'PH₃', 'AsH₃', 'SbH₃'], T: [-33.3, -87.8, -62.5, -17], kraft: ['Wasserstoffbrücken', '', '', ''] },
  g17: { name: 'Gruppe 17', farbe: F.violett, f: ['HF', 'HCl', 'HBr', 'HI'], T: [20, -85, -66.4, -35.6], kraft: ['Wasserstoffbrücken', '', '', ''] },
  g16: { name: 'Gruppe 16', farbe: F.gelb, f: ['H₂O', 'H₂S', 'H₂Se', 'H₂Te'], T: [100, -60.3, -41.3, -2], kraft: ['Wasserstoffbrücken', '', '', ''] },
};
/** Geschätzter Siedepunkt der ersten Verbindung ohne Wasserstoffbrücken: Gerade durch die beiden nächsten */
const ohne = (T: number[]) => 2 * T[1] - T[2];
function Ansicht({ p, laeuft, neustart }: SimProps) {
  const s = useMemo(() => ({ t: 0, m: Array.from({ length: 16 }, (_, i) => ({ x: (i % 4) / 4 + 0.12, y: Math.floor(i / 4) / 4 + 0.12, a: Math.random() * 6.28, vx: Math.random() - 0.5, vy: Math.random() - 0.5 })) }), [neustart]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Siedepunkte der Wasserstoffverbindungen und ein Blick auf die Teilchen"
      zeichne={(ctx, w, h, dt) => {
        s.t += dt;
        const r = { x: 58, y: 44, w: w - 90, h: h * 0.46 }, { X, Y } = achsen(ctx, r, [1.7, 5.4], [-180, 130], 'Periode', 'Siedepunkt in °C');
        for (const T of [-150, -100, -50, 0, 50, 100]) text(ctx, fmt(T), r.x - 8, Y(T) + 4, F.leise, 12, 'right'); for (const q of [2, 3, 4, 5]) text(ctx, String(q), X(q), r.y + r.h + 17, F.leise, 13, 'center');
        ctx.setLineDash([6, 5]); linie(ctx, [[r.x, Y(p.T)], [r.x + r.w, Y(p.T)]], F.rot, 1.5); ctx.setLineDash([]); text(ctx, `${fmt(p.T)} °C`, r.x + r.w, Y(p.T) - 6, F.rot, 13, 'right');
        for (const [k, g] of Object.entries(REIHE)) {
          ctx.globalAlpha = k === p.gruppe ? 1 : 0.35; linie(ctx, g.T.map((T, i) => [X(i + 2), Y(T)]), g.farbe, k === p.gruppe ? 3 : 2);
          g.T.forEach((T, i) => { kreis(ctx, X(i + 2), Y(T), k === p.gruppe ? 5 : 3, g.farbe); if (k === p.gruppe || i === 0) text(ctx, g.f[i], X(i + 2) + 9, Y(T) + (k === 'g17' ? 16 : -7), g.farbe, 13); });
          ctx.globalAlpha = 1;
        }
        const g = REIHE[p.gruppe]; if (p.ohne && p.gruppe !== 'g14') { ctx.setLineDash([3, 5]); linie(ctx, [[X(2), Y(ohne(g.T))], [X(3), Y(g.T[1])]], g.farbe, 2); ctx.setLineDash([]); kreis(ctx, X(2), Y(ohne(g.T)), 4, F.text); text(ctx, 'ohne Brücken', X(2) + 9, Y(ohne(g.T)) + 14, F.text, 12); }
        // Teilchenbild der ersten Verbindung
        const T0 = g.T[0], gas = p.T > T0, bx = 58, by = h * 0.62, B = w - 90, H = h * 0.24, tempo = Math.sqrt((p.T + 273) / 300); ctx.strokeStyle = F.linie; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, B, H);
        const pos = s.m.map((m, i) => { m.a += dt * tempo; if (gas) { m.x += m.vx * dt * 0.5 * tempo; m.y += m.vy * dt * 0.9 * tempo; if (m.x < 0.03 || m.x > 0.97) { m.vx = -m.vx; m.x = Math.min(0.97, Math.max(0.03, m.x)); } if (m.y < 0.08 || m.y > 0.92) { m.vy = -m.vy; m.y = Math.min(0.92, Math.max(0.08, m.y)); } return [bx + m.x * B, by + m.y * H]; } const zx = ((i % 8) - 3.5) * 34 + (i > 7 ? 17 : 0), zy = i > 7 ? 22 : -12; m.x += ((B / 2 + zx) / B - m.x) * Math.min(1, dt * 3); m.y += ((H * 0.6 + zy) / H - m.y) * Math.min(1, dt * 3); return [bx + m.x * B + Math.sin(m.a * 3 + i) * 2.5 * tempo, by + m.y * H + Math.cos(m.a * 2.6 + i) * 2.5 * tempo]; });
        if (!gas) { ctx.setLineDash(p.gruppe === 'g14' ? [1, 6] : [4, 4]); pos.forEach((a, i) => pos.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 46) linie(ctx, [a as [number, number], b as [number, number]], p.gruppe === 'g14' ? F.linie : F.gelb, 1.5); })); ctx.setLineDash([]); }
        pos.forEach(([x, y]) => kreis(ctx, x, y, 9, g.farbe)); text(ctx, `${g.f[0]} bei ${fmt(p.T)} °C: ${gas ? 'gasförmig, die Teilchen sind frei' : 'flüssig oder fest, die Teilchen halten zusammen'}`, bx, by - 8, F.leise, w < 500 ? 11 : 13);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'gruppe', label: 'Verbindungen mit Wasserstoff', start: 'g16', optionen: Object.entries(REIHE).map(([wert, g]) => ({ wert, label: `${g.name}: ${g.f.join(', ')}` })) }, { typ: 'regler', key: 'T', label: 'Temperatur', min: -175, max: 125, schritt: 5, start: 25, einheit: '°C' }, { typ: 'schalter', key: 'ohne', label: 'Schätzung ohne Wasserstoffbrücken', start: false, wenn: (p) => p.gruppe !== 'g14' }],
  werte: (p) => { const g = REIHE[p.gruppe]; return [{ label: `Siedepunkt ${g.f[0]}`, wert: `${fmt(g.T[0], 4)} °C` }, { label: 'Stärkste Kraft zwischen den Teilchen', wert: g.kraft[0] }, ...(p.gruppe !== 'g14' ? [{ label: 'Ohne Brücken etwa', wert: `${fmt(ohne(g.T), 2)} °C` }] : []), { label: `Zustand von ${g.f[0]}`, wert: p.T > g.T[0] ? 'gasförmig' : 'flüssig oder fest' }]; },
  modell: 'Gemessene Siedepunkte bei Normaldruck. Die Schätzung ohne Wasserstoffbrücken verlängert die Gerade der schwereren Verbindungen, sie ist nur ein grober Anhaltspunkt. Das Teilchenbild unten ist ein Sinnbild: Gestrichelte Linien stehen für Anziehung zwischen Molekülen, nicht für Atombindungen. Zwischen flüssig und fest unterscheidet es nicht.',
  Ansicht,
};
export default sim;

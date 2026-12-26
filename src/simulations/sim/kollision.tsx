import { useMemo } from 'react';
import { boltzmannAnteil } from '../../chemistry/prozesse';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

interface T { x: number; y: number; vx: number; vy: number; art: 'A' | 'B' | 'P'; blitz: number }
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() + 1e-9)) * Math.cos(6.283 * Math.random());
/** Aktivierungsenergie in Simulationseinheiten kT bei 300 K */
const schwelle = (p: any) => (p.kat ? 0.55 : 1) * p.Ea;
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => { const v = 0.16; const t: T[] = []; for (const [art, n] of [['A', p.nA], ['B', p.nB]] as const) for (let i = 0; i < n; i++) t.push({ x: Math.random(), y: Math.random(), vx: gauss() * v, vy: gauss() * v, art, blitz: 0 }); return { t, zeit: 0, spur: [[0, 0]] as [number, number][], stoesse: 0, treffer: 0, T: 300, rate: 0 }; }, [neustart, p.nA, p.nB]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Teilchen A und B stoßen zusammen. Nur bei genug Energie entsteht das Produkt AB"
      zeichne={(ctx, w, h, dt) => {
        const X0 = 20, Y0 = 20, W = w - 40, H = h * 0.56, R = 7, r = { x: 54, y: h * 0.69, w: w - 90, h: h * 0.15 };
        if (s.T !== p.T) { const k = Math.sqrt(p.T / s.T); for (const t of s.t) { t.vx *= k; t.vy *= k; } s.T = p.T; }
        if (dt) {
          s.zeit += dt; const seiten = H / W;
          for (const t of s.t) { t.x += t.vx * dt; t.y += (t.vy * dt) / seiten; if (t.x < 0.012 || t.x > 0.988) { t.vx = -t.vx; t.x = Math.min(0.988, Math.max(0.012, t.x)); } if (t.y < 0.02 || t.y > 0.98) { t.vy = -t.vy; t.y = Math.min(0.98, Math.max(0.02, t.y)); } t.blitz = Math.max(0, t.blitz - dt * 2.5); }
          for (let i = 0; i < s.t.length; i++) for (let j = i + 1; j < s.t.length; j++) {
            const a = s.t[i], b = s.t[j]; if (a.art === 'P' && b.art === 'P') continue;
            const dx = (b.x - a.x) * W, dy = (b.y - a.y) * H, d = Math.hypot(dx, dy); if (d > 2 * R || d === 0) continue;
            const nx = dx / d, ny = dy / d, vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (vn <= 0) continue;
            if ((a.art === 'A' && b.art === 'B') || (a.art === 'B' && b.art === 'A')) {
              s.stoesse++;
              // Energie entlang der Stoßlinie in Einheiten von kT bei 300 K (Masse 1, v² = 0,16²)
              if ((vn * vn) / 4 / 0.0256 > schwelle(p)) { s.treffer++; a.art = 'P'; a.blitz = 1; a.vx = ((a.vx + b.vx) / 2) * 1.2; a.vy = ((a.vy + b.vy) / 2) * 1.2; s.t.splice(j, 1); break; }
            }
            a.vx -= vn * nx; a.vy -= vn * ny; b.vx += vn * nx; b.vy += vn * ny;
          }
          const P = s.t.filter((t) => t.art === 'P').length; if (s.zeit - s.spur[s.spur.length - 1][0] > 0.25) s.spur.push([s.zeit, P]); if (s.spur.length > 800) s.spur = s.spur.filter((_, i) => i % 2 === 0);
        }
        ctx.strokeStyle = F.linie; ctx.lineWidth = 2; ctx.strokeRect(X0, Y0, W, H);
        for (const t of s.t) { const x = X0 + t.x * W, y = Y0 + t.y * H; if (t.blitz > 0) { ctx.globalAlpha = t.blitz * 0.6; kreis(ctx, x, y, 22, F.gelb); ctx.globalAlpha = 1; } if (t.art === 'P') { kreis(ctx, x - 5, y, R, F.blau); kreis(ctx, x + 5, y, R, F.rot); } else kreis(ctx, x, y, R, t.art === 'A' ? F.blau : F.rot); }
        const n = Math.min(p.nA, p.nB), tm = Math.max(20, s.zeit * 1.05), { X, Y } = achsen(ctx, r, [0, tm], [0, n * 1.05], `Zeit, hier ${fmt(tm, 2)} s`, 'Fertige Teilchen AB', 17); linie(ctx, s.spur.map(([a, b]) => [X(a), Y(b)]), F.gelb, 3); text(ctx, String(n), r.x - 8, Y(n) + 4, F.leise, 12, 'right');
        const P = s.t.filter((t) => t.art === 'P').length; melde([{ label: 'Produkte AB', wert: `${P} von ${n}` }, { label: 'Stöße A mit B', wert: fmt(s.stoesse) }, { label: 'Davon erfolgreich', wert: s.stoesse ? `${fmt((s.treffer / s.stoesse) * 100, 2)} %` : '–' }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [
    { typ: 'regler', key: 'T', label: 'Temperatur', min: 150, max: 900, schritt: 10, start: 300, einheit: 'K' }, { typ: 'regler', key: 'nA', label: 'Teilchen A (blau)', min: 5, max: 80, schritt: 5, start: 40 }, { typ: 'regler', key: 'nB', label: 'Teilchen B (rot)', min: 5, max: 80, schritt: 5, start: 40 },
    { typ: 'regler', key: 'Ea', label: 'Aktivierungsenergie', min: 0, max: 8, schritt: 0.5, start: 3, hinweis: 'In Einheiten der Wärmeenergie RT bei 300 K.' }, { typ: 'schalter', key: 'kat', label: 'Katalysator', start: false, hinweis: 'Senkt die Aktivierungsenergie fast auf die Hälfte.' },
  ],
  werte: (p) => [{ label: 'Erwartet nach Arrhenius', wert: `${fmt(boltzmannAnteil(schwelle(p) * 2.494, p.T) * 100, 2)} %` }],
  modell: 'Runde Scheiben in der Ebene. Ein Stoß ist erfolgreich, wenn die Energie entlang der Stoßlinie über der Schwelle liegt. Bei echten Molekülen muss zusätzlich die Ausrichtung passen. Die Rückreaktion ist ausgeschaltet. Bei wenigen Teilchen schwankt der Anteil erfolgreicher Stöße, zu Beginn liegt er oft über dem erwarteten Wert, weil die schnellen Teilchen zuerst reagieren.',
  Ansicht,
};
export default sim;

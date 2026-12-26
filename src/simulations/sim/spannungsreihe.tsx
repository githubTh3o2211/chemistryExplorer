import { useMemo } from 'react';
import { HALBZELLEN, halbzelle } from '../../chemistry/prozesse';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const daten = (p: any) => { const m = halbzelle(p.metall), l = halbzelle(p.loesung), d = l.E0 - m.E0; return { m, l, d, ja: d > 0.001 }; };
function Ansicht({ p, laeuft, neustart, setze }: SimProps) {
  const s = useMemo(() => ({ t: 0, f: 0, ion: Array.from({ length: 14 }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * 6 })) }), [neustart, p.metall, p.loesung]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Metallstab in einer Salzlösung und die Spannungsreihe der Metalle"
      onZeiger={(art, x, y, w, h) => { if (art !== 'down' || y < h * 0.66) return; const i = Math.round(((x - 34) / (w - 68)) * (HALBZELLEN.length - 1)); if (HALBZELLEN[i]) setze({ metall: HALBZELLEN[i].id }); }}
      zeichne={(ctx, w, h, dt) => {
        const { m, l, d, ja } = daten(p); s.t += dt; if (ja) s.f = Math.min(1, s.f + dt * 0.09);
        const B = Math.min(300, w * 0.6), x0 = (w - B) / 2, y0 = 40, H = h * 0.46;
        ctx.globalAlpha = 1 - s.f * 0.65; ctx.fillStyle = l.loesung; ctx.fillRect(x0, y0 + 34, B, H - 34); ctx.globalAlpha = s.f; ctx.fillStyle = m.loesung; ctx.fillRect(x0, y0 + 34, B, H - 34); ctx.globalAlpha = 1;
        const dick = 34 * (1 - s.f * 0.35), mx = x0 + B / 2; ctx.fillStyle = m.farbe; ctx.fillRect(mx - 17, y0 - 26, 34, 62); ctx.fillRect(mx - dick / 2, y0 + 34, dick, H - 70);
        if (ja) for (let i = 0; i < Math.floor(s.f * 70); i++) { const seite = i % 2 ? 1 : -1; kreis(ctx, mx + seite * (dick / 2 + 3 + ((i * 7) % 9)), y0 + 44 + ((i * 37) % Math.max(1, H - 84)), 4.5, l.farbe); }
        s.ion.forEach((q, i) => { q.a += dt * 2; const links = i % 2 === 0, x = links ? x0 + 16 + q.x * (B / 2 - 56) : mx + 40 + q.x * (B / 2 - 56), y = y0 + 52 + q.y * (H - 74) + Math.sin(q.a) * 4, fremd = i / 14 < s.f * 0.85, z = fremd ? m : l; kreis(ctx, x, y, 9, z.farbe); text(ctx, z.z > 1 ? `${z.z}+` : '+', x, y + 4, '#07161c', 11, 'center'); });
        ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.lineTo(x0 + B, y0); ctx.stroke();
        text(ctx, ja ? `${m.name} löst sich auf, ${l.name} scheidet sich ab` : m.id === l.id ? 'Gleiches Metall: keine sichtbare Änderung' : `Nichts passiert: ${m.name} ist edler als ${l.name}`, w / 2, y0 + H + 24, ja ? F.gelb : F.leise, w < 500 ? 13 : 16, 'center');
        const y = h * 0.8, X = (i: number) => 34 + (i / (HALBZELLEN.length - 1)) * (w - 68); linie(ctx, [[X(0), y], [X(9), y]], F.linie, 3);
        HALBZELLEN.forEach((q, i) => { const an = q.id === m.id || q.id === l.id; kreis(ctx, X(i), y, an ? 11 : 7, q.farbe); if (an) { ctx.strokeStyle = q.id === m.id ? F.gelb : F.blau; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(i), y, 15, 0, 7); ctx.stroke(); } text(ctx, q.metall, X(i), y - 22, F.text, 14, 'center'); text(ctx, fmt(q.E0, 2), X(i), y + 30, F.leise, w < 500 ? 10 : 12, 'center'); });
        text(ctx, 'unedel', X(0) - 10, y + 48, F.leise, 13); text(ctx, 'edel', X(9) + 10, y + 48, F.leise, 13, 'right'); if (ja) { const a = X(HALBZELLEN.indexOf(m)), b = X(HALBZELLEN.indexOf(l)); pfeil(ctx, a, y - 42, b, y - 42, F.blau, 2); text(ctx, 'Elektronen', (a + b) / 2, y - 48, F.blau, 12, 'center'); }
        void d;
      }} />
  );
}
const optionen = HALBZELLEN.map((q) => ({ wert: q.id, label: `${q.name} (${fmt(q.E0, 3)} V)` }));
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'metall', label: 'Metallstab', start: 'Zn', optionen }, { typ: 'auswahl', key: 'loesung', label: 'Lösung mit Ionen von', start: 'Cu', optionen }],
  werte: (p) => { const { m, l, d, ja } = daten(p); return [{ label: 'Reagiert es?', wert: ja ? 'ja, von selbst' : 'nein' }, { label: 'Potenzialdifferenz', wert: `${fmt(d)} V` }, { label: 'Oxidation', wert: ja ? `${m.metall} → ${m.ion} + ${m.z} e⁻` : '–' }, { label: 'Reduktion', wert: ja ? `${l.ion} + ${l.z} e⁻ → ${l.metall}` : '–' }]; },
  modell: 'Standardpotenziale bei 25 °C und 1 mol/L. Metalle wie Aluminium reagieren in Wirklichkeit oft langsam, weil eine Oxidschicht sie schützt. Magnesium reagiert zusätzlich mit dem Wasser. Das Tempo ist frei gewählt.',
  hilfe: 'Tippe unten auf ein Metall, um den Stab zu wechseln.',
  Ansicht,
};
export default sim;

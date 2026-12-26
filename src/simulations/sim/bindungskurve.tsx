import { morse, morseA, ZWEIATOMIG } from '../../chemistry/bindung';
import { atomFarbe, elementVon } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const daten = (p: any) => { const m = ZWEIATOMIG[p.paar], ma = elementVon.get(m.a)!.masse, mb = elementVon.get(m.b)!.masse, a = morseA(m.D, m.we, (ma * mb) / (ma + mb)); return { m, a, E: (r: number) => morse(r, m.D, a, m.r0) }; };
function Ansicht({ p, setze }: SimProps) {
  return (
    <Canvas2D laeuft={false} beschreibung="Zwei Atome nähern sich an, darunter die Energie in Abhängigkeit vom Abstand"
      onZeiger={(art, x, _y, w) => { if (art === 'up') return; const r = 40 + ((x - 60) / (w - 90)) * 360; if (r >= 40 && r <= 400) setze({ r: Math.round(r) }); }}
      zeichne={(ctx, w, h) => {
        const { m, E } = daten(p), mitte = w / 2, yA = h * 0.22, s = Math.min(1.05, w / 620), d = p.r * s, naehe = Math.max(0, Math.min(1, 1 - (p.r - m.r0) / (m.r0 * 1.4)));
        // Elektronenwolken: Je näher, desto mehr Ladung zwischen den Kernen
        const wolke = (x: number, el: string) => { const R = (elementVon.get(el)!.radius! + 45) * s * 0.95, g = ctx.createRadialGradient(x, yA, 0, x, yA, R); g.addColorStop(0, atomFarbe(el) + 'aa'); g.addColorStop(1, atomFarbe(el) + '00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, yA, R, 0, 7); ctx.fill(); };
        ctx.globalCompositeOperation = 'lighter'; wolke(mitte - d / 2, m.a); wolke(mitte + d / 2, m.b);
        if (naehe > 0) { const g = ctx.createRadialGradient(mitte, yA, 0, mitte, yA, 60 * s); g.addColorStop(0, `rgb(245 185 74 / ${0.6 * naehe})`); g.addColorStop(1, 'rgb(245 185 74 / 0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mitte, yA, 60 * s, 0, 7); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over';
        for (const [x, el] of [[mitte - d / 2, m.a], [mitte + d / 2, m.b]] as const) { kreis(ctx, x, yA, 6, F.rot); text(ctx, el, x, yA - 14, F.text, 15, 'center'); }
        const f = -(E(p.r + 1) - E(p.r - 1)) / 2, kraft = Math.min(60, Math.abs(f) * 9) * Math.sign(f);
        if (Math.abs(kraft) > 4) { pfeil(ctx, mitte - d / 2, yA + 26, mitte - d / 2 - kraft, yA + 26, F.gelb); pfeil(ctx, mitte + d / 2, yA + 26, mitte + d / 2 + kraft, yA + 26, F.gelb); }
        const r = { x: 60, y: h * 0.44, w: w - 90, h: h * 0.38 }, tief = Math.max(m.D * 1.15, 300), { X, Y } = achsen(ctx, r, [40, 400], [-tief, tief * 0.7], 'Abstand der Kerne in pm', 'Energie in kJ/mol');
        text(ctx, '0', r.x - 8, Y(0) + 5, F.leise, 12, 'right'); text(ctx, fmt(-m.D), r.x - 8, Y(-m.D) + 5, F.leise, 12, 'right');
        const pts: [number, number][] = []; for (let q = 40; q <= 400; q += 2) { const e = E(q); if (e < tief * 0.7) pts.push([X(q), Y(e)]); }
        linie(ctx, pts, F.blau, 3); ctx.setLineDash([3, 5]); linie(ctx, [[X(m.r0), Y(-m.D)], [X(m.r0), r.y + r.h]], F.leise, 1.5); ctx.setLineDash([]);
        kreis(ctx, X(p.r), Math.max(r.y, Y(E(p.r))), 8, F.gelb);
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'paar', label: 'Molekül', start: 'h2', optionen: Object.entries(ZWEIATOMIG).map(([wert, m]) => ({ wert, label: m.name })) }, { typ: 'regler', key: 'r', label: 'Abstand der Kerne', min: 40, max: 400, schritt: 1, start: 300, einheit: 'pm' }],
  werte: (p) => { const { m, E } = daten(p), e = E(p.r), f = -(E(p.r + 1) - E(p.r - 1)); return [{ label: 'Energie', wert: `${fmt(e)} kJ/mol` }, { label: 'Kraft', wert: Math.abs(p.r - m.r0) < 2 ? 'keine, stabiler Abstand' : f > 0 ? 'Abstoßung' : Math.abs(f) < 0.05 ? 'kaum Anziehung' : 'Anziehung' }, { label: 'Bindungslänge', wert: `${fmt(m.r0, 4)} pm` }, { label: 'Bindungsenergie', wert: `${m.D} kJ/mol` }, { label: 'Bindungsordnung', wert: String(m.ordnung) }]; },
  modell: 'Die Kurve ist ein Morse-Potenzial, angepasst an gemessene Bindungslänge, Bindungsenergie und Schwingungsfrequenz (NIST). Bei sehr kleinen Abständen ist es ungenau. Die leuchtende Wolke zwischen den Kernen deutet die gemeinsamen Elektronen an und ist nicht berechnet.',
  hilfe: 'Zieh im Diagramm, um die Atome zu bewegen.',
  Ansicht,
};
export default sim;

import { berechnePH, indikatorCSS } from '../../chemistry/saeure-base';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const PUFFER: Record<string, { name: string; pKs: number; ha: string; a: string }> = { acetat: { name: 'Essigsäure und Acetat', pKs: 4.756, ha: 'CH₃COOH', a: 'CH₃COO⁻' }, phosphat: { name: 'Dihydrogen- und Hydrogenphosphat', pKs: 7.21, ha: 'H₂PO₄⁻', a: 'HPO₄²⁻' }, ammonium: { name: 'Ammonium und Ammoniak', pKs: 9.25, ha: 'NH₄⁺', a: 'NH₃' } };
/** z: Zugabe in mmol je Liter, positiv Base, negativ Säure */
const phPuffer = (p: any, z = p.z) => { const q = PUFFER[p.art], cA = p.c * p.anteil, z0 = 0; return berechnePH({ stark: cA + z / 1000, schwach: [{ c: p.c, pKs: [q.pKs], z0 }] }); };
const phWasser = (z: number) => berechnePH({ stark: z / 1000, schwach: [] });
function Ansicht({ p, setze }: SimProps) {
  return (
    <Canvas2D laeuft={false} beschreibung="Vergleich: pH-Wert von Wasser und einer Pufferlösung bei Zugabe von Säure oder Base"
      onZeiger={(art, x, _y, w) => { if (art !== 'up') setze({ z: Math.round(Math.min(100, Math.max(-100, ((x - 52) / (w - 80)) * 200 - 100))) }); }}
      zeichne={(ctx, w, h) => {
        const r = { x: 52, y: 40, w: w - 80, h: h * 0.44 }, { X, Y } = achsen(ctx, r, [-100, 100], [0, 14], 'Zugabe in mmol je Liter', 'pH-Wert', 34); for (const q of [0, 7, 14]) text(ctx, String(q), r.x - 8, Y(q) + 5, F.leise, 12, 'right'); text(ctx, 'Säure', r.x, r.y + r.h + 17, F.rot, 13); text(ctx, 'Base', r.x + r.w, r.y + r.h + 17, F.blau, 13, 'right');
        const A: [number, number][] = [], B: [number, number][] = []; for (let z = -100; z <= 100; z += 1) { A.push([X(z), Y(phWasser(z))]); B.push([X(z), Y(phPuffer(p, z))]); } linie(ctx, A, F.leise, 2.5); linie(ctx, B, F.gelb, 3.5); ctx.setLineDash([3, 5]); linie(ctx, [[X(p.z), r.y], [X(p.z), r.y + r.h]], F.linie, 2); ctx.setLineDash([]);
        const a = phWasser(p.z), b = phPuffer(p); kreis(ctx, X(p.z), Y(a), 7, F.leise); kreis(ctx, X(p.z), Y(b), 8, F.gelb);
        const g = Math.min(130, w * 0.3), y = h * 0.66, H = h * 0.15; ([[w * 0.28, 'Wasser', a, F.leise], [w * 0.72, 'Puffer', b, F.gelb]] as const).forEach(([x, n, pH, f]) => { ctx.fillStyle = indikatorCSS('universal', pH); ctx.fillRect(x - g / 2, y + H * 0.2, g, H * 0.8); ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - g / 2, y); ctx.lineTo(x - g / 2, y + H); ctx.lineTo(x + g / 2, y + H); ctx.lineTo(x + g / 2, y); ctx.stroke(); text(ctx, `${n}: pH ${fmt(pH)}`, x, y + H + 22, f, 15, 'center'); });
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [
    { typ: 'auswahl', key: 'art', label: 'Puffer', start: 'acetat', optionen: Object.entries(PUFFER).map(([wert, q]) => ({ wert, label: q.name })) }, { typ: 'regler', key: 'z', label: 'Starke Säure oder Base zugeben', min: -100, max: 100, schritt: 1, start: 0, zeige: (v) => (v === 0 ? 'nichts' : v < 0 ? `${-v} mmol/L Säure` : `${v} mmol/L Base`) },
    { typ: 'regler', key: 'c', label: 'Gesamtkonzentration des Puffers', min: 0.02, max: 0.5, schritt: 0.01, start: 0.2, einheit: 'mol/L' }, { typ: 'regler', key: 'anteil', label: 'Anteil der basischen Form', min: 0.1, max: 0.9, schritt: 0.05, start: 0.5, zeige: (v) => `${fmt(v * 100)} %` },
  ],
  werte: (p) => { const q = PUFFER[p.art], b = phPuffer(p), start = phPuffer(p, 0); return [{ label: 'pH des Puffers', wert: fmt(b) }, { label: 'Änderung im Puffer', wert: fmt(Math.abs(b - start) < 0.005 ? 0 : b - start, 2) }, { label: 'pH in reinem Wasser', wert: fmt(phWasser(p.z)) }, { label: 'pKs-Wert', wert: fmt(q.pKs) }, { label: 'Säureform', wert: q.ha }, { label: 'Baseform', wert: q.a }, { label: 'Puffer', wert: Math.abs(b - q.pKs) <= 1 ? 'arbeitet gut' : 'erschöpft oder ungünstig gemischt' }]; },
  modell: 'Berechnet aus der Ladungsbilanz bei 25 °C, Aktivitäten gleich Konzentrationen. Die Volumenänderung durch die Zugabe ist vernachlässigt. Bei Phosphat ist nur die mittlere Stufe berücksichtigt.',
  hilfe: 'Zieh im Diagramm nach links für Säure, nach rechts für Base.',
  Ansicht,
};
export default sim;

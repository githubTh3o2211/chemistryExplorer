import { useEffect, useRef } from 'react';
import { atomFarbe, elementVon } from '../../data/elemente';
import { Canvas2D, F, kreis, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** Atome mit Lage und freien Paaren (Winkel in Grad, 0 = rechts, 90 = oben), Bindungen mit Ordnung */
interface L { name: string; atome: [el: string, x: number, y: number, frei: number[]][]; bind: [number, number, number][]; hinweis?: string }
const M: Record<string, L> = {
  h2: { name: 'Wasserstoff H₂', atome: [['H', -0.5, 0, []], ['H', 0.5, 0, []]], bind: [[0, 1, 1]] },
  hcl: { name: 'Chlorwasserstoff HCl', atome: [['H', -0.5, 0, []], ['Cl', 0.5, 0, [90, 0, 270]]], bind: [[0, 1, 1]] },
  h2o: { name: 'Wasser H₂O', atome: [['O', 0, 0.25, [50, 130]], ['H', -0.79, -0.36, []], ['H', 0.79, -0.36, []]], bind: [[0, 1, 1], [0, 2, 1]] },
  nh3: { name: 'Ammoniak NH₃', atome: [['N', 0, 0.15, [90]], ['H', -0.95, -0.05, []], ['H', 0.95, -0.05, []], ['H', 0, -0.85, []]], bind: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  ch4: { name: 'Methan CH₄', atome: [['C', 0, 0, []], ['H', -1, 0, []], ['H', 1, 0, []], ['H', 0, 1, []], ['H', 0, -1, []]], bind: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
  o2: { name: 'Sauerstoff O₂', atome: [['O', -0.55, 0, [120, 240]], ['O', 0.55, 0, [60, 300]]], bind: [[0, 1, 2]], hinweis: 'Die Formel erfüllt die Oktettregel, erklärt aber nicht die zwei ungepaarten Elektronen von O₂.' },
  n2: { name: 'Stickstoff N₂', atome: [['N', -0.55, 0, [180]], ['N', 0.55, 0, [0]]], bind: [[0, 1, 3]] },
  co2: { name: 'Kohlenstoffdioxid CO₂', atome: [['C', 0, 0, []], ['O', -1.1, 0, [120, 240]], ['O', 1.1, 0, [60, 300]]], bind: [[0, 1, 2], [0, 2, 2]] },
  c2h4: { name: 'Ethen C₂H₄', atome: [['C', -0.55, 0, []], ['C', 0.55, 0, []], ['H', -1.05, 0.85, []], ['H', -1.05, -0.85, []], ['H', 1.05, 0.85, []], ['H', 1.05, -0.85, []]], bind: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]] },
  c2h2: { name: 'Ethin C₂H₂', atome: [['C', -0.55, 0, []], ['C', 0.55, 0, []], ['H', -1.55, 0, []], ['H', 1.55, 0, []]], bind: [[0, 1, 3], [0, 2, 1], [1, 3, 1]] },
  ch2o: { name: 'Methanal CH₂O', atome: [['C', 0, 0, []], ['O', 0, 1.1, [30, 150]], ['H', -0.87, -0.5, []], ['H', 0.87, -0.5, []]], bind: [[0, 1, 2], [0, 2, 1], [0, 3, 1]] },
  bf3: { name: 'Bortrifluorid BF₃', atome: [['B', 0, 0, []], ['F', 0, 1, [0, 90, 180]], ['F', -0.87, -0.5, [120, 210, 300]], ['F', 0.87, -0.5, [60, 330, 240]]], bind: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], hinweis: 'Ausnahme: Bor hat hier nur sechs Außenelektronen.' },
};
const zahl = (m: L) => { const v = m.atome.map(([e]) => elementVon.get(e)!.valenz), ges = v.reduce((a, b) => a + b, 0), b = m.bind.reduce((s, x) => s + x[2], 0), f = m.atome.reduce((s, a) => s + a[3].length, 0); return { v, ges, b, f }; };
const oktett = (m: L, i: number) => 2 * m.atome[i][3].length + 2 * m.bind.filter((b) => b[0] === i || b[1] === i).reduce((s, b) => s + b[2], 0);

function Ansicht({ p, setze, laeuft, neustart }: SimProps) {
  const uhr = useRef(0);
  useEffect(() => { uhr.current = 0; }, [p.schritt, p.molekuel, neustart]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung={`Lewis-Formel von ${M[p.molekuel].name}, Schritt ${p.schritt + 1}`}
      zeichne={(ctx, w, h, dt) => {
        uhr.current += dt; if (laeuft && uhr.current > 3.2 && p.schritt < 3) { uhr.current = -99; setze({ schritt: p.schritt + 1 }); }
        const m = M[p.molekuel], s = Math.min(w / 4.4, h / 4.2), cx = w / 2, cy = h * 0.54, P = (i: number) => ({ x: cx + m.atome[i][1] * s, y: cy - m.atome[i][2] * s }), { v } = zahl(m), r = Math.min(24, s * 0.26);
        const punkt = (x: number, y: number) => kreis(ctx, x, y, 4.5, F.gelb);
        if (p.schritt >= 1) for (const [a, b, o] of m.bind) {
          const A = P(a), B = P(b), L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L;
          for (let k = 0; k < o; k++) {
            const q = (k - (o - 1) / 2) * 11, x1 = A.x + ux * r * 1.15 - uy * q, y1 = A.y + uy * r * 1.15 + ux * q, x2 = B.x - ux * r * 1.15 - uy * q, y2 = B.y - uy * r * 1.15 + ux * q;
            ctx.strokeStyle = F.gelb; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          }
        }
        if (p.schritt >= 2) m.atome.forEach(([, , , frei], i) => frei.forEach((g) => { const a = (g * Math.PI) / 180, O = P(i), x = O.x + Math.cos(a) * r * 1.5, y = O.y - Math.sin(a) * r * 1.5, tx = Math.sin(a) * r * 0.62, ty = Math.cos(a) * r * 0.62; ctx.strokeStyle = F.blau; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - tx, y - ty); ctx.lineTo(x + tx, y + ty); ctx.stroke(); }));
        if (p.schritt === 0) m.atome.forEach((_, i) => { const O = P(i); for (let k = 0; k < v[i]; k++) { const a = (k / v[i]) * 6.283 - 1.57; punkt(O.x + Math.cos(a) * r * 1.5, O.y + Math.sin(a) * r * 1.5); } });
        if (p.schritt === 3) m.atome.forEach(([e], i) => { const O = P(i), n = oktett(m, i), gut = n === (e === 'H' ? 2 : 8); ctx.setLineDash([4, 5]); ctx.strokeStyle = gut ? F.gruen : F.rot; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(O.x, O.y, r * 2.05, 0, 7); ctx.stroke(); ctx.setLineDash([]); });
        m.atome.forEach(([e], i) => { const O = P(i); kreis(ctx, O.x, O.y, r, atomFarbe(e)); text(ctx, e, O.x, O.y + 6, '#07161c', 17, 'center'); });
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'molekuel', label: 'Molekül', start: 'h2o', optionen: Object.entries(M).map(([wert, m]) => ({ wert, label: m.name })) }, { typ: 'regler', key: 'schritt', label: 'Schritt', min: 0, max: 3, schritt: 1, start: 0 }],
  schritte: (p) => {
    const m = M[p.molekuel], { v, ges, b, f } = zahl(m);
    return [
      { titel: 'Außenelektronen zählen', text: `${m.atome.map(([e], i) => `${e}: ${v[i]}`).join(', ')}. Zusammen ${ges}, also ${ges / 2} Paare.` },
      { titel: 'Atome verbinden', text: `Jeder Strich ist ein gemeinsames Elektronenpaar. Hier sind es ${b}.` },
      { titel: 'Freie Paare setzen', text: f ? `Die übrigen ${f} Paare gehören nur einem Atom (blaue Striche).` : 'Es bleibt kein Paar übrig, alle sind in Bindungen.' },
      { titel: 'Oktett prüfen', text: m.hinweis ?? 'Grüner Kreis: H hat zwei, alle anderen Atome haben acht Elektronen um sich.' },
    ];
  },
  werte: (p) => { const m = M[p.molekuel], { ges, b, f } = zahl(m); return [{ label: 'Außenelektronen', wert: String(ges) }, { label: 'Bindende Paare', wert: String(b) }, { label: 'Freie Paare', wert: String(f) }, { label: 'Verteilt', wert: `2 · (${b} + ${f}) = ${2 * (b + f)}` }]; },
  modell: 'Lewis-Formeln zählen Elektronenpaare. Sie zeigen nicht die räumliche Form und nicht, wo sich Elektronen wirklich aufhalten. Die Oktettregel gilt streng nur für C, N, O und F.',
  Ansicht,
};
export default sim;

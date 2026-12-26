import { useMemo } from 'react';
import { molareMasse, schoen } from '../../chemistry/formel';
import { atomFarbe } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const M: Record<string, { name: string; poly: string; f: string; rest: string; farbe: string; nutzen: string }> = {
  ethen: { name: 'Ethen', poly: 'Polyethylen (PE)', f: 'C2H4', rest: 'H', farbe: '#f2f4f2', nutzen: 'Tüten, Flaschen, Rohre' }, propen: { name: 'Propen', poly: 'Polypropylen (PP)', f: 'C3H6', rest: 'CH₃', farbe: '#8fa0a6', nutzen: 'Becher, Verpackungen, Teppiche' },
  vinylchlorid: { name: 'Vinylchlorid', poly: 'Polyvinylchlorid (PVC)', f: 'C2H3Cl', rest: 'Cl', farbe: '#5fcf62', nutzen: 'Fensterrahmen, Bodenbeläge' }, styrol: { name: 'Styrol', poly: 'Polystyrol (PS)', f: 'C8H8', rest: 'C₆H₅', farbe: '#f5b94a', nutzen: 'Styropor, Joghurtbecher' }, tfe: { name: 'Tetrafluorethen', poly: 'PTFE', f: 'C2F4', rest: 'F', farbe: '#9be07a', nutzen: 'Antihaftbeschichtung, Dichtungen' },
};
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ n: 0, t: 0, frei: Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28 })) }), [neustart, p.mono]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung={`Kettenwachstum von ${M[p.mono].poly} aus einzelnen Bausteinen`}
      zeichne={(ctx, w, h, dt) => {
        const m = M[p.mono]; s.t += dt; if (s.n < p.ziel && dt) s.n = Math.min(p.ziel, s.n + dt * p.tempo * (0.7 + 0.6 * Math.random()));
        const n = Math.floor(s.n), L = Math.min(30, w / 13), zeile = Math.max(3, Math.floor((w - 90) / (2 * L))), sicht = zeile * 3, ab = Math.max(0, n - sicht), H = L * 2.9, y0 = 92;
        const ort = (i: number): [number, number] => { const z = Math.floor(i / (zeile * 2)), k = i % (zeile * 2), r = z % 2 === 0; return [46 + (r ? k : zeile * 2 - 1 - k) * L, y0 + z * H + (k % 2 ? L * 0.42 : 0)]; };
        text(ctx, n > sicht ? `Ende der Kette, ${fmt(ab)} Bausteine davor nicht gezeigt` : 'Wachsende Kette', 24, 34, F.leise, 14);
        const N = Math.min(n, sicht) * 2; for (let i = 0; i < N; i++) { if (i) linie(ctx, [ort(i - 1), ort(i)], i % 2 ? F.gelb : F.leise, i % 2 ? 4 : 3); }
        for (let i = 0; i < N; i++) { const [x, y] = ort(i), rest = i % 2 === 1, auf = i % 2 === 0 ? -1 : 1; for (const q of [-1, 1]) { const ex = x + q * L * 0.32, ey = y + auf * L * 0.72; linie(ctx, [[x, y], [ex, ey]], F.linie, 2); kreis(ctx, ex, ey, L * (p.mono === 'styrol' && rest && q === 1 ? 0.34 : 0.2), p.mono === 'tfe' ? m.farbe : rest && q === 1 ? m.farbe : atomFarbe('H')); } kreis(ctx, x, y, L * 0.27, atomFarbe('C')); }
        if (s.n < p.ziel && N) { const [x, y] = ort(N - 1); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(s.t * 8); kreis(ctx, x, y, L * 0.55, F.gelb); ctx.globalAlpha = 1; kreis(ctx, x, y, L * 0.27, atomFarbe('C')); }
        const yU = h * 0.72; text(ctx, `Freie Bausteine: ${m.name}`, 24, yU - 10, F.leise, 14); const rest = Math.ceil(26 * (1 - s.n / p.ziel)); s.frei.slice(0, rest).forEach((q) => { q.a += dt; const x = 40 + ((q.x + Math.sin(q.a * 0.2) * 0.03 + 1) % 1) * (w - 80), y = yU + 14 + q.y * (h * 0.14), c = Math.cos(q.a) * 8, d = Math.sin(q.a) * 8; linie(ctx, [[x - c - 2, y - d - 2], [x + c - 2, y + d - 2]], F.gelb, 2.5); linie(ctx, [[x - c + 2, y - d + 2], [x + c + 2, y + d + 2]], F.gelb, 2.5); kreis(ctx, x - c, y - d, 5, atomFarbe('C')); kreis(ctx, x + c, y + d, 5, p.mono === 'ethen' ? atomFarbe('C') : m.farbe); });
        const K = molareMasse(m.f); melde([{ label: 'Bausteine in der Kette', wert: fmt(n) }, { label: 'Molare Masse der Kette', wert: `${fmt(n * K)} g/mol` }, { label: 'Länge, ganz gestreckt', wert: `${fmt(n * 0.254)} nm` }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'mono', label: 'Baustein (Monomer)', start: 'ethen', optionen: Object.entries(M).map(([wert, m]) => ({ wert, label: `${m.name} → ${m.poly}` })) }, { typ: 'regler', key: 'ziel', label: 'Bausteine je Kette', min: 5, max: 10000, start: 40, log: true }, { typ: 'regler', key: 'tempo', label: 'Wachstum', min: 2, max: 2000, start: 6, log: true, einheit: 'je Sekunde' }],
  werte: (p) => { const m = M[p.mono]; return [{ label: 'Kunststoff', wert: m.poly }, { label: 'Baustein', wert: schoen(m.f) }, { label: 'Seitengruppe', wert: m.rest }, { label: 'Verwendung', wert: m.nutzen }]; },
  modell: 'Kettenwachstum einer radikalischen Polymerisation: Am aktiven Ende (leuchtend) klappt die Doppelbindung des nächsten Bausteins auf. Startradikale und Kettenabbruch sind weggelassen. Echte Ketten sind geknäuelt, unterschiedlich lang und wachsen viel schneller. Die Startgruppen sind in der molaren Masse nicht enthalten.',
  Ansicht,
};
export default sim;

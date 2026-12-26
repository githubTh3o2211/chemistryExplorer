import { useMemo } from 'react';
import { berechnePH, protolysegrad } from '../../chemistry/saeure-base';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** pKs bei 25 °C: Tabellenwerte, Abgleich siehe docs/datenquellen.md. Starke Säuren sind in Wasser praktisch ganz zerfallen, ihr pKs ist geschätzt. */
const S: Record<string, { name: string; pKs: number; ha: string; a: string }> = { hcl: { name: 'Salzsäure HCl', pKs: -6, ha: 'HCl', a: 'Cl⁻' }, hf: { name: 'Flusssäure HF', pKs: 3.2, ha: 'HF', a: 'F⁻' }, ameisen: { name: 'Ameisensäure HCOOH', pKs: 3.75, ha: 'HCOOH', a: 'HCOO⁻' }, essig: { name: 'Essigsäure CH₃COOH', pKs: 4.756, ha: 'CH₃COOH', a: 'CH₃COO⁻' }, ammonium: { name: 'Ammonium-Ion NH₄⁺', pKs: 9.25, ha: 'NH₄⁺', a: 'NH₃' } };
const N = 100;
function Ansicht({ p, laeuft, neustart }: SimProps) {
  const s = useMemo(() => ({ t: 0, q: Array.from({ length: N }, (_, i) => ({ x: ((i * 0.7548777) % 1), y: ((i * 0.5698403 + 0.1) % 1), a: Math.random() * 6.28, d: 0, r: Math.random() })) }), [neustart]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Hundert Säureteilchen in Wasser, ein Teil davon hat sein Proton abgegeben"
      zeichne={(ctx, w, h, dt) => {
        s.t += dt; const q = S[p.saeure], a = protolysegrad(p.c, q.pKs), x0 = 24, y0 = 24, W = w - 48, H = h - 176, n = a * N;
        ctx.fillStyle = 'rgb(80 160 190 / 0.13)'; ctx.fillRect(x0, y0, W, H); ctx.strokeStyle = F.linie; ctx.lineWidth = 2; ctx.strokeRect(x0, y0, W, H);
        // Der zerfallene Anteil wechselt ständig: Protonen werden abgegeben und wieder aufgenommen
        const versatz = Math.floor(s.t * 1.4);
        s.q.forEach((t, i) => {
          const ziel = ((i * 37 + versatz * 13) % N) < Math.round(n) ? 1 : 0; t.d += (ziel - t.d) * Math.min(1, (dt || 0.02) * 4); t.a += dt * (0.5 + t.r);
          const X = x0 + 26 + t.x * (W - 52) + Math.sin(t.a) * 5, Y = y0 + 24 + t.y * (H - 48) + Math.cos(t.a * 1.2) * 5, R = Math.min(9, W / 52), hx = X + Math.cos(t.a) * (R + 3 + t.d * 17), hy = Y + Math.sin(t.a) * (R + 3 + t.d * 17);
          kreis(ctx, X, Y, R, t.d > 0.5 ? '#8fcf7a' : '#5d8f6a'); if (t.d > 0.4) { kreis(ctx, hx, hy, R * 0.85, F.rot); kreis(ctx, hx, hy, R * 0.42, F.text); } else kreis(ctx, hx, hy, R * 0.5, F.text);
        });
        const y = h - 128; kreis(ctx, 34, y, 8, '#5d8f6a'); kreis(ctx, 43, y - 5, 4, F.text); text(ctx, `${q.ha}, noch ganz`, 56, y + 5, F.leise, 14); kreis(ctx, w / 2, y, 8, '#8fcf7a'); text(ctx, q.a, w / 2 + 14, y + 5, F.leise, 14); kreis(ctx, w / 2 + 104, y, 8, F.rot); kreis(ctx, w / 2 + 104, y, 4, F.text); text(ctx, 'H₃O⁺', w / 2 + 118, y + 5, F.leise, 14);
        const B = w - 68; linie(ctx, [[34, y + 28], [34 + B, y + 28]], F.linie, 10); if (a > 0.002) linie(ctx, [[34, y + 28], [34 + B * a, y + 28]], F.gelb, 10);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'saeure', label: 'Säure', start: 'essig', optionen: Object.entries(S).map(([wert, q]) => ({ wert, label: q.name })) }, { typ: 'regler', key: 'c', label: 'Konzentration', min: 0.0001, max: 1, start: 0.1, log: true, einheit: 'mol/L' }],
  werte: (p) => { const q = S[p.saeure], a = protolysegrad(p.c, q.pKs), nh = p.saeure === 'ammonium', pH = berechnePH({ stark: nh ? -p.c : 0, schwach: [{ c: p.c, pKs: [q.pKs], z0: nh ? 1 : 0 }] }); return [{ label: 'pKs-Wert', wert: q.pKs < 0 ? 'etwa −6' : fmt(q.pKs, 3) }, { label: 'Protonen abgegeben', wert: `${fmt(a * 100)} %` }, { label: 'pH-Wert', wert: fmt(pH) }, { label: 'Säure ist', wert: q.pKs < 0 ? 'stark' : q.pKs < 4.5 ? 'mittelstark' : 'schwach' }]; },
  modell: 'Gezeigt sind 100 Säureteilchen, ihr zerfallener Anteil ist nach dem Massenwirkungsgesetz berechnet. Anteile unter einem Prozent sind im Bild nicht zu sehen. Das Wasser ist nur angedeutet: In Wirklichkeit kommen bei 0,1 mol/L auf jedes Säureteilchen etwa 550 Wassermoleküle. Aktivitäten sind den Konzentrationen gleichgesetzt.',
  Ansicht,
};
export default sim;

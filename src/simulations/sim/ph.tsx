import { useMemo } from 'react';
import { INDIKATOREN, PROBEN, berechnePH, einstufung, indikatorCSS, indikatorFarbe, verduenne } from '../../chemistry/saeure-base';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const daten = (p: any) => { const q = PROBEN.find((x) => x.id === p.probe)!, f = 10 ** p.verd, pH = berechnePH(verduenne(q, f)); return { q, f, pH, h: 10 ** -pH, oh: 10 ** (pH - 14) }; };
function Ansicht({ p, laeuft, neustart }: SimProps) {
  const s = useMemo(() => ({ pH: 7, t: 0 }), [neustart]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Becherglas mit gefärbter Lösung, pH-Skala und Konzentrationen der Ionen"
      zeichne={(ctx, w, h, dt) => {
        const d = daten(p); s.t += dt; s.pH += (d.pH - s.pH) * Math.min(1, (dt || 0.02) * 5);
        const schmal = w < 560, B = schmal ? w * 0.46 : Math.min(230, w * 0.3), x0 = schmal ? 24 : 46, y0 = 40, H = h * 0.42, voll = H * (0.45 + 0.42 * Math.min(1, p.verd / 4));
        ctx.fillStyle = 'rgb(150 200 215 / 0.14)'; ctx.fillRect(x0, y0 + H - voll, B, voll); ctx.fillStyle = indikatorCSS(p.ind, s.pH, 0.82); ctx.fillRect(x0, y0 + H - voll, B, voll);
        ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 - 6, y0); ctx.lineTo(x0, y0 + 8); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.lineTo(x0 + B, y0); ctx.stroke();
        // Verhältnis der Ionen als 24 Punkte; logarithmisch, sonst wäre fast immer nur eine Sorte zu sehen
        const anteil = Math.max(0, Math.min(1, 1 - s.pH / 14)); for (let i = 0; i < 24; i++) { const x = x0 + 16 + ((i * 0.7548777) % 1) * (B - 32) + Math.sin(s.t + i) * 4, y = y0 + H - 14 - ((i * 0.5698403) % 1) * (voll - 28) + Math.cos(s.t * 1.2 + i * 2) * 4, sauer = (i + 0.5) / 24 < anteil; kreis(ctx, x, y, 6, '#07161c'); kreis(ctx, x, y, 5, sauer ? F.rot : F.blau); }
        const X1 = x0 + B + (schmal ? 14 : 44); text(ctx, `pH ${s.pH.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`, X1, y0 + 34, F.text, schmal ? 26 : 40); text(ctx, einstufung(d.pH), X1, y0 + 60, F.leise, 15);
        // Konzentrationsbalken, eine Kästchenbreite ist eine Zehnerpotenz
        const bw = Math.min(330, w - X1 - 24), L = (c: number) => Math.max(0, Math.min(1, (Math.log10(c) + 14) / 14.5)) * bw; [['H₃O⁺', d.h, F.rot], ['OH⁻', d.oh, F.blau]].forEach(([n, c, f], i) => { const y = y0 + 92 + i * 46; text(ctx, `${n}  ${fmt(c as number, 2)} mol/L`, X1, y, F.text, schmal ? 12 : 14); linie(ctx, [[X1, y + 13], [X1 + bw, y + 13]], F.linie, 7); linie(ctx, [[X1, y + 13], [X1 + L(c as number), y + 13]], f as string, 7); });
        const sx = 34, sw = w - 68, sy = h * 0.64; for (let i = 0; i < 140; i++) { const { rgb, a } = indikatorFarbe(p.ind, i / 10); ctx.fillStyle = `rgb(${rgb.join(' ')} / ${0.15 + a * 0.85})`; ctx.fillRect(sx + (i / 140) * sw, sy, sw / 140 + 1, 26); }
        for (let i = 0; i <= 14; i += schmal ? 2 : 1) text(ctx, String(i), sx + (i / 14) * sw, sy + 44, F.leise, 13, 'center'); const z = sx + (Math.min(14, Math.max(0, s.pH)) / 14) * sw; ctx.fillStyle = F.text; ctx.beginPath(); ctx.moveTo(z, sy - 2); ctx.lineTo(z - 8, sy - 16); ctx.lineTo(z + 8, sy - 16); ctx.fill(); linie(ctx, [[z, sy], [z, sy + 26]], F.text, 2);
        text(ctx, 'sauer', sx, sy + 62, F.leise, 13); text(ctx, 'neutral', sx + sw / 2, sy + 62, F.leise, 13, 'center'); text(ctx, 'basisch', sx + sw, sy + 62, F.leise, 13, 'right');
      }} />
  );
}
const sim: SimDefinition = {
  params: [
    { typ: 'auswahl', key: 'probe', label: 'Lösung', start: 'essig', optionen: PROBEN.map((q) => ({ wert: q.id, label: q.name })) }, { typ: 'regler', key: 'verd', label: 'Mit Wasser verdünnen', min: 0, max: 7, schritt: 0.1, start: 0, zeige: (v) => (v === 0 ? 'unverdünnt' : `auf das ${fmt(10 ** v, 2)}-fache`) },
    { typ: 'auswahl', key: 'ind', label: 'Indikator', start: 'universal', optionen: INDIKATOREN.map((i) => ({ wert: i.id, label: `${i.name} (${i.bereich})` })) },
  ],
  werte: (p) => { const { q, pH, h, oh } = daten(p); return [{ label: 'pH-Wert', wert: fmt(pH) }, { label: 'pOH-Wert', wert: fmt(14 - pH) }, { label: 'c(H₃O⁺)', wert: `${fmt(h)} mol/L` }, { label: 'c(OH⁻)', wert: `${fmt(oh)} mol/L` }, { label: 'H₃O⁺ zu OH⁻', wert: h >= oh ? `${fmt(h / oh, 2)} : 1` : `1 : ${fmt(oh / h, 2)}` }, { label: 'Hinweis', wert: q.gefahr ? `${q.gefahr}. ${q.info}` : q.info }]; },
  modell: 'Der pH-Wert wird aus der Ladungsbilanz aller Ionen bei 25 °C berechnet, auch für schwache und mehrprotonige Säuren. Aktivitäten sind den Konzentrationen gleichgesetzt; über 0,1 mol/L weicht das merklich ab. Die Farben der Indikatoren sind angenähert. Die Punkte im Glas zeigen das Verhältnis der Ionen logarithmisch, nicht ihre echte Zahl.',
  hilfe: 'Rote Punkte: H₃O⁺. Blaue Punkte: OH⁻.',
  Ansicht,
};
export default sim;

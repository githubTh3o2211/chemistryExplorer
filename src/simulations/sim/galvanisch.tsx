import { useMemo } from 'react';
import { HALBZELLEN, halbzelle, nernst } from '../../chemistry/prozesse';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const ladung = (z: number) => (z > 1 ? '²³'[z - 2] : '') + '⁺';
const daten = (p: any) => { const L = halbzelle(p.links), R = halbzelle(p.rechts), eL = nernst(L.E0, L.z, p.cl), eR = nernst(R.E0, R.z, p.cr), U = Math.abs(eR - eL), linksMinus = eL <= eR; return { L, R, eL, eR, U: U < 5e-4 ? 0 : U, linksMinus, minus: linksMinus ? L : R, plus: linksMinus ? R : L }; };
function Ansicht({ p, laeuft, neustart, setze }: SimProps) {
  const s = useMemo(() => ({ t: 0 }), [neustart]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Galvanische Zelle aus zwei Halbzellen mit Ionenbrücke, Kabel und Verbraucher"
      onZeiger={(art, x, y, w, h) => { if (art === 'down' && y < h * 0.24 && Math.abs(x - w / 2) < 80) setze({ zu: !p.zu }); }}
      zeichne={(ctx, w, h, dt) => {
        const { L, R, eL, eR, U, linksMinus } = daten(p), an = p.zu && U > 0; if (an) s.t += dt * (0.25 + Math.min(1.3, U * 0.7));
        const B = Math.min(220, w * 0.36), xl = w * 0.25 - B / 2, xr = w * 0.75 - B / 2, y0 = h * 0.42, H = h * 0.35, ml = w * 0.25 - B * 0.17, mr = w * 0.75 + B * 0.17, yK = h * 0.13;
        for (const [x, z, c] of [[xl, L, p.cl], [xr, R, p.cr]] as const) { ctx.globalAlpha = 0.45 + 0.55 * Math.min(1, (Math.log10(c) + 4) / 4); ctx.fillStyle = z.loesung; ctx.fillRect(x, y0 + 22, B, H - 22); ctx.globalAlpha = 1; ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + H); ctx.lineTo(x + B, y0 + H); ctx.lineTo(x + B, y0); ctx.stroke(); }
        // Ionenbrücke
        const b1 = w * 0.25 + B * 0.3, b2 = w * 0.75 - B * 0.3, by = y0 - 22; ctx.strokeStyle = 'rgb(190 215 220 / 0.35)'; ctx.lineWidth = 24; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(b1, y0 + H * 0.45); ctx.lineTo(b1, by); ctx.lineTo(b2, by); ctx.lineTo(b2, y0 + H * 0.45); ctx.stroke(); text(ctx, w < 520 ? 'Ionenbrücke' : 'Ionenbrücke mit KNO₃', w / 2, by - 20, F.leise, 13, 'center');
        // Kabel und Verbraucher
        const kabel: [number, number][] = [[ml, y0 - 40], [ml, yK], [mr, yK], [mr, y0 - 40]]; linie(ctx, kabel.slice(0, 2).concat([[w / 2 - 26, yK]]), F.leise, 3); linie(ctx, [[w / 2 + 26, yK], ...kabel.slice(2)], F.leise, 3);
        const hell = an ? Math.min(1, U / 1.6) : 0; if (hell) { const g = ctx.createRadialGradient(w / 2, yK, 6, w / 2, yK, 60); g.addColorStop(0, `rgb(255 214 110 / ${0.25 + hell * 0.6})`); g.addColorStop(1, 'rgb(255 214 110 / 0)'); ctx.fillStyle = g; ctx.fillRect(w / 2 - 60, yK - 60, 120, 120); } kreis(ctx, w / 2, yK, 26, an ? '#46401f' : '#17333d'); ctx.strokeStyle = F.leise; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(w / 2, yK, 26, 0, 7); ctx.stroke(); text(ctx, `${fmt(U, 3)} V`, w / 2, yK + 5, F.text, 14, 'center'); text(ctx, p.zu ? 'Stromkreis geschlossen' : 'Stromkreis offen', w / 2, yK + 46, p.zu ? F.gruen : F.leise, 13, 'center');
        // Elektroden
        const dick = 26; for (const [x, z, minus] of [[ml, L, linksMinus], [mr, R, !linksMinus]] as const) { ctx.fillStyle = z.farbe; ctx.fillRect(x - dick / 2, y0 - 40, dick, H * 0.86 + 40); text(ctx, U === 0 ? '' : minus ? '−' : '+', x + (x === ml ? -26 : 26), y0 - 22, minus ? F.blau : F.rot, 30, 'center'); text(ctx, z.name, x < w / 2 ? xl : xr + B, y0 + H + 22, F.text, 15, x < w / 2 ? 'left' : 'right'); text(ctx, `${fmt(x === ml ? eL : eR, 3)} V`, x < w / 2 ? xl : xr + B, y0 + H + 42, F.leise, 13, x < w / 2 ? 'left' : 'right'); if (U > 0) text(ctx, minus ? 'Oxidation (Anode)' : 'Reduktion (Kathode)', x < w / 2 ? xl : xr + B, y0 + H + 60, minus ? F.blau : F.rot, w < 520 ? 11 : 13, x < w / 2 ? 'left' : 'right'); }
        if (U > 0) {
          const ri = linksMinus ? 1 : -1, l1 = y0 - 40 - yK, ges = 2 * l1 + (mr - ml); for (let i = 0; i < 12; i++) { let q = (((i / 12 + s.t * 0.12 * ri) % 1) + 1) % 1; q *= ges; const [x, y] = q < l1 ? [ml, y0 - 40 - q] : q < l1 + mr - ml ? [ml + q - l1, yK] : [mr, yK + q - l1 - (mr - ml)]; if (Math.abs(x - w / 2) < 27) continue; kreis(ctx, x, y, 7, F.blau); text(ctx, '−', x, y + 4, '#07161c', 13, 'center'); }
          const l2 = y0 + H * 0.45 - by, g2 = 2 * l2 + b2 - b1, ort = (q: number) => (q < l2 ? [b1, y0 + H * 0.45 - q] : q < l2 + b2 - b1 ? [b1 + q - l2, by] : [b2, by + q - l2 - (b2 - b1)]) as [number, number];
          for (let i = 0; i < 5; i++) { const k = (((i / 5 + s.t * 0.09 * ri) % 1) + 1) % 1, a = (((i / 5 + 0.1 - s.t * 0.09 * ri) % 1) + 1) % 1, [x, y] = ort(k * g2), [u, v] = ort(a * g2); kreis(ctx, x, y, 6, F.gelb); text(ctx, '+', x, y + 4, '#07161c', 11, 'center'); kreis(ctx, u, v, 6, F.violett); text(ctx, '−', u, v + 4, '#07161c', 11, 'center'); }
          // Ionen gehen am Minuspol in Lösung und setzen sich am Pluspol ab
          const ionen = (x: number, z: typeof L, raus: boolean, sr: number) => { for (let i = 0; i < 4; i++) { const q = (s.t * 0.4 + i / 4) % 1, d = raus ? q : 1 - q, X = x + sr * (dick / 2 + 6 + d * B * 0.3), Y = y0 + 44 + i * ((H - 70) / 4) + Math.sin(q * 5 + i) * 5; ctx.globalAlpha = Math.min(1, 1.3 - d); kreis(ctx, X, Y, 9, z.farbe); text(ctx, ladung(z.z), X, Y + 4, '#07161c', 11, 'center'); ctx.globalAlpha = 1; } };
          ionen(ml, L, linksMinus, 1); ionen(mr, R, !linksMinus, -1);
        }
        const yL = h - 88; if (w > 520) { kreis(ctx, w / 2 - 176, yL, 6, F.blau); text(ctx, 'Elektronen im Kabel', w / 2 - 164, yL + 5, F.leise, 13); kreis(ctx, w / 2 - 22, yL, 6, F.gelb); text(ctx, 'K⁺', w / 2 - 10, yL + 5, F.leise, 13); kreis(ctx, w / 2 + 34, yL, 6, F.violett); text(ctx, 'NO₃⁻ in der Brücke', w / 2 + 46, yL + 5, F.leise, 13); } void pfeil;
      }} />
  );
}
const optionen = HALBZELLEN.map((q) => ({ wert: q.id, label: `${q.name} | ${q.ion}  (${fmt(q.E0, 3)} V)` }));
const sim: SimDefinition = {
  params: [
    { typ: 'auswahl', key: 'links', label: 'Linke Halbzelle', start: 'Zn', optionen }, { typ: 'auswahl', key: 'rechts', label: 'Rechte Halbzelle', start: 'Cu', optionen }, { typ: 'regler', key: 'cl', label: 'Ionen links', min: 0.0001, max: 1, start: 1, log: true, einheit: 'mol/L' }, { typ: 'regler', key: 'cr', label: 'Ionen rechts', min: 0.0001, max: 1, start: 1, log: true, einheit: 'mol/L' }, { typ: 'schalter', key: 'zu', label: 'Stromkreis geschlossen', start: true },
  ],
  werte: (p) => { const { U, minus, plus } = daten(p); return [{ label: 'Spannung ohne Last', wert: `${fmt(U)} V` }, { label: 'Minuspol', wert: U ? `${minus.name}: ${minus.metall} → ${minus.ion} + ${minus.z} e⁻` : '–' }, { label: 'Pluspol', wert: U ? `${plus.name}: ${plus.ion} + ${plus.z} e⁻ → ${plus.metall}` : '–' }, { label: 'Elektronen fließen', wert: !U ? 'nicht, keine Spannung' : p.zu ? `von ${minus.name} zu ${plus.name}` : 'nicht, Kreis offen' }]; },
  modell: 'Die Spannung folgt der Nernst-Gleichung bei 25 °C mit Konzentrationen statt Aktivitäten. Der Innenwiderstand ist vernachlässigt, die Konzentrationen bleiben im Bild gleich. Aluminium und Magnesium erreichen in Wasser ihre theoretische Spannung nicht, weil Oxidschicht und Wasser stören. Das Tempo der Teilchen ist frei gewählt.',
  hilfe: 'Tippe auf das Messgerät, um den Stromkreis zu öffnen oder zu schließen.',
  Ansicht,
};
export default sim;

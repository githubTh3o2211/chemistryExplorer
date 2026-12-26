import { useMemo } from 'react';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** Löslichkeit in g je 100 g Wasser bei 0, 20, 40, 60, 80, 100 °C: gerundet. Tabellenwerte, Abgleich siehe docs/datenquellen.md */
const S: Record<string, { name: string; w: number[]; p: string; m: string; dH: string }> = {
  nacl: { name: 'Kochsalz NaCl', w: [35.7, 35.9, 36.4, 37.1, 37.9, 39], p: '#a980ec', m: '#5fcf62', dH: 'fast keine Wärme' }, kno3: { name: 'Kaliumnitrat KNO₃', w: [13.3, 31.6, 63.9, 110, 169, 246], p: '#8f62d6', m: '#ee7a5a', dH: 'kühlt deutlich ab' },
  kcl: { name: 'Kaliumchlorid KCl', w: [28, 34.2, 40.1, 45.8, 51.3, 56.3], p: '#8f62d6', m: '#5fcf62', dH: 'kühlt ab' }, nh4cl: { name: 'Ammoniumchlorid NH₄Cl', w: [29.4, 37.2, 45.8, 55.3, 65.6, 77.3], p: '#5a86f2', m: '#5fcf62', dH: 'kühlt ab' },
};
export const loeslich = (id: string, T: number) => { const w = S[id].w, i = Math.min(4, Math.floor(T / 20)), f = T / 20 - i; return w[i] + (w[i + 1] - w[i]) * f; };
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ g: 0, t: 0, q: Array.from({ length: 140 }, (_, i) => ({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28, i })) }), [neustart, p.salz]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Salz löst sich in Wasser, daneben die Löslichkeitskurve"
      zeichne={(ctx, w, h, dt) => {
        const q = S[p.salz], max = loeslich(p.salz, p.T), ziel = Math.min(p.m, max); s.t += dt; s.g += (ziel - s.g) * Math.min(1, dt * (0.35 + p.T / 90)); const fest = p.m - s.g;
        const schmal = w < 560, B = schmal ? w * 0.7 : w * 0.4, x0 = schmal ? w * 0.15 : 30, H = h * (schmal ? 0.38 : 0.7), y0 = 30; ctx.fillStyle = 'rgb(90 170 200 / 0.2)'; ctx.fillRect(x0, y0 + 24, B, H - 24); ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.lineTo(x0 + B, y0); ctx.stroke();
        // Ein Ionenpaar im Bild steht für vier Gramm
        const nG = Math.round(s.g / 4) * 2, nF = Math.round(fest / 4) * 2, sp = Math.max(4, Math.floor((B - 30) / 15) & ~1); for (let i = 0; i < Math.min(nF, sp * 8); i++) { const z = Math.floor(i / sp), k = i % sp; kreis(ctx, x0 + B / 2 + (k - (sp - 1) / 2) * 13, y0 + H - 9 - z * 13, 6, (k + z) % 2 ? q.m : q.p); }
        const oben = H - 60 - Math.min(8, Math.ceil(nF / sp)) * 13; for (const t of s.q.slice(0, nG)) { t.a += dt * (0.6 + p.T / 60); const x = x0 + 16 + ((t.x + 0.05 * Math.sin(t.a * 0.4)) % 1) * (B - 32), y = y0 + 40 + t.y * Math.max(20, oben) + Math.sin(t.a) * 5; for (let k = 0; k < 5; k++) { const a = t.a * 0.5 + (k * 6.283) / 5; kreis(ctx, x + Math.cos(a) * 11, y + Math.sin(a) * 11, 2, F.blau); } kreis(ctx, x, y, 6, t.i % 2 ? q.m : q.p); }
        const r = schmal ? { x: 50, y: h * 0.57, w: w - 70, h: h * 0.22 } : { x: x0 + B + 70, y: 46, w: w - x0 - B - 98, h: h * 0.56 }, oy = Math.max(120, q.w[5] * 1.08), { X, Y } = achsen(ctx, r, [0, 100], [0, oy], 'Temperatur in °C', 'Löslich in g je 100 g Wasser', 34); for (const k of [0, 50, 100]) text(ctx, String(k), X(k), r.y + r.h + 16, F.leise, 12, 'center'); for (const k of [50, 100, 200]) if (k < oy) text(ctx, String(k), r.x - 8, Y(k) + 4, F.leise, 12, 'right');
        linie(ctx, q.w.map((v, i) => [X(i * 20), Y(v)]), F.gelb, 3); kreis(ctx, X(p.T), Y(Math.min(p.m, oy)), 7, p.m > max ? F.rot : F.gruen); text(ctx, p.m > max ? 'über der Kurve: Bodensatz' : 'unter der Kurve: alles löst sich', r.x + 10, r.y + 14, p.m > max ? F.rot : F.gruen, 13);
        melde([{ label: 'Gelöst', wert: `${fmt(s.g)} g` }, { label: 'Als Bodensatz', wert: `${fmt(Math.max(0, fest) < 0.05 ? 0 : fest)} g` }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'salz', label: 'Salz', start: 'nacl', optionen: Object.entries(S).map(([wert, q]) => ({ wert, label: q.name })) }, { typ: 'regler', key: 'm', label: 'Salz auf 100 g Wasser', min: 0, max: 200, schritt: 1, start: 25, einheit: 'g' }, { typ: 'regler', key: 'T', label: 'Wassertemperatur', min: 0, max: 100, schritt: 1, start: 20, einheit: '°C' }],
  werte: (p) => [{ label: 'Höchstens löslich', wert: `${fmt(loeslich(p.salz, p.T))} g` }, { label: 'Lösung ist', wert: p.m >= loeslich(p.salz, p.T) ? 'gesättigt' : 'ungesättigt' }, { label: 'Beim Lösen', wert: S[p.salz].dH }],
  modell: 'Gemessene Löslichkeiten, dazwischen geradlinig ergänzt. Die kleinen blauen Punkte deuten Wassermoleküle an, die sich um jedes Ion legen (Hydrathülle). Ein gezeichnetes Ionenpaar steht für vier Gramm Salz. In einer gesättigten Lösung lösen sich weiter Ionen, gleich viele lagern sich wieder an. Übersättigte Lösungen sind nicht berücksichtigt.',
  Ansicht,
};
export default sim;

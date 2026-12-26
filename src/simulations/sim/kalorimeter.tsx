import { useMemo } from 'react';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** Reaktionsenthalpien in kJ/mol: (Tabellenwerte, Abgleich siehe docs/datenquellen.md; Lösungsenthalpien bei unendlicher Verdünnung), Neutralisation −55,8 */
const V: Record<string, { name: string; dH: number; M: number | null; gl: string; info: string }> = {
  neutral: { name: 'Salzsäure und Natronlauge', dH: -55.8, M: null, gl: 'H₃O⁺ + OH⁻ → 2 H₂O', info: 'Neutralisation' }, cacl2: { name: 'Calciumchlorid lösen', dH: -81.3, M: 110.98, gl: 'CaCl₂ → Ca²⁺ + 2 Cl⁻', info: 'Prinzip mancher Wärmekissen' },
  nacl: { name: 'Kochsalz lösen', dH: 3.88, M: 58.44, gl: 'NaCl → Na⁺ + Cl⁻', info: 'Kaum messbar' }, kcl: { name: 'Kaliumchlorid lösen', dH: 17.22, M: 74.55, gl: 'KCl → K⁺ + Cl⁻', info: 'Kühlt ab' }, nh4cl: { name: 'Ammoniumchlorid lösen', dH: 14.78, M: 53.49, gl: 'NH₄Cl → NH₄⁺ + Cl⁻', info: 'Kühlt ab, Prinzip von Kältekissen' },
};
const c = 4.18; // J/(g·K), spezifische Wärmekapazität von Wasser
const dT = (p: any) => (-V[p.vorgang].dH * 1000 * p.n) / (c * p.m);
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ t: 0, spur: [] as [number, number][] }), [neustart, p.vorgang, p.n, p.m, p.iso]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Kalorimeter mit Thermometer und Temperaturverlauf"
      zeichne={(ctx, w, h, dt) => {
        const D = dT(p), k = p.iso ? 0 : 0.035; if (dt && s.t < 40) { s.t = Math.min(40, s.t + dt * 3); }
        const T = (t: number) => (t < 6 ? 20 : 20 + D * (1 - Math.exp(-(t - 6) / 1.6)) * Math.exp(-k * (t - 6))), jetzt = T(s.t), warm = Math.max(-1, Math.min(1, (jetzt - 20) / 18));
        const schmal = w < 560, B = schmal ? w * 0.42 : Math.min(240, w * 0.3), x0 = schmal ? 24 : 44, y0 = 60, H = h * (schmal ? 0.36 : 0.58);
        if (p.iso) { ctx.strokeStyle = '#5d6f74'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(x0 - 11, y0); ctx.lineTo(x0 - 11, y0 + H + 11); ctx.lineTo(x0 + B + 11, y0 + H + 11); ctx.lineTo(x0 + B + 11, y0); ctx.stroke(); }
        ctx.fillStyle = warm >= 0 ? `rgb(${90 + warm * 150} ${165 - warm * 60} ${195 - warm * 130} / 0.5)` : `rgb(${90 + warm * 40} ${165 + warm * 30} ${195 - warm * 55} / 0.5)`; ctx.fillRect(x0, y0 + 22, B, H - 22); ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.lineTo(x0 + B, y0); ctx.stroke();
        const los = s.t < 6 ? 0 : Math.min(1, (s.t - 6) / 4); for (let i = 0; i < 22; i++) { const x = x0 + 14 + ((i * 0.7548777) % 1) * (B - 28), y = y0 + H - 14 - ((i * 0.5698403) % 1) * (H - 54) * los; kreis(ctx, x, s.t < 5 ? y0 - 10 - (i % 4) * 8 : y, 4, i % 2 ? '#a980ec' : '#5fcf62'); }
        const tx = x0 + B * 0.72, th = H * 0.95, ty = y0 - 26, fuell = Math.max(0.04, Math.min(1, (jetzt + 5) / 75)); ctx.fillStyle = '#e8efee'; ctx.fillRect(tx - 6, ty, 12, th); ctx.fillStyle = '#d6402f'; ctx.fillRect(tx - 3, ty + th * (1 - fuell), 6, th * fuell); kreis(ctx, tx, ty + th, 10, '#d6402f'); text(ctx, `${fmt(jetzt)} °C`, tx - 14, ty + 16, F.text, 17, 'right');
        if (!p.iso && Math.abs(jetzt - 20) > 0.8) { const aus = jetzt > 20; for (const y of [0.4, 0.7]) { const a = x0 - 2, b = x0 - 22; pfeil(ctx, aus ? a : b, y0 + H * y, aus ? b : a, y0 + H * y, aus ? F.rot : F.blau); } }
        const r = schmal ? { x: 48, y: h * 0.56, w: w - 68, h: h * 0.22 } : { x: x0 + B + 84, y: 54, w: w - x0 - B - 114, h: h * 0.52 }, lo = Math.min(18, 20 + D * 1.15), hi = Math.max(22, 20 + D * 1.15), { X, Y } = achsen(ctx, r, [0, 40], [lo, hi], 'Zeit', 'Temperatur in °C'); for (const q of [lo, 20, hi]) if (q === 20 || Math.abs(Y(q) - Y(20)) > 14) text(ctx, fmt(q, 2), r.x - 8, Y(q) + 4, F.leise, 12, 'right');
        const P: [number, number][] = []; for (let t = 0; t <= s.t; t += 0.2) P.push([X(t), Y(T(t))]); linie(ctx, P, D > 0 ? F.rot : F.blau, 3); if (P.length) kreis(ctx, ...P[P.length - 1], 6, F.gelb);
        melde([{ label: 'Temperatur jetzt', wert: `${fmt(jetzt)} °C` }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'vorgang', label: 'Vorgang', start: 'neutral', optionen: Object.entries(V).map(([wert, v]) => ({ wert, label: v.name })) }, { typ: 'regler', key: 'n', label: 'Stoffmenge', min: 0.01, max: 0.2, schritt: 0.01, start: 0.1, einheit: 'mol' }, { typ: 'regler', key: 'm', label: 'Masse der Lösung', min: 100, max: 500, schritt: 10, start: 200, einheit: 'g' }, { typ: 'schalter', key: 'iso', label: 'Wärmedämmung', start: true }],
  werte: (p) => { const v = V[p.vorgang]; return [{ label: 'Gleichung', wert: v.gl }, { label: 'ΔH', wert: `${fmt(v.dH)} kJ/mol` }, { label: 'Art', wert: v.dH < 0 ? 'exotherm' : 'endotherm' }, ...(v.M ? [{ label: 'Eingesetzte Masse', wert: `${fmt(p.n * v.M)} g` }] : []), { label: 'Umgesetzte Wärme', wert: `${fmt(Math.abs(v.dH * p.n))} kJ` }, { label: 'Temperaturänderung', wert: `${fmt(dT(p))} °C` }, { label: 'Hinweis', wert: v.info }]; },
  modell: 'Gerechnet mit q = c · m · ΔT und der Wärmekapazität von Wasser, 4,18 J/(g·K). Die Wärmekapazität des Gefäßes ist vernachlässigt. Die Lösungsenthalpien gelten streng nur für stark verdünnte Lösungen. Der Temperaturverlauf in der Zeit und der Wärmeverlust ohne Dämmung sind frei gewählt.',
  Ansicht,
};
export default sim;

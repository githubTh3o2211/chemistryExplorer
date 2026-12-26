import { PROZESSE, gibbs, gleichgewichtsK, umschlagT } from '../../chemistry/prozesse';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const daten = (p: any) => { const q = PROZESSE.find((x) => x.id === p.prozess), dH = q ? q.dH : p.dH, dS = q ? q.dS : p.dS; return { q, dH, dS, dG: gibbs(dH, dS, p.T), Tu: umschlagT(dH, dS) }; };
function Ansicht({ p, setze }: SimProps) {
  return (
    <Canvas2D laeuft={false} beschreibung="Freie Enthalpie in Abhängigkeit von der Temperatur, unter null läuft der Vorgang freiwillig ab"
      onZeiger={(art, x, _y, w) => { if (art !== 'up') setze({ T: Math.round(Math.min(2000, Math.max(0, ((x - 76) / (w - 104)) * 2000)) / 5) * 5 }); }}
      zeichne={(ctx, w, h) => {
        const { dH, dS, dG, Tu } = daten(p), e = gibbs(dH, dS, 2000), m = Math.max(Math.abs(dH), Math.abs(e), 10) * 1.12, r = { x: 76, y: 44, w: w - 104, h: h - 260 }, { X, Y } = achsen(ctx, r, [0, 2000], [-m, m], 'Temperatur in K', 'Freie Enthalpie ΔG in kJ/mol', 34);
        ctx.fillStyle = 'rgb(147 208 140 / 0.12)'; ctx.fillRect(r.x, Y(0), r.w, r.y + r.h - Y(0)); ctx.fillStyle = 'rgb(242 132 108 / 0.09)'; ctx.fillRect(r.x, r.y, r.w, Y(0) - r.y); text(ctx, 'läuft nicht freiwillig ab', r.x + r.w - 8, r.y + 18, F.rot, 13, 'right'); text(ctx, 'läuft freiwillig ab', r.x + r.w - 8, r.y + r.h - 10, F.gruen, 13, 'right'); for (const q of [0, 500, 1000, 1500, 2000]) text(ctx, String(q), X(q), r.y + r.h + 16, F.leise, 12, 'center'); for (const q of [-m / 1.12, 0, m / 1.12]) text(ctx, fmt(q, 3), r.x - 8, Y(q) + 4, F.leise, 12, 'right');
        linie(ctx, [[X(0), Y(dH)], [X(2000), Y(e)]], F.gelb, 3.5); if (Tu && Tu < 2000) { ctx.setLineDash([3, 5]); linie(ctx, [[X(Tu), Y(0)], [X(Tu), r.y + r.h]], F.leise, 1.5); ctx.setLineDash([]); kreis(ctx, X(Tu), Y(0), 5, F.text); } kreis(ctx, X(p.T), Y(dG), 9, dG < 0 ? F.gruen : F.rot);
        // Balken: ΔG setzt sich aus ΔH und −TΔS zusammen
        const y = h - 164, M = w / 2, k = (w / 2 - 110) / Math.max(Math.abs(dH), Math.abs(p.T * dS) / 1000, Math.abs(dG), 1); ([['ΔH', dH, F.rot], ['−T·ΔS', (-p.T * dS) / 1000, F.blau], ['ΔG', dG, dG < 0 ? F.gruen : F.gelb]] as const).forEach(([n, v, f], i) => { const Y0 = y + i * 28; ctx.fillStyle = f; ctx.fillRect(v < 0 ? M + v * k : M, Y0, Math.abs(v * k), 18); text(ctx, n, 16, Y0 + 15, F.text, 14); text(ctx, fmt(v), w - 14, Y0 + 15, F.text, 14, 'right'); }); linie(ctx, [[M, y - 4], [M, y + 78]], F.leise, 1.5);
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'prozess', label: 'Vorgang', start: 'kalk', optionen: [...PROZESSE.map((q) => ({ wert: q.id, label: q.name })), { wert: 'frei', label: 'Eigene Werte' }] }, { typ: 'regler', key: 'T', label: 'Temperatur', min: 0, max: 2000, schritt: 5, start: 300, einheit: 'K' }, { typ: 'regler', key: 'dH', label: 'ΔH', min: -300, max: 300, schritt: 5, start: 100, einheit: 'kJ/mol', wenn: (p) => p.prozess === 'frei' }, { typ: 'regler', key: 'dS', label: 'ΔS', min: -300, max: 300, schritt: 5, start: 100, einheit: 'J/(mol·K)', wenn: (p) => p.prozess === 'frei' }],
  werte: (p) => { const { q, dH, dS, dG, Tu } = daten(p), K = p.T > 0 ? gleichgewichtsK(dG, p.T) : 0, e = p.T > 0 ? (-dG * 1000) / (8.314 * p.T) / Math.LN10 : 0; return [...(q ? [{ label: 'Gleichung', wert: q.gleichung }] : []), { label: 'ΔH', wert: `${fmt(dH, 4)} kJ/mol` }, { label: 'ΔS', wert: `${fmt(dS, 4)} J/(mol·K)` }, { label: 'ΔG', wert: `${fmt(dG)} kJ/mol` }, { label: 'Freiwillig?', wert: dG < 0 ? 'ja' : 'nein' }, { label: 'Umschlag bei', wert: Tu ? `${fmt(Tu)} K` : 'keiner Temperatur' }, { label: 'Gleichgewichtskonstante', wert: p.T <= 0 ? '–' : Math.abs(e) > 6 ? `10 hoch ${fmt(e)}` : fmt(K) }, ...(q ? [{ label: 'Hinweis', wert: q.hinweis }] : [])]; },
  modell: 'ΔH und ΔS sind als unabhängig von der Temperatur angenommen, deshalb ergibt sich eine Gerade. Weit weg von 298 K ist das nur eine Näherung. Alle Werte gelten für Standardbedingungen: 1 bar, 1 mol/L. „Freiwillig“ sagt nichts über die Geschwindigkeit.',
  hilfe: 'Zieh im Diagramm, um die Temperatur zu ändern.',
  Ansicht,
};
export default sim;

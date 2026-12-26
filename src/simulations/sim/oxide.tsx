import { useMemo } from 'react';
import { atomFarbe } from '../../data/elemente';
import { schoen } from '../../chemistry/formel';
import { indikatorCSS } from '../../chemistry/saeure-base';
import { Canvas2D, F, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

interface O { el: string; f: string; name: string; art: 'basisch' | 'amphoter' | 'sauer'; bind: string; wasser: string; produkt: string; pH: number; pHtext: string; loest: boolean; gefahr?: string }
/** Qualitatives Verhalten in Wasser: übliche Lehrbuchangaben (OpenStax Chemistry 2e, Kapitel 18). pH nur als Farbwert für den Indikator */
const L: O[] = [
  { el: 'Na', f: 'Na2O', name: 'Natriumoxid', art: 'basisch', bind: 'Ionenbindung', wasser: 'Na₂O + H₂O → 2 NaOH', produkt: 'Natronlauge', pH: 13, pHtext: 'stark basisch', loest: true, gefahr: 'Ätzend' }, { el: 'Mg', f: 'MgO', name: 'Magnesiumoxid', art: 'basisch', bind: 'Ionenbindung', wasser: 'MgO + H₂O → Mg(OH)₂', produkt: 'Magnesiumhydroxid', pH: 10, pHtext: 'schwach basisch', loest: false },
  { el: 'Al', f: 'Al2O3', name: 'Aluminiumoxid', art: 'amphoter', bind: 'Ionenbindung mit Atombindungsanteil', wasser: 'löst sich nicht in Wasser', produkt: 'reagiert mit starken Säuren und mit starken Basen', pH: 7, pHtext: 'neutral, da unlöslich', loest: false }, { el: 'Si', f: 'SiO2', name: 'Siliciumdioxid (Quarz)', art: 'sauer', bind: 'Atomgitter', wasser: 'löst sich nicht in Wasser', produkt: 'reagiert langsam mit starken Laugen', pH: 7, pHtext: 'neutral, da unlöslich', loest: false },
  { el: 'P', f: 'P4O10', name: 'Phosphor(V)-oxid', art: 'sauer', bind: 'Atombindungen, Moleküle', wasser: 'P₄O₁₀ + 6 H₂O → 4 H₃PO₄', produkt: 'Phosphorsäure', pH: 1.5, pHtext: 'sauer', loest: true, gefahr: 'Ätzend' }, { el: 'S', f: 'SO3', name: 'Schwefeltrioxid', art: 'sauer', bind: 'Atombindungen, Moleküle', wasser: 'SO₃ + H₂O → H₂SO₄', produkt: 'Schwefelsäure', pH: 0.8, pHtext: 'stark sauer', loest: true, gefahr: 'Stark ätzend' }, { el: 'Cl', f: 'Cl2O7', name: 'Chlor(VII)-oxid', art: 'sauer', bind: 'Atombindungen, Moleküle', wasser: 'Cl₂O₇ + H₂O → 2 HClO₄', produkt: 'Perchlorsäure', pH: 0.8, pHtext: 'stark sauer', loest: true, gefahr: 'Explosionsgefährlich' },
];
const FARBE = { basisch: F.blau, amphoter: F.gruen, sauer: F.rot };
function Ansicht({ p, setze, laeuft, neustart }: SimProps) {
  const s = useMemo(() => ({ t: 0 }), [neustart, p.i]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Oxide der dritten Periode und ihr Verhalten in Wasser"
      onZeiger={(art, x, y, w, h) => { if (art === 'down' && y < h * 0.24) setze({ i: Math.max(0, Math.min(6, Math.floor(((x - 20) / (w - 40)) * 7))) }); }}
      zeichne={(ctx, w, h, dt) => {
        s.t += dt; const o = L[p.i], b = (w - 40) / 7; L.forEach((q, i) => { const x = 20 + i * b, an = i === p.i; ctx.globalAlpha = an ? 0.95 : 0.3; ctx.fillStyle = FARBE[q.art]; ctx.fillRect(x + 3, 24, b - 6, h * 0.17); ctx.globalAlpha = 1; text(ctx, schoen(q.f), x + b / 2, 24 + h * 0.1, an ? '#07161c' : F.text, w < 520 ? 13 : 18, 'center'); });
        text(ctx, 'Metalloxide: basisch', 24, h * 0.17 + 46, F.blau, w < 500 ? 11 : 14); text(ctx, 'Nichtmetalloxide: sauer', w - 24, h * 0.17 + 46, F.rot, w < 500 ? 11 : 14, 'right');
        const B = Math.min(320, w * 0.6), x0 = (w - B) / 2, y0 = h * 0.34, H = h * 0.4, f = Math.min(1, s.t / 3), t = o.loest ? f : 0; ctx.fillStyle = indikatorCSS('universal', 7 + (o.pH - 7) * f, 0.6); ctx.fillRect(x0, y0 + 24, B, H - 24); ctx.strokeStyle = F.leise; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + H); ctx.lineTo(x0 + B, y0 + H); ctx.lineTo(x0 + B, y0); ctx.stroke();
        const n = 16; for (let i = 0; i < n; i++) { const x = x0 + B / 2 + ((i % 8) - 3.5) * 19, y = y0 + H - 14 - Math.floor(i / 8) * 17, weg = Math.max(0, Math.min(1, t * 1.6 - i / n)); ctx.globalAlpha = 1 - weg; kreis(ctx, x, y, 8, i % 2 ? atomFarbe('O') : atomFarbe(o.el)); ctx.globalAlpha = 1; }
        if (o.loest || o.pH !== 7) for (let i = 0; i < Math.floor(f * (o.loest ? 22 : 5)); i++) { const x = x0 + 18 + ((i * 0.7548777) % 1) * (B - 36) + Math.sin(s.t + i) * 4, y = y0 + 40 + ((i * 0.5698403) % 1) * (H - 90) + Math.cos(s.t + i * 2) * 4; kreis(ctx, x, y, 9, '#07161c'); kreis(ctx, x, y, 8, o.pH < 7 ? F.rot : F.blau); text(ctx, o.pH < 7 ? 'H₃O⁺' : 'OH⁻', x, y + 3, F.text, 7, 'center'); }
        text(ctx, o.wasser, w / 2, y0 + H + 26, F.text, w < 500 ? 13 : 17, 'center'); void linie;
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'regler', key: 'i', label: 'Oxid', min: 0, max: 6, schritt: 1, start: 0, zeige: (v) => schoen(L[v].f) }],
  werte: (p) => { const o = L[p.i]; return [{ label: 'Name', wert: o.name }, { label: 'Charakter', wert: o.art }, { label: 'Bindung', wert: o.bind }, { label: 'Mit Wasser', wert: o.produkt }, { label: 'Lösung', wert: o.pHtext }, ...(o.gefahr ? [{ label: 'Gefahr', wert: o.gefahr }] : [])]; },
  modell: 'Gezeigt sind die höchsten Oxide der dritten Periode und ihr übliches Verhalten in Wasser. Die Farbe steht für einen Universalindikator und ist nur qualitativ. Der wirkliche pH-Wert hängt von der Menge ab. Mehrere dieser Stoffe reagieren mit Wasser heftig. Das ist eine Darstellung und keine Anleitung.',
  hilfe: 'Tippe oben auf ein Oxid.',
  Ansicht,
};
export default sim;

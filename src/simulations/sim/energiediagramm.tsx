import { useMemo } from 'react';
import { boltzmannAnteil, energieVerteilung } from '../../chemistry/prozesse';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const ea = (p: any) => Math.max(p.Ea, p.dH + 5), mitKat = (p: any) => Math.max(Math.max(p.dH, 0) + 4, ea(p) - p.senk);
const aktiv = (p: any) => (p.kat ? mitKat(p) : ea(p));
function Ansicht({ p, laeuft, neustart }: SimProps) {
  const s = useMemo(() => ({ t: 0 }), [neustart]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Energiediagramm mit Aktivierungsenergie und Reaktionsenthalpie, daneben die Energieverteilung der Teilchen"
      zeichne={(ctx, w, h, dt) => {
        s.t = (s.t + dt * 0.22) % 1.25;
        const schmal = w < 620, r = schmal ? { x: 48, y: 44, w: w - 66, h: h * 0.42 } : { x: 60, y: 44, w: w * 0.56, h: h - 150 }, E = ea(p), lo = Math.min(0, p.dH), hi = E, sp = hi - lo || 1, { X, Y } = achsen(ctx, r, [0, 1], [lo - sp * 0.14, hi + sp * 0.16], 'Reaktionsweg', 'Energie');
        const kurve = (H: number) => (x: number) => { const u = (x - 0.18) / 0.64; if (u <= 0) return 0; if (u >= 1) return p.dH; const m = 0.5, k = (v: number) => v * v * (3 - 2 * v); return u < m ? H * k(u / m) : p.dH + (H - p.dH) * k((1 - u) / (1 - m)); };
        const pfad = (f: (x: number) => number) => Array.from({ length: 101 }, (_, i) => [X(i / 100), Y(f(i / 100))] as [number, number]), ohne = kurve(E), mit = kurve(mitKat(p));
        if (p.kat) { ctx.globalAlpha = 0.45; linie(ctx, pfad(ohne), F.leise, 2.5); ctx.globalAlpha = 1; linie(ctx, pfad(mit), F.gruen, 3.5); } else linie(ctx, pfad(ohne), F.blau, 3.5);
        const f = p.kat ? mit : ohne, H = aktiv(p); ctx.setLineDash([4, 5]); linie(ctx, [[X(0), Y(0)], [X(0.96), Y(0)]], F.linie, 1.5); ctx.setLineDash([]);
        pfeil(ctx, X(0.5), Y(0), X(0.5), Y(H) + 3, F.gelb); text(ctx, `Ea = ${fmt(H)}`, X(0.5) + 10, Y(0) + (Y(H) - Y(0)) * 0.22, F.gelb, 15); if (Math.abs(p.dH) > 6) { pfeil(ctx, X(0.93), Y(0), X(0.93), Y(p.dH), p.dH < 0 ? F.rot : F.blau); text(ctx, `ΔH = ${fmt(p.dH)}`, X(0.91), (Y(0) + Y(p.dH)) / 2 + 5, p.dH < 0 ? F.rot : F.blau, 15, 'right'); }
        text(ctx, 'Ausgangsstoffe', X(0.02), Y(0) - 9, F.text, 13); text(ctx, 'Produkte', X(0.98), Y(p.dH) + 20, F.text, 13, 'right');
        const x = Math.min(1, s.t); kreis(ctx, X(x), Y(f(x)) - 8, 8, F.gelb);
        const q = schmal ? { x: 48, y: h * 0.62, w: w - 66, h: h * 0.2 } : { x: w * 0.56 + 100, y: h * 0.2, w: w * 0.44 - 130, h: h * 0.42 }, max = Math.max(H * 1.35, 25), g = achsen(ctx, q, [0, max], [0, energieVerteilung(1.3, 273) * 1.05], 'Stoßenergie in kJ/mol', 'Anteil der Teilchen');
        const V = Array.from({ length: 120 }, (_, i) => (i / 119) * max), P = V.map((e) => [g.X(e), g.Y(energieVerteilung(e, p.T))] as [number, number]);
        ctx.fillStyle = 'rgb(245 185 74 / 0.55)'; ctx.beginPath(); ctx.moveTo(g.X(H), g.Y(0)); for (const [i, e] of V.entries()) if (e >= H) ctx.lineTo(...P[i]); ctx.lineTo(g.X(max), g.Y(0)); ctx.fill(); linie(ctx, P, F.blau, 2.5); ctx.setLineDash([4, 4]); linie(ctx, [[g.X(H), q.y], [g.X(H), q.y + q.h]], F.gelb, 2); ctx.setLineDash([]); text(ctx, 'Ea', g.X(H) + 5, q.y + 14, F.gelb, 14);
      }} />
  );
}
const sim: SimDefinition = {
  params: [
    { typ: 'regler', key: 'Ea', label: 'Aktivierungsenergie', min: 10, max: 150, schritt: 5, start: 80, einheit: 'kJ/mol' }, { typ: 'regler', key: 'dH', label: 'Reaktionsenthalpie ΔH', min: -120, max: 120, schritt: 5, start: -60, einheit: 'kJ/mol', hinweis: 'Negativ: exotherm. Positiv: endotherm.' },
    { typ: 'regler', key: 'T', label: 'Temperatur', min: 250, max: 1200, schritt: 10, start: 300, einheit: 'K' }, { typ: 'schalter', key: 'kat', label: 'Katalysator', start: false }, { typ: 'regler', key: 'senk', label: 'Senkung durch Katalysator', min: 5, max: 80, schritt: 5, start: 30, einheit: 'kJ/mol', wenn: (p) => p.kat },
  ],
  werte: (p) => [{ label: 'Art der Reaktion', wert: p.dH < 0 ? 'exotherm, gibt Wärme ab' : p.dH > 0 ? 'endotherm, nimmt Wärme auf' : 'weder noch' }, { label: 'Wirksame Aktivierungsenergie', wert: `${fmt(aktiv(p))} kJ/mol` }, { label: 'Rückreaktion braucht', wert: `${fmt(aktiv(p) - p.dH)} kJ/mol` }, { label: 'Anteil energiereicher Stöße', wert: fmt(boltzmannAnteil(aktiv(p), p.T)) }, ...(p.kat ? [{ label: 'Schneller durch Katalysator', wert: `${fmt(boltzmannAnteil(mitKat(p), p.T) / boltzmannAnteil(ea(p), p.T))}-mal` }] : [])],
  modell: 'Der Berg ist eine schematische Kurve mit richtigen Höhen. Echte Katalysatoren öffnen einen anderen Weg mit mehreren kleineren Bergen. Der Anteil energiereicher Stöße ist der Arrhenius-Faktor exp(−Ea/RT). Rechts steht die Maxwell-Boltzmann-Verteilung. Beim gleichen Vorfaktor ist die Beschleunigung ein Schätzwert.',
  Ansicht,
};
export default sim;

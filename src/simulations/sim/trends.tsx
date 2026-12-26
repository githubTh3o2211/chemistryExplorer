import { useRef } from 'react';
import { elemente, type Element } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, linie, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

export const GROESSEN: Record<string, { name: string; einheit: string; f: (e: Element) => number | null; info: string }> = {
  radius: { name: 'Kovalenzradius', einheit: 'pm', f: (e) => e.radius, info: 'Halber Abstand zweier verbundener Atome' }, en: { name: 'Elektronegativität', einheit: '', f: (e) => e.en, info: 'Nach Pauling' },
  ie: { name: 'Erste Ionisierungsenergie', einheit: 'eV', f: (e) => e.ie, info: 'Energie, um ein Elektron zu entfernen' }, schmelz: { name: 'Schmelzpunkt', einheit: 'K', f: (e) => e.schmelz, info: 'Bei Normaldruck' }, dichte: { name: 'Dichte', einheit: 'g/cm³', f: (e) => e.dichte, info: 'Bei Raumtemperatur' },
};
const FARBE = [F.rot, F.gelb, F.gruen, F.blau, F.violett, '#e58ac0', F.leise];
const auswahl = (p: any) => elemente.filter((e) => (p.ausschnitt === 'alle' ? e.z <= 96 : p.ausschnitt[0] === 'p' ? e.periode === Number(p.ausschnitt.slice(1)) : e.gruppe === Number(p.ausschnitt.slice(1))) && GROESSEN[p.groesse].f(e) !== null);

function Ansicht({ p, setze }: SimProps) {
  const orte = useRef<{ x: number; y: number; z: number }[]>([]);
  return (
    <Canvas2D laeuft={false} beschreibung={`Diagramm: ${GROESSEN[p.groesse].name} gegen die Ordnungszahl`}
      onZeiger={(art, x, y) => { if (art === 'up') return; let b = 40, z = 0; for (const o of orte.current) { const d = Math.hypot(o.x - x, (o.y - y) * 0.6); if (d < b) { b = d; z = o.z; } } if (z && z !== p.z && (art === 'down' || b < 14)) setze({ z }); }}
      zeichne={(ctx, w, h) => {
        const g = GROESSEN[p.groesse], L = auswahl(p), v = L.map((e) => g.f(e)!), max = Math.max(...v) * 1.08, r = { x: 56, y: 44, w: w - 84, h: h - 150 }, alle = p.ausschnitt === 'alle', x = alle ? (e: Element) => e.z : (e: Element) => L.indexOf(e) + 1;
        const { X, Y } = achsen(ctx, r, alle ? [0, 98] : [0.5, L.length + 0.5], [0, max], alle ? 'Ordnungszahl' : 'Elemente', `${g.name}${g.einheit ? ` in ${g.einheit}` : ''}`, alle ? 34 : 20);
        for (let i = 1; i <= 4; i++) { const y = (max / 1.08) * (i / 4); text(ctx, fmt(y, 2), r.x - 8, Y(y) + 5, F.leise, 12, 'right'); ctx.globalAlpha = 0.35; linie(ctx, [[r.x, Y(y)], [r.x + r.w, Y(y)]], F.linie, 1); ctx.globalAlpha = 1; }
        if (alle) for (const z of [2, 10, 18, 36, 54, 86]) { ctx.setLineDash([3, 6]); linie(ctx, [[X(z), r.y], [X(z), r.y + r.h]], F.linie, 1); ctx.setLineDash([]); text(ctx, String(z), X(z), r.y + r.h + 16, F.leise, 12, 'center'); }
        for (let per = 1; per <= 7; per++) { const T = L.filter((e) => e.periode === per); linie(ctx, T.map((e) => [X(x(e)), Y(g.f(e)!)]), FARBE[per - 1], 2); }
        if (p.ausschnitt[0] === 'g') linie(ctx, L.map((e) => [X(x(e)), Y(g.f(e)!)]), F.leise, 2);
        orte.current = L.map((e) => ({ x: X(x(e)), y: Y(g.f(e)!), z: e.z }));
        const kl = L.length <= 20;
        L.forEach((e, i) => { const o = orte.current[i]; kreis(ctx, o.x, o.y, e.z === p.z ? 7 : kl ? 5 : 3, FARBE[e.periode - 1]); if (kl || [1, 3, 9, 11, 17, 19, 35, 37, 53, 55, 87].includes(e.z)) text(ctx, e.symbol, o.x, o.y - 11, F.text, 13, 'center'); });
        const s = elemente[p.z - 1], o = orte.current.find((q) => q.z === p.z);
        if (o) { ctx.strokeStyle = F.text; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(o.x, o.y, 11, 0, 7); ctx.stroke(); }
        text(ctx, `${s.name}: ${g.f(s) === null ? 'kein Wert' : `${fmt(g.f(s)!)} ${g.einheit}`}`, w - 26, 28, F.text, w < 480 ? 14 : 16, 'right');
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [
    { typ: 'auswahl', key: 'groesse', label: 'Eigenschaft', start: 'radius', optionen: Object.entries(GROESSEN).map(([wert, g]) => ({ wert, label: g.name })) },
    { typ: 'auswahl', key: 'ausschnitt', label: 'Welche Elemente?', start: 'alle', optionen: [{ wert: 'alle', label: 'Elemente 1 bis 96' }, ...[2, 3, 4].map((n) => ({ wert: `p${n}`, label: `Periode ${n}` })), ...[[1, 'Wasserstoff und Alkalimetalle'], [2, 'Erdalkalimetalle'], [14, 'Kohlenstoffgruppe'], [17, 'Halogene'], [18, 'Edelgase']].map(([n, t]) => ({ wert: `g${n}`, label: `Gruppe ${n}: ${t}` }))] },
    { typ: 'regler', key: 'z', label: 'Ausgewähltes Element', min: 1, max: 96, schritt: 1, start: 11, zeige: (v) => elemente[v - 1].symbol },
  ],
  werte: (p) => { const e = elemente[p.z - 1]; return Object.values(GROESSEN).map((g) => ({ label: g.name, wert: g.f(e) === null ? 'kein Wert' : `${fmt(g.f(e)!)} ${g.einheit}`.trim() })); },
  modell: 'Gemessene Werte, keine Rechnung. Atome haben keinen scharfen Rand, deshalb gibt es verschiedene Definitionen für den Radius. Hier sind es Kovalenzradien (Cordero 2008), übrige Werte aus PubChem. Lücken bedeuten: kein gesicherter Wert.',
  hilfe: 'Tippe auf einen Punkt im Diagramm. Jede Farbe ist eine Periode.',
  Ansicht,
};
export default sim;

import { elemente } from '../../data/elemente';
import { hoch } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Canvas2D, F, achsen, kreis, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const AUSWAHL = elemente.filter((e) => ['H', 'Li', 'B', 'C', 'N', 'O', 'Ne', 'Mg', 'Si', 'S', 'Cl', 'K', 'Fe', 'Ni', 'Cu', 'Zn', 'Br', 'Ag', 'Sn', 'Pb', 'U'].includes(e.symbol));
const daten = (p: any) => { const e = AUSWAHL.find((x) => x.symbol === p.element)!, iso = e.isotope.filter((i): i is [number, number] => i[1] !== null && i[1] > 0).sort((a, b) => a[0] - b[0]); return { e, iso }; };
const FARBEN = [F.gelb, F.blau, F.rot, F.gruen, F.violett, '#e6d28a', '#7fb8a8', '#d99ac0', '#9fb6bc', '#c98b5c'];
function Ansicht({ p }: SimProps) {
  return (
    <Canvas2D laeuft={false} beschreibung={`Isotope von ${daten(p).e.name} mit ihren natürlichen Häufigkeiten`}
      zeichne={(ctx, w, h) => {
        const { e, iso } = daten(p), a0 = iso[0][0] - 1.5, a1 = iso[iso.length - 1][0] + 1.5, r = { x: 60, y: 48, w: w - 92, h: h * 0.38 }, { X, Y } = achsen(ctx, r, [a0, a1], [0, 105], 'Massenzahl', 'Häufigkeit in Prozent', 36), b = Math.min(46, (r.w / (a1 - a0)) * 0.7);
        iso.forEach(([A, q], i) => { const y = Y(q * 100); ctx.fillStyle = FARBEN[i % 10]; ctx.fillRect(X(A) - b / 2, Math.min(y, Y(0) - 2), b, Math.max(2, Y(0) - y)); if (iso.length < 8 || q > 0.05 || i % 2 === 0) { text(ctx, String(A), X(A), r.y + r.h + 18, F.leise, 13, 'center'); } if (iso.length < 7 || q > 0.05) text(ctx, `${fmt(q * 100, 3)} %`, X(A), Math.min(y, Y(0)) - 8, F.text, w < 520 ? 10 : 13, 'center'); });
        const mx = X(Math.min(a1, Math.max(a0, e.masse))); ctx.strokeStyle = F.text; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(mx, r.y); ctx.lineTo(mx, r.y + r.h); ctx.stroke(); ctx.setLineDash([]); text(ctx, 'Mittelwert', mx + 6, r.y + 6, F.text, 12);
        // 200 zufällig gezogene Atome, fester Startwert
        let z = 7 + p.probe * 7919; const N = 200, sp = Math.min(40, Math.floor((w - 48) / 15)), y0 = h * 0.62; for (let i = 0; i < N; i++) { z = (z * 16807) % 2147483647; let u = z / 2147483647, k = 0; while (k < iso.length - 1 && u > iso[k][1]) { u -= iso[k][1]; k++; } const y = y0 + Math.floor(i / sp) * 15; if (y < h - 76) kreis(ctx, (w - sp * 15) / 2 + (i % sp) * 15 + 7, y, 5.5, FARBEN[k % 10]); } text(ctx, `Zufällige Probe von ${e.name}-Atomen`, w / 2, y0 - 16, F.leise, 13, 'center');
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'element', label: 'Element', start: 'Cl', optionen: AUSWAHL.map((e) => ({ wert: e.symbol, label: e.name })) }, { typ: 'regler', key: 'probe', label: 'Neue Probe ziehen', min: 1, max: 20, schritt: 1, start: 1, zeige: (v) => `Nr. ${v}` }],
  werte: (p) => { const { e, iso } = daten(p), h = [...iso].sort((a, b) => b[1] - a[1])[0]; return [{ label: 'Natürliche Isotope', wert: String(iso.length) }, { label: 'Häufigstes Isotop', wert: `${hoch(h[0])}${e.symbol}, ${fmt(h[1] * 100)} %` }, { label: 'Protonen', wert: String(e.z) }, { label: 'Neutronen darin', wert: String(h[0] - e.z) }, { label: 'Mittlere Atommasse', wert: `${fmt(e.masse, 5)} u` }, { label: 'Mittel nur aus Massenzahlen', wert: fmt(iso.reduce((s, [A, q]) => s + A * q, 0), 4) }]; },
  modell: 'Häufigkeiten nach NIST. In der Natur schwanken sie leicht je nach Herkunft. Die Probe ist mit einem Zufallsgenerator gezogen und besteht aus höchstens 200 Atomen. Der Mittelwert aus Massenzahlen weicht etwas von der Atommasse ab, weil Protonen und Neutronen nicht genau 1 u wiegen und Bindungsenergie fehlt.',
  Ansicht,
};
export default sim;

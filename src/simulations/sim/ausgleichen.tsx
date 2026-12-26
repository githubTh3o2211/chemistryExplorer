import { AUFGABEN } from '../../chemistry/gleichungen';
import { gleicheAus, leseGleichung, schoen, schoeneGleichung, summe, type Gleichung } from '../../chemistry/formel';
import { atomFarbe } from '../../data/elemente';
import { zaehle } from '../../chemistry/formel';
import { Canvas2D, F, kreis, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const gleichung = (p: any): Gleichung => { const g = leseGleichung(AUFGABEN.find((a) => a.id === p.aufgabe)!.text), n = [p.a, p.b, p.c, p.d], L = g.links.length; return { links: g.links.map((x, i) => ({ ...x, n: n[i] })), rechts: g.rechts.map((x, i) => ({ ...x, n: n[L + i] })) }; };
const anzahl = (p: any) => { const g = leseGleichung(AUFGABEN.find((a) => a.id === p.aufgabe)!.text); return g.links.length + g.rechts.length; };
const stoff = (p: any, i: number) => { const g = gleichung(p), alle = [...g.links, ...g.rechts]; return alle[i] ? schoen(alle[i].f) : ''; };
const fertig = (g: Gleichung) => { const l = summe(g.links), r = summe(g.rechts); return Object.keys(l).every((k) => l[k] === r[k]); };
const kleinst = (g: Gleichung) => { const z = gleicheAus(g); return [...z.links, ...z.rechts].every((x, i) => x.n === [...g.links, ...g.rechts][i].n); };

function teilchen(ctx: CanvasRenderingContext2D, f: string, x: number, y: number, s: number) {
  const atome = Object.entries(zaehle(f)).flatMap(([e, n]) => Array<string>(n).fill(e)), gross = atome.filter((a) => a !== 'H'), h = atome.filter((a) => a === 'H'), r = (a: string) => (a === 'H' ? 5 : 8) * s;
  if (!gross.length) { h.forEach((a, i) => kreis(ctx, x + (i - (h.length - 1) / 2) * 8 * s, y, r(a), atomFarbe(a))); return; }
  h.forEach((a, i) => { const w = (i / h.length) * 6.28 + 0.6, R = gross.length > 1 ? 15 + gross.length * 2.4 : 10; kreis(ctx, x + Math.cos(w) * R * s, y + Math.sin(w) * 9 * s, r(a), atomFarbe(a)); });
  gross.sort((a, b) => (a === 'C' || a === 'Fe' || a === 'Al' ? 0 : 1) - (b === 'C' || b === 'Fe' || b === 'Al' ? 0 : 1));
  const mitte = gross.length === 3 && gross.filter((g) => g === 'O').length === 2 ? [gross[1], gross[0], gross[2]] : gross;
  mitte.forEach((a, i) => kreis(ctx, x + (i - (gross.length - 1) / 2) * 11 * s, y + (gross.length > 3 ? (i % 2 ? 4 : -4) * s : 0), r(a), atomFarbe(a)));
}
function Ansicht({ p }: SimProps) {
  return (
    <Canvas2D laeuft={false} beschreibung="Teilchen beider Seiten der Reaktionsgleichung und eine Waage der Atomzahlen"
      zeichne={(ctx, w, h) => {
        const g = gleichung(p), l = summe(g.links), r = summe(g.rechts), gut = fertig(g), mitte = w / 2;
        text(ctx, schoeneGleichung(g).replace(/(^|\+ |→ )(?=[A-Z])/g, '$1'), mitte, 34, gut ? F.gruen : F.text, w < 520 ? 15 : 21, 'center');
        const block = (gl: typeof g.links, x0: number, B: number) => gl.forEach((x, i) => { const X = x0 + (B * (i + 0.5)) / gl.length, sp = Math.max(1, Math.floor(B / gl.length / 62)); text(ctx, `${x.n} × ${schoen(x.f)}`, X, 66, F.leise, 14, 'center'); for (let k = 0; k < x.n; k++) teilchen(ctx, x.f, X + ((k % sp) - (Math.min(sp, x.n) - 1) / 2) * 60, 94 + Math.floor(k / sp) * 34, w < 520 ? 0.8 : 1); });
        block(g.links, 10, mitte - 34); block(g.rechts, mitte + 24, mitte - 34); pfeil(ctx, mitte - 18, 110, mitte + 18, 110, F.leise, 3);
        const el = Object.keys(l), y0 = h * 0.62, H = Math.min(34, (h * 0.33) / el.length), max = Math.max(...Object.values(l), ...Object.values(r));
        text(ctx, 'Atome links', mitte - 30, y0 - 12, F.leise, 13, 'right'); text(ctx, 'Atome rechts', mitte + 30, y0 - 12, F.leise, 13);
        el.forEach((e, i) => { const y = y0 + i * H, B = (mitte - 74) / max; ctx.fillStyle = atomFarbe(e); ctx.fillRect(mitte - 26 - l[e] * B, y, l[e] * B, H * 0.6); ctx.fillRect(mitte + 26, y, r[e] * B, H * 0.6); text(ctx, e, mitte, y + H * 0.5, l[e] === r[e] ? F.gruen : F.rot, 16, 'center'); text(ctx, String(l[e]), mitte - 34 - l[e] * B, y + H * 0.5, F.text, 14, 'right'); text(ctx, String(r[e]), mitte + 34 + r[e] * B, y + H * 0.5, F.text, 14); });
      }} />
  );
}
const regler = (key: string, i: number) => ({ typ: 'regler' as const, key, label: `Anzahl Stoff ${i + 1}`, min: 1, max: 8, schritt: 1, start: 1, wenn: (p: any) => i < anzahl(p), name: (p: any) => `Anzahl ${stoff(p, i)}` });
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'aufgabe', label: 'Reaktion', start: 'methan', optionen: AUFGABEN.map((a) => ({ wert: a.id, label: a.name })) }, ...['a', 'b', 'c', 'd'].map(regler)],
  werte: (p) => { const g = gleichung(p), l = summe(g.links), r = summe(g.rechts); return [...Object.keys(l).map((k) => ({ label: `${k}-Atome`, wert: `${l[k]} links, ${r[k]} rechts` })), { label: 'Ausgeglichen?', wert: !fertig(g) ? 'noch nicht' : kleinst(g) ? 'ja' : 'ja, aber es geht mit kleineren Zahlen' }]; },
  modell: 'Die Teilchen sind Zählbilder, ihre Form ist nicht maßstäblich. Metalle und Metalloxide bestehen in Wirklichkeit aus Gittern, nicht aus einzelnen Einheiten. Verändern darfst du nur die Anzahl der Teilchen, nie die Formeln selbst.',
  hilfe: 'Stell die Anzahlen so ein, dass jedes Element links und rechts gleich oft vorkommt.',
  Ansicht,
};
export default sim;

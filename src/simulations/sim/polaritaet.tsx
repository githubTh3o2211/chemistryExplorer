import { bindungsart, ionischerAnteil } from '../../chemistry/bindung';
import { atomFarbe, elementVon, istMetall } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const LISTE = ['H', 'Li', 'Na', 'K', 'Cs', 'Mg', 'Ca', 'Al', 'C', 'Si', 'N', 'P', 'O', 'S', 'F', 'Cl', 'Br', 'I', 'Fe', 'Cu'];
const daten = (p: any) => { const a = elementVon.get(p.a)!, b = elementVon.get(p.b)!, d = b.en! - a.en!; return { a, b, d, art: bindungsart(Math.abs(d), istMetall(a) && istMetall(b)) }; };
function Ansicht({ p, setze }: SimProps) {
  return (
    <Canvas2D laeuft={false} beschreibung="Zwei verbundene Atome mit verschobener Elektronenwolke, darunter die Skala der Elektronegativität"
      onZeiger={(art, x, y, w, h) => { if (art !== 'down' || y < h * 0.62) return; const en = 0.6 + ((x - 40) / (w - 80)) * 3.6; const e = LISTE.map((s) => elementVon.get(s)!).sort((q, r) => Math.abs(q.en! - en) - Math.abs(r.en! - en))[0]; setze({ b: e.symbol }); }}
      zeichne={(ctx, w, h) => {
        const { a, b, d, art } = daten(p), metall = art === 'Metallbindung', y = h * 0.3, s = Math.min(1, w / 640), R = 70 * s, D = 118 * s, x1 = w / 2 - D / 2, x2 = w / 2 + D / 2, v = metall ? 0 : Math.max(-1, Math.min(1, d / 2.2));
        // Elektronendichte als Punktwolke: wird zum elektronegativeren Atom gezogen
        for (let i = 0; i < 900; i++) {
          const u = ((i * 0.754877) % 1), q = ((i * 0.569840) % 1), k = (i % 100) / 100, rechts = k < 0.5 + v * 0.42, gx = Math.sqrt(-2 * Math.log(u + 1e-4)) * Math.cos(6.283 * q), gy = Math.sqrt(-2 * Math.log(u + 1e-4)) * Math.sin(6.283 * q), innen = i % 3 === 0;
          const x = innen ? w / 2 + v * D * 0.42 + gx * R * 0.3 : (rechts ? x2 : x1) + gx * R * 0.42; ctx.globalAlpha = 0.55; kreis(ctx, x, y + gy * R * (innen ? 0.26 : 0.42), 1.7, innen ? F.gelb : F.blau);
        }
        ctx.globalAlpha = 1;
        for (const [x, e, q] of [[x1, a, d], [x2, b, -d]] as const) { kreis(ctx, x, y, 17 * s, atomFarbe(e.symbol)); text(ctx, e.symbol, x, y + 6, '#07161c', 16, 'center'); if (!metall && Math.abs(d) >= 0.4) text(ctx, Math.abs(d) >= 1.7 ? (q > 0 ? '+' : '−') : q > 0 ? 'δ+' : 'δ−', x, y - R - 8, q > 0 ? F.blau : F.rot, 20, 'center'); }
        if (!metall && Math.abs(d) >= 0.4) { const r = Math.sign(d); pfeil(ctx, w / 2 - r * 46, y + R + 22, w / 2 + r * 46, y + R + 22, F.gelb); }
        text(ctx, art, w / 2, y + R + 54, F.text, 18, 'center');
        const X = (en: number) => 40 + ((en - 0.6) / 3.6) * (w - 80), yS = h * 0.78; linie(ctx, [[X(0.6), yS], [X(4.2), yS]], F.linie, 3);
        for (const n of LISTE) { const e = elementVon.get(n)!, an = n === p.a || n === p.b; kreis(ctx, X(e.en!), yS, an ? 9 : 4, atomFarbe(n)); if (an) text(ctx, `${n} ${fmt(e.en!)}`, X(e.en!), yS - 18 - (n === p.b && Math.abs(X(a.en!) - X(b.en!)) < 60 ? 18 : 0), F.text, 14, 'center'); }
        text(ctx, 'Elektronegativität nach Pauling', w / 2, yS + 34, F.leise, 13, 'center');
      }} />
  );
}
const optionen = LISTE.map((s) => ({ wert: s, label: `${elementVon.get(s)!.name} (${fmt(elementVon.get(s)!.en!)})` }));
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'a', label: 'Linkes Atom', start: 'H', optionen }, { typ: 'auswahl', key: 'b', label: 'Rechtes Atom', start: 'Cl', optionen }],
  werte: (p) => { const { d, art, a, b } = daten(p), m = art === 'Metallbindung'; return [{ label: 'Unterschied ΔEN', wert: fmt(Math.abs(d)) }, { label: 'Art der Bindung', wert: art }, { label: 'Ionischer Anteil', wert: m ? 'nicht sinnvoll' : `${fmt(ionischerAnteil(Math.abs(d)) * 100, 2)} %` }, { label: 'Zieht stärker', wert: Math.abs(d) < 0.01 ? 'keines' : (d > 0 ? b : a).name }]; },
  modell: 'Die Grenzen 0,4 und 1,7 sind Faustregeln der Schule. In Wirklichkeit gibt es einen fließenden Übergang zwischen Atom- und Ionenbindung. Der ionische Anteil folgt der Näherung von Pauling. Die Punktwolke zeigt nur die Richtung der Verschiebung. Nicht jedes hier wählbare Paar bildet wirklich ein einfaches zweiatomiges Molekül.',
  hilfe: 'Tippe auf die Skala, um das rechte Atom zu wechseln.',
  Ansicht,
};
export default sim;

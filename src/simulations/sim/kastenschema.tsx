import { REIHENFOLGE, besetzung, kaestchen } from '../../chemistry/atom';
import { elemente, konfigText } from '../../data/elemente';
import { Canvas2D, F, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

const FARBE: Record<string, string> = { s: F.gelb, p: F.blau, d: F.gruen, f: F.violett };
const block = (z: number) => { const a = besetzung(elemente[z - 1].voll), b = z > 1 ? besetzung(elemente[z - 2].voll) : {}; return REIHENFOLGE.filter((k) => (a[k] ?? 0) > (b[k] ?? 0)); };
/** Blockzugehörigkeit nach der Stellung im Periodensystem */
const blockVon = (z: number) => { const e = elemente[z - 1]; return z === 71 || z === 103 ? 'd' : e.gruppe === null ? 'f' : z === 2 || e.gruppe <= 2 ? 's' : e.gruppe <= 12 ? 'd' : 'p'; };

function Ansicht({ p, setze }: SimProps) {
  const platz = (w: number, h: number) => { const b = Math.min((w - 32) / 18, (h * 0.34) / 9.6); return { b, x0: (w - 18 * b) / 2, y0: h - 9.6 * b - 8 }; };
  const ort = (z: number) => { const e = elemente[z - 1]; return e.gruppe === null ? { x: 2 + z - (e.periode === 6 ? 57 : 89), y: e.periode + 1.6 } : { x: e.gruppe - 1, y: e.periode - 1 }; };
  return (
    <Canvas2D laeuft={false} beschreibung={`Elektronenkonfiguration von ${elemente[p.z - 1].name} als Kästchen mit Pfeilen, darunter die Lage im Periodensystem`}
      onZeiger={(art, x, y, w, h) => { if (art !== 'down') return; const { b, x0, y0 } = platz(w, h); for (const e of elemente) { const o = ort(e.z); if (x >= x0 + o.x * b && x < x0 + (o.x + 1) * b && y >= y0 + o.y * b && y < y0 + (o.y + 1) * b) setze({ z: e.z }); } }}
      zeichne={(ctx, w, h) => {
        const e = elemente[p.z - 1], b = besetzung(e.voll), neu = block(p.z), { b: B, x0, y0 } = platz(w, h);
        text(ctx, `${e.z}  ${e.name}`, 18, 30, F.text, w < 480 ? 17 : 21); text(ctx, konfigText(e), 18, 52, F.leise, 14);
        // Unterschalen: Höhe steht für die Füllreihenfolge
        const zeigen = REIHENFOLGE.slice(0, Math.max(...REIHENFOLGE.map((k, i) => (b[k] ? i : 0)), 4) + 1), oben = 66, unten = y0 - 12, H = (unten - oben) / Math.max(zeigen.length, 6), k = Math.min(H * 0.78, (w - 80) / 19, 30);
        const spalte: Record<string, number> = { s: 0, p: 1.6, d: 5.2, f: 10.8 };
        zeigen.forEach((u, i) => {
          const y = unten - (i + 1) * H + (H - k) / 2, x = 52 + spalte[u[1]] * k * 1.0 + (u[1] === 's' ? 0 : 0), n = b[u] ?? 0;
          text(ctx, u, x - 6, y + k * 0.7, FARBE[u[1]], Math.max(10, k * 0.5), 'right');
          kaestchen(u[1], n).forEach((a, j) => {
            const xx = x + j * k; ctx.strokeStyle = neu.includes(u) ? F.text : F.linie; ctx.lineWidth = neu.includes(u) ? 2 : 1.3; ctx.strokeRect(xx, y, k, k);
            if (a > 0) pfeil(ctx, xx + k * 0.33, y + k * 0.85, xx + k * 0.33, y + k * 0.15, FARBE[u[1]], 2);
            if (a > 1) pfeil(ctx, xx + k * 0.68, y + k * 0.15, xx + k * 0.68, y + k * 0.85, FARBE[u[1]], 2);
          });
        });
        if (w > 520) { text(ctx, 'höhere Energie', w - 18, oben + 8, F.leise, 13, 'right'); pfeil(ctx, w - 26, unten - 6, w - 26, oben + 18, F.leise, 2); }
        for (const q of elemente) {
          const o = ort(q.z), an = q.z === p.z; ctx.globalAlpha = an ? 1 : q.z < p.z ? 0.75 : 0.2; ctx.fillStyle = FARBE[blockVon(q.z)]; ctx.fillRect(x0 + o.x * B + 1, y0 + o.y * B + 1, B - 2, B - 2); ctx.globalAlpha = 1;
          if (an) { ctx.strokeStyle = F.text; ctx.lineWidth = 3; ctx.strokeRect(x0 + o.x * B, y0 + o.y * B, B, B); }
        }
      }} />
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'regler', key: 'z', label: 'Ordnungszahl', min: 1, max: 118, schritt: 1, start: 7, hinweis: 'Gleich viele Protonen wie Elektronen.' }],
  werte: (p) => {
    const e = elemente[p.z - 1], b = besetzung(e.voll), un = Object.entries(b).reduce((s, [k, n]) => s + kaestchen(k[1], n).filter((x) => x === 1).length, 0);
    return [{ label: 'Element', wert: `${e.name} (${e.symbol})` }, { label: 'Schalen', wert: e.schalen.join(', ') }, { label: 'Außenelektronen', wert: e.gruppe !== null && (e.gruppe <= 2 || e.gruppe > 12) ? String(e.valenz) : 'Nebengruppe' }, { label: 'Ungepaarte Elektronen', wert: String(un) }, { label: 'Block', wert: blockVon(p.z) }];
  },
  modell: 'Jedes Kästchen ist ein Orbital, jeder Pfeil ein Elektron mit seinem Spin. Die Höhe zeigt die Reihenfolge beim Auffüllen, nicht die echten Energiewerte: Diese hängen von der Kernladung ab. Die Konfigurationen sind gemessene Grundzustände einschließlich Ausnahmen wie Chrom und Kupfer. Ab Ordnungszahl 104 sind sie berechnet.',
  hilfe: 'Klick unten in das Periodensystem, um ein Element zu wählen.',
  Ansicht,
};
export default sim;

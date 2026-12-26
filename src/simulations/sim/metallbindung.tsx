import { useMemo } from 'react';
import { Canvas2D, F, kreis, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ e: Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), a: Math.random() * 6.28 })), t: 0, strom: 0, bruch: 0 }), [neustart, p.stoff]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung={p.stoff === 'metall' ? 'Gitter aus Metallionen mit frei beweglichen Elektronen' : 'Ionenkristall mit abwechselnden Ladungen'}
      zeichne={(ctx, w, h, dt) => {
        s.t += dt;
        const metall = p.stoff === 'metall', X = 10, Y = 6, d = Math.min((w - 90) / X, (h - 190) / Y), x0 = (w - d * (X - 1)) / 2, y0 = Math.max(76, (h - d * (Y - 1)) / 2 - 10), v = p.schub, gebrochen = !metall && v > 0.35;
        s.bruch += ((gebrochen ? 1 : 0) - s.bruch) * Math.min(1, dt * 5 + (dt ? 0 : 0.2));
        const zit = Math.sqrt(p.T / 300) * d * 0.035;
        const reihe = (j: number) => (j < Y / 2 ? v * d : 0), hoch = (j: number) => (j < Y / 2 ? -s.bruch * d * 0.9 : 0);
        if (metall) { ctx.fillStyle = 'rgb(127 208 230 / 0.07)'; ctx.fillRect(x0 - d * 0.6 + v * d, y0 - d * 0.6, d * (X + 0.2), d * (Y / 2)); ctx.fillRect(x0 - d * 0.6, y0 + d * (Y / 2 - 0.6), d * (X + 0.2), d * (Y / 2 + 0.2)); }
        for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) {
          const x = x0 + i * d + reihe(j) + Math.sin(s.t * 14 + i * 7 + j * 3) * zit, y = y0 + j * d + hoch(j) + Math.cos(s.t * 13 + i * 5 + j * 11) * zit, pos = metall || (i + j) % 2 === 0;
          kreis(ctx, x, y, d * (metall ? 0.27 : pos ? 0.24 : 0.4), metall ? '#c98a5e' : pos ? '#a980ec' : '#5fcf62'); text(ctx, pos ? '+' : '−', x, y + 5, '#07161c', Math.max(12, d * 0.3), 'center');
        }
        if (metall) {
          const tempo = 0.55 + p.T / 1500, dr = p.U * 0.09, brems = 300 / p.T;
          for (const e of s.e) {
            if (Math.random() < dt * 3) e.a = Math.random() * 6.28;
            e.x += (Math.cos(e.a) * tempo * 0.28 - dr * brems) * dt; e.y += Math.sin(e.a) * tempo * 0.4 * dt; e.x = (e.x + 1) % 1; if (e.y < 0 || e.y > 1) { e.a = -e.a; e.y = Math.min(1, Math.max(0, e.y)); }
            const j = e.y * (Y - 0.4); kreis(ctx, x0 - d * 0.45 + e.x * d * (X - 0.1) + (j < Y / 2 ? v * d : 0), y0 - d * 0.45 + e.y * d * (Y - 0.1), 3.6, F.blau);
          }
          if (p.U > 0) { text(ctx, '−', w - 24, h / 2, F.blau, 28, 'center'); text(ctx, '+', 24, h / 2, F.rot, 28, 'center'); pfeil(ctx, w / 2 + 60, y0 - d * 0.85, w / 2 - 60, y0 - d * 0.85, F.blau); text(ctx, 'Elektronen driften zum Pluspol', w / 2, y0 - d * 0.85 - 12, F.leise, 13, 'center'); }
        } else if (s.bruch > 0.5) text(ctx, 'Gleiche Ladungen stehen sich gegenüber, der Kristall spaltet sich', w / 2, y0 + d * Y + 2, F.gelb, w < 500 ? 12 : 15, 'center');
        melde([{ label: 'Leitet Strom?', wert: metall ? (p.U > 0 ? 'ja, Elektronen driften' : 'ja, sobald Spannung anliegt') : 'nein, Ionen sitzen fest' }, { label: 'Verschiebung', wert: metall ? 'verformt sich, hält zusammen' : gebrochen ? 'zerbrochen' : 'hält noch' }]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [
    { typ: 'auswahl', key: 'stoff', label: 'Stoff', start: 'metall', optionen: [{ wert: 'metall', label: 'Metall' }, { wert: 'salz', label: 'Salzkristall zum Vergleich' }] }, { typ: 'regler', key: 'schub', label: 'Obere Schichten verschieben', min: 0, max: 2, schritt: 0.05, start: 0, einheit: 'Plätze' },
    { typ: 'regler', key: 'U', label: 'Spannung', min: 0, max: 3, schritt: 0.1, start: 0, hinweis: 'Einheit frei gewählt.', wenn: (p) => p.stoff === 'metall' }, { typ: 'regler', key: 'T', label: 'Temperatur', min: 50, max: 900, schritt: 10, start: 300, einheit: 'K' },
  ],
  modell: 'Elektronengas-Modell: Die Metallatome geben Außenelektronen ab, die sich frei bewegen. Die Drift ist stark übertrieben, in einem Kabel sind es nur Bruchteile eines Millimeters pro Sekunde. Der Widerstand steigt hier mit der Temperatur, weil die Ionen stärker schwingen. Genauer beschreibt das Bändermodell die Metalle.',
  Ansicht,
};
export default sim;

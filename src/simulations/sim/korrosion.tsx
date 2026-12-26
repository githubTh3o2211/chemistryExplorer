import { useMemo } from 'react';
import { halbzelle } from '../../chemistry/prozesse';
import { fmt } from '../../utils/format';
import { Canvas2D, F, kreis, linie, pfeil, text } from '../Canvas2D';
import type { SimDefinition, SimProps } from '../types';

/** Faktoren nur zur Veranschaulichung, siehe Modelltext */
const daten = (p: any) => { const wasser = p.umgebung === 'trocken' ? 0 : p.umgebung === 'salz' ? 3 : 1, schutz = p.schutz, lack = schutz === 'lack', opfer = schutz === 'zink', edel = schutz === 'kupfer'; return { wasser, opfer, edel, lack, tempo: lack || opfer ? 0 : wasser * (edel ? 2.5 : 1), zink: opfer ? wasser : 0 }; };
function Ansicht({ p, laeuft, neustart, melde }: SimProps) {
  const s = useMemo(() => ({ t: 0, rost: 0, zink: 0 }), [neustart, p.umgebung, p.schutz]);
  return (
    <Canvas2D laeuft={laeuft} beschreibung="Eisen unter einem Wassertropfen: Eisen geht in Lösung, Sauerstoff wird reduziert, Rost entsteht"
      zeichne={(ctx, w, h, dt) => {
        const d = daten(p); s.t += dt; s.rost = Math.min(1, s.rost + dt * d.tempo * 0.022); s.zink = Math.min(0.9, s.zink + dt * d.zink * 0.012); const y0 = h * 0.5, H = h * 0.24, m = w / 2, R = Math.min(w * 0.36, 260), hD = Math.min(R * 0.55, h * 0.3), aktiv = d.tempo > 0 || d.zink > 0;
        ctx.fillStyle = '#8b9298'; ctx.fillRect(0, y0, w, H); if (d.lack) { ctx.fillStyle = '#2f8f7a'; ctx.fillRect(0, y0 - 9, w, 9); } if (d.opfer) { ctx.fillStyle = '#c3d0da'; ctx.fillRect(0, y0 - 14, m - R * 0.32, 14); ctx.fillRect(m + R * 0.32, y0 - 14, w, 14); ctx.fillStyle = 'rgb(7 22 28 / 0.55)'; ctx.fillRect(m - R * 0.32 - s.zink * 60, y0 - 14, s.zink * 60, 14); ctx.fillRect(m + R * 0.32, y0 - 14, s.zink * 60, 14); } if (d.edel) { ctx.fillStyle = '#d08a5c'; ctx.fillRect(m + R * 0.35, y0 - 14, w, 14); }
        const basis = y0 - (d.lack ? 9 : 0); if (d.wasser) { ctx.fillStyle = p.umgebung === 'salz' ? 'rgb(110 190 200 / 0.38)' : 'rgb(110 180 220 / 0.28)'; ctx.beginPath(); ctx.ellipse(m, basis, R, hD, 0, Math.PI, 0); ctx.fill(); ctx.strokeStyle = 'rgb(200 230 240 / 0.6)'; ctx.lineWidth = 2; ctx.stroke(); }
        if (s.rost > 0) { const b = R * 0.2 * (0.6 + s.rost); ctx.fillStyle = '#07161c'; ctx.beginPath(); ctx.ellipse(m, y0, b, H * 0.55 * s.rost, 0, 0, Math.PI); ctx.fill(); for (let i = 0; i < Math.floor(s.rost * 90); i++) { const a = (i * 0.618) % 1, seite = i % 2 ? 1 : -1; kreis(ctx, m + seite * (b + 8 + a * R * 0.42), y0 - 4 - ((i * 0.37) % 1) * 15 * (1 - a * 0.6), 5.5, i % 3 ? '#b5562a' : '#d9793f'); } }
        if (aktiv) {
          const ano = d.opfer ? m - R * 0.42 : m, kat = d.opfer ? m : d.edel ? m + R * 0.62 : null, z = d.opfer ? '#c3d0da' : '#d9793f'; for (let i = 0; i < 5; i++) { const q = (s.t * 0.18 * Math.max(d.tempo, d.zink) ** 0.4 + i / 5) % 1; ctx.globalAlpha = 1 - q * 0.8; const x = ano + Math.sin(i * 2.1) * 20 * q, y = y0 - 14 - q * hD * 0.6; kreis(ctx, x, y, 9, z); text(ctx, '2+', x, y + 4, '#07161c', 10, 'center'); ctx.globalAlpha = 1; }
          for (const seite of kat === null ? [-1, 1] : [kat > ano ? 1 : -1]) for (let i = 0; i < 4; i++) { const ziel = kat ?? m + seite * R * 0.72, q = (s.t * 0.3 + i / 4) % 1; kreis(ctx, ano + (ziel - ano) * q, y0 + 24 + Math.sin(q * 3.14) * H * 0.3, 6, F.blau); text(ctx, '−', ano + (ziel - ano) * q, y0 + 28 + Math.sin(q * 3.14) * H * 0.3, '#07161c', 12, 'center'); const x = ziel, y = y0 - hD * 0.6 + ((s.t * 0.25 + i / 4) % 1) * hD * 0.5; kreis(ctx, x - 5, y, 5, F.rot); kreis(ctx, x + 5, y, 5, F.rot); }
          text(ctx, d.opfer ? 'Zn → Zn²⁺ + 2 e⁻' : 'Fe → Fe²⁺ + 2 e⁻', d.opfer ? Math.max(100, ano) : m, y0 + H + 24, F.gelb, 15, 'center'); text(ctx, 'Sauerstoff nimmt Elektronen auf: O₂ + 2 H₂O + 4 e⁻ → 4 OH⁻', m, y0 + H + 46, F.blau, w < 520 ? 11 : 14, 'center');
        } else text(ctx, d.lack ? 'Lack hält Wasser und Sauerstoff fern' : 'Ohne Wasser kein Rost', m, y0 + H + 26, F.gruen, 16, 'center');
        text(ctx, 'Eisen', 16, y0 + H - 14, '#07161c', 16); if (d.opfer) text(ctx, 'Zinkschicht mit Kratzer', 16, y0 - 24, F.leise, 13); if (d.edel) text(ctx, 'Kupfer', w - 16, y0 - 24, F.leise, 13, 'right'); void linie; void pfeil; melde([{ label: 'Eisen angegriffen', wert: `${fmt(s.rost * 100, 2)} %` }, ...(d.opfer ? [{ label: 'Zink verbraucht', wert: `${fmt(s.zink * 100, 2)} %` }] : [])]);
      }} />
  );
}
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'umgebung', label: 'Umgebung', start: 'nass', optionen: [{ wert: 'trocken', label: 'Trockene Luft' }, { wert: 'nass', label: 'Wassertropfen' }, { wert: 'salz', label: 'Salzwasser' }] }, { typ: 'auswahl', key: 'schutz', label: 'Schutz oder Kontakt', start: 'ohne', optionen: [{ wert: 'ohne', label: 'Blankes Eisen' }, { wert: 'lack', label: 'Lackschicht' }, { wert: 'zink', label: 'Verzinkt, mit Kratzer' }, { wert: 'kupfer', label: 'Berührt Kupfer' }] }],
  werte: (p) => { const d = daten(p), fe = halbzelle('Fe').E0; return [{ label: 'Rostet das Eisen?', wert: d.tempo === 0 ? 'nein' : d.tempo > 2 ? 'schnell' : 'ja' }, { label: 'Es löst sich auf', wert: d.zink ? 'Zink (Opferanode)' : d.tempo ? 'Eisen' : 'nichts' }, ...(d.opfer ? [{ label: 'Zink gegen Eisen', wert: `${fmt(halbzelle('Zn').E0 - fe)} V` }] : []), ...(d.edel ? [{ label: 'Kupfer gegen Eisen', wert: `${fmt(halbzelle('Cu').E0 - fe)} V` }] : []), { label: 'Gesamt', wert: '4 Fe + 3 O₂ + 2 H₂O → 4 FeO(OH)' }]; },
  modell: 'Schema der Sauerstoffkorrosion. Wie stark Salz und Kupfer den Vorgang beschleunigen, ist nur qualitativ richtig, die Faktoren sind angenommen. In Wirklichkeit dauert Rosten Tage bis Jahre. Rost ist ein wechselndes Gemisch aus Eisenoxiden und Eisenoxidhydroxiden mit Wasser.',
  Ansicht,
};
export default sim;

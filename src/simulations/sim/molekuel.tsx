import { useEffect, useMemo, useState } from 'react';
import { abstand, bindungswinkel, dipolRichtung, funktionelleGruppen, nachbarn, schwerpunkt, teilladungen, verteilteBindungen } from '../../chemistry/molekuel';
import { schoen } from '../../chemistry/formel';
import { elementVon } from '../../data/elemente';
import { GRUPPEN, molekuelById, molekuele, type Gruppe, type Molekuel } from '../../data/molekuele';
import { fmt } from '../../utils/format';
import { MolekuelModell } from '../MolekuelModell';
import { Pfeil, Schild, Stage3D } from '../Stage3D';
import type { SimDefinition, SimProps } from '../types';

type V3 = [number, number, number];
/** Mittleres Atom für die Winkelanzeige: das mit den meisten Nachbarn, bei Gleichstand nicht Wasserstoff */
const zentrum = (m: Molekuel) => m.el.map((_, i) => i).sort((a, b) => nachbarn(m, b).length - nachbarn(m, a).length || a - b)[0];
const zentriert = (m: Molekuel): Molekuel => { const s = schwerpunkt(m.raum); return { ...m, raum: m.raum.map((r) => r.map((v, k) => v - s[k])) }; };
const ART = ['', 'Einfachbindung', 'Doppelbindung', 'Dreifachbindung'];

function Ansicht({ p, melde }: SimProps) {
  const m = useMemo(() => zentriert(molekuelById.get(p.molekuel) ?? molekuele[0]), [p.molekuel]);
  const [atom, setAtom] = useState<number | null>(null), [bindung, setBindung] = useState<number | null>(null);
  useEffect(() => { setAtom(null); setBindung(null); document.body.style.cursor = ''; }, [m]);
  const R = Math.max(1.3, ...m.raum.map((r) => Math.hypot(...r)) ) + 0.9;
  const blicke = useMemo(() => [{ name: 'Schräg', pos: [R * 1.1, R * 0.9, R * 2.3] as V3 }, { name: 'Von vorn', pos: [0, 0, R * 2.7] as V3 }, { name: 'Von oben', pos: [0, R * 2.7, 0.01] as V3 }], [R]);
  const mitte = atom !== null && atom < m.el.length && nachbarn(m, atom).length > 1 ? atom : zentrum(m), nb = nachbarn(m, mitte), teil = useMemo(() => teilladungen(m), [m]), verteilt = useMemo(() => verteilteBindungen(m), [m]);
  const gruppen = useMemo(() => funktionelleGruppen(m), [m]);
  const winkelListe = nb.length > 1 ? nb.flatMap((a, i) => nb.slice(i + 1).map((b) => ({ a: a.j, b: b.j, w: bindungswinkel(m, mitte, a.j, b.j) }))) : [];
  const gezeigt = winkelListe.length > 3 ? [...new Map(winkelListe.map((x) => [Math.round(x.w), x])).values()].slice(0, 3) : winkelListe.slice(0, m.el.length > 6 ? 3 : 1);
  const hell = new Set([...(p.gruppen ? gruppen.flatMap((g) => g.atome) : []), ...(atom !== null ? [atom] : [])]);
  const d = dipolRichtung(m), L = Math.hypot(...d), pfeil = p.polar && m.dipol !== 0 && m.id !== 'co' && L > 0.02;
  useEffect(() => {
    const M = [];
    if (atom !== null && atom < m.el.length) M.push({ label: 'Gewähltes Atom', wert: `${elementVon.get(m.el[atom])!.name}, ${nachbarn(m, atom).length} Nachbarn` });
    if (bindung !== null && m.bindungen[bindung]) { const [a, b, o] = m.bindungen[bindung]; M.push({ label: 'Gewählte Bindung', wert: `${m.el[a]}–${m.el[b]}, ${verteilt.has(bindung) ? 'verteilt (aromatisch)' : ART[o]}` }, { label: 'Bindungslänge', wert: `${fmt(abstand(m, a, b) * 100)} pm` }); }
    if (p.winkel && winkelListe.length) M.push({ label: `Winkel am ${m.el[mitte]}`, wert: [...new Set(winkelListe.map((x) => fmt(x.w, 4)))].slice(0, 3).map((x) => x + '°').join(', ') });
    if (p.gruppen && gruppen.length) M.push({ label: 'Gruppen', wert: [...new Set(gruppen.map((g) => g.name))].join(', ') });
    melde(M);
  }, [atom, bindung, m, p.winkel, p.gruppen]);
  return (
    <Stage3D key={m.id} blicke={blicke} beschreibung={`3D-Modell von ${m.name}`} maxAbstand={R * 8}>
      <MolekuelModell m={m} stil={p.stil} symbole={p.symbole} hell={hell} bindungHell={bindung} teil={p.polar ? teil : null} onAtom={(i) => { setAtom(i === atom ? null : i); setBindung(null); }} onBindung={(i) => { setBindung(i === bindung ? null : i); setAtom(null); }} />
      {p.winkel && p.stil !== 'kalotten' && gezeigt.map((x) => <Bogen key={`${x.a}-${x.b}`} m={m} mitte={mitte} a={x.a} b={x.b} w={x.w} />)}
      {pfeil && <><Pfeil von={[(-d[0] / L) * R * 0.75, (-d[1] / L) * R * 0.75 + 0.0, (-d[2] / L) * R * 0.75]} richtung={[(d[0] / L) * R * 1.5, (d[1] / L) * R * 1.5, (d[2] / L) * R * 1.5]} farbe="#f5b94a" dicke={0.035} /><Schild pos={[(d[0] / L) * R * 0.95, (d[1] / L) * R * 0.95, (d[2] / L) * R * 0.95]}>δ−</Schild><Schild pos={[(-d[0] / L) * R * 0.95, (-d[1] / L) * R * 0.95, (-d[2] / L) * R * 0.95]}>δ+</Schild></>}
    </Stage3D>
  );
}
/** Winkelbogen zwischen zwei Bindungen */
function Bogen({ m, mitte, a, b, w }: { m: Molekuel; mitte: number; a: number; b: number; w: number }) {
  const { pts, text } = useMemo(() => {
    const O = m.raum[mitte], u = m.raum[a].map((v, k) => v - O[k]), v = m.raum[b].map((q, k) => q - O[k]), n = (x: number[]) => { const l = Math.hypot(...x); return x.map((y) => y / l); }, U = n(u), V0 = n(v), dot = U.reduce((s, x, k) => s + x * V0[k], 0);
    let V = V0.map((x, k) => x - dot * U[k]); if (Math.hypot(...V) < 0.02) V = Math.abs(U[1]) < 0.9 ? [-U[0] * U[1], 1 - U[1] * U[1], -U[2] * U[1]] : [1, 0, 0]; V = n(V);
    const r = 0.62, W = (w * Math.PI) / 180, P = (t: number, q: number) => [0, 1, 2].map((k) => O[k] + q * (U[k] * Math.cos(t) + V[k] * Math.sin(t))), f: number[] = [];
    for (let i = 0; i < 28; i++) f.push(...P((W * i) / 28, r), ...P((W * (i + 1)) / 28, r));
    return { pts: new Float32Array(f), text: P(W / 2, r + 0.5) as V3 };
  }, [m, mitte, a, b, w]);
  return <><lineSegments><bufferGeometry key={pts.join().length + w}><bufferAttribute attach="attributes-position" args={[pts, 3]} /></bufferGeometry><lineBasicMaterial color="#f5b94a" /></lineSegments><Schild pos={text}>{fmt(w, 4)}°</Schild></>;
}
const reihen = Object.keys(GRUPPEN) as Gruppe[];
const sim: SimDefinition = {
  statisch: true,
  params: [
    { typ: 'auswahl', key: 'molekuel', label: 'Molekül', start: 'h2o', optionen: reihen.flatMap((g) => molekuele.filter((m) => m.gruppe === g).map((m) => ({ wert: m.id, label: `${m.name}, ${schoen(m.formel)}` }))) },
    { typ: 'auswahl', key: 'stil', label: 'Darstellung', start: 'kugelstab', optionen: [{ wert: 'kugelstab', label: 'Kugeln und Stäbe' }, { wert: 'kalotten', label: 'Raumfüllend (Kalotten)' }, { wert: 'staebchen', label: 'Nur Stäbe' }] },
    { typ: 'schalter', key: 'winkel', label: 'Bindungswinkel zeigen', start: true }, { typ: 'schalter', key: 'polar', label: 'Polarität zeigen', start: false, hinweis: 'Rot: Teilladung minus. Blau: Teilladung plus. Pfeil: von δ+ nach δ−.' },
    { typ: 'schalter', key: 'symbole', label: 'Elementsymbole zeigen', start: false }, { typ: 'schalter', key: 'gruppen', label: 'Funktionelle Gruppen hervorheben', start: false, wenn: (p) => molekuelById.get(p.molekuel)?.el.includes('C') ?? false },
  ],
  werte: (p) => { const m = molekuelById.get(p.molekuel) ?? molekuele[0]; return [{ label: 'Summenformel', wert: schoen(m.formel) }, { label: 'Form', wert: m.form }, { label: 'Polarität', wert: m.polar }, { label: 'Dipolmoment', wert: m.dipol === null ? 'nicht angegeben' : m.dipol === 0 ? '0' : `${fmt(m.dipol)} D` }]; },
  modell: 'Kleine Moleküle sind nach gemessenen Bindungslängen und Winkeln gebaut (NIST), größere nach berechneten 3D-Strukturen (PubChem, Kraftfeld MMFF94). Atome sind keine festen Kugeln, Bindungen keine Stäbe. Echte Moleküle schwingen und drehen sich ständig. Teilladungen sind aus der Elektronegativität geschätzt und zeigen nur die Richtung.',
  hilfe: 'Ziehen dreht, Scrollen zoomt, rechte Maustaste verschiebt. Tippe auf ein Atom oder eine Bindung.',
  Ansicht,
};
export default sim;

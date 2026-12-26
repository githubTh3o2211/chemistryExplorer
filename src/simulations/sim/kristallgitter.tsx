import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { atomFarbe } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Stage3D } from '../Stage3D';
import type { SimDefinition, SimProps } from '../types';

type V3 = [number, number, number];
/** Elementarzelle: Kantenlängen in pm (Tabellenwerte, Abgleich siehe docs/datenquellen.md), Lagen in Bruchteilen. r: Radius in pm für die raumfüllende Ansicht */
interface G { name: string; a: number; c?: number; hex?: boolean; atome: { el: string; ion: string; r: number; orte: V3[] }[]; kz: string; art: string; info: string }
const fcc: V3[] = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]], plus = (l: V3[], d: V3): V3[] => l.map((v) => v.map((x, k) => (x + d[k]) % 1) as V3);
export const GITTER: Record<string, G> = {
  nacl: { name: 'Kochsalz NaCl (Halit)', a: 564, atome: [{ el: 'Cl', ion: 'Cl⁻', r: 181, orte: fcc }, { el: 'Na', ion: 'Na⁺', r: 102, orte: plus(fcc, [0.5, 0, 0]) }], kz: '6 zu 6', art: 'Ionengitter', info: 'Jedes Ion ist von sechs Gegenionen umgeben.' },
  cscl: { name: 'Caesiumchlorid CsCl', a: 412, atome: [{ el: 'Cl', ion: 'Cl⁻', r: 181, orte: [[0, 0, 0]] }, { el: 'Cs', ion: 'Cs⁺', r: 174, orte: [[0.5, 0.5, 0.5]] }], kz: '8 zu 8', art: 'Ionengitter', info: 'Das große Caesiumion hat Platz für acht Nachbarn.' },
  zns: { name: 'Zinkblende ZnS', a: 541, atome: [{ el: 'S', ion: 'S²⁻', r: 184, orte: fcc }, { el: 'Zn', ion: 'Zn²⁺', r: 60, orte: plus(fcc, [0.25, 0.25, 0.25]) }], kz: '4 zu 4', art: 'Ionengitter mit starkem Atombindungsanteil', info: 'Kleines Zinkion, nur vier Nachbarn.' },
  caf2: { name: 'Fluorit CaF₂ (Flussspat)', a: 546, atome: [{ el: 'Ca', ion: 'Ca²⁺', r: 112, orte: fcc }, { el: 'F', ion: 'F⁻', r: 131, orte: [...plus(fcc, [0.25, 0.25, 0.25]), ...plus(fcc, [0.75, 0.25, 0.25])] }], kz: '8 zu 4', art: 'Ionengitter', info: 'Doppelt so viele F⁻ wie Ca²⁺, weil Ca zwei Ladungen trägt.' },
  cu: { name: 'Kupfer (kubisch flächenzentriert)', a: 361, atome: [{ el: 'Cu', ion: 'Cu', r: 128, orte: fcc }], kz: '12', art: 'Metallgitter', info: 'Dichteste Packung, Schichten gleiten gut. Kupfer ist weich und dehnbar.' },
  fe: { name: 'Eisen (kubisch raumzentriert)', a: 287, atome: [{ el: 'Fe', ion: 'Fe', r: 124, orte: [[0, 0, 0], [0.5, 0.5, 0.5]] }], kz: '8', art: 'Metallgitter', info: 'So ist Eisen bei Raumtemperatur gebaut.' },
  diamant: { name: 'Diamant C', a: 357, atome: [{ el: 'C', ion: 'C', r: 77, orte: [...fcc, ...plus(fcc, [0.25, 0.25, 0.25])] }], kz: '4', art: 'Atomgitter', info: 'Jedes C-Atom hat vier starke Atombindungen. Deshalb ist Diamant so hart.' },
  graphit: { name: 'Graphit C', a: 246, c: 671, hex: true, atome: [{ el: 'C', ion: 'C', r: 71, orte: [[0, 0, 0], [0, 0, 0.5], [1 / 3, 2 / 3, 0], [2 / 3, 1 / 3, 0.5]] }], kz: '3', art: 'Schichtgitter', info: 'Starke Bindungen in der Schicht, schwache dazwischen. Die Schichten lassen sich abreiben.' },
};
function baue(id: string, n: number) {
  const g = GITTER[id], L = g.a, c = g.c ?? g.a, s = 1 / 150; // 150 pm = 1 Einheit
  const ort = (x: number, y: number, z: number): V3 => (g.hex ? [(x - y / 2) * L * s, z * c * s, y * (Math.sqrt(3) / 2) * L * s] : [x * L * s, z * L * s, y * L * s]);
  const nx = g.hex ? n + 2 : n, nz = g.hex ? Math.max(1, n - 1) + 0.0 : n, teile = g.atome.map((a) => {
    const o: V3[] = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nx; j++) for (let k = 0; k <= nz; k++) for (const v of a.orte) { const p = [i + v[0], j + v[1], k + v[2]]; if (p[0] <= nx + 1e-6 && p[1] <= nx + 1e-6 && p[2] <= nz + 1e-6) o.push(ort(p[0], p[1], p[2])); }
    return { ...a, o };
  });
  const alle = teile.flatMap((t) => t.o), m = [0, 1, 2].map((k) => (Math.min(...alle.map((o) => o[k])) + Math.max(...alle.map((o) => o[k]))) / 2) as V3;
  for (const t of teile) t.o = t.o.map((o) => o.map((x, k) => x - m[k]) as V3);
  // nächste Nachbarn: bei Ionengittern nur zwischen verschiedenen Sorten
  const A = teile[0].o, B = (teile[1] ?? teile[0]).o, dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let d = Infinity; for (const a of A.slice(0, 40)) for (const b of B) { const q = dist(a, b); if (q > 0.05 && q < d) d = q; }
  const st: number[] = [];
  A.forEach((a, i) => B.forEach((b, j) => { if ((A !== B || j > i) && Math.abs(dist(a, b) - d) < 0.02) st.push(...a, ...b); }));
  return { g, teile, stab: new Float32Array(st), d: d / s, R: Math.max(...teile.flatMap((t) => t.o.map((o) => Math.hypot(...o)))), s, kante: g.hex ? null : { l: L * s, m: [0, 1, 2].map((k) => (n % 2 ? 0 : -(L * s) / 2) + 0 * k) as V3 } };
}
function Sorte({ o, r, farbe, aus }: { o: V3[]; r: number; farbe: string; aus: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => { const M = new THREE.Matrix4(); o.forEach((p, i) => ref.current!.setMatrixAt(i, M.makeTranslation(...p))); ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere(); }, [o]);
  return <instancedMesh key={o.length} ref={ref} args={[undefined, undefined, o.length]}><sphereGeometry args={[r, 26, 18]} /><meshStandardMaterial key={aus ? 'durchsichtig' : 'fest'} color={farbe} roughness={0.4} transparent={aus} opacity={aus ? 0.12 : 1} depthWrite={!aus} /></instancedMesh>;
}
/** Hebt ein Teilchen in der Mitte und seine nächsten Nachbarn hervor */
const umgebung = (b: ReturnType<typeof baue>) => {
  const [a, c] = [b.teile[0], b.teile[1] ?? b.teile[0]], m = [...a.o].sort((p, q) => Math.hypot(...p) - Math.hypot(...q))[0], d = b.d * b.s, n = c.o.filter((o) => Math.abs(Math.hypot(o[0] - m[0], o[1] - m[1], o[2] - m[2]) - d) < 0.02);
  return { m, n, a, c };
};
function Ansicht({ p }: SimProps) {
  const b = useMemo(() => baue(p.stoff, p.n), [p.stoff, p.n]), u = useMemo(() => umgebung(b), [b]), R = Math.max(3, b.R + (p.voll ? 1 : 0));
  const blicke = useMemo(() => [{ name: 'Schräg', pos: [R * 1.32, R * 1.1, R * 2.3] as V3 }, { name: 'Von vorn', pos: [0, 0.01, R * 2.6] as V3 }, { name: 'Durch die Ecke', pos: [R * 1.55, R * 1.55, R * 1.55] as V3 }], [R]);
  const r = (x: number) => (p.voll ? x : x * 0.42) * b.s;
  return (
    <Stage3D blicke={blicke} beschreibung={`Kristallgitter von ${b.g.name}`}>
      {b.teile.map((t, i) => <Sorte key={p.stoff + i + t.o.length} o={t.o} r={r(t.r)} farbe={atomFarbe(t.el)} aus={p.nachbarn} />)}
      {p.nachbarn && <><Sorte key={'n' + p.stoff + u.n.length} o={u.n} r={r(u.c.r) * 1.02} farbe={atomFarbe(u.c.el)} aus={false} /><mesh position={u.m}><sphereGeometry args={[r(u.a.r) * 1.05, 26, 18]} /><meshStandardMaterial color="#f5b94a" roughness={0.4} /></mesh></>}
      {!p.voll && <lineSegments key={p.stoff + p.n}><bufferGeometry><bufferAttribute attach="attributes-position" args={[b.stab, 3]} /></bufferGeometry><lineBasicMaterial color="#7fa3ad" transparent opacity={p.nachbarn ? 0.25 : 0.8} /></lineSegments>}
      {b.kante && <lineSegments position={b.kante.m}><edgesGeometry args={[KISTE(b.kante.l)]} /><lineBasicMaterial color="#f5b94a" /></lineSegments>}
    </Stage3D>
  );
}
const kisten = new Map<number, THREE.BoxGeometry>();
const KISTE = (l: number) => { if (!kisten.has(l)) kisten.set(l, new THREE.BoxGeometry(l, l, l)); return kisten.get(l)!; };
const sim: SimDefinition = {
  statisch: true,
  params: [
    { typ: 'auswahl', key: 'stoff', label: 'Kristall', start: 'nacl', optionen: Object.entries(GITTER).map(([wert, g]) => ({ wert, label: g.name })) }, { typ: 'regler', key: 'n', label: 'Zellen je Kante', min: 1, max: 3, schritt: 1, start: 2 },
    { typ: 'schalter', key: 'voll', label: 'Raumfüllend zeigen', start: false, hinweis: 'Teilchen in ihrer echten relativen Größe.' }, { typ: 'schalter', key: 'nachbarn', label: 'Nächste Nachbarn hervorheben', start: false },
  ],
  werte: (p) => { const g = GITTER[p.stoff], b = baue(p.stoff, 1); return [{ label: 'Gittertyp', wert: g.art }, { label: 'Koordinationszahl', wert: g.kz }, { label: 'Teilchen je Elementarzelle', wert: g.atome.map((a) => `${a.orte.length} ${a.ion}`).join(', ') }, { label: 'Kantenlänge der Zelle', wert: g.c ? `${g.a} und ${g.c} pm` : `${g.a} pm` }, { label: 'Kürzester Abstand', wert: `${fmt(b.d)} pm` }]; },
  modell: 'Gemessene Gitterkonstanten. Echte Kristalle bestehen aus Milliarden Zellen, haben Fehler und schwingen. Die Linien verbinden nächste Nachbarn. Bei Ionen- und Metallgittern sind das keine gerichteten Bindungen, sondern nur eine Sehhilfe. Der gelbe Würfel ist eine Elementarzelle.',
  Ansicht,
};
export default sim;

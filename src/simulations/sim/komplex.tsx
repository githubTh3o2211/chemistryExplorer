import { useMemo } from 'react';
import { atomFarbe } from '../../data/elemente';
import { Stab } from '../MolekuelModell';
import { Schild, Stage3D } from '../Stage3D';
import type { SimDefinition, SimProps } from '../types';

type V3 = [number, number, number];
interface K { name: string; formel: string; zentral: string; ligand: 'H2O' | 'NH3' | 'CN' | 'Cl'; form: 'okt' | 'tet' | 'qua' | 'lin'; d: number; farbe: string; farbname: string; info: string; t: number[] }
/** Farben und Absorption sind qualitative Lehrbuchangaben. t: Besetzung der fünf d-Orbitale, energiearm zuerst */
const LISTE: Record<string, K> = {
  cuaq: { name: 'Hexaaquakupfer(II)', formel: '[Cu(H₂O)₆]²⁺', zentral: 'Cu', ligand: 'H2O', form: 'okt', d: 9, farbe: '#4aa3e8', farbname: 'hellblau', info: 'Farbe von Kupfersulfatlösung', t: [2, 2, 2, 2, 1] },
  cunh3: { name: 'Tetraammindiaquakupfer(II)', formel: '[Cu(NH₃)₄(H₂O)₂]²⁺', zentral: 'Cu', ligand: 'NH3', form: 'okt', d: 9, farbe: '#2b4fd0', farbname: 'tiefblau', info: 'Nachweis für Kupfer', t: [2, 2, 2, 2, 1] },
  coaq: { name: 'Hexaaquacobalt(II)', formel: '[Co(H₂O)₆]²⁺', zentral: 'Co', ligand: 'H2O', form: 'okt', d: 7, farbe: '#ec8aa8', farbname: 'rosa', info: 'Feuchtigkeitsanzeiger: rosa heißt feucht', t: [2, 2, 1, 1, 1] },
  cocl: { name: 'Tetrachloridocobaltat(II)', formel: '[CoCl₄]²⁻', zentral: 'Co', ligand: 'Cl', form: 'tet', d: 7, farbe: '#3d62d8', farbname: 'blau', info: 'Feuchtigkeitsanzeiger: blau heißt trocken', t: [2, 2, 1, 1, 1] },
  niaq: { name: 'Hexaaquanickel(II)', formel: '[Ni(H₂O)₆]²⁺', zentral: 'Ni', ligand: 'H2O', form: 'okt', d: 8, farbe: '#4fc07a', farbname: 'grün', info: 'Farbe von Nickelsalzlösungen', t: [2, 2, 2, 1, 1] },
  tiaq: { name: 'Hexaaquatitan(III)', formel: '[Ti(H₂O)₆]³⁺', zentral: 'Ti', ligand: 'H2O', form: 'okt', d: 1, farbe: '#a86ad0', farbname: 'violett', info: 'Einfachster Fall: nur ein d-Elektron', t: [1, 0, 0, 0, 0] },
  fecn: { name: 'Hexacyanidoferrat(II)', formel: '[Fe(CN)₆]⁴⁻', zentral: 'Fe', ligand: 'CN', form: 'okt', d: 6, farbe: '#e8dc7a', farbname: 'blassgelb', info: 'Gelbes Blutlaugensalz. Low-Spin: alle Elektronen gepaart', t: [2, 2, 2, 0, 0] },
  agnh3: { name: 'Diamminsilber(I)', formel: '[Ag(NH₃)₂]⁺', zentral: 'Ag', ligand: 'NH3', form: 'lin', d: 10, farbe: '#e9f1f1', farbname: 'farblos', info: 'd-Orbitale voll, kein Farbeindruck', t: [2, 2, 2, 2, 2] },
};
const E8 = 1 / Math.sqrt(3), RICHT: Record<string, V3[]> = { okt: [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]], qua: [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], tet: [[E8, E8, E8], [-E8, -E8, E8], [-E8, E8, -E8], [E8, -E8, -E8]], lin: [[1, 0, 0], [-1, 0, 0]] };
const FORM: Record<string, string> = { okt: 'oktaedrisch', tet: 'tetraedrisch', qua: 'quadratisch planar', lin: 'linear' };
function Ligand({ r, art, paar }: { r: V3; art: string; paar: boolean }) {
  const R = 2.05, p = (k: number, q: V3 = [0, 0, 0]) => r.map((x, i) => x * k + q[i]) as V3, seit: V3 = Math.abs(r[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], a = [r[1] * seit[2] - r[2] * seit[1], r[2] * seit[0] - r[0] * seit[2], r[0] * seit[1] - r[1] * seit[0]], l = Math.hypot(...a), u = a.map((x) => x / l), v: V3 = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]];
  const K = ({ o, e, g }: { o: V3; e: string; g: number }) => <mesh position={o}><sphereGeometry args={[g, 24, 16]} /><meshStandardMaterial color={atomFarbe(e)} roughness={0.4} /></mesh>;
  const h = (n: number) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 2 * Math.PI, s = n === 2 ? 0.76 : 0.94; return p(R + (n === 2 ? 0.58 : 0.36), u.map((x, k) => s * (x * Math.cos(w) + v[k] * Math.sin(w))) as V3); });
  const spitze = art === 'H2O' ? 'O' : art === 'NH3' ? 'N' : art === 'CN' ? 'C' : 'Cl';
  return (
    <>
      <Stab von={[0, 0, 0]} bis={p(R)} r={0.07} farbe="#f5b94a" deck={0.75} />{paar && [-0.09, 0.09].map((x) => <mesh key={x} position={p(1.12, u.map((q) => q * x) as V3)}><sphereGeometry args={[0.075, 14, 10]} /><meshBasicMaterial color="#7fd0e6" /></mesh>)}
      <K o={p(R)} e={spitze} g={art === 'Cl' ? 0.48 : 0.36} />{art === 'CN' && <><Stab von={p(R)} bis={p(R + 1.16)} r={0.11} farbe="#9fb6bc" /><K o={p(R + 1.16)} e="N" g={0.35} /></>}
      {(art === 'H2O' || art === 'NH3') && h(art === 'H2O' ? 2 : 3).map((q, i) => <group key={i}><Stab von={p(R)} bis={q} r={0.07} farbe="#c8d2d2" /><K o={q} e="H" g={0.22} /></group>)}
    </>
  );
}
function Ansicht({ p }: SimProps) {
  const k = LISTE[p.komplex], tet = k.form === 'tet', dR = RICHT[k.form];
  const blicke = useMemo(() => [{ name: 'Schräg', pos: [4.4, 3.4, 7.4] as V3 }, { name: 'Von vorn', pos: [0, 0, 9.4] as V3 }], []), stufen = tet ? [[0, 1], [2, 3, 4]] : [[0, 1, 2], [3, 4]];
  return (
    <>
      <Stage3D key={p.komplex} blicke={blicke} beschreibung={`3D-Modell des Komplexes ${k.name}`}>
        <mesh><sphereGeometry args={[0.55, 32, 22]} /><meshStandardMaterial color={atomFarbe(k.zentral)} roughness={0.35} metalness={0.25} /></mesh>
        {dR.map((r, i) => <Ligand key={i} r={r} art={p.komplex === 'cunh3' && i > 3 ? 'H2O' : k.ligand} paar={p.paare} />)}
        {p.polyeder && k.form !== 'lin' && dR.flatMap((a, i) => dR.slice(i + 1).filter((b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > -0.9).map((b, j) => <Stab key={`${i}-${j}`} von={a.map((x) => x * 2.05) as V3} bis={b.map((x) => x * 2.05) as V3} r={0.018} farbe="#7fd0e6" deck={0.8} />))}
        <Schild pos={[0, -3.9, 0]}>{k.formel}</Schild>
      </Stage3D>
      <svg className="einblendung" viewBox="0 0 230 112" role="img" aria-label="Aufspaltung der d-Orbitale und Farbe der Lösung">
        <rect x={6} y={8} width={52} height={64} rx={4} fill={k.farbe} opacity={0.85} /><text x={32} y={88} textAnchor="middle">Lösung</text>
        {stufen.map((s, i) => s.map((o, j) => { const x = 84 + j * 30 + (s.length === 2 ? 15 : 0), y = i ? 26 : 70; return <g key={o}><line x1={x} x2={x + 22} y1={y} y2={y} stroke="#ecf1ec" strokeWidth={2} />{k.t[o] > 0 && <path d={`M${x + 7},${y - 3}v-14m-3,4l3,-4l3,4`} stroke="#f5b94a" strokeWidth={2} fill="none" />}{k.t[o] > 1 && <path d={`M${x + 15},${y - 17}v14m-3,-4l3,4l3,-4`} stroke="#f5b94a" strokeWidth={2} fill="none" />}</g>; }))}
        {k.form !== 'lin' && <><path d="M196,70V26" stroke="#7fd0e6" strokeWidth={2} markerEnd="" /><text x={202} y={52}>Δ</text></>}<text x={130} y={98} textAnchor="middle">d-Orbitale</text>
      </svg>
    </>
  );
}
const ungepaart = (k: K) => k.t.filter((x) => x === 1).length;
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'komplex', label: 'Komplex', start: 'cuaq', optionen: Object.entries(LISTE).map(([wert, k]) => ({ wert, label: `${k.formel} ${k.farbname}` })) }, { typ: 'schalter', key: 'paare', label: 'Bindende Elektronenpaare zeigen', start: true, hinweis: 'Beide Elektronen stammen vom Liganden.' }, { typ: 'schalter', key: 'polyeder', label: 'Umriss zeigen', start: true }],
  werte: (p) => { const k = LISTE[p.komplex]; return [{ label: 'Name', wert: k.name }, { label: 'Koordinationszahl', wert: String(RICHT[k.form].length) }, { label: 'Form', wert: FORM[k.form] }, { label: 'd-Elektronen', wert: String(k.d) }, { label: 'Ungepaart', wert: String(ungepaart(k)) }, { label: 'Farbe der Lösung', wert: k.farbname }, { label: 'Gut zu wissen', wert: k.info }]; },
  modell: 'Ideale Geometrie mit gleichen Abständen. Kupfer(II)-Komplexe sind in Wirklichkeit verzerrt: Zwei gegenüberliegende Bindungen sind länger (Jahn-Teller-Effekt). Die Farbflächen sind angenähert. Das Schema unten zeigt, wie Liganden die fünf d-Orbitale in zwei Gruppen aufspalten. Der Abstand Δ ist nicht maßstäblich.',
  Ansicht,
};
export default sim;

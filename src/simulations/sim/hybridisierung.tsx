import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Schild, Stage3D } from '../Stage3D';
import type { SimDefinition, SimProps } from '../types';

type V3 = [number, number, number];
const ART: Record<string, { name: string; lambda: number; richt: V3[]; p: V3[]; winkel: string; beispiel: string; bind: string }> = {
  sp3: { name: 'sp³', lambda: Math.sqrt(3), richt: [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map((v) => v.map((x) => x / Math.sqrt(3)) as V3), p: [], winkel: '109,5°', beispiel: 'Methan, Ethan', bind: '4 σ-Bindungen' },
  sp2: { name: 'sp²', lambda: Math.sqrt(2), richt: [0, 120, 240].map((a) => [Math.cos((a * Math.PI) / 180), 0, Math.sin((a * Math.PI) / 180)] as V3), p: [[0, 1, 0]], winkel: '120°', beispiel: 'Ethen, Benzol', bind: '3 σ-Bindungen und 1 π-Bindung' },
  sp: { name: 'sp', lambda: 1, richt: [[1, 0, 0], [-1, 0, 0]], p: [[0, 1, 0], [0, 0, 1]], winkel: '180°', beispiel: 'Ethin, CO₂', bind: '2 σ-Bindungen und 2 π-Bindungen' },
};
const S0 = 1 / Math.sqrt(4 * Math.PI), P0 = Math.sqrt(3 / (4 * Math.PI));
/** Polardiagramm |f(θ)| der Winkelfunktion s + λ·p um die y-Achse, getrennt nach Vorzeichen */
function keule(s: number, p: number, vz: 1 | -1) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 90; i++) { const t = (i / 90) * Math.PI, f = s * S0 + p * P0 * Math.cos(t), r = f * vz > 0 ? Math.abs(f) * 3.1 : 0; pts.push(new THREE.Vector2(Math.max(1e-4, r * Math.sin(t)), r * Math.cos(t))); }
  return new THREE.LatheGeometry(pts, 48);
}
function Orbital({ s, p, r, farbe, deck = 0.8 }: { s: number; p: number; r: V3; farbe: string; deck?: number }) {
  const plus = useMemo(() => keule(s, p, 1), [s, p]), minus = useMemo(() => keule(s, p, -1), [s, p]), q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...r)), [r]);
  useEffect(() => () => { plus.dispose(); minus.dispose(); }, [plus, minus]);
  return <group quaternion={q}><mesh geometry={plus}><meshStandardMaterial color={farbe} transparent opacity={deck} roughness={0.45} side={2} /></mesh><mesh geometry={minus}><meshStandardMaterial color="#5cc4ea" transparent opacity={deck} roughness={0.45} side={2} /></mesh></group>;
}
function Szene({ p }: SimProps) {
  const a = ART[p.art], mix = p.mix / 100, n = Math.sqrt(1 + a.lambda ** 2);
  // Mischung von reinem s/p (0) zu fertigen Hybridorbitalen (1)
  return (
    <>
      <mesh><sphereGeometry args={[0.12, 20, 14]} /><meshBasicMaterial color="#f2846c" /></mesh>
      {mix > 0.02 ? a.richt.map((r, i) => <Orbital key={p.art + i} s={(1 / n) * mix} p={((a.lambda / n) * mix + (1 - mix) * 0.6)} r={r} farbe="#f5b94a" />)
        : <><Orbital s={1} p={0} r={[0, 1, 0]} farbe="#f5b94a" deck={0.45} />{([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[]).map((r) => <Orbital key={r.join()} s={0} p={1} r={r} farbe="#f5b94a" deck={0.6} />)}</>}
      {mix > 0.02 && p.rest && a.p.map((r, i) => <Orbital key={'p' + i} s={0} p={1} r={r} farbe="#bba6f2" deck={0.5} />)}
      <Schild pos={[0, -2.6, 0]}>{mix > 0.02 ? `${a.richt.length} ${a.name}-Hybridorbitale` : 'ein 2s- und drei 2p-Orbitale'}</Schild>
    </>
  );
}
const BLICKE: { name: string; pos: V3 }[] = [{ name: 'Schräg', pos: [3, 2.6, 5.4] }, { name: 'Von oben', pos: [0, 7, 0.01] }, { name: 'Von der Seite', pos: [0, 0, 6.8] }];
const sim: SimDefinition = {
  statisch: true,
  params: [
    { typ: 'auswahl', key: 'art', label: 'Hybridisierung', start: 'sp3', optionen: [{ wert: 'sp3', label: 'sp³: vier gleiche Orbitale' }, { wert: 'sp2', label: 'sp²: drei gleiche und ein p-Orbital' }, { wert: 'sp', label: 'sp: zwei gleiche und zwei p-Orbitale' }] },
    { typ: 'regler', key: 'mix', label: 'Mischen', min: 0, max: 100, schritt: 1, start: 100, einheit: '%', hinweis: 'Bei 0 siehst du die ungemischten Orbitale.' }, { typ: 'schalter', key: 'rest', label: 'Übrige p-Orbitale zeigen', start: true, wenn: (p) => p.art !== 'sp3' },
  ],
  werte: (p) => { const a = ART[p.art]; return [{ label: 'Hybridorbitale', wert: String(a.richt.length) }, { label: 'Übrige p-Orbitale', wert: String(a.p.length) }, { label: 'Winkel', wert: a.winkel }, { label: 'Bindungen', wert: a.bind }, { label: 'Beispiele', wert: a.beispiel }]; },
  modell: 'Gezeigt sind die Winkelfunktionen: Der Abstand vom Kern steht für die Stärke der Wellenfunktion in dieser Richtung, nicht für einen Rand des Orbitals. Gelb und Blau sind verschiedene Vorzeichen. Hybridisierung ist ein Rechenmodell, kein Vorgang in der Zeit. Die Zwischenstufen beim Mischen sind nur eine Veranschaulichung.',
  Ansicht: (props) => <Stage3D beschreibung="Hybridorbitale eines Kohlenstoffatoms" blicke={BLICKE}><Szene {...props} /></Stage3D>,
};
export default sim;

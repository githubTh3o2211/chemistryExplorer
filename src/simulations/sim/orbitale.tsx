import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFortschritt } from '../../app/store';
import { hydrogenEnergy, hydrogenLine, orbitalPunkte } from '../../chemistry/quantum';
import { fmt } from '../../utils/format';
import { Schild, Stage3D, useSchritt } from '../Stage3D';
import type { SimDefinition, SimProps } from '../types';

const zahlen = (p: any) => { const n = p.n, l = Math.min(p.l, n - 1), m = Math.max(-l, Math.min(l, p.m)); return { n, l, m }; };
const NAMEN = ['s', 'p', 'd', 'f'];
function Wolke({ p, laeuft }: SimProps) {
  const { qualitaet } = useFortschritt(), { n, l, m } = zahlen(p), g = useRef<THREE.Group>(null);
  const geo = useMemo(() => {
    const N = qualitaet === 'hoch' ? 26000 : 9000, { pos, f } = orbitalPunkte(n, l, m, 1, N), col = new Float32Array(N * 3), plus = new THREE.Color('#ffc65c'), minus = new THREE.Color('#5cc4ea'), k = 4.2 / (1.5 * n * n + 2.5);
    for (let i = 0; i < N; i++) { const c = f[i] > 0 ? plus : minus; col.set([c.r, c.g, c.b], 3 * i); for (let j = 0; j < 3; j++) pos[3 * i + j] *= k; }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3));
  }, [n, l, m, qualitaet]);
  useEffect(() => () => geo.dispose(), [geo]);
  useSchritt(laeuft, (dt) => { if (g.current) g.current.rotation.y += dt * 0.18; });
  const schnitt = useMemo(() => [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)], []);
  return (
    <group ref={g}>
      <points geometry={geo}><pointsMaterial vertexColors size={0.035} transparent opacity={0.75} depthWrite={false} clippingPlanes={p.schnitt ? schnitt : []} /></points>
      <mesh><sphereGeometry args={[0.05, 16, 12]} /><meshBasicMaterial color="#f2846c" /></mesh>
      <Schild pos={[0, -4.4, 0]}>{`Orbital ${n}${NAMEN[l]}${l > 0 ? `, m = ${m}` : ''}`}</Schild>
    </group>
  );
}
const sim: SimDefinition = {
  params: [
    { typ: 'regler', key: 'n', label: 'Schale n', min: 1, max: 4, schritt: 1, start: 2, hinweis: 'Hauptquantenzahl: legt Größe und Energie fest.' },
    { typ: 'regler', key: 'l', label: 'Form l', min: 0, max: 3, schritt: 1, start: 1, zeige: (v) => `${v} (${NAMEN[v]})`, hinweis: 'Nebenquantenzahl, höchstens n − 1. Größere Werte werden angepasst.', wenn: (p) => p.n > 1 },
    { typ: 'regler', key: 'm', label: 'Ausrichtung m', min: -3, max: 3, schritt: 1, start: 0, wenn: (p) => p.n > 1 && p.l > 0 },
    { typ: 'schalter', key: 'schnitt', label: 'Wolke aufschneiden', start: false },
  ],
  werte: (p) => {
    const { n, l } = zahlen(p);
    return [
      { label: 'Orbitale dieser Form', wert: String(2 * l + 1) }, { label: 'Platz für Elektronen', wert: String(2 * (2 * l + 1)) }, { label: 'Kugelförmige Knoten', wert: String(n - l - 1) }, { label: 'Ebene Knoten', wert: String(l) },
      { label: 'Energie', wert: `${fmt(hydrogenEnergy(n))} eV` }, { label: 'Mittlerer Abstand vom Kern', wert: `${fmt(((3 * n * n - l * (l + 1)) / 2) * 52.9177)} pm` },
      { label: 'Licht beim Sprung auf n = 1', wert: n > 1 ? `${fmt(hydrogenLine(1, n), 4)} nm` : '–' },
    ];
  },
  modell: 'Exakte Lösungen der Schrödingergleichung für das Wasserstoffatom. Jeder Punkt ist ein möglicher Messort des einen Elektrons. Es ist nicht verteilt wie Staub und kreist nicht auf Bahnen. Die Farben zeigen das Vorzeichen der Wellenfunktion, nicht die Ladung. In Atomen mit mehreren Elektronen sind die Formen ähnlich, die Energien aber anders. Die langsame Drehung dient nur der Ansicht.',
  Ansicht: (props) => <Stage3D beschreibung="Punktwolke der Aufenthaltswahrscheinlichkeit eines Elektrons im Wasserstoffatom" licht={false} blicke={BLICKE}><Wolke {...props} /></Stage3D>,
};
const BLICKE: { name: string; pos: [number, number, number] }[] = [{ name: 'Schräg', pos: [4, 3, 9] }, { name: 'Von der Seite', pos: [0, 0, 10.5] }, { name: 'Von oben', pos: [0, 10.5, 0.01] }];
export default sim;

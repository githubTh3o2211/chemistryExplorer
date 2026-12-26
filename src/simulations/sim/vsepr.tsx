import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { FORMEN, abstossen, abstossungsEnergie, besteAnordnung, winkel, type V3 } from '../../chemistry/bindung';
import { fmt } from '../../utils/format';
import { Schild, Stage3D } from '../Stage3D';
import { zeit, type SimDefinition, type SimProps } from '../types';

const zahlen = (p: any) => { const b = p.b, f = Math.min(p.f, 6 - b); return { b, f, form: b + f < 2 ? null : FORMEN[`${b}-${f}`] ?? null }; };
function Paare({ p, laeuft, neustart, melde }: SimProps) {
  const { b, f } = zahlen(p), gruppen = useRef<(THREE.Group | null)[]>([]), auf = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const s = useMemo(() => {
    const ziel = besteAnordnung(b, f), E = abstossungsEnergie(ziel, b);
    // Start: günstigste Lage, kräftig durcheinandergebracht
    const start = ziel.map((v) => { const q = v.map((x) => x + (Math.random() - 0.5) * 1.5), l = Math.hypot(...q); return q.map((x) => x / l) as V3; });
    return { p: start, E, w: 0.05, still: 0 };
  }, [b, f, neustart]);
  const [text, setText] = useState('');
  useFrame((_, roh) => {
    const dt = laeuft ? Math.min(roh, 0.05) * zeit.tempo : 0;
    if (dt) {
      for (let i = 0; i < 3; i++) abstossen(s.p, b, s.w * 0.35);
      if (s.w > 0.002) s.w *= 0.985; else if (s.still++ > 20 && abstossungsEnergie(s.p, b) > s.E * 1.002) { s.p.forEach((v) => { for (let k = 0; k < 3; k++) v[k] += (Math.random() - 0.5) * 0.9; const l = Math.hypot(...v); for (let k = 0; k < 3; k++) v[k] /= l; }); s.w = 0.05; s.still = 0; }
    }
    s.p.forEach((v, i) => gruppen.current[i]?.quaternion.setFromUnitVectors(auf, new THREE.Vector3(...v)));
    const w: number[] = []; for (let i = 0; i < b; i++) for (let j = i + 1; j < b; j++) w.push(winkel(s.p[i], s.p[j]));
    const verschieden = [...new Set(w.sort((x, y) => x - y).map((x) => fmt(x, 4)))];
    const t = verschieden.length > 3 ? `${verschieden[0]}° bis ${verschieden[verschieden.length - 1]}°` : verschieden.map((x) => x + '°').join(', ');
    melde([{ label: 'Winkel zwischen Bindungen', wert: t || '–' }]);
    const kurz = w.length ? `kleinster Winkel ${fmt(w[0], 3)}°` : ''; if (kurz !== text) setText(kurz);
  });
  useEffect(() => { gruppen.current.length = b + f; }, [b, f]);
  return (
    <group>
      <mesh><sphereGeometry args={[0.55, 32, 22]} /><meshStandardMaterial color="#bba6f2" roughness={0.4} /></mesh>
      {Array.from({ length: b + f }, (_, i) => (
        <group key={`${b}-${f}-${i}`} ref={(g) => { gruppen.current[i] = g; }}>
          {i < b ? <><mesh position={[0, 1.1, 0]}><cylinderGeometry args={[0.1, 0.1, 1.3, 14]} /><meshStandardMaterial color="#9fb6bc" /></mesh><mesh position={[0, 2, 0]}><sphereGeometry args={[0.38, 28, 20]} /><meshStandardMaterial color="#f2f4f2" roughness={0.4} /></mesh></>
            : p.wolken && <><mesh position={[0, 1.0, 0]} scale={[0.62, 0.85, 0.62]}><sphereGeometry args={[0.85, 28, 20]} /><meshStandardMaterial color="#7fd0e6" transparent opacity={0.32} depthWrite={false} /></mesh>{[-0.13, 0.13].map((x) => <mesh key={x} position={[x, 1.1, 0]}><sphereGeometry args={[0.07, 14, 10]} /><meshBasicMaterial color="#7fd0e6" /></mesh>)}</>}
        </group>
      ))}
      <Schild pos={[0, -2.9, 0]}>{text}</Schild>
    </group>
  );
}
const BLICKE: { name: string; pos: V3 }[] = [{ name: 'Schräg', pos: [3.2, 2.6, 6.4] }, { name: 'Von vorn', pos: [0, 0, 7.6] }];
const sim: SimDefinition = {
  params: [{ typ: 'regler', key: 'b', label: 'Bindende Paare', min: 1, max: 6, schritt: 1, start: 4 }, { typ: 'regler', key: 'f', label: 'Freie Paare', min: 0, max: 3, schritt: 1, start: 0, hinweis: 'Zusammen höchstens sechs Paare.' }, { typ: 'schalter', key: 'wolken', label: 'Freie Paare anzeigen', start: true }],
  werte: (p) => { const { b, f, form } = zahlen(p); return [{ label: 'Elektronenpaare', wert: `${b} bindend, ${f} frei` }, { label: 'Form des Moleküls', wert: form?.name ?? (b === 1 ? 'linear' : '–') }, { label: 'Lehrbuchwert', wert: form?.ideal ?? '–' }, { label: 'Beispiel', wert: form?.beispiel ?? (b === 1 ? 'HF, HCl' : '–') }]; },
  modell: 'Die Paare sind Punkte auf einer Kugel, die sich gegenseitig abstoßen. Ihre Anordnung ist nicht vorgegeben, sie stellt sich in jedem Lauf neu ein. Freie Paare stoßen hier 1,47-mal so stark ab. Der Wert ist so gewählt, dass die Winkel von NH₃ und H₂O stimmen. Moleküle wie H₂S (92°) beschreibt das Modell nur grob. Mehrfachbindungen zählen wie ein Paar.',
  hilfe: 'Verändere die Zahl der Paare und sieh zu, wie sie Platz suchen.',
  Ansicht: (props) => <Stage3D beschreibung="Zentralatom mit Elektronenpaaren, die sich abstoßen" blicke={BLICKE}><Paare {...props} /></Stage3D>,
};
export default sim;

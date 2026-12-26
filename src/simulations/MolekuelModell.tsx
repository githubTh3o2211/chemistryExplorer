import type { ThreeEvent } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { verteilteBindungen, type Geruest } from '../chemistry/molekuel';
import { atomFarbe, elementVon } from '../data/elemente';
import { Schild } from './Stage3D';

type V3 = [number, number, number];
/** Van-der-Waals-Radien in Å (Bondi 1964) für das Kalottenmodell */
const VDW: Record<string, number> = { H: 1.2, C: 1.7, N: 1.55, O: 1.52, F: 1.47, Cl: 1.75, S: 1.8, P: 1.8, B: 1.92, Br: 1.85, I: 1.98 };
export const kugelRadius = (el: string, stil: string) => (stil === 'kalotten' ? VDW[el] ?? 1.7 : stil === 'staebchen' ? 0.14 : 0.2 + (elementVon.get(el)?.radius ?? 80) / 100 * 0.3);

/** Ein Zylinder zwischen zwei Punkten */
export function Stab({ von, bis, r, farbe, deck = 1, leuchten = false, onClick }: { von: V3; bis: V3; r: number; farbe: string; deck?: number; leuchten?: boolean; onClick?: (e: ThreeEvent<MouseEvent>) => void }) {
  const { q, m, l } = useMemo(() => {
    const a = new THREE.Vector3(...von), b = new THREE.Vector3(...bis), d = b.clone().sub(a);
    return { l: d.length(), m: a.add(b).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()) };
  }, [von[0], von[1], von[2], bis[0], bis[1], bis[2]]);
  return <mesh position={m} quaternion={q} onClick={onClick}><cylinderGeometry args={[r, r, l, 14]} /><meshStandardMaterial color={farbe} roughness={0.5} transparent={deck < 1} opacity={deck} emissive={leuchten ? '#f5b94a' : '#000'} emissiveIntensity={leuchten ? 0.7 : 0} /></mesh>;
}

/** Zeichnet ein Molekül. Mehrfachbindungen liegen nebeneinander, verteilte Bindungen bekommen einen durchscheinenden zweiten Stab. */
export function MolekuelModell({ m, stil = 'kugelstab', symbole = false, hell, bindungHell, teil, onAtom, onBindung }: {
  m: Geruest; stil?: string; symbole?: boolean; /** hervorgehobene Atome */ hell?: Set<number>; bindungHell?: number | null; /** Teilladungen zum Einfärben */ teil?: number[] | null;
  onAtom?: (i: number) => void; onBindung?: (i: number) => void;
}) {
  const verteilt = useMemo(() => verteilteBindungen(m), [m]);
  const staebe = useMemo(() => {
    const v = (i: number) => new THREE.Vector3(...(m.raum[i] as V3));
    return m.bindungen.map(([a, b, o], i) => {
      const A = v(a), B = v(b), d = B.clone().sub(A).normalize(), quer = new THREE.Vector3();
      // Versatz in der Ebene der Nachbaratome, damit Doppelbindungen wie im Lehrbuch aussehen
      for (const [x, y] of [[a, b], [b, a]]) for (const c of m.bindungen) { const k = c[0] === x ? c[1] : c[1] === x ? c[0] : -1; if (k >= 0 && k !== y && quer.lengthSq() < 0.05) { const w = v(k).sub(v(x)); quer.copy(w.addScaledVector(d, -w.dot(d))); } }
      if (quer.lengthSq() < 0.05) quer.crossVectors(d, Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0));
      quer.normalize();
      const lagen = verteilt.has(i) ? [0, 0.19] : o === 1 ? [0] : o === 2 ? [-0.1, 0.1] : [-0.17, 0, 0.17];
      return lagen.map((s, k) => ({ i, geist: verteilt.has(i) && k === 1, A: A.clone().addScaledVector(quer, s), B: B.clone().addScaledVector(quer, s), M: A.clone().lerp(B, 0.5).addScaledVector(quer, s), r: verteilt.has(i) ? (k ? 0.045 : 0.085) : o === 1 ? 0.1 : o === 2 ? 0.07 : 0.055, a, b }));
    }).flat();
  }, [m, verteilt]);
  const farbe = (i: number) => {
    if (!teil) return atomFarbe(m.el[i]);
    const q = Math.max(-1, Math.min(1, teil[i] / 0.3));
    return '#' + new THREE.Color('#e9eeea').lerp(new THREE.Color(q > 0 ? '#5aa6f5' : '#ee5a4a'), Math.abs(q)).getHexString();
  };
  const arr = (p: THREE.Vector3) => p.toArray() as V3;
  return (
    <group>
      {m.el.map((e, i) => (
        <mesh key={i} position={m.raum[i] as V3} onClick={onAtom && ((ev) => { ev.stopPropagation(); onAtom(i); })} onPointerOver={onAtom && (() => { document.body.style.cursor = 'pointer'; })} onPointerOut={onAtom && (() => { document.body.style.cursor = ''; })}>
          <sphereGeometry args={[kugelRadius(e, stil), 32, 22]} />
          <meshStandardMaterial color={farbe(i)} roughness={0.38} emissive={hell?.has(i) ? '#f5b94a' : '#000'} emissiveIntensity={hell?.has(i) ? 0.45 : 0} />
        </mesh>
      ))}
      {stil !== 'kalotten' && staebe.map((s, k) => {
        const klick = onBindung && ((ev: ThreeEvent<MouseEvent>) => { ev.stopPropagation(); onBindung(s.i); }), an = bindungHell === s.i;
        return s.geist ? <Stab key={k} von={arr(s.A)} bis={arr(s.B)} r={s.r} farbe="#f5b94a" deck={0.55} leuchten={an} onClick={klick} />
          : <group key={k}><Stab von={arr(s.A)} bis={arr(s.M)} r={s.r} farbe={farbe(s.a)} leuchten={an} onClick={klick} /><Stab von={arr(s.M)} bis={arr(s.B)} r={s.r} farbe={farbe(s.b)} leuchten={an} onClick={klick} /></group>;
      })}
      {symbole && m.el.map((e, i) => <Schild key={'s' + i} pos={m.raum[i] as V3}>{e + (m.ladung?.[i] ? (m.ladung[i] > 0 ? '⁺' : '⁻') : '')}</Schild>)}
    </group>
  );
}

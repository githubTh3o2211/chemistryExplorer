import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFortschritt } from '../app/store';
import { Grenze } from '../simulations/Stage3D';

/* Eine Schicht aus dem Kristallgitter von Eis: Jedes Wassermolekül hat drei Nachbarn in der Schicht, die Ringe sind sechseckig.
   Der Zeiger ist eine Wärmequelle. Wo es warm wird, zittern die Moleküle, die Wasserstoffbrücken reißen, und das Gitter schmilzt. */
const A = 1.55; // Abstand der Sauerstoffatome in der Szene
function gitter(reihen: number, spalten: number) {
  const o: [number, number, number][] = [], b = A * Math.sqrt(3);
  for (let i = -reihen; i <= reihen; i++) for (let j = -spalten; j <= spalten; j++) {
    const x = b * (j + (((i % 2) + 2) % 2) / 2), z = i * 1.5 * A;
    if (Math.hypot(x, z * 0.8) > 21) continue;
    o.push([x, 0.22, z], [x, -0.22, z + A]);
  }
  const nachbarn: [number, number][] = [];
  for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) if (Math.hypot(o[i][0] - o[j][0], o[i][2] - o[j][2]) < A * 1.1) nachbarn.push([i, j]);
  return { o, nachbarn };
}
const KALT = new THREE.Color('#4d8a99'), HEISS = new THREE.Color('#f5b94a');

function Szene({ fein }: { fein: boolean }) {
  const { o, nachbarn } = useMemo(() => gitter(fein ? 9 : 7, fein ? 9 : 7), [fein]);
  const n = o.length, oRef = useRef<THREE.InstancedMesh>(null), hRef = useRef<THREE.InstancedMesh>(null);
  const ruhig = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const s = useMemo(() => {
    // Jede Brücke wird von genau einem Wasserstoffatom gebildet, jedes Molekül hat höchstens zwei.
    const h: { von: number; zu: number | null }[] = [], zahl = new Array(n).fill(0);
    nachbarn.forEach(([a, b], i) => { const [v, z] = (i % 2 ? zahl[a] < 2 : zahl[b] >= 2) ? [a, b] : [b, a]; if (zahl[v] < 2) { zahl[v]++; h.push({ von: v, zu: z }); } });
    for (let i = 0; i < n; i++) while (zahl[i] < 2) { zahl[i]++; h.push({ von: i, zu: null }); }
    return { h, p: o.map((q) => new THREE.Vector3(...q)), T: new Float32Array(n), ph: Array.from({ length: n * 3 }, () => Math.random() * 6.28), ziel: new THREE.Vector2(4, 1), warm: new THREE.Vector2(4, 1), t: 0 };
  }, [n, nachbarn, o]);
  const linien = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nachbarn.length * 6), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nachbarn.length * 8), 4).setUsage(THREE.DynamicDrawUsage));
    return g;
  }, [nachbarn]);
  useEffect(() => () => linien.dispose(), [linien]);
  const maus = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const f = (e: PointerEvent) => { maus.current = { x: e.clientX, y: e.clientY }; };
    addEventListener('pointermove', f, { passive: true });
    return () => removeEventListener('pointermove', f);
  }, []);
  const hilf = useMemo(() => ({ r: new THREE.Raycaster(), e: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), p: new THREE.Vector3(), m: new THREE.Vector2(), M: new THREE.Matrix4(), c: new THREE.Color(), d: new THREE.Vector3() }), []);
  useFrame(({ camera, gl }, roh) => {
    const dt = Math.min(roh, 0.05), O = oRef.current, H = hRef.current;
    if (!O || !H) return;
    s.t += dt;
    if (maus.current) {
      const b = gl.domElement.getBoundingClientRect();
      hilf.m.set(((maus.current.x - b.left) / b.width) * 2 - 1, -((maus.current.y - b.top) / b.height) * 2 + 1);
      hilf.r.setFromCamera(hilf.m, camera);
      if (hilf.r.ray.intersectPlane(hilf.e, hilf.p) && hilf.p.length() < 20) s.ziel.set(hilf.p.x, hilf.p.z);
    } else if (!ruhig) s.ziel.set(3 + 4 * Math.cos(s.t * 0.25), 2.5 * Math.sin(s.t * 0.33));
    s.warm.lerp(s.ziel, 1 - Math.exp(-dt * 5));
    for (let i = 0; i < n; i++) {
      const d2 = (o[i][0] - s.warm.x) ** 2 + (o[i][2] - s.warm.y) ** 2, soll = Math.exp(-d2 / 9);
      s.T[i] += (soll - s.T[i]) * (1 - Math.exp(-dt * (soll > s.T[i] ? 5 : 1.1)));
      const T = s.T[i], a = ruhig ? 0 : 0.03 + T * T * 0.75, w = s.t * (2 + 5 * T);
      s.p[i].set(o[i][0] + a * Math.sin(w + s.ph[i * 3]), o[i][1] + a * 0.9 * Math.sin(w * 1.13 + s.ph[i * 3 + 1]) + T * 0.35, o[i][2] + a * Math.sin(w * 0.91 + s.ph[i * 3 + 2]));
      O.setMatrixAt(i, hilf.M.makeTranslation(s.p[i])); O.setColorAt(i, hilf.c.copy(KALT).lerp(HEISS, Math.min(1, T * 1.25)));
    }
    s.h.forEach(({ von, zu }, k) => {
      const T = s.T[von];
      if (zu === null) hilf.d.set(0.1, k % 2 ? 1 : -1, 0.1).normalize(); else hilf.d.subVectors(s.p[zu], s.p[von]).normalize();
      if (T > 0.25) hilf.d.applyAxisAngle(THREE.Object3D.DEFAULT_UP, (T - 0.25) * 2.2 * Math.sin(s.t * 3 + s.ph[von * 3]));
      H.setMatrixAt(k, hilf.M.makeTranslation(hilf.d.multiplyScalar(0.44).add(s.p[von])));
    });
    const pos = linien.attributes.position as THREE.BufferAttribute, col = linien.attributes.color as THREE.BufferAttribute;
    nachbarn.forEach(([a, b], k) => {
      pos.setXYZ(k * 2, s.p[a].x, s.p[a].y, s.p[a].z); pos.setXYZ(k * 2 + 1, s.p[b].x, s.p[b].y, s.p[b].z);
      const T = Math.max(s.T[a], s.T[b]), fest = Math.max(0, 1 - T * 2.4), r = Math.hypot((o[a][0] + o[b][0]) / 2, (o[a][2] + o[b][2]) / 2), al = 0.6 * fest * (1 - THREE.MathUtils.smoothstep(r, 11, 21));
      hilf.c.copy(KALT).lerp(HEISS, Math.min(1, T * 2));
      for (const q of [0, 1]) col.setXYZW(k * 2 + q, hilf.c.r, hilf.c.g, hilf.c.b, al);
    });
    pos.needsUpdate = col.needsUpdate = O.instanceMatrix.needsUpdate = H.instanceMatrix.needsUpdate = true;
    if (O.instanceColor) O.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <fog attach="fog" args={['#07161c', 13, 27]} />
      <instancedMesh ref={oRef} args={[undefined, undefined, n]} frustumCulled={false}><sphereGeometry args={[0.36, fein ? 24 : 14, fein ? 16 : 10]} /><meshStandardMaterial roughness={0.45} /></instancedMesh>
      <instancedMesh ref={hRef} args={[undefined, undefined, s.h.length]} frustumCulled={false}><sphereGeometry args={[0.2, 14, 10]} /><meshStandardMaterial color="#dfeaea" roughness={0.5} /></instancedMesh>
      <lineSegments geometry={linien} frustumCulled={false}><lineBasicMaterial vertexColors transparent depthWrite={false} /></lineSegments>
      <ambientLight intensity={0.9} /><directionalLight position={[5, 9, 4]} intensity={2.4} /><directionalLight position={[-8, 4, -6]} intensity={0.7} color="#7fd0e6" />
    </>
  );
}

/** Lebendes Eingangsbild: Der Zeiger schmilzt eine Schicht Eis. */
export default function Eis() {
  const { qualitaet } = useFortschritt();
  const [sichtbar, setSichtbar] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setSichtbar(e.isIntersecting));
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} style={{ position: 'absolute', inset: 0 }}>
      <Grenze meldung=" ">
        <Canvas dpr={qualitaet === 'hoch' ? [1, 1.75] : 1} frameloop={sichtbar ? 'always' : 'never'} camera={{ position: [0, 7.4, 12.5], fov: 46 }} onCreated={({ camera }) => camera.lookAt(-1.5, 0.4, 0)}>
          <Szene fein={qualitaet === 'hoch'} />
        </Canvas>
      </Grenze>
    </div>
  );
}

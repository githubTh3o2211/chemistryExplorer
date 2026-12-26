import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFortschritt } from '../../app/store';
import { effektiveLadung, ionisiere, istEdelgas, schalen, type Besetzung } from '../../chemistry/atom';
import { orbitalPunkte } from '../../chemistry/quantum';
import { elemente, elementVon, hoch } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { Schild, Stage3D, useSchritt } from '../Stage3D';
import type { SimDefinition, SimProps } from '../types';

const FARBE: Record<string, string> = { s: '#f5b94a', p: '#7fd0e6', d: '#93d08c', f: '#bba6f2' };
const daten = (p: any) => {
  const e = elementVon.get(p.element) ?? elemente[0], n = Math.max(0, e.isotope[0][0] - e.z + p.dn), q = Math.min(p.ladung, e.z), b = ionisiere(e, q);
  return { e, n, q, b, A: e.z + n, el: e.z - q };
};

/** Kernbausteine dicht gepackt; Reihenfolge der Sorten fest gemischt, damit das Bild nicht springt */
function Kern({ z, n }: { z: number; n: number }) {
  const p = useRef<THREE.InstancedMesh>(null), t = useRef<THREE.InstancedMesh>(null), N = z + n, R = 0.17 * Math.cbrt(N) * 0.92, r = N > 60 ? 0.15 : 0.17;
  useEffect(() => {
    const M = new THREE.Matrix4(); let ip = 0, it = 0;
    for (let i = 0; i < N; i++) {
      const k = N === 1 ? 0 : R * Math.cbrt((i + 0.5) / N) * (N < 5 ? 1.05 : 1), a = 2 * Math.PI * ((i * 0.7548777) % 1), y = N === 1 ? 0 : 1 - 2 * ((0.5 + i * 0.5698403) % 1), s = Math.sqrt(1 - y * y);
      M.makeTranslation(k * s * Math.cos(a), k * y, k * s * Math.sin(a));
      // gleichmäßig gemischt: Protonen dort, wo der gerundete Anteil weiterspringt
      if (Math.floor(((i + 1) * z) / N) > Math.floor((i * z) / N)) p.current?.setMatrixAt(ip++, M); else t.current?.setMatrixAt(it++, M);
    }
    for (const m of [p.current, t.current]) if (m) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }
  }, [z, n, N, R]);
  return (
    <group key={`${z}-${n}`}>
      <instancedMesh ref={p} args={[undefined, undefined, z]}><sphereGeometry args={[r, 18, 12]} /><meshStandardMaterial color="#f2846c" roughness={0.45} /></instancedMesh>
      {n > 0 && <instancedMesh ref={t} args={[undefined, undefined, n]}><sphereGeometry args={[r, 18, 12]} /><meshStandardMaterial color="#a9b8bd" roughness={0.45} /></instancedMesh>}
    </group>
  );
}
function Schalen({ s, laeuft }: { s: number[]; laeuft: boolean }) {
  const g = useRef<(THREE.Group | null)[]>([]);
  useSchritt(laeuft, (dt) => g.current.forEach((x, i) => { if (x) x.rotation.y += (dt * 0.9) / (i + 1); }));
  const dr = s.length > 5 ? 0.72 : 0.95;
  return (
    <>
      {s.map((n, i) => {
        const r = 1.7 + i * dr, aussen = i === s.length - 1;
        return (
          <group key={i} ref={(x) => { g.current[i] = x; }}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.012, 8, 120]} /><meshBasicMaterial color={aussen ? '#f5b94a' : '#4a7c8a'} /></mesh>
            {Array.from({ length: n }, (_, k) => { const a = (k / n) * 2 * Math.PI; return <mesh key={k} position={[r * Math.cos(a), 0, r * Math.sin(a)]}><sphereGeometry args={[0.105, 16, 12]} /><meshStandardMaterial color="#7fd0e6" emissive="#7fd0e6" emissiveIntensity={0.35} /></mesh>; })}
          </group>
        );
      })}
      {s.map((n, i) => <Schild key={'l' + i} pos={[Math.cos(i * 0.8 - 0.4) * (1.7 + i * dr), 0, Math.sin(i * 0.8 - 0.4) * (1.7 + i * dr)]}>{'KLMNOPQ'[i]}: {n}</Schild>)}
    </>
  );
}
function Wolke({ z, b, nur, laeuft }: { z: number; b: Besetzung; nur: string; laeuft: boolean }) {
  const { qualitaet } = useFortschritt(), g = useRef<THREE.Group>(null);
  const { geo, namen } = useMemo(() => {
    const a = Math.max(...Object.keys(b).map((k) => Number(k[0]))), liste = Object.entries(b).filter(([k]) => (nur === 'aussen' ? Number(k[0]) === a : nur === 'alle' || k[1] === nur));
    const orb: { n: number; l: number; m: number; w: number; Z: number }[] = [];
    for (const [k, n] of liste) { const l = 'spdf'.indexOf(k[1]), M = 2 * l + 1, Z = Math.max(0.8, effektiveLadung(z, b, k)); for (let i = 0; i < M; i++) { const w = (i < n ? 1 : 0) + (i < n - M ? 1 : 0); if (w) orb.push({ n: Number(k[0]), l, m: i - l, w, Z }); } }
    const N = qualitaet === 'hoch' ? 26000 : 9000, summe = orb.reduce((s, o) => s + o.w, 0) || 1, pos: number[] = [], col: number[] = [];
    for (const o of orb) { const { pos: q } = orbitalPunkte(o.n, o.l, o.m, o.Z, Math.max(60, Math.round((N * o.w) / summe))), c = new THREE.Color(FARBE['spdf'[o.l]]); for (let i = 0; i < q.length; i += 3) { pos.push(q[i], q[i + 1], q[i + 2]); col.push(c.r, c.g, c.b); } }
    // Maßstab: 90 Prozent aller Punkte liegen innerhalb von vier Einheiten
    const r: number[] = []; for (let i = 0; i < pos.length; i += 3) r.push(Math.hypot(pos[i], pos[i + 1], pos[i + 2]));
    r.sort((x, y) => x - y); const k = 3.6 / (r[Math.floor(r.length * 0.9)] || 1);
    return { geo: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos.map((x) => x * k), 3)).setAttribute('color', new THREE.Float32BufferAttribute(col, 3)), namen: liste.map(([q, n]) => q + hoch(n)).join(' ') };
  }, [z, b, nur, qualitaet]);
  useEffect(() => () => geo.dispose(), [geo]);
  useSchritt(laeuft, (dt) => { if (g.current) g.current.rotation.y += dt * 0.15; });
  return <><group ref={g}><points geometry={geo}><pointsMaterial vertexColors size={0.04} transparent opacity={0.7} depthWrite={false} /></points></group><mesh><sphereGeometry args={[0.06, 16, 12]} /><meshBasicMaterial color="#f2846c" /></mesh><Schild pos={[0, -4.3, 0]}>{namen || 'keine Elektronen'}</Schild></>;
}
function Ansicht({ p, laeuft }: SimProps) {
  const { e, n, b, q } = useMemo(() => daten(p), [p.element, p.dn, p.ladung]), s = schalen(b), R = 2.4 + s.length * 0.95;
  const blicke = useMemo(() => (p.modell === 'schale' ? [{ name: 'Schräg', pos: [0, R * 1.35, R * 2.05] as [number, number, number] }, { name: 'Von oben', pos: [0, R * 2.5, 0.01] as [number, number, number] }, { name: 'Zum Kern', pos: [0.6, 1.1, 2.6] as [number, number, number] }] : [{ name: 'Schräg', pos: [4, 3, 9] as [number, number, number] }, { name: 'Von der Seite', pos: [0, 0, 10.5] as [number, number, number] }]), [p.modell, R]);
  return (
    <Stage3D key={p.modell} blicke={blicke} beschreibung={`Atommodell von ${e.name} mit ${e.z} Protonen und ${e.z - q} Elektronen`}>
      {p.modell === 'schale' ? <><Kern z={e.z} n={n} /><Schalen s={s} laeuft={laeuft} /></> : <Wolke z={e.z} b={b} nur={p.nur} laeuft={laeuft} />}
    </Stage3D>
  );
}
const sim: SimDefinition = {
  params: [
    { typ: 'auswahl', key: 'element', label: 'Element', start: 'C', optionen: elemente.map((e) => ({ wert: e.symbol, label: `${e.z} ${e.name} (${e.symbol})` })) },
    { typ: 'auswahl', key: 'modell', label: 'Darstellung', start: 'schale', optionen: [{ wert: 'schale', label: 'Schalenmodell (vereinfacht)' }, { wert: 'orbital', label: 'Orbitalmodell (Aufenthaltsorte)' }] },
    { typ: 'auswahl', key: 'nur', label: 'Welche Orbitale?', start: 'aussen', wenn: (p) => p.modell === 'orbital', optionen: [{ wert: 'aussen', label: 'Nur die äußerste Schale' }, { wert: 'alle', label: 'Alle besetzten' }, { wert: 's', label: 's-Orbitale' }, { wert: 'p', label: 'p-Orbitale' }, { wert: 'd', label: 'd-Orbitale' }, { wert: 'f', label: 'f-Orbitale' }] },
    { typ: 'regler', key: 'dn', label: 'Neutronen ändern', min: -4, max: 6, schritt: 1, start: 0, zeige: (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : 'keine Änderung'), hinweis: 'Andere Neutronenzahl, anderes Isotop.', wenn: (p) => p.modell === 'schale' },
    { typ: 'regler', key: 'ladung', label: 'Ladung', min: -3, max: 4, schritt: 1, start: 0, zeige: (v) => (v > 0 ? `${v}+` : v < 0 ? `${-v}−` : 'neutral'), hinweis: 'Plus heißt: Elektronen abgegeben.' },
  ],
  werte: (p) => {
    const { e, n, q, b, A, el } = daten(p), iso = e.isotope.find(([a, h]) => a === A && h !== null);
    return [
      { label: 'Protonen', wert: String(e.z) }, { label: 'Neutronen', wert: String(n) }, { label: 'Elektronen', wert: String(el) }, { label: 'Massenzahl', wert: String(A) },
      { label: 'Teilchen', wert: `${hoch(A)}${e.symbol}${q ? hoch((Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '-')) : ''}` },
      { label: 'Anteil in der Natur', wert: iso ? `${fmt(iso[1]! * 100)} %` : 'kommt kaum oder gar nicht vor' },
      { label: 'Edelgaskonfiguration', wert: el > 0 && istEdelgas(b) ? 'ja' : 'nein' },
    ];
  },
  modell: 'Beide Bilder sind Modelle. Im Schalenmodell sind Kreisbahnen ein Merkbild: Elektronen kreisen nicht auf festen Bahnen. Der Kern ist stark vergrößert, in Wirklichkeit wäre er zehntausend- bis hunderttausendmal kleiner als das Atom. Im Orbitalmodell ist jeder Punkt ein möglicher Messort. Berechnet wird mit wasserstoffähnlichen Orbitalen und abgeschirmter Kernladung nach Slater, das ist eine Näherung.',
  hilfe: 'Orange: Protonen. Grau: Neutronen. Blau: Elektronen. Gelber Ring: äußerste Schale.',
  Ansicht,
};
export default sim;

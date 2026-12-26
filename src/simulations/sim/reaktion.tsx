import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { schoen } from '../../chemistry/formel';
import { atomFarbe } from '../../data/elemente';
import { FORMEN_R, reaktionById, reaktionen, type Reaktion } from '../../data/reaktionen';
import { fmt } from '../../utils/format';
import { kugelRadius } from '../MolekuelModell';
import { Schild, Stage3D } from '../Stage3D';
import { zeit, type SimDefinition, type SimProps } from '../types';

type V3 = [number, number, number];
/** Lagen aller Atome und alle Bindungen eines Schritts */
export function stelle(r: Reaktion, s: number) {
  const p: V3[] = [], b = new Map<string, number>();
  for (const t of r.schritte[s].teile) {
    const F = FORMEN_R[t.form], c = Math.cos(t.dreh ?? 0), q = Math.sin(t.dreh ?? 0);
    t.atome.forEach((a, i) => { const [x, y, z] = F.p[i]; p[a] = [t.pos[0] + (x * c - y * q), t.pos[1] + (x * q + y * c), t.pos[2] + z]; });
    for (const [i, j, o] of F.b) { const [u, v] = [t.atome[i], t.atome[j]].sort((m, n) => m - n); b.set(`${u}-${v}`, o); }
  }
  return { p, b };
}
const weich = (x: number) => x * x * (3 - 2 * x);

function Szene({ r, p, setze, laeuft, neustart }: { r: Reaktion } & SimProps) {
  const S = useMemo(() => r.schritte.map((_, i) => stelle(r, i)), [r]), alle = useMemo(() => [...new Set(S.flatMap((s) => [...s.b.keys()]))].map((k) => ({ k, a: Number(k.split('-')[0]), b: Number(k.split('-')[1]) })), [S]);
  const t = useRef(0), warte = useRef(0), atome = useRef<(THREE.Mesh | null)[]>([]), staebe = useRef<(THREE.Group | null)[]>([]), auf = useMemo(() => new THREE.Vector3(0, 1, 0), []), v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), d: new THREE.Vector3() }), []);
  const dauert = useRef(0);
  useEffect(() => { t.current = p.schritt; warte.current = 0; }, [r, neustart]);
  useFrame((_, roh) => {
    const dt = Math.min(roh, 0.05) * zeit.tempo; dauert.current += dt;
    const ziel = p.schritt, diff = ziel - t.current, max = dt * 0.62;
    if (Math.abs(diff) > 1e-4) { t.current = Math.abs(diff) > 1.5 ? ziel - Math.sign(diff) : t.current + Math.sign(diff) * Math.min(Math.abs(diff), max); warte.current = 0; }
    else if (laeuft) { warte.current += dt; if (warte.current > 3 && ziel < r.schritte.length - 1) { warte.current = 0; setze({ schritt: ziel + 1 }); } }
    const i = Math.min(Math.floor(t.current), S.length - 1), j = Math.min(i + 1, S.length - 1), f = weich(t.current - i), zittern = r.schritte[Math.round(t.current)].extra === 'schnell' ? 0.09 : 0.025;
    r.atome.forEach((_e, k) => { const A = S[i].p[k], B = S[j].p[k], m = atome.current[k]; if (m) m.position.set(A[0] + (B[0] - A[0]) * f + zittern * Math.sin(dauert.current * 9 + k * 2.1), A[1] + (B[1] - A[1]) * f + zittern * Math.cos(dauert.current * 8 + k * 1.3), A[2] + (B[2] - A[2]) * f); });
    alle.forEach((x, k) => {
      const g = staebe.current[k]; if (!g) return;
      // Alte Bindungen lösen sich in der ersten Hälfte, neue entstehen in der zweiten
      const oi = S[i].b.get(x.k) ?? 0, oj = S[j].b.get(x.k) ?? 0, s = oi && oj ? 1 : oi ? Math.max(0, 1 - f * 2.4) : oj ? Math.max(0, (f - 0.6) * 2.5) : 0, o = (f < 0.5 ? oi || oj : oj || oi);
      g.visible = s > 0.01; if (!g.visible) return;
      v.a.copy(atome.current[x.a]!.position); v.b.copy(atome.current[x.b]!.position); v.d.subVectors(v.b, v.a);
      g.position.copy(v.a).addScaledVector(v.d, 0.5); g.scale.set(s, v.d.length(), s); g.quaternion.setFromUnitVectors(auf, v.d.normalize());
      g.children.forEach((c, n) => { c.visible = n < o; c.position.x = o === 1 ? 0 : (n - (o - 1) / 2) * 0.24; });
    });
  });
  const schritt = r.schritte[Math.min(p.schritt, r.schritte.length - 1)], spur = new Set(r.spur?.atome ?? []);
  return (
    <>
      {r.atome.map((e, i) => <mesh key={i} ref={(m) => { atome.current[i] = m; }}><sphereGeometry args={[kugelRadius(e, 'kugelstab') * 1.15, 26, 18]} /><meshStandardMaterial color={spur.has(i) ? r.spur!.farbe : atomFarbe(e)} roughness={0.4} /></mesh>)}
      {alle.map((x, k) => <group key={x.k} ref={(g) => { staebe.current[k] = g; }}>{[0, 1, 2].map((n) => <mesh key={n}><cylinderGeometry args={[0.085, 0.085, 1, 12]} /><meshStandardMaterial color="#a9bcc2" roughness={0.5} /></mesh>)}</group>)}
      {schritt.teile.length < 14 && schritt.teile.map((t, i) => <Schild key={`${p.schritt}-${i}`} pos={[t.pos[0], t.pos[1] - hoehe(t.form), t.pos[2]]}>{t.name ?? FORMEN_R[t.form].q ?? schoen(t.form === 'Glucose' ? 'C6H12O6' : t.form === 'FeOOH' ? 'FeO(OH)' : t.form)}</Schild>)}
      {r.buehne === 'elektroden' && <Elektroden extra={schritt.extra} />}
      {schritt.extra === 'licht' && <pointLight position={[2, 6, 5]} intensity={90} color="#ffd27a" />}
      {schritt.extra === 'warm' && <pointLight position={[0, 0, 4]} intensity={50} color="#ff9a4a" />}
    </>
  );
}
const hoehe = (f: string) => 0.55 + Math.max(...FORMEN_R[f].p.map((q) => -q[1]), 0) + 0.35;
function Elektroden({ extra }: { extra?: string }) {
  const e = useRef<THREE.Group>(null), t = useRef(0), an = extra === 'anode' || extra === 'draht' || extra === 'kathode';
  // Elektronen laufen außen vom Pluspol zum Minuspol
  useFrame((_, dt) => { t.current += dt * 0.35 * zeit.tempo; e.current?.children.forEach((c, i) => { const s = (t.current + i / 7) % 1, L = 3.4 + 8.4, d = s * L; c.position.set(d < 1.7 ? -4.2 : d < L - 1.7 ? -4.2 + d - 1.7 : 4.2, d < 1.7 ? 2.8 + d * 0.65 : d < L - 1.7 ? 3.9 : 3.9 - (d - (L - 1.7)) * 0.65, 0); }); });
  return (
    <>
      {[-4.2, 4.2].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.35, 5.6, 1.6]} /><meshStandardMaterial color="#8d979b" metalness={0.5} roughness={0.4} /></mesh>)}
      <group ref={e} visible={an}>{Array.from({ length: 7 }, (_, i) => <mesh key={i}><sphereGeometry args={[0.11, 14, 10]} /><meshBasicMaterial color="#7fd0e6" /></mesh>)}</group>
      <Schild pos={[-4.2, -3.2, 0]}>Pluspol (Anode)</Schild><Schild pos={[4.2, -3.2, 0]}>Minuspol (Kathode)</Schild>
    </>
  );
}
/** Energieprofil über die Schritte, Höhen schematisch */
export function Profil({ r, schritt }: { r: Reaktion; schritt: number }) {
  const W = 230, H = 112, x = (i: number) => 14 + (i / (r.schritte.length - 1)) * (W - 28), y = (E: number) => H - 24 - E * (H - 42), pt = r.schritte.map((s, i) => [x(i), y(s.E)]);
  const d = pt.reduce((s, [a, b], i) => { if (!i) return `M${a},${b}`; const [c, e] = pt[i - 1], m = (a + c) / 2; return `${s} C${m},${e} ${m},${b} ${a},${b}`; }, '');
  return (
    <svg className="einblendung" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Energieverlauf der Reaktion, schematisch">
      <path d={d} fill="none" stroke="#7fd0e6" strokeWidth={2.5} /><circle cx={pt[schritt][0]} cy={pt[schritt][1]} r={6} fill="#f5b94a" />
      <text x={W / 2} y={H - 6} textAnchor="middle">{`ΔH = ${fmt(r.dH, 4)} kJ, ${r.dH < 0 ? 'exotherm' : 'endotherm'}`}</text>
    </svg>
  );
}
function Ansicht(props: SimProps) {
  const r = reaktionById.get(props.p.reaktion) ?? reaktionen[0], k = r.weite ?? 1, s = Math.min(props.p.schritt, r.schritte.length - 1);
  const blicke = useMemo(() => [{ name: 'Von vorn', pos: [0, 0.6 * k, 12.4 * k ** 0.75] as V3 }], [k]);
  return (
    <>
      <Stage3D key={r.id} blicke={blicke} beschreibung={`Animation: ${r.titel}`}><Szene r={r} {...props} p={{ ...props.p, schritt: s }} /></Stage3D>
      <Profil r={r} schritt={s} />
    </>
  );
}
/** Zählt die Atome in den Teilchen eines Schritts, nicht aus der Atomliste. So ist die Anzeige eine echte Kontrolle. */
export function zaehleAtome(r: Reaktion, schritt: number) { const z: Record<string, number> = {}; for (const t of r.schritte[schritt].teile) for (const a of t.atome) z[r.atome[a]] = (z[r.atome[a]] ?? 0) + 1; return z; }
const sim: SimDefinition = {
  params: [{ typ: 'auswahl', key: 'reaktion', label: 'Reaktion', start: 'wasser', optionen: reaktionen.map((r) => ({ wert: r.id, label: r.titel })) }, { typ: 'regler', key: 'schritt', label: 'Schritt', min: 0, max: 4, schritt: 1, start: 0 }],
  schritte: (p) => (reaktionById.get(p.reaktion) ?? reaktionen[0]).schritte,
  werte: (p) => {
    const r = reaktionById.get(p.reaktion) ?? reaktionen[0], s = Math.min(p.schritt, r.schritte.length - 1), a = zaehleAtome(r, 0), b = zaehleAtome(r, s);
    return [...Object.keys(a).map((e) => ({ label: `${e}-Atome`, wert: `${b[e] ?? 0} (Beginn: ${a[e]})` })), { label: 'Teilchen', wert: String(r.schritte[s].teile.length) }, { label: 'Bindungen', wert: String(stelle(r, s).b.size) }, { label: 'Reaktionsenthalpie', wert: `${fmt(r.dH, 4)} kJ` }];
  },
  modell: 'Die Animation zeigt die Bilanz: welche Atome am Ende wo sind. Der wahre Ablauf besteht aus vielen Einzelstößen und Zwischenstufen. Die Höhen im Energieprofil sind schematisch, ΔH ist ein Literaturwert bei 25 °C für die angegebene Gleichung. Jedes Atom behält seine Nummer über alle Schritte, keines entsteht oder verschwindet.',
  hilfe: 'Mit Pause und den Schritt-Tasten gehst du einzeln vor und zurück.',
  Ansicht,
};
export default sim;

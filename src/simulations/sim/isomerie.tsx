import { useMemo } from 'react';
import { schoen } from '../../chemistry/formel';
import { schwerpunkt } from '../../chemistry/molekuel';
import { molekuelById } from '../../data/molekuele';
import { MolekuelModell } from '../MolekuelModell';
import { Schild, Stage3D } from '../Stage3D';
import type { SimDefinition, SimProps } from '../types';

const PAARE: Record<string, { name: string; art: string; a: string; b: string; siede: [string, string]; unterschied: string }> = {
  geruest: { name: 'Butan und Isobutan', art: 'Konstitutionsisomere: anderes Gerüst', a: 'butan', b: 'isobutan', siede: ['−0,5 °C', '−11,7 °C'], unterschied: 'Verkettung der C-Atome' },
  funktion: { name: 'Ethanol und Dimethylether', art: 'Konstitutionsisomere: andere Gruppe', a: 'ethanol', b: 'dimethylether', siede: ['78,2 °C', '−24,8 °C'], unterschied: 'Platz des O-Atoms' },
  cistrans: { name: 'cis- und trans-But-2-en', art: 'Stereoisomere: Lage an der Doppelbindung', a: 'cis-2-buten', b: 'trans-2-buten', siede: ['3,7 °C', '0,9 °C'], unterschied: 'Seite der CH₃-Gruppen' },
  spiegel: { name: 'L- und D-Alanin', art: 'Stereoisomere: Bild und Spiegelbild', a: 'l-alanin', b: 'd-alanin', siede: ['–', '–'], unterschied: 'Händigkeit' },
};
/** Legt beide Moleküle vergleichbar hin: Schwerpunkt in die Mitte, bei Spiegelbildern wird L an einer Ebene gespiegelt gezeigt */
function lade(id: string, spiegel = false) { const m = molekuelById.get(id)!, s = schwerpunkt(m.raum); return { ...m, raum: m.raum.map((r) => r.map((v, k) => (v - s[k]) * (spiegel && k === 0 ? -1 : 1))) }; }

function Ansicht({ p }: SimProps) {
  const q = PAARE[p.paar], [a, b] = useMemo(() => (p.paar === 'spiegel' ? [lade('l-alanin'), lade('l-alanin', true)] : [lade(q.a), lade(q.b)]), [p.paar]), x = 2.9;
  return (
    <Stage3D key={p.paar} blicke={BLICKE} beschreibung={`Zwei Isomere nebeneinander: ${q.name}`}>
      <group position={[-x, 0, 0]} rotation={[0, (p.drehung * Math.PI) / 180, 0]}><MolekuelModell m={a} symbole={p.symbole} /></group>
      <group position={[x, 0, 0]} rotation={[0, (-p.drehung * Math.PI) / 180 * (p.paar === 'spiegel' ? 1 : -1), 0]}><MolekuelModell m={b} symbole={p.symbole} /></group>
      <Schild pos={[-x, -2.7, 0]}>{molekuelById.get(q.a)!.name}</Schild><Schild pos={[x, -2.7, 0]}>{molekuelById.get(q.b)!.name}</Schild>
      {p.paar === 'spiegel' && <mesh rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[5, 5]} /><meshBasicMaterial color="#7fd0e6" transparent opacity={0.14} side={2} depthWrite={false} /></mesh>}
    </Stage3D>
  );
}
const BLICKE: { name: string; pos: [number, number, number] }[] = [{ name: 'Von vorn', pos: [0, 1, 12.5] }, { name: 'Von oben', pos: [0, 12.5, 0.01] }];
const sim: SimDefinition = {
  statisch: true,
  params: [{ typ: 'auswahl', key: 'paar', label: 'Isomere', start: 'geruest', optionen: Object.entries(PAARE).map(([wert, q]) => ({ wert, label: q.name })) }, { typ: 'regler', key: 'drehung', label: 'Beide drehen', min: 0, max: 360, schritt: 5, start: 0, einheit: '°' }, { typ: 'schalter', key: 'symbole', label: 'Elementsymbole zeigen', start: false }],
  werte: (p) => { const q = PAARE[p.paar]; return [{ label: 'Summenformel beider Stoffe', wert: schoen(molekuelById.get(q.a)!.formel) }, { label: 'Art', wert: q.art }, { label: 'Unterschied', wert: q.unterschied }, { label: 'Siedepunkt links', wert: q.siede[0] }, { label: 'Siedepunkt rechts', wert: q.siede[1] }]; },
  modell: 'Strukturen aus PubChem (berechnet). Gezeigt ist jeweils eine mögliche Haltung. Um Einfachbindungen drehen sich echte Moleküle ständig, um Doppelbindungen nicht. D-Alanin ist hier das exakt gespiegelte Modell von L-Alanin. Siedepunkte abgeglichen mit PubChem. Alanin zersetzt sich, bevor es siedet.',
  Ansicht,
};
export default sim;

import { useMemo } from 'react';
import { schoen, molareMasse } from '../../chemistry/formel';
import { SIEDEPUNKTE, kette, summenformel, type Kettenart } from '../../chemistry/molekuel';
import { fmt } from '../../utils/format';
import { MolekuelModell } from '../MolekuelModell';
import { Stage3D } from '../Stage3D';
import type { SimDefinition, SimProps } from '../types';

const NAME = ['Meth', 'Eth', 'Prop', 'But', 'Pent', 'Hex', 'Hept', 'Oct', 'Non', 'Dec'], ENDE: Record<Kettenart, string> = { alkan: 'an', alken: 'en', alkin: 'in', alkohol: 'anol' };
const laenge = (p: any) => (p.art === 'alken' || p.art === 'alkin' ? Math.max(2, p.n) : p.n);
const name = (p: any) => { const n = laenge(p), mit = n > 3 || (n > 2 && p.art === 'alkohol'); return p.art === 'alken' || p.art === 'alkin' ? `${NAME[n - 1]}${mit ? '-1-' : ''}${ENDE[p.art as Kettenart]}` : p.art === 'alkohol' && mit ? `${NAME[n - 1]}an-1-ol` : NAME[n - 1] + ENDE[p.art as Kettenart]; };

function Ansicht({ p }: SimProps) {
  const n = laenge(p), m = useMemo(() => kette(n, p.art), [n, p.art]), R = 1.6 + n * 0.66;
  const blicke = useMemo(() => [{ name: 'Von vorn', pos: [0, R * 0.35, R * 2.2 + 1] as [number, number, number] }, { name: 'Entlang der Kette', pos: [R * 2.2 + 1, R * 0.4, 0.01] as [number, number, number] }], [R]);
  const s = SIEDEPUNKTE[p.art as Kettenart], W = 230, H = 104, x = (i: number) => 34 + (i / 9) * (W - 44), y = (T: number) => H - 18 - ((T + 170) / 410) * (H - 30);
  return (
    <>
      <Stage3D blicke={blicke} beschreibung={`3D-Modell von ${name(p)}`}><MolekuelModell m={m} stil={p.stil} /></Stage3D>
      <svg className="einblendung" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Siedepunkte der Reihe gegen die Kettenlänge">
        <line x1={34} x2={W - 6} y1={y(25)} y2={y(25)} stroke="#2f5663" strokeDasharray="3 4" /><text x={30} y={y(25) + 4} textAnchor="end">25</text><text x={30} y={y(-100) + 4} textAnchor="end">−100</text><text x={30} y={y(150) + 4} textAnchor="end">150</text>
        <polyline points={s.map((T, i) => (T === null ? '' : `${x(i)},${y(T)}`)).join(' ')} fill="none" stroke="#7fd0e6" strokeWidth={2} />
        {s.map((T, i) => T !== null && <circle key={i} cx={x(i)} cy={y(T)} r={i === n - 1 ? 5 : 2.5} fill={i === n - 1 ? '#f5b94a' : '#7fd0e6'} />)}
        <text x={W - 6} y={H - 3} textAnchor="end">Siedepunkt in °C je C-Atome</text>
      </svg>
    </>
  );
}
const sim: SimDefinition = {
  statisch: true,
  params: [
    { typ: 'auswahl', key: 'art', label: 'Stoffklasse', start: 'alkan', optionen: [{ wert: 'alkan', label: 'Alkane: nur Einfachbindungen' }, { wert: 'alken', label: 'Alkene: eine Doppelbindung' }, { wert: 'alkin', label: 'Alkine: eine Dreifachbindung' }, { wert: 'alkohol', label: 'Alkohole: eine OH-Gruppe' }] },
    { typ: 'regler', key: 'n', label: 'Kohlenstoffatome', min: 1, max: 10, schritt: 1, start: 3, hinweis: 'Alkene und Alkine beginnen bei zwei.' },
    { typ: 'auswahl', key: 'stil', label: 'Darstellung', start: 'kugelstab', optionen: [{ wert: 'kugelstab', label: 'Kugeln und Stäbe' }, { wert: 'kalotten', label: 'Raumfüllend' }] },
  ],
  werte: (p) => { const n = laenge(p), f = summenformel(kette(n, p.art).el), T = SIEDEPUNKTE[p.art as Kettenart][n - 1]!; return [{ label: 'Name', wert: name(p) }, { label: 'Summenformel', wert: schoen(f) }, { label: 'Molare Masse', wert: `${fmt(molareMasse(f), 5)} g/mol` }, { label: 'Siedepunkt', wert: `${fmt(T, 4)} °C` }, { label: 'Zustand bei 25 °C', wert: T < 25 ? 'gasförmig' : 'flüssig' }]; },
  modell: 'Die Ketten sind mit idealen Winkeln gebaut und ganz gestreckt. In Wirklichkeit drehen sie sich um jede Einfachbindung und knäueln sich. Siedepunkte bei Normaldruck, abgeglichen mit PubChem und NIST. Ethin geht bei Normaldruck direkt vom festen in den gasförmigen Zustand über.',
  Ansicht,
};
export default sim;

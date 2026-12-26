import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { NichtGefunden } from '../../app/App';
import { molareMasse, schoen } from '../../chemistry/formel';
import { aromatischeRinge, funktionelleGruppen } from '../../chemistry/molekuel';
import { Inline } from '../../components/Text';
import { ton } from '../../content';
import { GRUPPEN, molekuelById, molekuele, type Gruppe } from '../../data/molekuele';
import { Versuch } from '../../simulations/Versuch';
import { fmt } from '../../utils/format';
import { Strukturformel } from './Strukturformel';

const TIEF = '₀₁₂₃₄₅₆₇₈₉';
const norm = (s: string) => s.toLowerCase().replace(/[₀-₉]/g, (d) => String(TIEF.indexOf(d)));

export default function Molekuele() {
  const { id = 'h2o' } = useParams(), m = molekuelById.get(id), gehe = useNavigate();
  const [suche, setSuche] = useState('');
  const [gruppe, setGruppe] = useState<Gruppe | ''>('');
  const [alle, setAlle] = useState(true);
  const [fg, setFg] = useState<string | null>(null);
  useEffect(() => { document.title = `${m?.name ?? 'Moleküle'} | Chemistry Explorer`; setFg(null); }, [m]);
  // Die Liste läuft seitlich. Das gewählte Molekül rückt in Sicht, ohne die Seite zu verschieben.
  const leiste = useRef<HTMLUListElement>(null);
  useEffect(() => { const l = leiste.current, a = l?.querySelector<HTMLElement>('[aria-current]'); if (l && a) l.scrollLeft += a.getBoundingClientRect().left - l.getBoundingClientRect().left - (l.clientWidth - a.offsetWidth) / 2; }, [m]);
  const liste = useMemo(() => {
    const q = norm(suche.trim());
    return molekuele.filter((x) => (!gruppe || x.gruppe === gruppe) && (!q || norm(`${x.name} ${x.formel} ${x.alltag}`).includes(q)));
  }, [suche, gruppe]);
  const gr = useMemo(() => (m ? funktionelleGruppen(m) : []), [m]);
  if (!m) return <NichtGefunden />;
  const namen = [...new Set(gr.map((g) => g.name))], hell = fg ? new Set(gr.filter((g) => g.name === fg).flatMap((g) => g.atome)) : undefined;
  const kannSkelett = m.el.filter((e) => e === 'C').length >= 2, voll = alle || !kannSkelett;
  return (
    <div className="seite" style={ton('molekuele')}>
      <h1>Moleküle</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>{molekuele.length} Moleküle zum Drehen. Tippe Atome und Bindungen an: Zwei Atome ergeben einen Abstand, drei einen Winkel.</p>
      <div className="filter">
        <input type="search" aria-label="Moleküle filtern" placeholder="Name, Formel oder Verwendung" value={suche} onChange={(e) => setSuche(e.target.value)} />
        <select aria-label="Gruppe" value={gruppe} onChange={(e) => setGruppe(e.target.value as Gruppe | '')}><option value="">Alle Gruppen</option>{Object.entries(GRUPPEN).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
      </div>
      <ul className="molekuelliste" ref={leiste} aria-label="Moleküle">
        {liste.map((x) => <li key={x.id}><Link to={`/molekuele/${x.id}`} aria-current={x === m ? 'page' : undefined}><strong>{x.name}</strong><span>{schoen(x.formel)}</span></Link></li>)}
        {!liste.length && <li className="leise">Kein Molekül passt zu deiner Suche.</li>}
      </ul>
      <Versuch id="molekuel" vorgabe={{ molekuel: m.id }} ohne={['molekuel']} onWerte={(w) => { if (typeof w.molekuel === 'string') void gehe(`/molekuele/${w.molekuel}`); }} />
      <div className="zweispaltig">
        <section>
          <h2>{m.name}</h2>
          <p className="vorspann"><Inline>{m.text}</Inline></p>
          <dl className="fakten">
            <dt>Summenformel</dt><dd>{schoen(m.formel)}</dd>
            <dt>Molare Masse</dt><dd>{fmt(molareMasse(m.formel), 5)} g/mol</dd>
            <dt>Form</dt><dd>{m.form}</dd>
            <dt>Polarität</dt><dd>{m.polar}{m.dipol !== null && `, Dipolmoment ${fmt(m.dipol)} D`}</dd>
            <dt>Im Alltag</dt><dd>{m.alltag}</dd>
            {aromatischeRinge(m).length > 0 && <><dt>Besonderheit</dt><dd>aromatischer Ring, Elektronen gleichmäßig verteilt</dd></>}
          </dl>
          {m.gefahr && <p className="hinweis"><strong>Gefahr</strong><span>{m.gefahr}</span></p>}
          <p className="leise">Struktur: <a href={`https://pubchem.ncbi.nlm.nih.gov/compound/${m.cid}`} target="_blank" rel="noreferrer">PubChem {m.cid}</a>. {m.gemessen ? 'Abstände und Winkel sind Messwerte (NIST CCCBDB).' : 'Die räumlichen Koordinaten stammen aus einer Kraftfeldrechnung von PubChem. Sie sind nicht gemessen.'}</p>
        </section>
        <section>
          <h2>{voll ? 'Strukturformel' : 'Skelettformel'}</h2>
          <div className="reihe" role="group" aria-label="Art der Formel">
            <button type="button" className="knopf klein" aria-pressed={voll} onClick={() => setAlle(true)}>Alle Atome</button>
            <button type="button" className="knopf klein" disabled={!kannSkelett} aria-pressed={!voll} onClick={() => setAlle(false)}>Skelettformel</button>
          </div>
          <Strukturformel m={m} alle={voll} hell={hell} />
          {!voll && <p className="leise">Jede Ecke und jedes freie Ende ist ein Kohlenstoffatom. Die Wasserstoffatome daran denkt man sich dazu.</p>}
          {namen.length > 0 && <><h3>Funktionelle Gruppen</h3><div className="reihe">{namen.map((n) => <button key={n} type="button" className="knopf klein" aria-pressed={fg === n} onClick={() => setFg(fg === n ? null : n)}>{n}</button>)}</div></>}
        </section>
      </div>
    </div>
  );
}

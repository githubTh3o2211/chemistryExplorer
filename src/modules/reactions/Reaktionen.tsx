import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../../app/App';
import { aendere, useFortschritt } from '../../app/store';
import { leseGleichung, schoen, summe, texGleichung } from '../../chemistry/formel';
import { Inline, Tex } from '../../components/Text';
import { themaById, ton } from '../../content';
import { reaktionById, reaktionen } from '../../data/reaktionen';
import { Versuch } from '../../simulations/Versuch';
import { fmt } from '../../utils/format';

export default function Reaktionen() {
  const { id = 'wasser' } = useParams(), r = reaktionById.get(id), { stufe } = useFortschritt();
  useEffect(() => { document.title = `${r?.titel ?? 'Reaktionen'} | Chemistry Explorer`; }, [r]);
  if (!r) return <NichtGefunden />;
  const g = leseGleichung(r.gleichung), vorher = summe(g.links), nachher = summe(g.rechts);
  const stufen = [['einfach', 'Einfach erklärt'], ['wissenschaftlich', 'Wissenschaftlich erklärt']] as const;
  return (
    <div className="seite" style={ton('reaktionen')}>
      <h1>Reaktionen</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>Schau zu, wie Bindungen brechen und neue entstehen. Du kannst jederzeit anhalten und Schritt für Schritt vor und zurück gehen.</p>
      <nav className="reiter" aria-label="Reaktion wählen" style={{ marginTop: '1.6rem' }}>
        {reaktionen.map((x) => <Link key={x.id} className="knopf" to={`/reaktionen/${x.id}`} aria-current={x === r ? 'page' : undefined}>{x.titel}</Link>)}
      </nav>
      <div className="formel-bild" style={{ marginBottom: '0.8rem' }}><Tex block>{texGleichung(g)}</Tex></div>
      {r.anmerkung && <p className="leise" style={{ marginBottom: '0.8rem' }}><Inline>{r.anmerkung}</Inline></p>}
      <Versuch id="reaktion" vorgabe={{ reaktion: r.id }} ohne={['reaktion']} />
      <div className="zweispaltig">
        <section>
          <div className="reihe" role="group" aria-label="Erklärungsebene">
            {stufen.map(([s, n]) => <button key={s} type="button" className="knopf klein" aria-pressed={stufe === s} onClick={() => aendere({ stufe: s })}>{n}</button>)}
          </div>
          <h2>{r.titel}</h2>
          <div className="text"><p><Inline>{stufe === 'wissenschaftlich' ? r.wissenschaft : r.einfach}</Inline></p></div>
          <h3>Im Alltag</h3>
          <p><Inline>{r.alltag}</Inline></p>
          {r.gefahr && <p className="hinweis"><strong>Sicherheit</strong><span><Inline>{r.gefahr}</Inline></span></p>}
          <h3>Mehr dazu</h3>
          <div className="reihe">{r.themen.filter((t) => themaById.has(t)).map((t) => <Link key={t} className="knopf klein" to={`/thema/${t}`}>{themaById.get(t)!.titel}</Link>)}</div>
        </section>
        <section>
          <h2>Steckbrief</h2>
          <dl className="fakten">
            <dt>Ausgangsstoffe</dt><dd>{r.edukte.map(([f, n]) => `${schoen(f)}: ${n}`).join(' · ')}</dd>
            <dt>Produkte</dt><dd>{r.produkte.map(([f, n]) => `${schoen(f)}: ${n}`).join(' · ')}</dd>
            <dt>Art</dt><dd>{r.art}</dd>
            <dt>Energie</dt><dd><Inline>{r.energie}</Inline></dd>
            <dt>Reaktionsenthalpie</dt><dd>{r.dH > 0 ? '+' : ''}{fmt(r.dH, 4)} kJ, bezogen auf die Gleichung</dd>
          </dl>
          <h3>Atome bleiben erhalten</h3>
          <table className="tabelle">
            <thead><tr><th>Element</th><th>Vorher</th><th>Nachher</th></tr></thead>
            <tbody>{Object.keys(vorher).map((k) => <tr key={k}><td>{k}</td><td>{vorher[k]}</td><td>{nachher[k]}</td></tr>)}</tbody>
          </table>
        </section>
      </div>
    </div>
  );
}

import { useEffect, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../../app/App';
import { schoen, zaehle } from '../../chemistry/formel';
import { KATEGORIEN, ZUSTAENDE, elementVon, elemente, hoch, katFarbe, konfigText, oxText, type Element } from '../../data/elemente';
import { molekuele } from '../../data/molekuele';
import { Versuch } from '../../simulations/Versuch';
import { fmt } from '../../utils/format';

const temp = (K: number | null) => (K === null ? 'kein gesicherter Wert' : `${fmt(K - 273.15, 4)} °C (${fmt(K, 4)} K)`);
const oder = (x: number | null, einheit: string, stellen = 3) => (x === null ? 'kein gesicherter Wert' : `${fmt(x, stellen)} ${einheit}`.trim());
/** Ausgeschriebene Konfiguration, zum Beispiel 1s² 2s² 2p⁴ */
const lang = (e: Element) => e.voll.map((t) => t.slice(0, 2) + hoch(t.slice(2))).join(' ');

export default function ElementSeite() {
  const { symbol = '' } = useParams(), e = elementVon.get(symbol);
  useEffect(() => { document.title = `${e?.name ?? 'Element'} | Chemistry Explorer`; }, [e]);
  if (!e) return <NichtGefunden />;
  const vor = elemente[e.z - 2], nach = elemente[e.z], drin = molekuele.filter((m) => e.symbol in zaehle(m.formel)).slice(0, 12), familie = elemente.filter((x) => x !== e && x.gruppe !== null && x.gruppe === e.gruppe);
  const iso = e.isotope.filter(([, h]) => h !== null && h > 0) as [number, number][];
  return (
    <article className="seite" style={{ '--ton': katFarbe(e.kategorie) } as CSSProperties}>
      <header className="element-kopf">
        <div className="element-karte" style={{ background: katFarbe(e.kategorie) }} aria-hidden="true"><small>{e.z}</small><strong>{e.symbol}</strong><span>{e.massenzahl ? `[${e.masse}]` : fmt(e.masse, 5)}</span></div>
        <div>
          <div className="pfad"><Link to={`/periodensystem?e=${e.symbol}`}>Periodensystem</Link><span className="leise">{KATEGORIEN[e.kategorie].name}</span></div>
          <h1>{e.name}</h1>
          <p className="vorspann">{e.eigenschaften}</p>
          <nav className="reihe" aria-label="Benachbarte Elemente">{vor && <Link className="knopf klein" to={`/element/${vor.symbol}`}>Zurück zu {vor.name}</Link>}{nach && <Link className="knopf klein" to={`/element/${nach.symbol}`}>Weiter zu {nach.name}</Link>}</nav>
        </div>
      </header>
      <Versuch id="atommodell" vorgabe={{ element: e.symbol }} ohne={['element']} />
      <div className="zweispaltig">
        <section>
          <h2>Steckbrief</h2>
          <dl className="fakten">
            <dt>Name und Symbol</dt><dd>{e.name}, {e.symbol}</dd><dt>Ordnungszahl</dt><dd>{e.z}, also {e.z} Protonen</dd>
            <dt>Atommasse</dt><dd>{e.massenzahl ? `keine mittlere Masse, langlebigstes bekanntes Isotop: ${e.masse}` : `${fmt(e.masse, 6)} u`}</dd>
            <dt>Gruppe</dt><dd>{e.gruppe ?? `keine, ${KATEGORIEN[e.kategorie].name}`}</dd><dt>Periode</dt><dd>{e.periode}</dd><dt>Kategorie</dt><dd>{KATEGORIEN[e.kategorie].name}</dd>
            <dt>Elektronen</dt><dd>{konfigText(e)}</dd>{e.konfig.kern && <><dt>Ausgeschrieben</dt><dd>{lang(e)}</dd></>}<dt>Je Schale</dt><dd>{e.schalen.join(', ')}</dd>
            <dt>Zustand bei 25 °C</dt><dd>{ZUSTAENDE[e.zustand]}</dd><dt>Schmelzpunkt</dt><dd>{temp(e.schmelz)}</dd><dt>Siedepunkt</dt><dd>{temp(e.siede)}</dd><dt>Dichte</dt><dd>{oder(e.dichte, 'g/cm³')}</dd>
            <dt>Elektronegativität</dt><dd>{oder(e.en, '(Pauling)')}</dd><dt>Oxidationszahlen</dt><dd>{e.ox.length ? e.ox.map(oxText).join(', ') : 'nicht gesichert'}</dd>
            <dt>Ionisierungsenergie</dt><dd>{e.ie === null ? 'kein gesicherter Wert' : `${fmt(e.ie, 4)} eV (${fmt(e.ie * 96.485, 4)} kJ/mol)`}</dd><dt>Kovalenzradius</dt><dd>{oder(e.radius, 'pm')}</dd>
          </dl>
        </section>
        <section>
          <h2>Eigenschaften und Verwendung</h2>
          <h3>Typische Verbindungen</h3><p>{e.verbindungen}</p>
          <h3>Verwendung</h3><p>{e.verwendung}</p>
          {e.radioaktiv && <p className="hinweis"><strong>Radioaktiv</strong><span>Kein Isotop dieses Elements ist stabil.{e.z === 83 ? ' Bismut zerfällt aber so langsam, dass man davon praktisch nichts merkt.' : ''}</span></p>}
          <h3>Natürliche Isotope</h3>
          {iso.length ? (
            <table className="tabelle"><thead><tr><th>Isotop</th><th>Neutronen</th><th>Häufigkeit</th></tr></thead><tbody>{iso.map(([A, h]) => <tr key={A}><td>{hoch(A)}{e.symbol}</td><td>{A - e.z}</td><td>{fmt(h * 100, 4)} %</td></tr>)}</tbody></table>
          ) : <p>In der Natur gibt es keine festgelegte Isotopenmischung. Das Element ist künstlich oder kommt nur in Spuren vor.</p>}
          {familie.length > 0 && <><h3>Verwandte in Gruppe {e.gruppe}</h3><div className="reihe">{familie.map((x) => <Link key={x.z} className="knopf klein" to={`/element/${x.symbol}`}>{x.name}</Link>)}</div></>}
          {drin.length > 0 && <><h3>Moleküle mit {e.name}</h3><div className="reihe">{drin.map((m) => <Link key={m.id} className="knopf klein" to={`/molekuele/${m.id}`}>{m.name} {schoen(m.formel)}</Link>)}</div></>}
        </section>
      </div>
      <p className="leise">Messwerte: PubChem, NIST und Cordero 2008, siehe <Link to="/wissen#quellen">Datenquellen</Link>. Schmelz- und Siedepunkte gelten bei normalem Luftdruck.</p>
    </article>
  );
}

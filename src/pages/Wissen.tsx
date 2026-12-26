import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { aendere, useFortschritt } from '../app/store';
import { Inline, Tex } from '../components/Text';
import { bereiche, themen, ton } from '../content';
import type { GlossarEintrag } from '../content/schema';

const KONSTANTEN: [string, string, string, string][] = [
  ['N_A', 'Avogadro-Konstante', '6{,}022\\,140\\,76 \\cdot 10^{23}\\ \\mathrm{mol^{-1}}', 'exakt festgelegt'],
  ['R', 'Gaskonstante', '8{,}314\\,462\\,618\\ \\mathrm{J/(mol\\,K)}', 'exakt, gerundet'],
  ['F', 'Faraday-Konstante', '96\\,485{,}332\\ \\mathrm{C/mol}', 'exakt, gerundet'],
  ['k_B', 'Boltzmann-Konstante', '1{,}380\\,649 \\cdot 10^{-23}\\ \\mathrm{J/K}', 'exakt festgelegt'],
  ['e', 'Elementarladung', '1{,}602\\,176\\,634 \\cdot 10^{-19}\\ \\mathrm{C}', 'exakt festgelegt'],
  ['V_m', 'Molares Volumen, 0 °C und 1013,25 hPa', '22{,}414\\ \\mathrm{L/mol}', 'ideales Gas'],
  ['K_w', 'Ionenprodukt des Wassers, 25 °C', '1{,}0 \\cdot 10^{-14}\\ \\mathrm{mol^2/L^2}', 'gerundet'],
];
const QUELLEN: [string, string, string][] = [
  ['PubChem, Periodic Table of Elements', 'https://pubchem.ncbi.nlm.nih.gov/periodic-table/', 'Ionisierungsenergie, Elektronenaffinität, Elektronegativität, Schmelz- und Siedepunkte, Dichte, Oxidationszahlen, Elektronenkonfiguration. Gemeinfrei (National Institutes of Health, USA).'],
  ['NIST, Atomic Weights and Isotopic Compositions', 'https://www.nist.gov/pml/atomic-weights-and-isotopic-compositions-relative-atomic-masses', 'Atommassen und Häufigkeiten der Isotope.'],
  ['Cordero u. a., Covalent radii revisited, Dalton Trans. 2008', 'https://doi.org/10.1039/B801115J', 'Kovalenzradien.'],
  ['PubChem Compound', 'https://pubchem.ncbi.nlm.nih.gov/', '2D- und 3D-Koordinaten der Moleküle, Vergleichswerte für Siedepunkte. Die 3D-Formen sind mit dem Kraftfeld MMFF94 berechnet.'],
  ['NIST CCCBDB', 'https://cccbdb.nist.gov/', 'Gemessene Bindungslängen und Winkel kleiner Moleküle, Dipolmomente.'],
  ['OpenStax, Chemistry 2e, Anhänge G, H, I und L', 'https://openstax.org/books/chemistry-2e/pages/l-standard-electrode-half-cell-potentials', 'Vergleichstabelle für Standardpotenziale, Säurekonstanten, Reaktions- und Lösungsenthalpien.'],
  ['NIST Chemistry WebBook', 'https://webbook.nist.gov/chemistry/', 'Bindungslängen und Schwingungen zweiatomiger Moleküle, einzelne Siedepunkte.'],
  ['NIST, CODATA-Werte der Naturkonstanten', 'https://physics.nist.gov/cuu/Constants/', 'Alle Konstanten auf dieser Seite.'],
];

export default function Wissen() {
  const { besucht, quiz, versuche, fragen } = useFortschritt(), { hash } = useLocation();
  const [wissen, setWissen] = useState<GlossarEintrag[] | null>(null);
  const [suche, setSuche] = useState('');
  const [sicher, setSicher] = useState(false);
  useEffect(() => { document.title = 'Wissen | Chemistry Explorer'; let aktiv = true; void import('virtual:wissen').then((m) => aktiv && setWissen(m.glossar)); return () => { aktiv = false; }; }, []);
  useEffect(() => { if (hash && wissen) document.getElementById(hash.slice(1))?.scrollIntoView(); }, [hash, wissen]);
  const q = suche.trim().toLowerCase(), glossar = (wissen ?? []).filter((g) => !q || `${g.begriff} ${g.erklaerung}`.toLowerCase().includes(q));
  const personen = [...new Map(themen.flatMap((t) => t.personen.map((p) => [p.name, { ...p, thema: t }] as const))).values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const antworten = Object.values(fragen).reduce((s, f) => [s[0] + f.richtig, s[1] + f.richtig + f.falsch], [0, 0]), leer = !Object.keys(besucht).length && !antworten[1];
  return (
    <div className="seite">
      <h1>Wissen</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>Dein Lernstand, alle Fachbegriffe und die Herkunft der Daten.</p>
      <div className="reihe" style={{ marginTop: '1.4rem' }}><Link className="knopf" to="/formeln">Formelsammlung</Link><Link className="knopf" to="/landkarte">Landkarte der Themen</Link><a className="knopf" href="#glossar">Glossar</a><a className="knopf" href="#quellen">Datenquellen</a></div>

      <section className="block" id="stand">
        <h2>Dein Lernstand</h2>
        <div className="lernstand">
          {bereiche.map((b) => { const T = themen.filter((t) => t.bereich === b.id), n = T.filter((t) => besucht[t.id]).length; return <div key={b.id} style={ton(b.id)}><label htmlFor={`s-${b.id}`}><Link to={`/bereich/${b.id}`}>{b.titel}</Link><span>{n} von {T.length}</span></label><progress id={`s-${b.id}`} value={n} max={T.length} /></div>; })}
        </div>
        <p>{Object.keys(quiz).length} Themen-Tests abgeschlossen, {Object.values(versuche).reduce((s, v) => s + v.length, 0)} Versuche aufgebaut{antworten[1] ? `, in gemischten Tests ${antworten[0]} von ${antworten[1]} Fragen richtig` : ''}.</p>
        <div className="reihe">
          {!sicher ? <button type="button" className="knopf klein" disabled={leer} onClick={() => setSicher(true)}>Lernstand löschen</button>
            : <><span>Wirklich alles löschen? Das lässt sich nicht rückgängig machen.</span><button type="button" className="knopf klein haupt" onClick={() => { aendere({ besucht: {}, versuche: {}, quiz: {}, fragen: {} }); setSicher(false); }}>Endgültig löschen</button><button type="button" className="knopf klein" onClick={() => setSicher(false)}>Behalten</button></>}
        </div>
      </section>

      <section className="block" id="glossar">
        <h2>Glossar</h2>
        <div className="filter" style={{ margin: 0 }}><input type="search" aria-label="Glossar durchsuchen" placeholder="Begriff suchen" value={suche} onChange={(e) => setSuche(e.target.value)} /></div>
        {!wissen ? <p role="status">Wird geladen …</p> : glossar.length === 0 ? <p>Dazu steht nichts im Glossar. Versuch es mit der <Link to="/themen">Themenübersicht</Link>.</p> : <dl className="glossar spalten">{glossar.map((g) => <div key={g.begriff}><dt>{g.thema ? <Link to={`/thema/${g.thema}`}>{g.begriff}</Link> : g.begriff}</dt><dd><Inline>{g.erklaerung}</Inline></dd></div>)}</dl>}
      </section>

      <section className="block" id="konstanten">
        <h2>Naturkonstanten</h2>
        <table className="tabelle"><thead><tr><th>Zeichen</th><th>Name</th><th>Wert</th><th>Genauigkeit</th></tr></thead><tbody>{KONSTANTEN.map(([s, n, w, g]) => <tr key={s}><td><Tex>{s}</Tex></td><td>{n}</td><td><Tex>{w}</Tex></td><td>{g}</td></tr>)}</tbody></table>
      </section>

      {personen.length > 0 && <section className="block" id="personen"><h2>Menschen hinter der Chemie</h2><dl className="glossar spalten">{personen.map((p) => <div key={p.name}><dt><Link to={`/thema/${p.thema.id}`}>{p.name}</Link></dt><dd>{p.rolle}</dd></div>)}</dl></section>}

      <section className="block" id="quellen">
        <h2>Datenquellen</h2>
        <p className="vorspann">Messwerte stammen aus öffentlichen Datenbanken und Tabellenwerken. Sie liegen fertig im Projekt, beim Benutzen wird nichts aus dem Internet geladen.</p>
        <ul className="quellen">{QUELLEN.map(([n, url, info]) => <li key={url}><a href={url} target="_blank" rel="noreferrer">{n}</a><small><br />{info}</small></li>)}</ul>
        <p>Modelle und Vereinfachungen stehen unter jeder Simulation. Quellen zu den Texten findest du am Ende jedes Themas.</p>
      </section>
    </div>
  );
}

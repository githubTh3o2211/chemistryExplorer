import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ton } from '../../content';
import { KATEGORIEN, ZUSTAENDE, elemente, katFarbe, konfigText, oxText, type Element, type Kategorie, type Zustand } from '../../data/elemente';
import { fmt } from '../../utils/format';
import { FILTER, zustandBei } from './filter';

const WERT: Record<string, { name: string; einheit: string; f: (e: Element) => number | null; log?: boolean }> = {
  radius: { name: 'Kovalenzradius', einheit: 'pm', f: (e) => e.radius }, en: { name: 'Elektronegativität', einheit: '', f: (e) => e.en }, ie: { name: 'Ionisierungsenergie', einheit: 'eV', f: (e) => e.ie },
  schmelz: { name: 'Schmelzpunkt', einheit: 'K', f: (e) => e.schmelz }, dichte: { name: 'Dichte', einheit: 'g/cm³', f: (e) => e.dichte, log: true },
};
const GRENZEN = Object.fromEntries(Object.entries(WERT).map(([k, w]) => { const v = elemente.map(w.f).filter((x): x is number => x !== null); return [k, [Math.min(...v), Math.max(...v)]]; }));
const anteil = (k: string, x: number) => { const [a, b] = GRENZEN[k]; return WERT[k].log ? Math.log(x / a) / Math.log(b / a) : (x - a) / (b - a); };
const skala = (t: number) => `oklch(${0.36 + 0.47 * t} ${0.06 + 0.07 * t} ${230 - 155 * t})`;
const ZFARBE: Record<Zustand, string> = { fest: '#b8a58c', fluessig: '#5fb4e0', gasfoermig: '#e59a6a', unbekannt: '#5d6f74' };

/** Spalte und Zeile im Raster. Lanthanoide und Actinoide stehen in den Zeilen 9 und 10. */
const platz = (e: Element): [number, number] => (e.gruppe === null ? [e.z - (e.periode === 6 ? 57 : 89) + 3, e.periode + 3] : [e.gruppe, e.periode]);
const nachPlatz = new Map(elemente.map((e) => [platz(e).join(), e]));

export default function Periodensystem() {
  const [suchParam, setSuchParam] = useSearchParams();
  const gewaehlt = elemente.find((e) => e.symbol === suchParam.get('e')) ?? elemente[25];
  const [filter, setFilter] = useState<string[]>([]);
  const [zustand, setZustand] = useState<Zustand | ''>('');
  const [faerbung, setFaerbung] = useState('kategorie');
  const [T, setT] = useState(298);
  const raster = useRef<HTMLDivElement>(null);
  useEffect(() => { document.title = 'Periodensystem | Chemistry Explorer'; }, []);
  const passt = (e: Element) => (!filter.length || filter.some((f) => FILTER.find(([k]) => k === f)![2](e))) && (!zustand || zustandBei(e, T) === zustand);
  const anzahl = elemente.filter(passt).length;
  const waehle = (e: Element) => setSuchParam({ e: e.symbol }, { replace: true, preventScrollReset: true });
  const farbe = (e: Element) => {
    if (faerbung === 'kategorie') return katFarbe(e.kategorie);
    if (faerbung === 'zustand') return ZFARBE[zustandBei(e, T)];
    const x = WERT[faerbung].f(e);
    return x === null ? null : skala(anteil(faerbung, x));
  };
  /** Pfeiltasten springen zum nächsten Element in der Richtung */
  const taste = (ev: KeyboardEvent) => {
    const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
    if (!r) return;
    ev.preventDefault();
    let [s, z] = platz(gewaehlt);
    for (let i = 0; i < 18; i++) {
      s += r[0]; z += r[1];
      const e = nachPlatz.get(`${s},${z}`);
      if (e) { waehle(e); raster.current?.querySelector<HTMLElement>(`[data-z="${e.z}"]`)?.focus(); return; }
    }
  };
  const e = gewaehlt, w = WERT[faerbung], [a, b] = GRENZEN[faerbung] ?? [0, 0];
  return (
    <div className="seite" style={ton('periodensystem')}>
      <h1>Periodensystem</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>Alle 118 Elemente. Filtere nach Familien, färbe nach Eigenschaften oder erhitze das ganze System und sieh zu, wie die Elemente schmelzen.</p>
      <div className="pse-pult">
        <div className="reihe" role="group" aria-label="Nach Gruppe filtern">
          {FILTER.map(([k, n]) => <button key={k} type="button" className="knopf klein" aria-pressed={filter.includes(k)} onClick={() => setFilter(filter.includes(k) ? filter.filter((x) => x !== k) : [...filter, k])}>{n}</button>)}
        </div>
        <div className="filter">
          <label>Aggregatzustand<select aria-label="Aggregatzustand" value={zustand} onChange={(ev) => setZustand(ev.target.value as Zustand | '')}><option value="">alle</option>{Object.entries(ZUSTAENDE).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
          <label>Einfärben nach<select aria-label="Einfärben nach" value={faerbung} onChange={(ev) => setFaerbung(ev.target.value)}><option value="kategorie">Elementfamilie</option><option value="zustand">Aggregatzustand</option>{Object.entries(WERT).map(([k, x]) => <option key={k} value={k}>{x.name}</option>)}</select></label>
          <label className="temperatur">Temperatur: {fmt(T, 4)} K, {fmt(T - 273.15, 4)} °C<input type="range" min={0} max={6000} step={1} value={T} onChange={(ev) => { setT(Number(ev.target.value)); if (faerbung !== 'zustand') setFaerbung('zustand'); }} /></label>
          <button type="button" className="knopf klein" onClick={() => { setFilter([]); setZustand(''); setFaerbung('kategorie'); setT(298); }}>Zurücksetzen</button>
        </div>
        <p role="status">{anzahl === 118 ? 'Alle 118 Elemente hervorgehoben.' : `${anzahl} von 118 Elementen passen.`}</p>
      </div>
      <div className="pse-rahmen">
        <div className="pse" ref={raster} role="group" aria-label="Periodensystem der Elemente" onKeyDown={taste}>
          {Array.from({ length: 18 }, (_, i) => <span key={i} className="pse-gruppe" style={{ gridColumn: i + 2, gridRow: 1 }} aria-hidden="true">{i + 1}</span>)}
          {Array.from({ length: 7 }, (_, i) => <span key={i} className="pse-periode" style={{ gridColumn: 1, gridRow: i + 2 }} aria-hidden="true">{i + 1}</span>)}
          <span className="pse-verweis" style={{ gridColumn: 4, gridRow: 7 }} aria-hidden="true">57–71</span><span className="pse-verweis" style={{ gridColumn: 4, gridRow: 8 }} aria-hidden="true">89–103</span>
          {elemente.map((x) => {
            const [s, z] = platz(x), f = farbe(x);
            return (
              <button key={x.z} type="button" data-z={x.z} className={`zelle${passt(x) ? '' : ' aus'}${f ? '' : ' leer'}`} style={{ gridColumn: s + 1, gridRow: z + 1, '--zelle': f ?? undefined, '--zt': !WERT[faerbung] || (f && anteil(faerbung, WERT[faerbung].f(x)!) > 0.42) ? '#07161c' : '#ecf1ec' } as CSSProperties}
                aria-pressed={x === e} aria-label={`${x.name}, ${x.symbol}, Ordnungszahl ${x.z}`} tabIndex={x === e ? 0 : -1} onClick={() => waehle(x)}>
                <small>{x.z}</small><strong>{x.symbol}</strong><span>{x.name}</span>
              </button>
            );
          })}
          <aside className="pse-karte" aria-live="polite">
            <h2>{e.name} <span className="leise">{e.symbol}</span></h2>
            <p>{e.eigenschaften}</p>
            <Link className="knopf klein haupt" to={`/element/${e.symbol}`}>Alles über {e.name}</Link>
          </aside>
        </div>
      </div>
      <div className="legende" aria-label="Legende">
        {faerbung === 'kategorie' && Object.entries(KATEGORIEN).map(([k, x]) => <span key={k}><i style={{ background: katFarbe(k as Kategorie) }} />{x.name}</span>)}
        {faerbung === 'zustand' && Object.entries(ZUSTAENDE).map(([k, n]) => <span key={k}><i style={{ background: ZFARBE[k as Zustand] }} />{n}</span>)}
        {w && <><span>{fmt(a)} {w.einheit}</span><i className="verlauf" style={{ background: `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1].map(skala).join(', ')})` }} /><span>{fmt(b)} {w.einheit}</span><span className="leise">{w.name}. Ohne Füllung: kein gesicherter Wert.</span></>}
      </div>
      <section className="block" aria-label={`Kurzdaten ${e.name}`}>
        <h2>{e.name} auf einen Blick</h2>
        <dl className="fakten">
          <dt>Ordnungszahl</dt><dd>{e.z}</dd><dt>Atommasse</dt><dd>{e.massenzahl ? `${e.masse} (Massenzahl des langlebigsten Isotops)` : `${fmt(e.masse, 6)} u`}</dd><dt>Familie</dt><dd>{KATEGORIEN[e.kategorie].name}</dd><dt>Elektronen</dt><dd>{konfigText(e)}</dd>
          <dt>Elektronegativität</dt><dd>{e.en === null ? 'kein Wert' : fmt(e.en)}</dd><dt>Oxidationszahlen</dt><dd>{e.ox.length ? e.ox.map(oxText).join(', ') : 'nicht gesichert'}</dd><dt>Verwendung</dt><dd>{e.verwendung}</dd>
        </dl>
      </section>
      <section className="block">
        <h2>Warum ist es so aufgebaut?</h2>
        <p className="vorspann">In einer Spalte stehen Elemente mit gleich vielen Außenelektronen, deshalb ähneln sie sich. In einer Zeile wird eine Schale aufgefüllt. Wie sich Größe und Eigenschaften dabei ändern, zeigt <Link to="/thema/periodentrends">Trends im Periodensystem</Link>.</p>
        <p className="leise">Lanthanoide und Actinoide stehen hier vollständig in den unteren beiden Reihen. Manche Tabellen setzen Lanthan und Actinium in Gruppe 3, andere Lutetium und Lawrencium. Ab Element 104 sind die meisten Eigenschaften nie gemessen worden.</p>
      </section>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { aendere, useFortschritt, type Fortschritt } from '../app/store';
import { GRAD, bereiche, lernpfade, themaById, ton } from '../content';
import type { FrageMitThema, Grad } from '../content/schema';
import { Rechnung, Wahl } from '../learning/Quiz';

type Art = 'alle' | 'wahl' | 'rechnen';
const LAENGE = 8;
/** Zieht Fragen. Falsch beantwortete und neue kommen eher dran als sichere. */
export function zieheFragen(pool: FrageMitThema[], stand: Fortschritt['fragen'], anzahl = LAENGE, zufall = Math.random): FrageMitThema[] {
  const gewicht = (f: FrageMitThema) => { const s = stand[f.id]; return s ? Math.max(0.15, (1 + 2 * s.falsch) / (1 + s.richtig + s.falsch)) : 1; };
  return pool.map((f) => ({ f, k: -Math.log(1 - zufall()) / gewicht(f) })).sort((a, b) => a.k - b.k).slice(0, anzahl).map((x) => x.f);
}

function Test() {
  const { fragen: stand } = useFortschritt();
  const [pool, setPool] = useState<FrageMitThema[] | null>(null);
  const [bereich, setBereich] = useState('');
  const [grad, setGrad] = useState<Grad | 0>(0);
  const [art, setArt] = useState<Art>('alle');
  const [runde, setRunde] = useState<FrageMitThema[] | null>(null);
  const [i, setI] = useState(0);
  const [antworten, setAntworten] = useState<boolean[]>([]);
  useEffect(() => { let aktiv = true; void import('virtual:fragen').then((m) => aktiv && setPool(m.fragen)); return () => { aktiv = false; }; }, []);
  const passend = useMemo(() => (pool ?? []).filter((f) => (!bereich || f.bereich === bereich) && (!grad || f.grad === grad) && (art === 'alle' || (art === 'rechnen') === 'ergebnis' in f)), [pool, bereich, grad, art]);
  if (!pool) return <p role="status">Fragen werden geladen …</p>;
  if (runde) {
    const f = runde[i], beantwortet = antworten.length > i, richtig = antworten.filter(Boolean).length;
    if (!f) {
      const nochmal = runde.filter((_, k) => !antworten[k]);
      return (
        <div className="stand">
          <div role="status"><h3>{richtig} von {runde.length} richtig</h3></div>
          {nochmal.length > 0 ? <><p>Diese Themen lohnen einen zweiten Blick:</p><div className="reihe">{[...new Set(nochmal.map((x) => x.thema))].map((t) => <Link key={t} className="knopf klein" to={`/thema/${t}`}>{themaById.get(t)!.titel}</Link>)}</div></> : <p>Alles richtig. Probier als Nächstes eine höhere Schwierigkeit.</p>}
          <div className="reihe"><button type="button" className="knopf haupt" onClick={() => { setRunde(zieheFragen(passend, stand)); setI(0); setAntworten([]); }}>Neuer Test</button><button type="button" className="knopf" onClick={() => setRunde(null)}>Auswahl ändern</button></div>
        </div>
      );
    }
    const fertig = (ok: boolean) => {
      setAntworten([...antworten, ok]);
      aendere((s) => { const a = s.fragen[f.id] ?? { richtig: 0, falsch: 0 }; return { fragen: { ...s.fragen, [f.id]: { richtig: a.richtig + (ok ? 1 : 0), falsch: a.falsch + (ok ? 0 : 1) } } }; });
    };
    return (
      <div className="stand">
        <div><label htmlFor="testfortschritt">Frage {i + 1} von {runde.length}, {GRAD[f.grad]}</label><progress id="testfortschritt" value={i + (beantwortet ? 1 : 0)} max={runde.length} /></div>
        {'antworten' in f ? <Wahl key={f.id + i} f={f} fertig={fertig} /> : <Rechnung key={f.id + i} f={f} fertig={fertig} />}
        <div className="reihe">
          {beantwortet && <button type="button" className="knopf haupt" onClick={() => setI(i + 1)}>{i + 1 < runde.length ? 'Nächste Frage' : 'Ergebnis ansehen'}</button>}
          {beantwortet && <Link className="knopf" to={`/thema/${f.thema}`}>Zum Thema {themaById.get(f.thema)!.titel}</Link>}
          <button type="button" className="knopf klein" onClick={() => setRunde(null)}>Test abbrechen</button>
        </div>
      </div>
    );
  }
  return (
    <div className="stand">
      <div className="filter">
        <label>Bereich<select aria-label="Bereich" value={bereich} onChange={(e) => setBereich(e.target.value)}><option value="">alle Bereiche</option>{bereiche.map((b) => <option key={b.id} value={b.id}>{b.titel}</option>)}</select></label>
        <label>Schwierigkeit<select aria-label="Schwierigkeit" value={grad} onChange={(e) => setGrad(Number(e.target.value) as Grad | 0)}><option value={0}>gemischt</option><option value={1}>leicht</option><option value={2}>mittel</option><option value={3}>schwer</option></select></label>
        <label>Art der Fragen<select aria-label="Art der Fragen" value={art} onChange={(e) => setArt(e.target.value as Art)}><option value="alle">alle</option><option value="wahl">Auswahlfragen</option><option value="rechnen">Rechenaufgaben</option></select></label>
      </div>
      <p role="status">{passend.length === 0 ? 'Zu dieser Auswahl gibt es keine Fragen. Ändere einen der Filter.' : passend.length === 1 ? 'Eine passende Frage.' : `${passend.length} passende Fragen. Ein Test zieht daraus höchstens ${LAENGE}.`}</p>
      <div><button type="button" className="knopf haupt" disabled={!passend.length} onClick={() => { setRunde(zieheFragen(passend, stand)); setI(0); setAntworten([]); }}>Test starten</button></div>
    </div>
  );
}

export default function Lernen() {
  const { besucht, quiz } = useFortschritt();
  useEffect(() => { document.title = 'Lernen | Chemistry Explorer'; }, []);
  return (
    <div className="seite">
      <h1>Lernen</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>Folge einem Lernpfad oder teste dich quer durch alle Bereiche. Was du falsch beantwortest, kommt öfter dran.</p>
      <section className="block" aria-labelledby="h-test"><h2 id="h-test">Gemischter Test</h2><Test /></section>
      <section className="block" aria-labelledby="h-pfade">
        <h2 id="h-pfade">Lernpfade</h2>
        <div className="pfade">
          {lernpfade.map((p) => {
            const fertig = p.themen.filter((t) => besucht[t]).length, naechstes = p.themen.find((t) => !besucht[t]) ?? p.themen[0];
            return (
              <section key={p.id} id={p.id}>
                <div>
                  <h3>{p.titel}</h3>
                  <p className="leise">{GRAD[p.grad]}</p>
                  <p>{p.beschreibung}</p>
                  <progress aria-label={`${fertig} von ${p.themen.length} Themen angesehen`} value={fertig} max={p.themen.length} />
                  <p className="leise">{fertig} von {p.themen.length} angesehen</p>
                  <div><Link className="knopf klein haupt" to={`/thema/${naechstes}`}>{fertig === 0 ? 'Lernpfad beginnen' : fertig < p.themen.length ? 'Weiterlernen' : 'Wiederholen'}</Link></div>
                </div>
                <ol>{p.themen.map((t) => { const x = themaById.get(t)!, q = quiz[t]; return <li key={t} className={besucht[t] ? 'fertig' : undefined}><Link to={`/thema/${t}`} style={ton(x.bereich)}>{x.titel}</Link><small>{q ? `Test: ${q.richtig} von ${q.gesamt}` : besucht[t] ? 'angesehen' : ''}</small></li>; })}</ol>
              </section>
            );
          })}
        </div>
      </section>
    </div>
  );
}

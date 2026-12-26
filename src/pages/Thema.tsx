import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { aendere, useFortschritt, type Stufe } from '../app/store';
import { FormelAnsicht } from '../components/Formel';
import { Inline, Prosa, Tex, trennbar } from '../components/Text';
import { GRAD, bereichById, ladeThema, themaById, ton } from '../content';
import type { Thema as ThemaTyp } from '../content/schema';
import { Quiz } from '../learning/Quiz';
import { ladeSim } from '../simulations';
import { SimStage } from '../simulations/SimStage';
import { Aufbau } from '../simulations/Versuch';
import { startwerte, type SimDefinition, type Werte } from '../simulations/types';

const STUFEN: [Stufe, string][] = [['einfach', 'Einfach erklärt'], ['wissenschaftlich', 'Wissenschaftlich erklärt']];

function Teil({ id, titel, offen, children }: { id: string; titel: string; offen: boolean; children: ReactNode }) {
  return <details className="teil" id={id} open={offen} key={`${id}-${offen}`}><summary><h2>{titel}</h2></summary>{children}</details>;
}

export default function ThemaSeite() {
  const { id = '' } = useParams();
  const [t, setT] = useState<ThemaTyp | null | undefined>(null);
  const [fehler, setFehler] = useState<Error | null>(null);
  useEffect(() => {
    let aktiv = true;
    setT(null);
    ladeThema(id).then((x) => aktiv && setT(x)).catch((e) => aktiv && setFehler(e));
    return () => { aktiv = false; };
  }, [id]);
  useEffect(() => {
    if (!t) return;
    document.title = `${t.titel} | Chemistry Explorer`;
    aendere((s) => ({ besucht: { ...s.besucht, [t.id]: Date.now() } }));
  }, [t]);
  if (fehler) throw fehler;
  if (t === undefined) return <NichtGefunden />;
  if (t === null || t.id !== id) return <div className="seite" role="status">Wird geladen …</div>;
  return <Inhalt t={t} key={t.id} />;
}

function Inhalt({ t }: { t: ThemaTyp }) {
  const { stufe } = useFortschritt();
  const [suchParam] = useSearchParams();
  const [simId, setSimId] = useState(() => t.simulationen.find((s) => s.id === suchParam.get('sim'))?.id ?? t.simulationen[0].id);
  const [sim, setSim] = useState<{ id: string; def: SimDefinition } | null>(null);
  const [werte, setWerte] = useState<Werte>({});
  const [neustart, setNeustart] = useState(0);
  const [versuch, setVersuch] = useState<number | null>(null);
  const [aufgeloest, setAufgeloest] = useState(false);
  const wartend = useRef<Werte | null>(null);
  const buehne = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let aktiv = true;
    void ladeSim(simId).then((def) => {
      if (!aktiv || !def) return;
      setWerte({ ...startwerte(def), ...wartend.current });
      wartend.current = null;
      setSim({ id: simId, def });
    });
    return () => { aktiv = false; };
  }, [simId]);
  const setze = useCallback((w: Werte) => setWerte((alt) => ({ ...alt, ...w })), []);

  const baueAuf = (i: number) => {
    const v = t.versuche[i], ziel = v.sim ?? t.simulationen[0].id;
    setVersuch(i); setAufgeloest(false);
    if (ziel === simId && sim) { setWerte({ ...startwerte(sim.def), ...v.werte }); setNeustart((n) => n + 1); }
    else { wartend.current = v.werte; setSimId(ziel); }
    buehne.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    aendere((s) => ({ versuche: { ...s.versuche, [t.id]: [...new Set([...(s.versuche[t.id] ?? []), i])] } }));
  };
  const bereich = bereichById.get(t.bereich)!;
  const wiss = stufe === 'wissenschaftlich';
  const v = versuch === null ? null : t.versuche[versuch];

  return (
    <article className="seite" style={ton(t.bereich)}>
      <header className="thema-kopf">
        <div>
          <div className="pfad"><Link to={`/bereich/${bereich.id}`}>{bereich.titel}</Link><span className="leise">{GRAD[t.grad]}</span></div>
          <h1>{trennbar(t.titel)}</h1>
          <div className="reihe" role="group" aria-label="Erklärungsebene">
            {STUFEN.map(([s, name]) => <button key={s} type="button" className="knopf klein" aria-pressed={stufe === s} onClick={() => aendere({ stufe: s })}>{name}</button>)}
          </div>
        </div>
        <div id="was"><h2 className="nur-vorlesen">Was passiert hier?</h2><Prosa>{t.was}</Prosa></div>
      </header>

      <section id="buehne" ref={buehne} style={{ scrollMarginTop: '4.6rem' }} aria-label="Simulation">
        {t.simulationen.length > 1 && (
          <div className="reiter" role="group" aria-label="Darstellung wählen">
            {t.simulationen.map((s) => <button key={s.id} type="button" className="knopf klein" aria-pressed={simId === s.id} onClick={() => { setVersuch(null); setSimId(s.id); }}>{s.titel}</button>)}
          </div>
        )}
        {sim && sim.id === simId
          ? <SimStage key={sim.id} def={sim.def} werte={werte} setze={setze} neustart={neustart} onReset={() => { setWerte({ ...startwerte(sim.def), ...v?.werte }); setNeustart((n) => n + 1); }} />
          : <Aufbau />}
        <div className="versuche">
          <h2>Selbst experimentieren</h2>
          <div className="reihe">
            {t.versuche.map((x, i) => <button key={x.titel} type="button" className="knopf" aria-pressed={versuch === i} onClick={() => baueAuf(i)}>{x.titel}</button>)}
          </div>
          {v && (
            <div className="versuch-text" aria-live="polite">
              <p><Inline>{v.auftrag}</Inline></p>
              {aufgeloest ? <p><strong>Beobachtung: </strong><Inline>{v.beobachtung}</Inline></p> : <div><button type="button" className="knopf klein haupt" onClick={() => setAufgeloest(true)}>Beobachtung zeigen</button></div>}
            </div>
          )}
        </div>
      </section>

      <div className="thema-koerper">
        <nav className="inhalt" aria-label="Auf dieser Seite">
          {[['warum', 'Warum passiert es?'], ['vorstellung', 'So stellst du es dir vor'], ['alltag', 'Im Alltag'], ['wissenschaft', 'Wissenschaftlich'], ['formeln', 'Formeln'], ...(t.herleitung ? [['herleitung', 'Herleitung']] : []), ['fehler', 'Typische Fehler'], ['test', 'Wissen testen'], ['quellen', 'Quellen'], ['verbindungen', 'Zusammenhänge']].map(([a, n]) => (
            <a key={a} href={`#${a}`} onClick={() => { const e = document.getElementById(a); if (e instanceof HTMLDetailsElement) e.open = true; }}>{n}</a>
          ))}
        </nav>
        <div>
          <section className="teil" id="warum"><h2>Warum passiert es?</h2><Prosa>{t.warum}</Prosa></section>
          <section className="teil" id="vorstellung"><h2>So kannst du es dir vorstellen</h2><Prosa>{t.vorstellung}</Prosa></section>
          <section className="teil" id="alltag"><h2>Wo begegnet dir das?</h2><Prosa>{t.alltag}</Prosa>{t.gefahr && <p className="hinweis"><strong>Sicherheit</strong><span><Inline>{t.gefahr}</Inline></span></p>}</section>
          <Teil id="wissenschaft" titel="Wissenschaftlich erklärt" offen={wiss}><Prosa>{t.wissenschaft}</Prosa></Teil>
          <Teil id="formeln" titel={t.formeln.length > 1 ? 'Wichtige Formeln' : 'Die wichtige Formel'} offen={wiss}>{t.formeln.map((f) => <FormelAnsicht key={f.id} f={f} />)}</Teil>
          {t.herleitung && (
            <Teil id="herleitung" titel={t.herleitung.titel} offen={wiss}>
              <div className="text"><p><strong>Annahmen</strong></p><ul>{t.herleitung.annahmen.map((a) => <li key={a}><Inline>{a}</Inline></li>)}</ul></div>
              <ol className="schritte text">
                {t.herleitung.schritte.map((s) => <li key={s.text}><div><Inline>{s.text}</Inline>{s.latex && <Tex block>{s.latex}</Tex>}</div></li>)}
              </ol>
              <div className="text"><p><strong>Was das bedeutet: </strong><Inline>{t.herleitung.ergebnis}</Inline></p></div>
            </Teil>
          )}
          <section className="teil" id="fehler">
            <h2>Typische Fehler</h2>
            <ul className="irrtuemer">{t.fehler.map((f) => <li key={f.falsch}><p><strong>Irrtum: </strong><Inline>{f.falsch}</Inline></p><p><strong>Richtig: </strong><Inline>{f.richtig}</Inline></p></li>)}</ul>
          </section>
          <section className="teil" id="test">
            <h2>Wissen testen</h2>
            <Quiz thema={t.id} fragen={t.quiz} />
          </section>
          <section className="teil" id="quellen">
            <h2>Quellen und Vertiefung</h2>
            <ul className="quellen">{t.quellen.map((q) => <li key={q.url}><a href={q.url} target="_blank" rel="noreferrer">{q.titel}</a>{q.hinweis && <small><br />{q.hinweis}</small>}</li>)}</ul>
          </section>
          <section className="teil" id="verbindungen">
            <h2>Zusammenhänge</h2>
            <ul className="themenliste" style={{ gridTemplateColumns: '1fr' }}>
              {t.verbindungen.map((x) => { const z = themaById.get(x.zu)!; return <li key={x.zu}><Link to={`/thema/${x.zu}`} style={ton(z.bereich)}><span><strong>{z.titel}</strong><small>{x.warum}</small></span></Link></li>; })}
            </ul>
            <Link className="knopf" to={`/landkarte?t=${t.id}`}>Auf der Landkarte zeigen</Link>
          </section>
        </div>
      </div>
    </article>
  );
}

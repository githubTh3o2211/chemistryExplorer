import { useEffect, useId, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../../app/App';
import { Inline, Tex } from '../../components/Text';
import { themaById, ton } from '../../content';
import { parseNumber } from '../../utils/format';
import { RECHNER, rechnerById, startEingaben, type Feld, type Loesung, type Rechner } from './loesungswege';

const TEILE = ['Gegeben', 'Gesucht', 'Formel', 'Einsetzen', 'Rechenschritte', 'Ergebnis', 'Erklärung'];

function Eingabe({ f, wert, optionen, setze }: { f: Feld; wert: string; optionen?: { wert: string; label: string }[]; setze: (w: string) => void }) {
  const id = useId();
  return (
    <div className="eingabe">
      <label htmlFor={id}>{f.label}</label>
      {optionen
        ? <select id={id} value={wert} onChange={(e) => setze(e.target.value)}>{optionen.map((o) => <option key={o.wert} value={o.wert}>{o.label}</option>)}</select>
        : <span className="feld"><input id={id} value={wert} inputMode={f.art === 'text' ? 'text' : 'decimal'} autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-invalid={f.art !== 'text' && Number.isNaN(parseNumber(wert))} onChange={(e) => setze(e.target.value)} />{f.einheit && <span>{f.einheit}</span>}</span>}
      {f.hinweis && <small>{f.hinweis}</small>}
    </div>
  );
}

function Loesungsweg({ l }: { l: Loesung }) {
  const inhalt = [
    <ul key="g">{l.gegeben.map((g) => <li key={g}><Inline>{g}</Inline></li>)}</ul>,
    <p key="s"><Inline>{l.gesucht}</Inline></p>,
    <Tex key="f" block>{l.formel}</Tex>,
    <Tex key="e" block>{l.einsetzen}</Tex>,
    <ol key="r">{l.schritte.map((s, i) => <li key={i}><Inline>{s.text}</Inline>{s.latex && <Tex block>{s.latex}</Tex>}</li>)}</ol>,
    <p key="x" className="resultat"><strong>{l.ergebnis}</strong></p>,
    <p key="k"><Inline>{l.erklaerung}</Inline></p>,
  ];
  return <ol className="weg" aria-label="Lösungsweg">{TEILE.map((t, i) => <li key={t}><h3>{t}</h3><div>{inhalt[i]}</div></li>)}</ol>;
}

function Einzeln({ r }: { r: Rechner }) {
  const [e, setE] = useState(() => startEingaben(r));
  const { l, fehler } = useMemo(() => {
    try { return { l: r.loese(e), fehler: '' }; } catch (x) { return { l: null, fehler: x instanceof Error ? x.message : 'Prüfe deine Eingaben.' }; }
  }, [r, e]);
  const setze = (key: string) => (w: string) => setE((alt) => {
    const neu = { ...alt, [key]: w };
    // Passt eine Auswahl nach einer neuen Gleichung nicht mehr, springt sie auf eine gültige
    for (const f of r.felder) { const o = f.optionen?.(neu); if (o && o.length > 1 && !o.some((x) => x.wert === neu[f.key])) neu[f.key] = o[o.length - 1].wert; }
    return neu;
  });
  const thema = themaById.get(r.thema);
  return (
    <section className="rechner" aria-labelledby="rechner-titel">
      <div className="rechner-eingabe">
        <h2 id="rechner-titel">{r.titel}</h2>
        <p className="leise">{r.kurz}</p>
        {r.felder.filter((f) => f.wenn?.(e) ?? true).map((f) => <Eingabe key={f.key} f={f} wert={e[f.key]} optionen={f.optionen?.(e)} setze={setze(f.key)} />)}
        <div className="reihe"><button type="button" className="knopf klein" onClick={() => setE(startEingaben(r))}>Beispiel wiederherstellen</button></div>
        {thema && <p>Mehr dazu: <Link to={`/thema/${thema.id}`}>{thema.titel}</Link></p>}
      </div>
      <div aria-live="polite">{l ? <Loesungsweg l={l} /> : <p className="hinweis"><strong>Noch keine Lösung</strong><span>{fehler}</span></p>}</div>
    </section>
  );
}

export default function RechnerSeite() {
  const { id } = useParams();
  const r = id ? rechnerById.get(id) : RECHNER[0];
  useEffect(() => { document.title = `${r?.titel ?? 'Rechner'} | Chemistry Explorer`; }, [r]);
  if (!r) return <NichtGefunden />;
  return (
    <div className="seite" style={ton('berechnungen')}>
      <h1>Rechner</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>Jeder Rechner zeigt den ganzen Weg: von den gegebenen Werten bis zur Erklärung. So kannst du deine Hausaufgaben selbst prüfen.</p>
      <nav className="reiter" aria-label="Rechner wählen" style={{ marginTop: '1.6rem' }}>
        {RECHNER.map((x) => <Link key={x.id} className="knopf klein" to={`/rechner/${x.id}`} aria-current={x === r ? 'page' : undefined}>{x.titel}</Link>)}
      </nav>
      <Einzeln key={r.id} r={r} />
    </div>
  );
}

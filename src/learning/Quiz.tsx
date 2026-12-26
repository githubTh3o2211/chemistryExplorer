import { useState } from 'react';
import { aendere, useFortschritt } from '../app/store';
import { Inline } from '../components/Text';
import type { Frage } from '../content/schema';
import { fmt, parseNumber } from '../utils/format';

export function Wahl({ f, fertig }: { f: Extract<Frage, { antworten: unknown }>; fertig: (ok: boolean) => void }) {
  const [wahl, setWahl] = useState<number | null>(null);
  return (
    <fieldset className="frage">
      <legend><Inline>{f.frage}</Inline></legend>
      {f.antworten.map((a, i) => {
        const zeigen = wahl !== null && (i === wahl || a.richtig);
        return (
          <button key={a.t} type="button" disabled={wahl !== null} className={`antwort${zeigen ? (a.richtig ? ' richtig' : ' falsch') : ''}`}
            onClick={() => { setWahl(i); fertig(a.richtig); }}>
            <span>{zeigen && <b>{a.richtig ? 'Richtig: ' : 'Nicht ganz: '}</b>}<Inline>{a.t}</Inline></span>
            {zeigen && <small><Inline>{a.weil}</Inline></small>}
          </button>
        );
      })}
    </fieldset>
  );
}

export function Rechnung({ f, fertig }: { f: Extract<Frage, { ergebnis: number }>; fertig: (ok: boolean) => void }) {
  const [text, setText] = useState('');
  const [ok, setOk] = useState<boolean | null>(null);
  const wert = parseNumber(text);
  return (
    <form className="frage" onSubmit={(e) => {
      e.preventDefault();
      if (ok !== null || Number.isNaN(wert)) return;
      const r = Math.abs(wert - f.ergebnis) <= Math.abs(f.ergebnis) * f.toleranz + 1e-12;
      setOk(r); fertig(r);
    }}>
      <p className="fragetext"><Inline>{f.frage}</Inline></p>
      <div className="reihe tabelle">
        <input inputMode="decimal" aria-label="Dein Ergebnis" value={text} disabled={ok !== null} onChange={(e) => setText(e.target.value)} />
        <span><Inline>{f.einheit}</Inline></span>
        {ok === null && <button className="knopf klein" disabled={Number.isNaN(wert)}>Ergebnis prüfen</button>}
      </div>
      {ok !== null && (
        <div className={`antwort ${ok ? 'richtig' : 'falsch'}`} role="status">
          <span><b>{ok ? 'Richtig: ' : 'Nicht ganz: '}</b>{fmt(f.ergebnis)} <Inline>{f.einheit}</Inline></span>
          <small><Inline>{f.weil}</Inline></small>
        </div>
      )}
    </form>
  );
}

export function Quiz({ thema, fragen }: { thema: string; fragen: Frage[] }) {
  const [antworten, setAntworten] = useState<Record<number, boolean>>({});
  const [runde, setRunde] = useState(0);
  const bestes = useFortschritt().quiz[thema];
  const beantwortet = Object.keys(antworten).length, richtig = Object.values(antworten).filter(Boolean).length;
  const fertig = (i: number) => (ok: boolean) => {
    const neu = { ...antworten, [i]: ok };
    setAntworten(neu);
    if (Object.keys(neu).length === fragen.length) {
      const r = Object.values(neu).filter(Boolean).length;
      aendere((s) => ({ quiz: { ...s.quiz, [thema]: { richtig: Math.max(r, s.quiz[thema]?.richtig ?? 0), gesamt: fragen.length } } }));
    }
  };
  return (
    <div>
      {fragen.map((f, i) => ('antworten' in f ? <Wahl key={`${runde}-${i}`} f={f} fertig={fertig(i)} /> : <Rechnung key={`${runde}-${i}`} f={f} fertig={fertig(i)} />))}
      <div className="reihe" style={{ marginTop: '1.6rem' }}>
        <p role="status">{beantwortet === fragen.length ? `${richtig} von ${fragen.length} richtig.` : `${beantwortet} von ${fragen.length} beantwortet.`}{bestes && ` Bestes Ergebnis bisher: ${bestes.richtig} von ${bestes.gesamt}.`}</p>
        {beantwortet > 0 && <button type="button" className="knopf klein" onClick={() => { setAntworten({}); setRunde(runde + 1); }}>Noch einmal</button>}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { fmt } from '../utils/format';
import { Grenze } from './Stage3D';
import { zeit, type Messwert, type Param, type SimDefinition, type Werte } from './types';

const TEMPI = [0.5, 1, 2];

function Regler({ d, wert, setze }: { d: Param; wert: any; setze: (w: Werte) => void }) {
  const id = useId();
  if (d.typ === 'schalter')
    return (
      <label className="schalter">
        <input type="checkbox" checked={wert} onChange={(e) => setze({ [d.key]: e.target.checked })} />
        <span>{d.label}{d.hinweis && <small className="leise" style={{ display: 'block' }}>{d.hinweis}</small>}</span>
      </label>
    );
  if (d.typ === 'auswahl')
    return (
      <div className="regler">
        <label htmlFor={id}>{d.label}</label>
        <select id={id} value={wert} onChange={(e) => setze({ [d.key]: e.target.value })}>
          {d.optionen.map((o) => <option key={o.wert} value={o.wert}>{o.label}</option>)}
        </select>
        {d.hinweis && <small>{d.hinweis}</small>}
      </div>
    );
  const anzeige = (d.zeige ?? ((v: number) => fmt(v)))(wert) + (d.einheit ? ` ${d.einheit}` : '');
  const log = d.log;
  return (
    <div className="regler">
      <label htmlFor={id}>{d.label}<output htmlFor={id}>{anzeige}</output></label>
      <input
        id={id} type="range" aria-valuetext={anzeige}
        min={log ? Math.log10(d.min) : d.min} max={log ? Math.log10(d.max) : d.max} step={log ? 0.01 : (d.schritt ?? 'any')}
        value={log ? Math.log10(wert) : wert}
        onChange={(e) => setze({ [d.key]: log ? Number((10 ** Number(e.target.value)).toPrecision(3)) : Number(e.target.value) })}
      />
      {d.hinweis && <small>{d.hinweis}</small>}
    </div>
  );
}

/** Leerzeichen zwischen Zahl und Einheit: Dort soll der Messwert nicht umbrechen. */
const FEST = /(?<=[\d·]) (?=\S)/g;

export function SimStage({ def, werte, setze, onReset, neustart }: {
  def: SimDefinition; werte: Werte; setze: (w: Werte) => void; onReset: () => void; neustart: number;
}) {
  const [laeuft, setLaeuft] = useState(true);
  const [live, setLive] = useState<Messwert[]>([]);
  const [gemerkt, setGemerkt] = useState<Messwert[] | null>(null);
  const [tempo, setTempo] = useState(1);
  useEffect(() => { zeit.tempo = tempo; return () => { zeit.tempo = 1; }; }, [tempo]);
  const puffer = useRef<Messwert[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const melde = useCallback((m: Messwert[]) => { puffer.current = m; }, []);

  useEffect(() => {
    const t = setInterval(() => setLive((alt) => {
      const neu = puffer.current;
      return alt.length === neu.length && alt.every((a, i) => a.wert === neu[i].wert && a.label === neu[i].label) ? alt : neu;
    }), 160);
    return () => clearInterval(t);
  }, []);
  // Beim Zeichnen geleert und nicht im Effekt: Dessen Lauf käme nach der ersten Meldung der neuen Ansicht und würde sie löschen.
  const vorige = useRef(def);
  if (vorige.current !== def) { vorige.current = def; puffer.current = []; }
  useEffect(() => { setLive([]); setGemerkt(null); setLaeuft(true); setTempo(1); }, [def]);

  const messung = [...(def.werte?.(werte) ?? []), ...live];
  const { Ansicht } = def;
  const schritte = def.schritte?.(werte), s = Math.min(Number(werte.schritt ?? 0), (schritte?.length ?? 1) - 1);
  const gehe = (n: number) => { setLaeuft(false); setze({ schritt: n }); };
  return (
    <div className="buehne" ref={box}>
      <div className="buehne-bild">
        <div className="bild-inhalt"><Grenze key={def.modell}><Ansicht p={werte} setze={setze} laeuft={laeuft} neustart={neustart} melde={melde} /></Grenze></div>
        {schritte && <div className="schritt-text" aria-live="polite"><strong>{s + 1}. {schritte[s].titel}</strong><span>{schritte[s].text}</span></div>}
        <div className="werkzeuge">
          {!def.statisch && <button type="button" className="knopf klein haupt" onClick={() => setLaeuft(!laeuft)}>{laeuft ? 'Pause' : 'Start'}</button>}
          {schritte && <><button type="button" className="knopf klein" disabled={s === 0} onClick={() => gehe(s - 1)}>Schritt zurück</button><button type="button" className="knopf klein" disabled={s === schritte.length - 1} onClick={() => gehe(s + 1)}>Schritt weiter</button></>}
          {!def.statisch && <button type="button" className="knopf klein" aria-label={`Tempo ${fmt(tempo)}-fach, ändern`} onClick={() => setTempo(TEMPI[(TEMPI.indexOf(tempo) + 1) % TEMPI.length])}>Tempo {fmt(tempo)}×</button>}
          <button type="button" className="knopf klein" onClick={() => { onReset(); setLaeuft(true); }}>Zurücksetzen</button>
          <button type="button" className="knopf klein" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen())}>Vollbild</button>
        </div>
      </div>
      <div className="pult" role="group" aria-label="Regler und Messwerte" tabIndex={-1}>
        {def.params.filter((d) => d.key !== 'schritt').filter((d) => d.wenn?.(werte) ?? true).map((d) => <Regler key={d.key} d={d.name ? { ...d, label: d.name(werte) } : d} wert={werte[d.key]} setze={setze} />)}
        {def.hilfe && <p className="leise">{def.hilfe}</p>}
        {messung.length > 0 && (
          <div className="messwerte">
            <table>
              <thead><tr><th>Messwert</th>{gemerkt && <th style={{ textAlign: 'right' }}>Vorher</th>}<th style={{ textAlign: 'right' }}>{gemerkt ? 'Jetzt' : ''}</th></tr></thead>
              <tbody>
                {messung.map((m) => (
                  <tr key={m.label}>
                    <th scope="row">{m.label}</th>
                    {gemerkt && <td className="gemerkt">{gemerkt.find((g) => g.label === m.label)?.wert.replace(FEST, '\u00a0') ?? '–'}</td>}
                    <td>{m.wert.replace(FEST, '\u00a0')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button type="button" className="knopf klein" style={{ marginTop: '0.8rem' }} onClick={() => setGemerkt(gemerkt ? null : messung)}>
              {gemerkt ? 'Vergleich beenden' : 'Werte für Vergleich merken'}
            </button>
          </div>
        )}
      </div>
      <p className="modell"><strong>Vereinfachtes Modell</strong><span>{def.modell}</span></p>
    </div>
  );
}

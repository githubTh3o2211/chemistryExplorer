import { useMemo, useState } from 'react';
import type { Formel } from '../content/schema';
import { evaluate } from '../utils/expression';
import { fmt, parseNumber } from '../utils/format';
import { Inline, Tex } from './Text';

const alsText = (n: number) => (Math.abs(n) >= 1e6 || (n !== 0 && Math.abs(n) < 1e-3) ? n.toExponential().replace('+', '') : String(n)).replace('.', ',');

/** Formel mit Variablen, Gültigkeit, Beispiel und Rechner. */
export function FormelAnsicht({ f, titel = true }: { f: Formel; titel?: boolean }) {
  const eingaben = f.variablen.filter((v) => v.key && v.wert !== undefined);
  const [roh, setRoh] = useState<Record<string, string>>(() => Object.fromEntries(eingaben.map((v) => [v.key!, alsText(v.wert!)])));
  const ergebnis = useMemo(() => {
    if (!f.rechner) return null;
    try {
      return evaluate(f.rechner.ausdruck, Object.fromEntries(Object.entries(roh).map(([k, v]) => [k, parseNumber(v)]))) * f.rechner.faktor;
    } catch { return NaN; }
  }, [f, roh]);
  return (
    <div className="formel">
      {titel && <h3>{f.name}</h3>}
      <div className="formel-bild"><Tex block>{f.latex}</Tex></div>
      <div className="text"><p><Inline>{f.aussage}</Inline></p></div>
      <table className="tabelle">
        <thead><tr><th>Zeichen</th><th>Bedeutung</th><th>Einheit</th>{f.rechner && <th>Wert</th>}</tr></thead>
        <tbody>
          {f.variablen.map((v) => (
            <tr key={v.s}>
              <td><Tex>{v.s}</Tex></td><td><Inline>{v.name}</Inline></td><td><Inline>{v.einheit}</Inline></td>
              {f.rechner && (
                <td>{v.key && v.wert !== undefined && (
                  <input inputMode="decimal" aria-label={`Wert für ${v.name}`} value={roh[v.key]} aria-invalid={Number.isNaN(parseNumber(roh[v.key]))}
                    onChange={(e) => setRoh({ ...roh, [v.key!]: e.target.value })} />
                )}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {f.rechner && (
        <p className="ergebnis" aria-live="polite">
          <Tex>{f.rechner.s + ' ='}</Tex> <strong>{ergebnis === null || !Number.isFinite(ergebnis) ? 'nicht definiert' : fmt(ergebnis, 4)}</strong> <Inline>{f.rechner.einheit}</Inline>
          {(ergebnis === null || !Number.isFinite(ergebnis)) && <span className="leise"> Prüfe die Eingaben. Große und kleine Zahlen gehen als 6,02e23.</span>}
        </p>
      )}
      <dl className="fakten">
        <dt>Beispiel</dt><dd><Inline>{f.beispiel}</Inline></dd>
        <dt>Gültig, wenn</dt><dd><Inline>{f.gueltig}</Inline></dd>
      </dl>
    </div>
  );
}

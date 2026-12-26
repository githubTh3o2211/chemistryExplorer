import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { formeln } from 'virtual:formeln';
import { FormelAnsicht } from '../components/Formel';
import { Tex } from '../components/Text';
import { bereichById, bereiche, themaById } from '../content';
import { normal } from '../services/suche';

export default function Formeln() {
  const [param] = useSearchParams();
  const ziel = param.get('f');
  const [text, setText] = useState('');
  const [bereich, setBereich] = useState('');
  const [offen, setOffen] = useState<Set<string>>(() => new Set(ziel ? [ziel] : []));
  useEffect(() => { document.title = 'Formelsammlung | Chemistry Explorer'; }, []);
  useEffect(() => {
    if (!ziel) return;
    setText(''); setBereich(''); setOffen(new Set([ziel]));
    requestAnimationFrame(() => document.getElementById(`f-${ziel}`)?.scrollIntoView({ block: 'start' }));
  }, [ziel]);
  const liste = useMemo(() => {
    const q = normal(text).split(' ').filter(Boolean);
    return formeln.filter((f) => {
      if (bereich && f.bereich !== bereich) return false;
      const heu = normal([f.name, f.latex, f.aussage, f.variablen.map((v) => `${v.name} ${v.s} ${v.einheit}`).join(' '), themaById.get(f.thema)?.titel, bereichById.get(f.bereich)?.titel].join(' '));
      return q.every((w) => heu.includes(w));
    });
  }, [text, bereich]);
  return (
    <div className="seite">
      <h1>Formelsammlung</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>Klapp eine Formel auf, um jedes Zeichen erklärt zu bekommen und mit eigenen Werten zu rechnen.</p>
      <div className="filter">
        <input type="search" aria-label="Formeln durchsuchen" placeholder="Name, Größe oder Einheit, zum Beispiel Stoffmenge" value={text} onChange={(e) => setText(e.target.value)} />
        <select aria-label="Bereich" value={bereich} onChange={(e) => setBereich(e.target.value)}>
          <option value="">Alle Bereiche</option>
          {bereiche.filter((b) => formeln.some((f) => f.bereich === b.id)).map((b) => <option key={b.id} value={b.id}>{b.titel}</option>)}
        </select>
      </div>
      <p role="status" className="leise" style={{ marginBottom: '1rem' }}>{liste.length === 0 ? 'Keine Formel passt dazu. Lösche ein Wort oder wähle alle Bereiche.' : `${liste.length} von ${formeln.length} Formeln`}</p>
      <div className="formelliste">
        {liste.map((f) => (
          <details key={f.id} id={`f-${f.id}`} open={offen.has(f.id)} onToggle={(e) => { const auf = e.currentTarget.open; setOffen((s) => { if (s.has(f.id) === auf) return s; const n = new Set(s); if (auf) n.add(f.id); else n.delete(f.id); return n; }); }}>
            <summary><span><strong>{f.name}</strong><br /><span className="leise">{bereichById.get(f.bereich)?.titel}</span></span><span><Tex>{f.latex}</Tex></span></summary>
            {offen.has(f.id) && <><FormelAnsicht f={f} titel={false} /><p style={{ paddingBottom: '2rem' }}><Link className="knopf klein" to={`/thema/${f.thema}`}>Zum Thema {themaById.get(f.thema)?.titel}</Link></p></>}
          </details>
        ))}
      </div>
    </div>
  );
}

import { useEffect } from 'react';
import { Link } from 'react-router';
import { ThemenListe } from '../components/ThemenListe';
import { bereiche, themen } from '../content';

export default function Themen() {
  useEffect(() => { document.title = 'Alle Themen | Chemistry Explorer'; }, []);
  return (
    <div className="seite">
      <h1>Alle Themen</h1>
      <div className="verzeichnis">
        {bereiche.map((b) => (
          <section key={b.id}>
            <div><h2><Link to={`/bereich/${b.id}`}>{b.titel}</Link></h2><p className="leise" style={{ marginTop: '0.4rem' }}>{b.beschreibung}</p></div>
            <ThemenListe themen={themen.filter((t) => t.bereich === b.id)} />
          </section>
        ))}
      </div>
    </div>
  );
}

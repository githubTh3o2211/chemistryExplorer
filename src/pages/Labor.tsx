import { useEffect } from 'react';
import { Link } from 'react-router';
import { useFortschritt } from '../app/store';
import { bereiche, themen, ton } from '../content';

export default function Labor() {
  const { versuche } = useFortschritt();
  useEffect(() => { document.title = 'Labor | Chemistry Explorer'; }, []);
  const anzahl = themen.reduce((s, t) => s + t.simulationen.length, 0);
  return (
    <div className="seite">
      <h1>Labor</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>{anzahl} Versuchsaufbauten, alle mit eigenen Reglern und Messwerten. Zu jedem gibt es Aufträge, die dich zu einer Beobachtung führen.</p>
      <div className="verzeichnis">
        {bereiche.map((b) => (
          <section key={b.id}>
            <h2>{b.titel}</h2>
            <ul className="themenliste">
              {themen.filter((t) => t.bereich === b.id).flatMap((t) => t.simulationen.map((s, i) => (
                <li key={t.id + s.id}>
                  <Link to={`/thema/${t.id}?sim=${s.id}`} style={ton(b.id)}>
                    <span><strong>{s.titel}</strong><small>{i === 0 ? `Versuche: ${t.versuche.join(', ')}.` : `Gehört zu: ${t.titel}.`}{i === 0 && versuche[t.id]?.length ? ` Davon ausprobiert: ${versuche[t.id].length}.` : ''}</small></span>
                  </Link>
                </li>
              )))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

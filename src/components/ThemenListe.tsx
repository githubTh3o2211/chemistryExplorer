import { Link } from 'react-router';
import { useFortschritt } from '../app/store';
import { ton } from '../content';
import type { ThemaMeta } from '../content/schema';

export function ThemenListe({ themen }: { themen: ThemaMeta[] }) {
  const { quiz, besucht } = useFortschritt();
  return (
    <ul className="themenliste">
      {themen.map((t) => {
        const q = quiz[t.id];
        return (
          <li key={t.id}>
            <Link to={`/thema/${t.id}`} style={ton(t.bereich)}>
              <span>
                <strong>{t.titel}</strong>
                <small>{t.teaser}{q ? ` Test: ${q.richtig} von ${q.gesamt} richtig.` : besucht[t.id] ? ' Schon angesehen.' : ''}</small>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

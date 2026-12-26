import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { NichtGefunden } from '../app/App';
import { trennbar } from '../components/Text';
import { ThemenListe } from '../components/ThemenListe';
import { bereichById, bereiche, themaById, themen, ton } from '../content';

/** Bereiche mit einem eigenen großen Werkzeug */
const WERKZEUG: Record<string, [string, string]> = {
  periodensystem: ['/periodensystem', 'Periodensystem öffnen'], molekuele: ['/molekuele', 'Moleküle ansehen'], organik: ['/molekuele/ethanol', 'Organische Moleküle ansehen'],
  reaktionen: ['/reaktionen', 'Reaktionen abspielen'], berechnungen: ['/rechner', 'Rechner öffnen'],
};

export default function Bereich() {
  const b = bereichById.get(useParams().id ?? '');
  useEffect(() => { if (b) document.title = `${b.titel} | Chemistry Explorer`; }, [b]);
  if (!b) return <NichtGefunden />;
  const eigene = themen.filter((t) => t.bereich === b.id);
  const eigeneIds = new Set(eigene.map((t) => t.id));
  const nachbarn = [...new Set(eigene.flatMap((t) => t.verbindungen.map((v) => v.zu)))].filter((id) => !eigeneIds.has(id)).map((id) => themaById.get(id)!);
  const i = bereiche.indexOf(b), weiter = bereiche[(i + 1) % bereiche.length];
  return (
    <div className="seite" style={ton(b.id)}>
      <div className="thema-kopf"><div><div className="pfad"><Link to="/themen">Alle Themen</Link></div><h1>{trennbar(b.titel)}</h1></div><p className="vorspann">{b.beschreibung}</p></div>
      <ThemenListe themen={eigene} />
      {WERKZEUG[b.id] && <p><Link className="knopf haupt" to={WERKZEUG[b.id][0]}>{WERKZEUG[b.id][1]}</Link></p>}
      {nachbarn.length > 0 && <section className="block"><h2>Verwandte Themen</h2><ThemenListe themen={nachbarn} /></section>}
      <p style={{ marginTop: '3rem' }}><Link className="knopf" to={`/bereich/${weiter.id}`}>Nächster Bereich: {weiter.titel}</Link></p>
    </div>
  );
}

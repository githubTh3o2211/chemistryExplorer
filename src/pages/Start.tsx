import { Suspense, lazy, useEffect } from 'react';
import { Link } from 'react-router';
import { useFortschritt } from '../app/store';
import { SearchBox } from '../components/SearchBox';
import { ThemenListe } from '../components/ThemenListe';
import { REFERENZ, bereiche, lernpfade, themaById, themen, ton } from '../content';
import type { ThemaMeta } from '../content/schema';

const Eis = lazy(() => import('../components/Eis'));

const einstiege: [string, string, string][] = [
  ['Warum schwimmt Eis auf Wasser?', '/thema/zwischenmolekulare-kraefte', 'molekuele'],
  ['Was hält zwei Atome zusammen?', '/thema/atombindung', 'molekuele'],
  ['Wohin verschwinden die Atome beim Verbrennen?', '/reaktionen/methan', 'reaktionen'],
  ['Warum braucht ein Feuer einen Funken?', '/thema/aktivierungsenergie', 'reaktionen'],
  ['Wie sauer ist Cola?', '/thema/ph-wert', 'saeuren-basen'],
  ['Wie kommt der Strom in die Batterie?', '/thema/galvanische-zelle', 'elektrochemie'],
  ['Warum haben Edelsteine und Lösungen Farben?', '/thema/komplexe', 'anorganik'],
  ['Wie viele Teilchen sind in einem Glas Wasser?', '/thema/stoffmenge', 'berechnungen'],
];
const werkzeuge: [string, string, string, string][] = [
  ['/periodensystem', 'Periodensystem', '118 Elemente zum Filtern und Vergleichen, jedes mit eigenem Atommodell.', 'periodensystem'],
  ['/molekuele', 'Moleküle in 3D', 'Drehen, zoomen, Winkel und Polarität ablesen, vom Wasserstoff bis zum Koffein.', 'molekuele'],
  ['/reaktionen', 'Reaktionen abspielen', 'Sechs Reaktionen Schritt für Schritt. Kein Atom geht verloren.', 'reaktionen'],
  ['/rechner', 'Chemie-Rechner', 'Elf Rechner, die den ganzen Weg zeigen und nicht nur das Ergebnis.', 'berechnungen'],
];

export default function Start() {
  const { besucht, quiz } = useFortschritt();
  useEffect(() => { document.title = 'Chemistry Explorer'; }, []);
  const zuletzt = Object.entries(besucht).sort((a, b) => b[1] - a[1]).map(([id]) => themaById.get(id)).filter((t): t is ThemaMeta => !!t).slice(0, 3);
  const gesehen = themen.filter((t) => besucht[t.id]).length;
  const pfad = lernpfade.find((p) => p.themen.some((t) => besucht[t]) && p.themen.some((t) => !besucht[t])) ?? lernpfade[0];
  const naechstes = themaById.get(pfad.themen.find((t) => !besucht[t]) ?? pfad.themen[0])!;
  return (
    <>
      <section className="halle">
        <div className="halle-bild" aria-hidden="true"><Suspense fallback={null}><Eis /></Suspense></div>
        <div className="halle-text">
          <h1>Schmilz Eis. Spalte Wasser.</h1>
          <p className="vorspann">Ein Labor für alles, woraus die Welt besteht. Du veränderst, was du siehst, und verstehst dabei, warum es passiert. Fang gleich an: Beweg den Zeiger, er wärmt dieses Eisgitter auf.</p>
          <SearchBox schwebend />
          <Link className="knopf haupt" to="/reaktionen/wasser">Wasser entstehen lassen</Link>
        </div>
      </section>

      <section className="abschnitt" aria-labelledby="h-werkzeuge">
        <h2 id="h-werkzeuge">An die Geräte</h2>
        <ul className="themenliste">
          {werkzeuge.map(([to, name, info, b]) => <li key={to}><Link to={to} style={ton(b)}><span><strong>{name}</strong><small>{info}</small></span></Link></li>)}
        </ul>
      </section>

      <section className="abschnitt" aria-labelledby="h-stand">
        <h2 id="h-stand">{gesehen ? 'Hier geht es weiter' : 'Dein erster Lernpfad'}</h2>
        <div className="stand">
          <div>
            <label htmlFor="stand">{gesehen} von {themen.length} Themen angesehen, {Object.keys(quiz).length} Tests abgeschlossen</label>
            <progress id="stand" value={gesehen} max={themen.length} />
          </div>
          <p>Lernpfad „{pfad.titel}“, als Nächstes: <Link to={`/thema/${naechstes.id}`}>{naechstes.titel}</Link></p>
          <div className="reihe"><Link className="knopf haupt" to={`/thema/${naechstes.id}`}>{gesehen ? 'Weiterlernen' : 'Loslegen'}</Link><Link className="knopf" to="/lernen">Alle Lernpfade und Tests</Link></div>
        </div>
      </section>

      <section className="abschnitt" aria-labelledby="h-bereiche">
        <h2 id="h-bereiche">Zehn Bereiche, ein Spektrum</h2>
        <p className="vorspann">Jede Linie führt in einen Bereich der Chemie, vom einzelnen Atom bis zur Batterie.</p>
      </section>
      <ul className="spektrum" style={{ marginTop: '1.8rem' }}>
        {bereiche.map((b) => <li key={b.id}><Link to={`/bereich/${b.id}`} style={ton(b.id)}><span>{b.titel}</span></Link></li>)}
      </ul>

      <section className="abschnitt" aria-labelledby="h-fragen">
        <h2 id="h-fragen">Finde es selbst heraus</h2>
        <ul className="fragenliste">{einstiege.map(([frage, to, b]) => <li key={to}><Link to={to} style={ton(b)}>{frage}</Link></li>)}</ul>
      </section>

      {zuletzt.length > 0 && <section className="abschnitt" aria-labelledby="h-zuletzt"><h2 id="h-zuletzt">Zuletzt angesehen</h2><ThemenListe themen={zuletzt} /></section>}
      <section className="abschnitt" aria-labelledby="h-weiter">
        <h2 id="h-weiter">{zuletzt.length ? 'Das passt dazu' : 'Gute Einstiege'}</h2>
        <ThemenListe themen={empfehlungen(besucht)} />
      </section>
    </>
  );
}

/** Vorschläge: Nachbarn der zuletzt besuchten Themen, danach die Referenzthemen. */
export function empfehlungen(besucht: Record<string, number>, max = 3): ThemaMeta[] {
  const reihenfolge = Object.entries(besucht).sort((a, b) => b[1] - a[1]).slice(0, 4).flatMap(([id]) => themaById.get(id)?.verbindungen.map((v) => v.zu) ?? []);
  const ids = [...new Set([...reihenfolge, ...REFERENZ, ...themen.map((t) => t.id)])].filter((id) => !besucht[id]);
  return ids.map((id) => themaById.get(id)).filter((t): t is ThemaMeta => !!t).slice(0, max);
}

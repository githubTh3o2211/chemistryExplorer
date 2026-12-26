import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router';
import { SearchBox } from '../components/SearchBox';
import Start from '../pages/Start';
import { aendere, istSpeicherbar, useFortschritt } from './store';

const Periodensystem = lazy(() => import('../modules/periodic-table/Periodensystem'));
const ElementSeite = lazy(() => import('../modules/periodic-table/ElementSeite'));
const Molekuele = lazy(() => import('../modules/molecules/Molekuele'));
const Reaktionen = lazy(() => import('../modules/reactions/Reaktionen'));
const Rechner = lazy(() => import('../modules/calculations/Rechner'));
const Lernen = lazy(() => import('../pages/Lernen'));
const Themen = lazy(() => import('../pages/Themen'));
const Bereich = lazy(() => import('../pages/Bereich'));
const Thema = lazy(() => import('../pages/Thema'));
const Landkarte = lazy(() => import('../pages/Landkarte'));
const Labor = lazy(() => import('../pages/Labor'));
const Formeln = lazy(() => import('../pages/Formeln'));
const Wissen = lazy(() => import('../pages/Wissen'));

const links = [['/themen', 'Themen'], ['/periodensystem', 'Periodensystem'], ['/molekuele', 'Moleküle'], ['/reaktionen', 'Reaktionen'], ['/rechner', 'Rechner'], ['/labor', 'Labor'], ['/lernen', 'Lernen'], ['/wissen', 'Wissen']];

class SeitenGrenze extends Component<{ children: ReactNode; pfad: string }, { pfad: string | null }> {
  state = { pfad: null };
  static getDerivedStateFromError() { return { pfad: '' }; }
  componentDidCatch(e: unknown) { console.error(e); }
  componentDidUpdate(alt: { pfad: string }) { if (alt.pfad !== this.props.pfad && this.state.pfad !== null) this.setState({ pfad: null }); }
  render() {
    return this.state.pfad === null ? this.props.children : (
      <div className="seite" style={{ display: 'grid', gap: '1rem' }}>
        <h1>Diese Seite ließ sich nicht laden</h1>
        <p className="vorspann">Prüfe, ob der lokale Server noch läuft, und lade die Seite neu.</p>
        <div><button type="button" className="knopf haupt" onClick={() => location.reload()}>Seite neu laden</button></div>
      </div>
    );
  }
}

export function App() {
  const [menue, setMenue] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [sucheOffen, setSucheOffen] = useState(false);
  const { pathname } = useLocation();
  const { qualitaet, darstellung } = useFortschritt();

  useEffect(() => { setMenue(false); scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const tippt = (e.target as HTMLElement).closest?.('input, textarea, select');
      if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !tippt)) { e.preventDefault(); setSucheOffen(true); }
    };
    addEventListener('keydown', taste);
    return () => removeEventListener('keydown', taste);
  }, []);
  useEffect(() => { if (sucheOffen) dialog.current?.showModal(); else dialog.current?.close(); }, [sucheOffen]);

  return (
    <>
      <a className="sprung" href="#inhalt">Zum Inhalt springen</a>
      <header className="kopf">
        <Link to="/" className="marke">
          <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M6 23 16 13l10 10" fill="none" stroke="var(--leise)" strokeWidth="2" /><circle cx="16" cy="12" r="6" fill="#f5b94a" /><circle cx="5.5" cy="23" r="3.6" fill="var(--ton)" /><circle cx="26.5" cy="23" r="3.6" fill="var(--ton)" /></svg>
          Chemistry Explorer
        </Link>
        <nav className={menue ? 'offen' : ''} id="hauptmenue" aria-label="Hauptmenü">
          {links.map(([to, name]) => <NavLink key={to} to={to} onClick={() => setMenue(false)}>{name}</NavLink>)}
        </nav>
        <button type="button" className="knopf klein" aria-label={darstellung === 'hell' ? 'Dunkle Darstellung einschalten' : 'Helle Darstellung einschalten'} onClick={() => aendere({ darstellung: darstellung === 'hell' ? 'dunkel' : 'hell' })}>{darstellung === 'hell' ? 'Dunkel' : 'Hell'}</button>
        <button type="button" className="knopf klein" onClick={() => setSucheOffen(true)} aria-keyshortcuts="Control+K /">Suchen</button>
        <button type="button" className="knopf klein menue-knopf" aria-expanded={menue} aria-controls="hauptmenue" onClick={() => setMenue(!menue)}>Menü</button>
      </header>
      <dialog ref={dialog} className="suchdialog" aria-label="Suche" onClose={() => setSucheOffen(false)} onClick={(e) => e.target === dialog.current && setSucheOffen(false)}>
        {sucheOffen && <SearchBox autoFocus onDone={() => setSucheOffen(false)} />}
        <div className="reihe" style={{ marginTop: '0.8rem', justifyContent: 'flex-end' }}><button type="button" className="knopf klein" onClick={() => setSucheOffen(false)}>Suche schließen</button></div>
      </dialog>
      <main id="inhalt" tabIndex={-1} style={{ outline: 'none' }}>
        <SeitenGrenze pfad={pathname}>
          <Suspense fallback={<div className="seite" role="status">Wird geladen …</div>}>
            <Routes>
              <Route path="/" element={<Start />} />
              <Route path="/themen" element={<Themen />} />
              <Route path="/periodensystem" element={<Periodensystem />} />
              <Route path="/element/:symbol" element={<ElementSeite />} />
              <Route path="/molekuele/:id?" element={<Molekuele />} />
              <Route path="/reaktionen/:id?" element={<Reaktionen />} />
              <Route path="/rechner/:id?" element={<Rechner />} />
              <Route path="/lernen" element={<Lernen />} />
              <Route path="/bereich/:id" element={<Bereich />} />
              <Route path="/thema/:id" element={<Thema />} />
              <Route path="/landkarte" element={<Landkarte />} />
              <Route path="/labor" element={<Labor />} />
              <Route path="/formeln" element={<Formeln />} />
              <Route path="/wissen" element={<Wissen />} />
              <Route path="*" element={<NichtGefunden />} />
            </Routes>
          </Suspense>
        </SeitenGrenze>
      </main>
      <footer className="fuss">
        <p>{istSpeicherbar() ? 'Dein Fortschritt liegt nur auf diesem Rechner, im Projektordner.' : 'Der lokale Server speichert gerade nicht. Dein Fortschritt gilt nur für diese Sitzung.'}</p>
        <nav aria-label="Weitere Seiten" className="reihe"><Link to="/formeln">Formelsammlung</Link><Link to="/landkarte">Landkarte</Link><Link to="/wissen#quellen">Datenquellen</Link></nav>
        <label className="schalter"><input type="checkbox" checked={qualitaet === 'reduziert'} onChange={(e) => aendere({ qualitaet: e.target.checked ? 'reduziert' : 'hoch' })} />Einfachere Grafik für langsame Rechner</label>
      </footer>
    </>
  );
}

export function NichtGefunden() {
  return (
    <div className="seite" style={{ display: 'grid', gap: '1.2rem' }}>
      <h1>Diese Seite gibt es nicht</h1>
      <p className="vorspann">Vielleicht findest du dein Thema über die Suche oder im Verzeichnis.</p>
      <div className="reihe"><Link className="knopf haupt" to="/themen">Alle Themen ansehen</Link></div>
    </div>
  );
}

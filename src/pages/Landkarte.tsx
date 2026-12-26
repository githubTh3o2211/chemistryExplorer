import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type SimulationNodeDatum } from 'd3-force';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { bereichById, themaById, themen, ton } from '../content';

interface Knoten extends SimulationNodeDatum { id: string; x: number; y: number }
const B = 1100, H = 780;

function karte() {
  const nodes: Knoten[] = themen.map((t, i) => ({ id: t.id, x: B / 2 + Math.cos(i * 2.4) * (60 + i * 11), y: H / 2 + Math.sin(i * 2.4) * (50 + i * 8) }));
  const paare = new Map<string, { a: string; b: string; warum: string }>();
  for (const t of themen) for (const v of t.verbindungen) {
    const k = [t.id, v.zu].sort().join('|');
    if (!paare.has(k)) paare.set(k, { a: t.id, b: v.zu, warum: v.warum });
  }
  const kanten = [...paare.values()];
  forceSimulation(nodes)
    .force('link', forceLink<Knoten, any>(kanten.map((k) => ({ source: k.a, target: k.b }))).id((d) => d.id).distance(125).strength(0.35))
    .force('ladung', forceManyBody().strength(-620))
    .force('x', forceX(B / 2).strength(0.075)).force('y', forceY(H / 2).strength(0.13))
    .force('platz', forceCollide(58))
    .stop().tick(420);
  const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (const n of nodes) { n.x = 125 + ((n.x - x0) / (x1 - x0)) * (B - 250); n.y = 40 + ((n.y - y0) / (y1 - y0)) * (H - 100); }
  return { nodes, kanten, pos: new Map(nodes.map((n) => [n.id, n])) };
}

export default function Landkarte() {
  const { nodes, kanten, pos } = useMemo(karte, []);
  const [suche, setSuche] = useSearchParams();
  const wahl = suche.get('t') && pos.has(suche.get('t')!) ? suche.get('t')! : 'atombindung';
  const [schwebt, setSchwebt] = useState<string | null>(null);
  const navigate = useNavigate();
  useEffect(() => { document.title = 'Landkarte | Chemistry Explorer'; }, []);
  const rahmen = useRef<HTMLDivElement>(null);
  // Auf schmalen Bildschirmen lässt sich die Karte schieben. Das gewählte Thema rückt in die Mitte.
  useEffect(() => { const r = rahmen.current!; r.scrollLeft = (pos.get(wahl)!.x / B) * r.scrollWidth - r.clientWidth / 2; }, [wahl, pos]);
  const fokus = schwebt ?? wahl;
  const nah = kanten.filter((k) => k.a === fokus || k.b === fokus);
  const nachbarn = new Set([fokus, ...nah.flatMap((k) => [k.a, k.b])]);
  const t = themaById.get(wahl)!;
  const eigene = kanten.filter((k) => k.a === wahl || k.b === wahl);
  return (
    <div className="seite">
      <h1>Wie alles zusammenhängt</h1>
      <p className="vorspann" style={{ marginTop: '1rem' }}>Wähle ein Thema und sieh, womit es verbunden ist. Ein Doppelklick öffnet es.</p>
      <div className="karte">
        <div className="karte-rahmen" ref={rahmen}>
          <svg viewBox={`0 0 ${B} ${H}`} role="group" aria-label="Wissenslandkarte">
            {kanten.map((k) => { const a = pos.get(k.a)!, b = pos.get(k.b)!; const an = nah.includes(k); return <line key={k.a + k.b} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={an ? 'an' : 'aus'} />; })}
            {nodes.map((n) => {
              const th = themaById.get(n.id)!;
              return (
                <g key={n.id} role="button" tabIndex={0} aria-pressed={wahl === n.id} aria-label={th.titel} transform={`translate(${n.x} ${n.y})`} style={ton(th.bereich)}
                  className={`knoten${nachbarn.has(n.id) ? '' : ' aus'}${wahl === n.id ? ' gewaehlt' : ''}`}
                  onPointerEnter={() => setSchwebt(n.id)} onPointerLeave={() => setSchwebt(null)} onClick={() => setSuche({ t: n.id }, { replace: true })}
                  onDoubleClick={() => navigate(`/thema/${n.id}`)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSuche({ t: n.id }, { replace: true }); } }}>
                  <rect className="fang" x={-60} y={-20} width={120} height={58} /><circle r={wahl === n.id ? 14 : 10} /><text y={30} textAnchor="middle">{th.titel}</text>
                </g>
              );
            })}
          </svg>
        </div>
        <aside aria-live="polite" style={ton(t.bereich)}>
          <div className="pfad">{bereichById.get(t.bereich)!.titel}</div>
          <h2>{t.titel}</h2>
          <p>{t.teaser}</p>
          <div><Link className="knopf haupt" to={`/thema/${t.id}`}>Thema öffnen</Link></div>
          <h3>Verbunden mit</h3>
          <ul>{eigene.map((k) => { const z = themaById.get(k.a === wahl ? k.b : k.a)!; return <li key={z.id}><Link to={`/landkarte?t=${z.id}`} replace>{z.titel}</Link><br /><span className="leise">{k.warum}</span></li>; })}</ul>
        </aside>
      </div>
    </div>
  );
}

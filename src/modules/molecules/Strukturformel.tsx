import { useMemo, type CSSProperties } from 'react';
import { nachbarn } from '../../chemistry/molekuel';
import { atomFarbe } from '../../data/elemente';
import type { Molekuel } from '../../data/molekuele';

/** Bereitet die 2D-Koordinaten auf: welche Atome sichtbar sind, wie viele H an ein Heteroatom geschrieben werden, Bildausschnitt. */
function aufbau(m: Molekuel, alle: boolean) {
  // Skelettformel nur mit mindestens zwei Kohlenstoffatomen, sonst bliebe nichts übrig
  const skelett = !alle && m.el.filter((e) => e === 'C').length >= 2;
  const nb = m.el.map((_, i) => nachbarn(m, i));
  const sicht = m.el.map((e, i) => !(skelett && e === 'H' && nb[i].length === 1));
  const hz = m.el.map((e, i) => (skelett && e !== 'C' && e !== 'H' ? nb[i].filter(({ j }) => m.el[j] === 'H').length : 0));
  const laengen = m.bindungen.map(([x, y]) => Math.hypot(m.flach[x][0] - m.flach[y][0], m.flach[x][1] - m.flach[y][1]));
  const L = laengen.length ? laengen.reduce((a, b) => a + b, 0) / laengen.length : 1, k = 44 / L;
  const p = m.flach.map(([x, y]) => [x * k, -y * k]), S = p.filter((_, i) => sicht[i]);
  const x0 = Math.min(...S.map((q) => q[0])) - 40, x1 = Math.max(...S.map((q) => q[0])) + 40, y0 = Math.min(...S.map((q) => q[1])) - 34, y1 = Math.max(...S.map((q) => q[1])) + 34;
  return { skelett, nb, hz, sicht, p, box: [x0, y0, x1 - x0, y1 - y0] };
}

/** Strukturformel als SVG. `alle`: jedes Atom als Symbol. Sonst Skelettformel: C und daran hängende H entfallen. */
export function Strukturformel({ m, alle, hell }: { m: Molekuel; alle: boolean; hell?: Set<number> }) {
  const b = useMemo(() => aufbau(m, alle), [m, alle]);
  const zeigt = (i: number) => !(b.skelett && m.el[i] === 'C');
  return (
    <svg className="struktur" viewBox={b.box.join(' ')} style={{ maxWidth: `${Math.max(180, b.box[2] * 1.25)}px` }} role="img" aria-label={`${b.skelett ? 'Skelettformel' : 'Strukturformel'} von ${m.name}`}>
      {m.bindungen.map(([x, y, o, keil], i) => {
        if (!b.sicht[x] || !b.sicht[y]) return null;
        const [ax, ay] = b.p[x], [bx, by] = b.p[y], l = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / l, dy = (by - ay) / l;
        const ra = zeigt(x) ? 11 : 0, rb = zeigt(y) ? 11 : 0, Ax = ax + dx * ra, Ay = ay + dy * ra, Bx = bx - dx * rb, By = by - dy * rb;
        const an = hell?.has(x) && hell.has(y) ? 'an' : undefined;
        if (o === 1 && keil === 1) return <polygon key={i} className={an} points={`${Ax},${Ay} ${Bx - dy * 4.5},${By + dx * 4.5} ${Bx + dy * 4.5},${By - dx * 4.5}`} />;
        if (o === 1 && keil === 6) return <g key={i} className={an}>{[0, 1, 2, 3, 4, 5].map((q) => { const t = (q + 0.5) / 6, X = Ax + (Bx - Ax) * t, Y = Ay + (By - Ay) * t, h = 4.5 * t; return <line key={q} x1={X - dy * h} y1={Y + dx * h} x2={X + dy * h} y2={Y - dx * h} />; })}</g>;
        const versatz = o === 1 ? [0] : o === 2 ? [-2.6, 2.6] : [-4.6, 0, 4.6];
        return <g key={i} className={an}>{versatz.map((q) => <line key={q} x1={Ax - dy * q} y1={Ay + dx * q} x2={Bx - dy * q} y2={By + dx * q} />)}</g>;
      })}
      {m.el.map((e, i) => {
        if (!b.sicht[i] || !zeigt(i)) return null;
        const [x, y] = b.p[i], n = b.hz[i], q = m.ladung?.[i];
        // Hängt das Atom rechts an der Kette, steht das H links davon nicht im Weg, sonst wird es vorangestellt (HO statt OH)
        const links = n > 0 && b.nb[i].filter(({ j }) => b.sicht[j]).reduce((s, { j }) => s + b.p[j][0] - x, 0) > 6;
        const farbe = { '--atom': e === 'C' || e === 'H' ? 'var(--text)' : atomFarbe(e) } as CSSProperties;
        const zahl = n > 1 ? <tspan fontSize="11" dy="4">{n}</tspan> : null;
        return (
          <g key={i} className={hell?.has(i) ? 'atom an' : 'atom'}>
            <text x={x} y={y + 6} textAnchor={n ? (links ? 'end' : 'start') : 'middle'} dx={n ? (links ? 6 : -6) : 0} style={farbe}>
              {links ? <>H{zahl}<tspan dy={n > 1 ? -4 : 0}>{e}</tspan></> : <>{e}{n > 0 && 'H'}{n > 0 && zahl}</>}
              {q ? <tspan fontSize="11" dy="-7">{Math.abs(q) > 1 ? Math.abs(q) : ''}{q > 0 ? '+' : '−'}</tspan> : null}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

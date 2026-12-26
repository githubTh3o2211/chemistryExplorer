import { NA, R, T0, Vm, pKw } from '../../chemistry/constants';
import { gleicheAus, istAusgeglichen, leseGleichung, massenanteile, molareMasse, schoen, schoeneGleichung, summe, texFormel, texGleichung, zaehle, type Gleichung } from '../../chemistry/formel';
import { berechnePH, einstufung } from '../../chemistry/saeure-base';
import { elementVon, masseVon } from '../../data/elemente';
import { fmt, parseNumber } from '../../utils/format';

export type Eingaben = Record<string, string>;
export interface Feld { key: string; label: string; einheit?: string; start: string; art?: 'zahl' | 'text'; hinweis?: string; /** Auswahlliste, kann von anderen Feldern abhängen */ optionen?: (e: Eingaben) => { wert: string; label: string }[]; wenn?: (e: Eingaben) => boolean }
export interface Schritt { text: string; latex?: string }
/** Der Lösungsweg hat immer dieselben sieben Teile. Formel, Einsetzen und Schritte sind LaTeX, Texte dürfen $…$ enthalten. */
export interface Loesung { gegeben: string[]; gesucht: string; formel: string; einsetzen: string; schritte: Schritt[]; ergebnis: string; /** Zahlenwert des Ergebnisses für Tests und Weiterverwendung */ wert: number; erklaerung: string }
export interface Rechner { id: string; titel: string; kurz: string; thema: string; felder: Feld[]; loese: (e: Eingaben) => Loesung }

const HOCH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** Zahl für LaTeX in deutscher Schreibweise: 1{,}23 oder 6{,}02\cdot 10^{23} */
export const tz = (x: number, stellen = 4) => {
  const s = fmt(x, stellen), m = /^(.+) · 10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)$/.exec(s);
  const zahl = (t: string) => t.replace('−', '-').replace(',', '{,}').replace(/\./g, '\\,');
  return m ? `${zahl(m[1])}\\cdot 10^{${m[2].replace(/./g, (c) => (c === '⁻' ? '-' : String(HOCH.indexOf(c))))}}` : zahl(s);
};
const u = (s: string) => `\\ \\mathrm{${s}}`;
const GMOL = u('g/mol'), MOLL = u('mol/L');

/** Liest eine Zahl und meldet verständlich, was fehlt. */
function zahl(e: Eingaben, f: Feld, regel: 'positiv' | 'beliebig' = 'positiv') {
  const x = parseNumber(e[f.key] ?? '');
  if (Number.isNaN(x)) throw new Error(`Bitte gib bei „${f.label}“ eine Zahl ein, zum Beispiel ${f.start}.`);
  if (!Number.isFinite(x)) throw new Error(`Der Wert bei „${f.label}“ ist zu groß.`);
  if (regel === 'positiv' && x <= 0) throw new Error(`Der Wert bei „${f.label}“ muss größer als null sein.`);
  return x;
}
const wahl = (key: string, label: string, optionen: [string, string][]): Feld => ({ key, label, start: optionen[0][0], optionen: () => optionen.map(([wert, l]) => ({ wert, label: l })) });
const ist = (key: string, ...werte: string[]) => (e: Eingaben) => werte.includes(e[key]);
const formelFeld = (start: string, wenn?: Feld['wenn']): Feld => ({ key: 'formel', label: 'Formel des Stoffs', start, art: 'text', hinweis: 'Zum Beispiel H2O, Ca(OH)2 oder CuSO4·5H2O', wenn });
const liter = (mL: number) => mL / 1000;
/** Rechenweg der molaren Masse als LaTeX-Zeilen */
const texMolmasse = (f: string) => {
  const z = Object.entries(zaehle(f)), mal = (n: number) => (n > 1 ? `${n}\\cdot ` : '');
  return { zeichen: `M = ${z.map(([s, n]) => `${mal(n)}M(\\mathrm{${s}})`).join(' + ')}`, zahlen: `M = ${z.map(([s, n]) => mal(n) + tz(masseVon(s), 5)).join(' + ')}`, M: molareMasse(f) };
};
const mitMolmasse = (f: string): Schritt => { const t = texMolmasse(f); return { text: `Zuerst die molare Masse von ${schoen(f)} aus den Atommassen bestimmen.`, latex: `${t.zahlen} = ${tz(t.M, 5)}${GMOL}` }; };
const erg = (x: number, einheit: string, stellen = 4) => `${fmt(x, stellen)} ${einheit}`;

/* ---------- 1 Stoffmenge ---------- */
const sm: Feld[] = [wahl('art', 'Gesucht', [['n', 'Stoffmenge n'], ['m', 'Masse m'], ['M', 'Molare Masse M']]), formelFeld('H2O', ist('art', 'n', 'm')), { key: 'm', label: 'Masse', einheit: 'g', start: '36', wenn: ist('art', 'n', 'M') }, { key: 'n', label: 'Stoffmenge', einheit: 'mol', start: '2', wenn: ist('art', 'm', 'M') }];
const stoffmenge: Rechner = {
  id: 'stoffmenge', titel: 'Stoffmenge', kurz: 'Masse, Stoffmenge und molare Masse umrechnen', thema: 'stoffmenge', felder: sm,
  loese(e) {
    const erklaerung = 'Die molare Masse sagt, wie viel Gramm ein Mol eines Stoffs wiegt. Teilst du die Masse durch die molare Masse, weißt du, wie viele Mol du hast. So zählst du Teilchen durch Wiegen.';
    if (e.art === 'M') {
      const m = zahl(e, sm[2]), n = zahl(e, sm[3]), M = m / n;
      return { gegeben: [`$m = ${tz(m)}${u('g')}$`, `$n = ${tz(n)}${u('mol')}$`], gesucht: 'Molare Masse $M$', formel: 'M = \\frac{m}{n}', einsetzen: `M = \\frac{${tz(m)}${u('g')}}{${tz(n)}${u('mol')}}`, schritte: [{ text: 'Masse durch Stoffmenge teilen. Aus Gramm und Mol wird Gramm pro Mol.', latex: `M = ${tz(M)}${GMOL}` }], ergebnis: erg(M, 'g/mol'), wert: M, erklaerung: 'Mit der molaren Masse kannst du einen unbekannten Stoff eingrenzen: Vergleiche sie mit den Werten bekannter Verbindungen.' };
    }
    const f = e.formel, M = molareMasse(f);
    if (e.art === 'm') {
      const n = zahl(e, sm[3]), m = n * M;
      return { gegeben: [`Stoff: $${texFormel(f)}$`, `$n = ${tz(n)}${u('mol')}$`], gesucht: 'Masse $m$', formel: 'm = n \\cdot M', einsetzen: `m = ${tz(n)}${u('mol')} \\cdot ${tz(M, 5)}${GMOL}`, schritte: [mitMolmasse(f), { text: 'Stoffmenge mal molare Masse. Mol kürzt sich weg.', latex: `m = ${tz(m)}${u('g')}` }], ergebnis: erg(m, 'g'), wert: m, erklaerung };
    }
    const m = zahl(e, sm[2]), n = m / M;
    return { gegeben: [`Stoff: $${texFormel(f)}$`, `$m = ${tz(m)}${u('g')}$`], gesucht: 'Stoffmenge $n$', formel: 'n = \\frac{m}{M}', einsetzen: `n = \\frac{${tz(m)}${u('g')}}{${tz(M, 5)}${GMOL}}`, schritte: [mitMolmasse(f), { text: 'Masse durch molare Masse teilen. Gramm kürzt sich weg.', latex: `n = ${tz(n)}${u('mol')}` }], ergebnis: erg(n, 'mol'), wert: n, erklaerung };
  },
};

/* ---------- 2 Molare Masse ---------- */
const molmasse: Rechner = {
  id: 'molare-masse', titel: 'Molare Masse', kurz: 'Aus einer Formel die molare Masse berechnen', thema: 'stoffmenge', felder: [formelFeld('Ca(OH)2')],
  loese(e) {
    const t = texMolmasse(e.formel), a = massenanteile(e.formel), name = (s: string) => elementVon.get(s)!.name;
    return {
      gegeben: [`Formel: $${texFormel(e.formel)}$`, 'Atommassen aus dem Periodensystem'], gesucht: 'Molare Masse $M$', formel: 'M = \\sum_i N_i \\cdot M_i', einsetzen: t.zeichen,
      schritte: [{ text: `Atome zählen: ${a.map((x) => `${x.n}-mal ${name(x.symbol)}`).join(', ')}.` }, ...a.map((x) => ({ text: `Anteil von ${name(x.symbol)}`, latex: `${x.n} \\cdot ${tz(masseVon(x.symbol), 5)}${GMOL} = ${tz(x.masse, 5)}${GMOL}` })), { text: 'Alles zusammenzählen.', latex: `M = ${tz(t.M, 5)}${GMOL}` }],
      ergebnis: erg(t.M, 'g/mol', 5), wert: t.M, erklaerung: `Ein Mol ${schoen(e.formel)} wiegt ${fmt(t.M, 5)} Gramm. Ein einzelnes Teilchen wiegt im Mittel dieselbe Zahl in der atomaren Einheit u. Bei stark radioaktiven Elementen steht statt der mittleren Masse die Massenzahl des langlebigsten Isotops.`,
    };
  },
};

/* ---------- 3 Teilchenzahl ---------- */
const tn: Feld[] = [wahl('art', 'Gesucht', [['N', 'Teilchenzahl N'], ['n', 'Stoffmenge n']]), { key: 'n', label: 'Stoffmenge', einheit: 'mol', start: '0,5', wenn: ist('art', 'N') }, { key: 'N', label: 'Teilchenzahl', start: '1,2e24', hinweis: 'Zehnerpotenzen als 1,2e24', wenn: ist('art', 'n') }];
const teilchen: Rechner = {
  id: 'teilchenzahl', titel: 'Teilchenzahl', kurz: 'Zwischen Mol und Anzahl der Teilchen umrechnen', thema: 'stoffmenge', felder: tn,
  loese(e) {
    const k = `6{,}022\\cdot 10^{23}${u('mol^{-1}')}`;
    if (e.art === 'n') {
      const N = zahl(e, tn[2]), n = N / NA;
      return { gegeben: [`$N = ${tz(N)}$`, `$N_A = ${k}$`], gesucht: 'Stoffmenge $n$', formel: 'n = \\frac{N}{N_A}', einsetzen: `n = \\frac{${tz(N)}}{${k}}`, schritte: [{ text: 'Durch die Avogadro-Konstante teilen. Bei Zehnerpotenzen ziehst du die Hochzahlen voneinander ab.', latex: `n = ${tz(n)}${u('mol')}` }], ergebnis: erg(n, 'mol'), wert: n, erklaerung: 'Ein Mol ist einfach eine Anzahl, so wie ein Dutzend. Nur ist sie viel größer.' };
    }
    const n = zahl(e, tn[1]), N = n * NA;
    return { gegeben: [`$n = ${tz(n)}${u('mol')}$`, `$N_A = ${k}$`], gesucht: 'Teilchenzahl $N$', formel: 'N = n \\cdot N_A', einsetzen: `N = ${tz(n)}${u('mol')} \\cdot ${k}`, schritte: [{ text: 'Multiplizieren. Mol und pro Mol heben sich auf, übrig bleibt eine reine Anzahl.', latex: `N = ${tz(N)}` }], ergebnis: `${fmt(N, 4)} Teilchen`, wert: N, erklaerung: 'Ein Mol enthält immer dieselbe Anzahl Teilchen, egal um welchen Stoff es geht. Seit 2019 ist diese Zahl exakt festgelegt.' };
  },
};

/* ---------- 4 Konzentration ---------- */
const kz: Feld[] = [wahl('art', 'Gesucht', [['c', 'Konzentration c'], ['n', 'Stoffmenge n'], ['V', 'Volumen V']]), { key: 'n', label: 'Stoffmenge', einheit: 'mol', start: '0,25', wenn: ist('art', 'c', 'V') }, { key: 'V', label: 'Volumen der Lösung', einheit: 'mL', start: '500', wenn: ist('art', 'c', 'n') }, { key: 'c', label: 'Konzentration', einheit: 'mol/L', start: '0,5', wenn: ist('art', 'n', 'V') }];
const inLiter = (V: number): Schritt => ({ text: 'Milliliter in Liter umrechnen.', latex: `V = ${tz(V)}${u('mL')} = ${tz(liter(V))}${u('L')}` });
const konzentration: Rechner = {
  id: 'konzentration', titel: 'Konzentration', kurz: 'Stoffmenge, Volumen und Stoffmengenkonzentration', thema: 'konzentration', felder: kz,
  loese(e) {
    const erklaerung = 'Die Konzentration sagt, wie dicht die Teilchen in der Lösung sitzen. Gemeint ist das Volumen der fertigen Lösung und nicht das des Wassers, das du hineingibst.';
    if (e.art === 'n') {
      const c = zahl(e, kz[3]), V = zahl(e, kz[2]), n = c * liter(V);
      return { gegeben: [`$c = ${tz(c)}${MOLL}$`, `$V = ${tz(V)}${u('mL')}$`], gesucht: 'Stoffmenge $n$', formel: 'n = c \\cdot V', einsetzen: `n = ${tz(c)}${MOLL} \\cdot ${tz(liter(V))}${u('L')}`, schritte: [inLiter(V), { text: 'Multiplizieren. Liter kürzt sich weg.', latex: `n = ${tz(n)}${u('mol')}` }], ergebnis: erg(n, 'mol'), wert: n, erklaerung };
    }
    if (e.art === 'V') {
      const c = zahl(e, kz[3]), n = zahl(e, kz[1]), V = n / c;
      return { gegeben: [`$n = ${tz(n)}${u('mol')}$`, `$c = ${tz(c)}${MOLL}$`], gesucht: 'Volumen $V$', formel: 'V = \\frac{n}{c}', einsetzen: `V = \\frac{${tz(n)}${u('mol')}}{${tz(c)}${MOLL}}`, schritte: [{ text: 'Teilen. Übrig bleibt Liter.', latex: `V = ${tz(V)}${u('L')} = ${tz(V * 1000)}${u('mL')}` }], ergebnis: erg(V * 1000, 'mL'), wert: V * 1000, erklaerung };
    }
    const n = zahl(e, kz[1]), V = zahl(e, kz[2]), c = n / liter(V);
    return { gegeben: [`$n = ${tz(n)}${u('mol')}$`, `$V = ${tz(V)}${u('mL')}$`], gesucht: 'Stoffmengenkonzentration $c$', formel: 'c = \\frac{n}{V}', einsetzen: `c = \\frac{${tz(n)}${u('mol')}}{${tz(liter(V))}${u('L')}}`, schritte: [inLiter(V), { text: 'Stoffmenge durch Volumen teilen.', latex: `c = ${tz(c)}${MOLL}` }], ergebnis: erg(c, 'mol/L'), wert: c, erklaerung };
  },
};

/* ---------- 5 Massenkonzentration ---------- */
const mk: Feld[] = [wahl('art', 'Gesucht', [['b', 'Massenkonzentration β'], ['m', 'Masse m'], ['c', 'β in Stoffmengenkonzentration c umrechnen']]), { key: 'm', label: 'Masse des gelösten Stoffs', einheit: 'g', start: '4,5', wenn: ist('art', 'b') }, { key: 'V', label: 'Volumen der Lösung', einheit: 'mL', start: '500', wenn: ist('art', 'b', 'm') }, { key: 'b', label: 'Massenkonzentration', einheit: 'g/L', start: '9', wenn: ist('art', 'm', 'c') }, formelFeld('NaCl', ist('art', 'c'))];
const massenkonz: Rechner = {
  id: 'massenkonzentration', titel: 'Massenkonzentration', kurz: 'Gramm pro Liter, auch in Mol pro Liter umrechnen', thema: 'konzentration', felder: mk,
  loese(e) {
    const gl = u('g/L');
    if (e.art === 'm') {
      const b = zahl(e, mk[3]), V = zahl(e, mk[2]), m = b * liter(V);
      return { gegeben: [`$\\beta = ${tz(b)}${gl}$`, `$V = ${tz(V)}${u('mL')}$`], gesucht: 'Masse $m$', formel: 'm = \\beta \\cdot V', einsetzen: `m = ${tz(b)}${gl} \\cdot ${tz(liter(V))}${u('L')}`, schritte: [inLiter(V), { text: 'Multiplizieren. Liter kürzt sich weg.', latex: `m = ${tz(m)}${u('g')}` }], ergebnis: erg(m, 'g'), wert: m, erklaerung: 'So viel gelöster Stoff steckt in diesem Volumen.' };
    }
    if (e.art === 'c') {
      const b = zahl(e, mk[3]), M = molareMasse(e.formel), c = b / M;
      return { gegeben: [`$\\beta = ${tz(b)}${gl}$`, `Stoff: $${texFormel(e.formel)}$`], gesucht: 'Stoffmengenkonzentration $c$', formel: 'c = \\frac{\\beta}{M}', einsetzen: `c = \\frac{${tz(b)}${gl}}{${tz(M, 5)}${GMOL}}`, schritte: [mitMolmasse(e.formel), { text: 'Teilen. Gramm kürzt sich weg.', latex: `c = ${tz(c)}${MOLL}` }], ergebnis: erg(c, 'mol/L'), wert: c, erklaerung: 'Beide Angaben beschreiben dieselbe Lösung. Für Reaktionen zählt die Anzahl der Teilchen, deshalb rechnet man in der Chemie lieber mit Mol pro Liter.' };
    }
    const m = zahl(e, mk[1]), V = zahl(e, mk[2]), b = m / liter(V);
    return { gegeben: [`$m = ${tz(m)}${u('g')}$`, `$V = ${tz(V)}${u('mL')}$`], gesucht: 'Massenkonzentration $\\beta$', formel: '\\beta = \\frac{m}{V}', einsetzen: `\\beta = \\frac{${tz(m)}${u('g')}}{${tz(liter(V))}${u('L')}}`, schritte: [inLiter(V), { text: 'Masse durch Volumen teilen.', latex: `\\beta = ${tz(b)}${gl}` }], ergebnis: erg(b, 'g/L'), wert: b, erklaerung: 'Die Massenkonzentration steht zum Beispiel auf Mineralwasserflaschen, dort meist in Milligramm pro Liter. Verwechsle sie nicht mit der Dichte: Hier zählt nur die Masse des gelösten Stoffs.' };
  },
};

/* ---------- 6 Verdünnung ---------- */
const vd: Feld[] = [wahl('art', 'Gesucht', [['V1', 'Benötigtes Volumen der Ausgangslösung'], ['c2', 'Konzentration nach dem Verdünnen']]), { key: 'c1', label: 'Konzentration vorher', einheit: 'mol/L', start: '2' }, { key: 'V1', label: 'Volumen vorher', einheit: 'mL', start: '50', wenn: ist('art', 'c2') }, { key: 'V2', label: 'Volumen nachher', einheit: 'mL', start: '500' }, { key: 'c2', label: 'Konzentration nachher', einheit: 'mol/L', start: '0,1', wenn: ist('art', 'V1') }];
const verduennung: Rechner = {
  id: 'verduennung', titel: 'Verdünnung', kurz: 'Aus einer starken Lösung wird eine schwächere', thema: 'konzentration', felder: vd,
  loese(e) {
    const c1 = zahl(e, vd[1]), V2 = zahl(e, vd[3]), mL = u('mL');
    const erklaerung = 'Beim Verdünnen kommt nur Lösungsmittel dazu. Die Stoffmenge des gelösten Stoffs bleibt gleich, sie verteilt sich auf mehr Volumen. Beim Verdünnen konzentrierter Säuren entsteht viel Wärme, die Lösung kann spritzen. Das gehört nur in fachkundige Hände: Säure langsam ins Wasser, nie umgekehrt.';
    if (e.art === 'c2') {
      const V1 = zahl(e, vd[2]), c2 = (c1 * V1) / V2;
      if (V1 > V2) throw new Error('Das Volumen nachher muss mindestens so groß sein wie vorher.');
      return { gegeben: [`$c_1 = ${tz(c1)}${MOLL}$`, `$V_1 = ${tz(V1)}${mL}$`, `$V_2 = ${tz(V2)}${mL}$`], gesucht: 'Neue Konzentration $c_2$', formel: 'c_1 \\cdot V_1 = c_2 \\cdot V_2', einsetzen: `c_2 = \\frac{${tz(c1)}${MOLL} \\cdot ${tz(V1)}${mL}}{${tz(V2)}${mL}}`, schritte: [{ text: 'Nach der gesuchten Größe umstellen.', latex: 'c_2 = \\frac{c_1 \\cdot V_1}{V_2}' }, { text: 'Ausrechnen. Milliliter kürzt sich weg, du musst nicht umrechnen.', latex: `c_2 = ${tz(c2)}${MOLL}` }, { text: 'Zugegebenes Wasser, wenn sich die Volumen einfach addieren.', latex: `V_2 - V_1 = ${tz(V2 - V1)}${mL}` }], ergebnis: erg(c2, 'mol/L'), wert: c2, erklaerung };
    }
    const c2 = zahl(e, vd[4]), V1 = (c2 * V2) / c1;
    if (c2 > c1) throw new Error('Durch Verdünnen kann die Konzentration nur kleiner werden. Prüfe die beiden Konzentrationen.');
    return { gegeben: [`$c_1 = ${tz(c1)}${MOLL}$`, `$c_2 = ${tz(c2)}${MOLL}$`, `$V_2 = ${tz(V2)}${mL}$`], gesucht: 'Volumen der Ausgangslösung $V_1$', formel: 'c_1 \\cdot V_1 = c_2 \\cdot V_2', einsetzen: `V_1 = \\frac{${tz(c2)}${MOLL} \\cdot ${tz(V2)}${mL}}{${tz(c1)}${MOLL}}`, schritte: [{ text: 'Nach der gesuchten Größe umstellen.', latex: 'V_1 = \\frac{c_2 \\cdot V_2}{c_1}' }, { text: 'Ausrechnen.', latex: `V_1 = ${tz(V1)}${mL}` }, { text: 'Der Rest bis zum Endvolumen ist Wasser.', latex: `V_2 - V_1 = ${tz(V2 - V1)}${mL}` }], ergebnis: erg(V1, 'mL'), wert: V1, erklaerung };
  },
};

/* ---------- 7 Gasvolumen ---------- */
const gv: Feld[] = [wahl('art', 'Gesucht', [['V', 'Volumen V'], ['n', 'Stoffmenge n'], ['p', 'Druck p']]), { key: 'n', label: 'Stoffmenge', einheit: 'mol', start: '1', wenn: ist('art', 'V', 'p') }, { key: 'V', label: 'Volumen', einheit: 'L', start: '24', wenn: ist('art', 'n', 'p') }, { key: 't', label: 'Temperatur', einheit: '°C', start: '20' }, { key: 'p', label: 'Druck', einheit: 'hPa', start: '1013,25', wenn: ist('art', 'V', 'n') }];
const gasvolumen: Rechner = {
  id: 'gasvolumen', titel: 'Gasvolumen', kurz: 'Volumen, Druck und Stoffmenge eines Gases', thema: 'gasvolumen', felder: gv,
  loese(e) {
    const t = zahl(e, gv[3], 'beliebig'), T = t + T0;
    if (T <= 0) throw new Error('Kälter als −273,15 °C geht nicht. Dort liegt der absolute Nullpunkt.');
    const r = '8{,}314\\ \\mathrm{\\tfrac{J}{mol\\,K}}', K = `${tz(T, 5)}${u('K')}`, temp = `Temperatur: ${fmt(t, 4)} °C`, konst = `$R = ${r}$`;
    const kelvin: Schritt = { text: 'Temperatur in Kelvin umrechnen.', latex: `T = ${tz(t)} + 273{,}15 = ${K}` };
    const erklaerung = 'In einem Gas ist fast nur leerer Raum. Darum hängt das Volumen kaum davon ab, welches Gas es ist, sondern nur von Anzahl, Temperatur und Druck. Die Formel gilt genau genommen nur für ein ideales Gas. Bei Zimmertemperatur und normalem Druck weichen die meisten Gase um höchstens etwa ein Prozent ab.';
    if (e.art === 'p') {
      const n = zahl(e, gv[1]), V = zahl(e, gv[2]), p = (n * R * T) / (V / 1000);
      return { gegeben: [`$n = ${tz(n)}${u('mol')}$`, `$V = ${tz(V)}${u('L')}$`, temp, konst], gesucht: 'Druck $p$', formel: 'p = \\frac{n \\cdot R \\cdot T}{V}', einsetzen: `p = \\frac{${tz(n)}${u('mol')} \\cdot ${r} \\cdot ${K}}{${tz(V / 1000)}${u('m^3')}}`, schritte: [kelvin, { text: 'Liter in Kubikmeter umrechnen.', latex: `V = ${tz(V)}${u('L')} = ${tz(V / 1000)}${u('m^3')}` }, { text: 'Ausrechnen. Das Ergebnis kommt in Pascal heraus, 100 Pa sind 1 hPa.', latex: `p = ${tz(p)}${u('Pa')} = ${tz(p / 100)}${u('hPa')}` }], ergebnis: erg(p / 100, 'hPa'), wert: p / 100, erklaerung };
    }
    const p = zahl(e, gv[4]), pa = p * 100, druck: Schritt = { text: 'Druck in Pascal umrechnen.', latex: `p = ${tz(p, 6)}${u('hPa')} = ${tz(pa, 6)}${u('Pa')}` };
    if (e.art === 'n') {
      const V = zahl(e, gv[2]), n = (pa * (V / 1000)) / (R * T);
      return { gegeben: [`$V = ${tz(V)}${u('L')}$`, temp, `$p = ${tz(p, 6)}${u('hPa')}$`, konst], gesucht: 'Stoffmenge $n$', formel: 'n = \\frac{p \\cdot V}{R \\cdot T}', einsetzen: `n = \\frac{${tz(pa, 6)}${u('Pa')} \\cdot ${tz(V / 1000)}${u('m^3')}}{${r} \\cdot ${K}}`, schritte: [kelvin, druck, { text: 'Ausrechnen.', latex: `n = ${tz(n)}${u('mol')}` }], ergebnis: erg(n, 'mol'), wert: n, erklaerung };
    }
    const n = zahl(e, gv[1]), V = ((n * R * T) / pa) * 1000;
    return { gegeben: [`$n = ${tz(n)}${u('mol')}$`, temp, `$p = ${tz(p, 6)}${u('hPa')}$`, konst], gesucht: 'Volumen $V$', formel: 'V = \\frac{n \\cdot R \\cdot T}{p}', einsetzen: `V = \\frac{${tz(n)}${u('mol')} \\cdot ${r} \\cdot ${K}}{${tz(pa, 6)}${u('Pa')}}`, schritte: [kelvin, druck, { text: 'Ausrechnen und in Liter umrechnen.', latex: `V = ${tz(V / 1000)}${u('m^3')} = ${tz(V)}${u('L')}` }, { text: `Zum Vergleich: Bei 0 °C und 1013,25 hPa nimmt ein Mol ${fmt(Vm, 4)} Liter ein.` }], ergebnis: erg(V, 'L'), wert: V, erklaerung };
  },
};

/* ---------- 8 Reaktionsgleichungen ---------- */
const BUCHST = 'abcdefghij';
const lies = (s: string) => { const g = leseGleichung(s), n = [...g.links, ...g.rechts]; if (n.length > 10) throw new Error('Höchstens zehn Stoffe sind möglich.'); n.forEach((x) => zaehle(x.f)); return g; };
const gleichungen: Rechner = {
  id: 'reaktionsgleichungen', titel: 'Reaktionsgleichungen', kurz: 'Gleichungen ausgleichen und Atome vergleichen', thema: 'reaktionsgleichungen',
  felder: [{ key: 'gleichung', label: 'Reaktionsgleichung ohne Faktoren', start: 'C3H8 + O2 -> CO2 + H2O', art: 'text', hinweis: 'Schreib den Pfeil als ->' }],
  loese(e) {
    const g = lies(e.gleichung), roh: Gleichung = { links: g.links.map((x) => ({ ...x, n: 1 })), rechts: g.rechts.map((x) => ({ ...x, n: 1 })) }, z = gleicheAus(roh), alle = [...z.links, ...z.rechts], L = z.links.length, l = summe(z.links), el = Object.keys(l);
    const seite = (gl: typeof alle, ab: number, s: string) => gl.map((x, i) => ({ a: zaehle(x.f)[s] ?? 0, b: BUCHST[ab + i] })).filter((x) => x.a).map((x) => (x.a > 1 ? x.a : '') + x.b).join(' + ');
    const mit = (gl: typeof alle, ab: number) => gl.map((x, i) => `${BUCHST[ab + i]}\\,${texFormel(x.f)}`).join(' + ');
    const zeilen = el.map((s) => `\\mathrm{${s}}:&\\quad ${seite(z.links, 0, s)} = ${seite(z.rechts, L, s)}`).join(' \\\\ ');
    return {
      gegeben: [`Stoffe: $${texGleichung(roh)}$`], gesucht: 'Kleinste ganze Zahlen vor jedem Stoff', formel: `${mit(roh.links, 0)} \\longrightarrow ${mit(roh.rechts, L)}`, einsetzen: `\\begin{aligned}${zeilen}\\end{aligned}`,
      schritte: [{ text: 'Für jedes Element muss die Anzahl der Atome links und rechts gleich sein. Daraus entsteht für jedes Element eine Gleichung, siehe oben.' }, { text: 'Einen Faktor vorläufig auf 1 setzen, die anderen ausrechnen und alle so vervielfachen, dass ganze Zahlen entstehen.', latex: alle.map((x, i) => `${BUCHST[i]} = ${x.n}`).join(',\\quad ') }, { text: `Probe: Auf jeder Seite stehen ${el.map((s) => `${l[s]} ${s}`).join(', ')}.` }],
      ergebnis: schoeneGleichung(z), wert: alle.reduce((s, x) => s + x.n, 0), erklaerung: 'Bei einer chemischen Reaktion werden Atome nur neu verbunden. Keines geht verloren, keines kommt dazu. Verändere beim Ausgleichen nur die Zahlen vor den Formeln, nie die kleinen Zahlen darin: Sonst wäre es ein anderer Stoff. Der Rechner prüft nur die Atome. Ob die Reaktion wirklich abläuft, kann er nicht wissen.',
    };
  },
};

/* ---------- 9 Stöchiometrie ---------- */
const stoffe = (e: Eingaben) => { try { const g = gleicheAus(lies(e.gleichung ?? '')); return [...g.links, ...g.rechts].map((x, i) => ({ wert: String(i), label: schoen(x.f) })); } catch { return [{ wert: '0', label: 'erst Gleichung eingeben' }]; } };
const st: Feld[] = [{ key: 'gleichung', label: 'Reaktionsgleichung', start: 'Mg + O2 -> MgO', art: 'text', hinweis: 'Wird automatisch ausgeglichen' }, { key: 'von', label: 'Gegebener Stoff', start: '0', optionen: stoffe }, { key: 'm', label: 'Seine Masse', einheit: 'g', start: '10' }, { key: 'zu', label: 'Gesuchter Stoff', start: '2', optionen: stoffe }];
const stoechiometrie: Rechner = {
  id: 'stoechiometrie', titel: 'Stöchiometrie', kurz: 'Wie viel Stoff reagiert, wie viel entsteht?', thema: 'stoechiometrie', felder: st,
  loese(e) {
    const roh = lies(e.gleichung), g = istAusgeglichen(roh) ? roh : gleicheAus(roh), alle = [...g.links, ...g.rechts], A = alle[Number(e.von)], B = alle[Number(e.zu)];
    if (!A || !B) throw new Error('Wähle den gegebenen und den gesuchten Stoff aus der Liste.');
    if (A === B) throw new Error('Wähle zwei verschiedene Stoffe.');
    const m = zahl(e, st[2]), MA = molareMasse(A.f), MB = molareMasse(B.f), nA = m / MA, nB = (nA * B.n) / A.n, mB = nB * MB, a = `\\left(${texFormel(A.f)}\\right)`, b = `\\left(${texFormel(B.f)}\\right)`, mol = u('mol'), G = u('g');
    return {
      gegeben: [`$${texGleichung(g)}$`, `$m${a} = ${tz(m)}${G}$`], gesucht: `Masse von $${texFormel(B.f)}$`, formel: 'm_2 = \\frac{m_1}{M_1} \\cdot \\frac{\\nu_2}{\\nu_1} \\cdot M_2', einsetzen: `m${b} = \\frac{${tz(m)}${G}}{${tz(MA, 5)}${GMOL}} \\cdot \\frac{${B.n}}{${A.n}} \\cdot ${tz(MB, 5)}${GMOL}`,
      schritte: [{ text: `Stoffmenge von ${schoen(A.f)} bestimmen.`, latex: `n${a} = \\frac{${tz(m)}}{${tz(MA, 5)}}${mol} = ${tz(nA)}${mol}` }, { text: `Verhältnis aus der Gleichung ablesen: Auf ${A.n} ${schoen(A.f)} kommen ${B.n} ${schoen(B.f)}.`, latex: `n${b} = ${tz(nA)}${mol} \\cdot \\frac{${B.n}}{${A.n}} = ${tz(nB)}${mol}` }, { text: 'Zurück in Gramm umrechnen.', latex: `m${b} = ${tz(nB)}${mol} \\cdot ${tz(MB, 5)}${GMOL} = ${tz(mB)}${G}` }],
      ergebnis: `${fmt(mB, 4)} g ${schoen(B.f)}`, wert: mB, erklaerung: 'Gleichungen zählen Teilchen, Waagen messen Gramm. Der Weg führt deshalb immer über die Stoffmenge. Mit ν sind die Faktoren vor den Formeln gemeint. Gerechnet ist mit vollständigem Umsatz und genug von allen anderen Stoffen. In der Praxis entsteht meist etwas weniger.',
    };
  },
};

/* ---------- 10 pH-Wert ---------- */
const ph: Feld[] = [wahl('art', 'Gegeben ist', [['ss', 'Starke Säure (ein Proton)'], ['sb', 'Starke Base (eine OH-Gruppe)'], ['ws', 'Schwache Säure mit pKs'], ['wb', 'Schwache Base mit pKb'], ['h', 'pH-Wert, gesucht sind Konzentrationen']]), { key: 'c', label: 'Konzentration', einheit: 'mol/L', start: '0,01', wenn: ist('art', 'ss', 'sb', 'ws', 'wb') }, { key: 'pK', label: 'pKs-Wert der Säure', start: '4,76', hinweis: 'Essigsäure: 4,76', wenn: ist('art', 'ws') }, { key: 'pKb', label: 'pKb-Wert der Base', start: '4,75', hinweis: 'Ammoniak: 4,75', wenn: ist('art', 'wb') }, { key: 'pH', label: 'pH-Wert', start: '3', wenn: ist('art', 'h') }];
const phRechner: Rechner = {
  id: 'ph-wert', titel: 'pH-Wert', kurz: 'pH aus der Konzentration und zurück', thema: 'ph-wert', felder: ph,
  loese(e) {
    const H = 'c(\\mathrm{H_3O^+})', OH = 'c(\\mathrm{OH^-})', pHt = '\\mathrm{pH}', pOHt = '\\mathrm{pOH}';
    const zusatz = 'In der Schule rechnet man mit der Konzentration. Streng genommen ist der pH-Wert über die Aktivität der Oxoniumionen definiert. Der Unterschied wird ab etwa 0,1 mol/L deutlich.';
    if (e.art === 'h') {
      const pH = zahl(e, ph[4], 'beliebig'), h = 10 ** -pH, oh = 10 ** (pH - pKw);
      if (pH < -2 || pH > 16) throw new Error('Gib einen pH-Wert zwischen −2 und 16 ein.');
      return { gegeben: [`$${pHt} = ${tz(pH)}$`, 'Temperatur: 25 °C, also $\\mathrm{pH} + \\mathrm{pOH} = 14$'], gesucht: `$${H}$ und $${OH}$`, formel: `${H} = 10^{-${pHt}}${MOLL}`, einsetzen: `${H} = 10^{-(${tz(pH)})}${MOLL}`, schritte: [{ text: 'Konzentration der Oxoniumionen.', latex: `${H} = ${tz(h)}${MOLL}` }, { text: 'pOH aus der Summe 14 bestimmen.', latex: `${pOHt} = 14 - (${tz(pH)}) = ${tz(pKw - pH)}` }, { text: 'Konzentration der Hydroxidionen.', latex: `${OH} = ${tz(oh)}${MOLL}` }], ergebnis: `c(H₃O⁺) = ${erg(h, 'mol/L', 3)}, c(OH⁻) = ${erg(oh, 'mol/L', 3)}`, wert: h, erklaerung: `Eine Stufe auf der pH-Skala bedeutet immer den Faktor zehn. ${zusatz}` };
    }
    const c = zahl(e, ph[1]), lg = Math.log10(c);
    if (c > 20) throw new Error('So konzentrierte Lösungen gibt es praktisch nicht. Gib höchstens 20 mol/L ein.');
    if (e.art === 'ss' || e.art === 'sb') {
      const s = e.art === 'ss', pH = berechnePH({ stark: s ? -c : c, schwach: [] }), einfach = s ? -lg : pKw + lg, genau = Math.abs(pH - einfach) > 0.005, schritte: Schritt[] = [];
      if (s) schritte.push({ text: 'Logarithmus bilden und das Vorzeichen umdrehen.', latex: `${pHt} = ${tz(einfach, 3)}` });
      else schritte.push({ text: 'Von 14 abziehen.', latex: `${pHt} = 14 - (${tz(-lg, 3)}) = ${tz(einfach, 3)}` });
      if (genau) schritte.push({ text: 'So stark verdünnt zählen die Ionen aus dem Wasser selbst mit, die einfache Formel reicht nicht mehr. Die Ladungsbilanz berücksichtigt sie.', latex: `${H} = ${OH} ${s ? '+' : '-'} c_0 \\;\\Rightarrow\\; ${pHt} = ${tz(pH, 3)}` });
      return { gegeben: [`$c_0 = ${tz(c)}${MOLL}$`, s ? 'Starke Säure: gibt alle Protonen ab' : 'Starke Base: zerfällt ganz in Ionen', 'Temperatur: 25 °C'], gesucht: 'pH-Wert', formel: s ? `${pHt} = -\\lg \\frac{${H}}{\\mathrm{mol/L}},\\quad ${H} \\approx c_0` : `${pHt} = 14 - ${pOHt},\\quad ${pOHt} = -\\lg \\frac{${OH}}{\\mathrm{mol/L}}`, einsetzen: s ? `${pHt} = -\\lg\\left(${tz(c)}\\right)` : `${pOHt} = -\\lg\\left(${tz(c)}\\right) = ${tz(-lg, 3)}`, schritte, ergebnis: `pH ${fmt(pH, 3)}`, wert: pH, erklaerung: `Die Lösung ist ${einstufung(pH)}. ${zusatz}` };
    }
    const saeure = e.art === 'ws', pK = zahl(e, saeure ? ph[2] : ph[3], 'beliebig');
    if (pK < -3 || pK > 14) throw new Error('Gib einen Wert zwischen −3 und 14 ein.');
    const K = 10 ** -pK, x = (-K + Math.sqrt(K * K + 4 * K * c)) / 2, naeherung = 0.5 * (pK - lg), pX = -Math.log10(x), pH = berechnePH({ stark: 0, schwach: [{ c, pKs: [saeure ? pK : pKw - pK], z0: saeure ? 0 : 1 }] }), Ks = saeure ? 'K_S' : 'K_B', p = saeure ? pHt : pOHt;
    return {
      gegeben: [`$c_0 = ${tz(c)}${MOLL}$`, `$\\mathrm{p}${Ks} = ${tz(pK)}$`, 'Temperatur: 25 °C'], gesucht: 'pH-Wert', formel: `${Ks} = \\frac{x^2}{c_0 - x},\\quad x = ${saeure ? H : OH}`, einsetzen: `10^{-${tz(pK)}} = \\frac{x^2}{${tz(c)} - x}`,
      schritte: [{ text: 'Nach x auflösen. Das ist eine quadratische Gleichung.', latex: `x = -\\frac{${Ks}}{2} + \\sqrt{\\frac{${Ks}^2}{4} + ${Ks}\\cdot c_0} = ${tz(x)}${MOLL}` }, { text: 'Logarithmus bilden.', latex: `${p} = -\\lg x = ${tz(pX, 3)}` }, { text: 'Schnelle Näherung zum Vergleich. Sie gilt, wenn nur ein kleiner Teil reagiert.', latex: `${p} \\approx \\tfrac12\\,(\\mathrm{p}${Ks} - \\lg c_0) = ${tz(naeherung, 3)}` }, { text: 'Genaues Ergebnis, auch mit den Ionen aus dem Wasser selbst.', latex: `${pHt} = ${tz(pH, 3)}` }],
      ergebnis: `pH ${fmt(pH, 3)}`, wert: pH, erklaerung: `Von der ${saeure ? 'Säure' : 'Base'} reagieren hier ${fmt((x / c) * 100, 3)} Prozent mit Wasser. Die Lösung ist ${einstufung(pH)}. ${zusatz}`,
    };
  },
};

/* ---------- 11 Prozentuale Zusammensetzung ---------- */
const zusammensetzung: Rechner = {
  id: 'zusammensetzung', titel: 'Prozentuale Zusammensetzung', kurz: 'Massenanteil jedes Elements in einer Verbindung', thema: 'stoechiometrie', felder: [formelFeld('C6H12O6')],
  loese(e) {
    const a = massenanteile(e.formel).sort((x, y) => y.anteil - x.anteil), M = molareMasse(e.formel), t = a[0], name = (s: string) => elementVon.get(s)!.name;
    return {
      gegeben: [`Formel: $${texFormel(e.formel)}$`, 'Atommassen aus dem Periodensystem'], gesucht: 'Massenanteil $w$ jedes Elements', formel: 'w(\\mathrm{X}) = \\frac{N(\\mathrm{X}) \\cdot M(\\mathrm{X})}{M}', einsetzen: `w(\\mathrm{${t.symbol}}) = \\frac{${t.n} \\cdot ${tz(masseVon(t.symbol), 5)}}{${tz(M, 5)}}`,
      schritte: [mitMolmasse(e.formel), ...a.map((x) => ({ text: `Anteil von ${name(x.symbol)}`, latex: `w(\\mathrm{${x.symbol}}) = \\frac{${tz(x.masse, 5)}}{${tz(M, 5)}} = ${tz(x.anteil * 100, 4)}\\,\\%` })), { text: 'Probe: Alle Anteile zusammen ergeben 100 %.' }],
      ergebnis: a.map((x) => `${fmt(x.anteil * 100, 4)} % ${x.symbol}`).join(', '), wert: t.anteil * 100, erklaerung: `Am meisten trägt ${name(t.symbol)} zur Masse bei. Das muss nicht das häufigste Atom sein, denn Atome sind verschieden schwer.`,
    };
  },
};

export const RECHNER: Rechner[] = [stoffmenge, molmasse, teilchen, konzentration, massenkonz, verduennung, gasvolumen, gleichungen, stoechiometrie, phRechner, zusammensetzung];
export const rechnerById = new Map(RECHNER.map((r) => [r.id, r]));
export const startEingaben = (r: Rechner): Eingaben => Object.fromEntries(r.felder.map((f) => [f.key, f.start]));

import * as K from '../chemistry/constants';

/** Kleiner, sicherer Rechenausdruck-Auswerter für die Formelsammlung (kein eval). */
const functions: Record<string, (x: number) => number> = {
  sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos,
  exp: Math.exp, ln: Math.log, lg: Math.log10, abs: Math.abs, rad: (d) => (d * Math.PI) / 180, deg: (r) => (r * 180) / Math.PI,
};
const constants: Record<string, number> = { ...K, pi: Math.PI };

export function evaluate(source: string, vars: Record<string, number> = {}): number {
  const tokens = source.match(/\d+(?:\.\d+)?(?:e[+-]?\d+)?|[A-Za-z_]\w*|[-+*/^()]/g) ?? [];
  if (tokens.join('') !== source.replace(/\s+/g, '')) throw new Error(`Unlesbarer Ausdruck: ${source}`);
  let i = 0;
  const expect = (t: string) => {
    if (tokens[i++] !== t) throw new Error(`"${t}" erwartet in: ${source}`);
  };
  const sum = (): number => {
    let v = product();
    while (tokens[i] === '+' || tokens[i] === '-') v = tokens[i++] === '+' ? v + product() : v - product();
    return v;
  };
  const product = (): number => {
    let v = unary();
    while (tokens[i] === '*' || tokens[i] === '/') v = tokens[i++] === '*' ? v * unary() : v / unary();
    return v;
  };
  const unary = (): number => {
    if (tokens[i] === '-') { i++; return -unary(); }
    return power();
  };
  const power = (): number => {
    const base = atom();
    if (tokens[i] !== '^') return base;
    i++;
    return base ** unary();
  };
  const atom = (): number => {
    const t = tokens[i++];
    if (t === undefined) throw new Error(`Unerwartetes Ende: ${source}`);
    if (t === '(') { const v = sum(); expect(')'); return v; }
    if (/^\d/.test(t)) return Number(t);
    if (tokens[i] === '(' && Object.hasOwn(functions, t)) { i++; const v = sum(); expect(')'); return functions[t](v); }
    if (Object.hasOwn(vars, t)) return vars[t];
    if (Object.hasOwn(constants, t)) return constants[t];
    throw new Error(`Unbekannter Name "${t}" in: ${source}`);
  };
  const v = sum();
  if (i !== tokens.length) throw new Error(`Überzählige Zeichen in: ${source}`);
  return v;
}

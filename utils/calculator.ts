const OPERATORS = '+−×';
const MAX_DIGITS = 9;

export const calculate = (expr: string): number => {
  const clean = expr.replace(/[+−×.]+$/, '');
  if (!clean) return 0;
  const total = clean.split(/(?=[+−])/).reduce((sum, term) => {
    const negative = term.startsWith('−');
    const product = term.replace(/^[+−]/, '').split('×').reduce((p, n) => p * Number(n), 1);
    return negative ? sum - product : sum + product;
  }, 0);
  return Math.round(total * 100) / 100;
};

export const hasOperator = (expr: string) => /[+−×]/.test(expr);

export const pressKey = (expr: string, key: string): string => {
  if (key === 'back') return expr.slice(0, -1);
  if (OPERATORS.includes(key)) {
    if (!expr) return '';
    return expr.replace(/[+−×.]+$/, '') + key;
  }
  const current = expr.split(/[+−×]/).pop() || '';
  if (key === '.') return current.includes('.') ? expr : expr + (current ? '.' : '0.');
  if (current === '0') return expr.slice(0, -1) + key;
  const [whole, decimals] = current.split('.');
  if (decimals === undefined ? whole.length >= MAX_DIGITS : decimals.length >= 2) return expr;
  return expr.length >= 40 ? expr : expr + key;
};

// 유효숫자 3자리 표시. 아주 크거나 작으면 ×10ⁿ
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function sig(x, n = 3) {
  if (!isFinite(x)) return '∞';
  if (Math.abs(x) < 1e-30) return '0';
  const a = Math.abs(x);
  if (a >= 1e5 || a < 1e-3) {
    const [m, e] = x.toExponential(n - 1).split('e');
    return `${+m}×10${+e < 0 ? '⁻' : ''}${[...String(Math.abs(+e))].map(d => SUP[d]).join('')}`;
  }
  return String(+x.toPrecision(a >= 1000 ? 4 : n));
}
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

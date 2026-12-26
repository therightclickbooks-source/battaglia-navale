// Codice internazionale dei segnali: una bandiera per lettera, disegnata su 24×20.
const R = '#e6402e', Y = '#ffcf3f', B = '#1f58ad', W = '#ffffff', K = '#16262c';
const r = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
const tutta = f => r(0, 0, 24, 20, f);
const coda = 'M0 0H24L18 10L24 20H0Z';

const DISEGNI = {
  A: p(coda, B) + r(0, 0, 10, 20, W),
  B: p(coda, R),
  C: tutta(B) + r(0, 4, 24, 12, W) + r(0, 8, 24, 4, R),
  D: tutta(Y) + r(0, 5, 24, 10, B),
  E: tutta(R) + r(0, 0, 24, 10, B),
  F: tutta(W) + p('M12 1L23 10L12 19L1 10Z', R),
  G: tutta(Y) + r(4, 0, 4, 20, B) + r(12, 0, 4, 20, B) + r(20, 0, 4, 20, B),
  H: tutta(R) + r(0, 0, 12, 20, W),
  I: tutta(Y) + `<circle cx="12" cy="10" r="5" fill="${K}"/>`,
  J: tutta(B) + r(0, 6.7, 24, 6.6, W),
  K: tutta(B) + r(0, 0, 12, 20, Y),
  L: tutta(Y) + r(12, 0, 12, 10, K) + r(0, 10, 12, 10, K),
  M: tutta(B) + p('M0 0H4L24 16V20H20L0 4ZM24 0H20L0 16V20H4L24 4Z', W),
  N: tutta(W) + [0, 1, 2, 3].map(y => [0, 1, 2, 3].map(x => (x + y) % 2 ? '' : r(x * 6, y * 5, 6, 5, B)).join('')).join(''),
  O: tutta(R) + p('M0 0L24 20H0Z', Y),
  P: tutta(B) + r(7, 6, 10, 8, W),
  Q: tutta(Y),
  R: tutta(R) + r(9.5, 0, 5, 20, Y) + r(0, 7.5, 24, 5, Y),
  S: tutta(W) + r(7, 6, 10, 8, B),
  T: tutta(R) + r(8, 0, 8, 20, W) + r(16, 0, 8, 20, B),
  U: tutta(W) + r(0, 0, 12, 10, R) + r(12, 10, 12, 10, R),
  V: tutta(W) + p('M0 0H4L24 16V20H20L0 4ZM24 0H20L0 16V20H4L24 4Z', R),
  W: tutta(B) + r(4, 4, 16, 12, W) + r(8, 7.3, 8, 5.4, R),
  X: tutta(W) + r(9.5, 0, 5, 20, B) + r(0, 7.5, 24, 5, B),
  Y: tutta(Y) + [0, 1, 2, 3, 4].map(i => p(`M${i * 10 - 4} 0H${i * 10 + 1}L${i * 10 - 19} 20H${i * 10 - 24}Z`, R)).join(''),
  Z: p('M0 0H24L12 10Z', Y) + p('M24 0V20L12 10Z', B) + p('M0 20H24L12 10Z', R) + p('M0 0V20L12 10Z', K),
};
const PENNELLO = p('M0 0L24 7V13L0 20Z', W) + p('M0 0L8 2.3V17.7L0 20Z', R);

export const LETTERE = 'BCDFGHJKLMNPQRSTVWXZ'; // niente vocali: nessun codice forma parole
export const segno = l => DISEGNI[l] || PENNELLO;
export const bandiera = (l, classe = '') => `<svg class="bandiera ${classe}" viewBox="0 0 24 20" aria-hidden="true">${segno(l)}</svg>`;
export const iniziale = nome => (nome || '').normalize('NFD').replace(/[^A-Za-z]/g, '').charAt(0).toUpperCase();

/** Gran pavese: le lettere appese lungo una curva, dal punto a al punto b con la pancia in giù. */
export function pavese(parola, a, b, pancia, scala) {
  const n = parola.length, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + pancia];
  const pt = t => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * m[i] + t * t * b[i]);
  let s = `<path d="M${a}Q${m} ${b}" fill="none" stroke="#123" stroke-width="1"/>`;
  [...parola].forEach((l, i) => {
    if (l === ' ') return;
    const t = (i + 0.5) / n, [x, y] = pt(t), [x2, y2] = pt(t + 0.01);
    const g = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
    s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g.toFixed(1)}) scale(${scala})"><g transform="translate(-10 0)"><g transform="rotate(90 10 10) translate(0 -2)">${segno(l)}</g></g></g>`;
  });
  return s;
}

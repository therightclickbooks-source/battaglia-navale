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

// Bandiere da issare sulla flotta, su 24×16.
const q = (x, y, w, h, f) => r(x, y, w, h, f), tre = (a, b, c) => q(0, 0, 8.1, 16, a) + q(8, 0, 8.1, 16, b) + q(16, 0, 8, 16, c), fasce = (...l) => l.map((f, i) => q(0, i * 16 / l.length, 24, 16 / l.length + .1, f)).join('');
const stella = (x, y, a, b, n, f, g = -90) => `<path d="M${Array.from({ length: n * 2 }, (_, i) => { const k = (g + i * 180 / n) * Math.PI / 180, z = i % 2 ? b : a; return `${(x + Math.cos(k) * z).toFixed(2)} ${(y + Math.sin(k) * z).toFixed(2)}`; }).join('L')}Z" fill="${f}"/>`;
const linea = (d, f, w, e = '') => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
const STENDARDI = {
  pirati: ['Pirati', q(0, 0, 24, 16, '#16262c') + linea('M6.6 10.6L17.4 14.2M17.4 10.6L6.6 14.2', '#fff', 1.5) + p('M12 1.6C8.6 1.6 7.1 3.9 7.1 6.2C7.1 7.9 8 8.9 9.2 9.5V11.4H14.8V9.5C16 8.9 16.9 7.9 16.9 6.2C16.9 3.9 15.4 1.6 12 1.6Z', '#fff') + '<circle cx="9.9" cy="6.3" r="1.35" fill="#16262c"/><circle cx="14.1" cy="6.3" r="1.35" fill="#16262c"/>' + p('M12 7.7L12.8 9.1H11.2Z', '#16262c') + linea('M11 10.3V11.4M13 10.3V11.4', '#16262c', .5)],
  ancora: ['Ancora', q(0, 0, 24, 16, '#1b3f8f') + '<circle cx="12" cy="3.4" r="1.5" fill="none" stroke="#fff" stroke-width="1.1"/>' + linea('M12 5V13.4M9 6.8H15M6.4 9.4C6.8 12 9.2 13.6 12 13.6C14.8 13.6 17.2 12 17.6 9.4', '#fff', 1.3) + p('M5 10.6L6.3 7.8L8.4 10.1ZM19 10.6L17.7 7.8L15.6 10.1Z', '#fff')],
  squalo: ['Squalo', q(0, 0, 24, 16, '#7fdcea') + p('M5.4 12.2C8.8 10.8 11 6.6 15.8 2.2C15 6 15.6 9.6 18.8 12.2Z', '#27485a') + p('M0 11.6Q2 10.2 4 11.6T8 11.6T12 11.6T16 11.6T20 11.6T24 11.6V16H0Z', '#1274a0')],
  fulmine: ['Fulmine', q(0, 0, 24, 16, '#5a2ea6') + p('M13.8 1L6.8 9H11L9.6 15L17.2 6.6H12.6Z', '#ffd84a')],
  venti: ['Rosa dei venti', q(0, 0, 24, 16, '#c42f22') + stella(12, 8, 4.3, 1.7, 4, '#ffcf3f', -45) + stella(12, 8, 7, 1.7, 4, '#fff') + '<circle cx="12" cy="8" r="1" fill="#c42f22"/>'],
  polpo: ['Polpo', q(0, 0, 24, 16, '#ffd9e6') + linea('M8.4 8.6C7.6 11 5.4 11 4.6 9.6M9.8 9.6C9.4 12.4 7.6 13.8 6 13.2M11.3 10V14.2M12.7 10V14.2M14.2 9.6C14.6 12.4 16.4 13.8 18 13.2M15.6 8.6C16.4 11 18.6 11 19.4 9.6', '#c0307c', 1.35) + p('M12 1.6C8.9 1.6 7.4 3.8 7.4 6.2C7.4 8.8 9.4 10.4 12 10.4C14.6 10.4 16.6 8.8 16.6 6.2C16.6 3.8 15.1 1.6 12 1.6Z', '#c0307c') + '<circle cx="10.2" cy="6.6" r="1.15" fill="#fff"/><circle cx="13.8" cy="6.6" r="1.15" fill="#fff"/><circle cx="10.4" cy="6.8" r=".5" fill="#16262c"/><circle cx="13.6" cy="6.8" r=".5" fill="#16262c"/>'],
  italia: ['Italia', tre('#169b51', '#fff', '#d3323a')],
  francia: ['Francia', tre('#243f9b', '#fff', '#e2363f')],
  spagna: ['Spagna', q(0, 0, 24, 16, '#c8242b') + q(0, 4, 24, 8, '#ffc61e')],
  germania: ['Germania', fasce('#1a1a1a', '#dd1f26', '#ffce1f')],
  regnounito: ['Regno Unito', q(0, 0, 24, 16, '#1f3a7d') + linea('M0 0L24 16M24 0L0 16', '#fff', 3.2) + linea('M0 0L24 16M24 0L0 16', '#d32237', 1.2) + q(9.4, 0, 5.2, 16, '#fff') + q(0, 5.4, 24, 5.2, '#fff') + q(10.5, 0, 3, 16, '#d32237') + q(0, 6.5, 24, 3, '#d32237')],
  usa: ['Stati Uniti', fasce('#c42b3a', '#fff', '#c42b3a', '#fff', '#c42b3a', '#fff', '#c42b3a', '#fff', '#c42b3a') + q(0, 0, 11, 8.9, '#27407d') + [[2, 1.8], [5.5, 1.8], [9, 1.8], [3.7, 4.4], [7.3, 4.4], [2, 7], [5.5, 7], [9, 7]].map(([x, y]) => stella(x, y, 1.1, .45, 5, '#fff')).join('')],
  brasile: ['Brasile', q(0, 0, 24, 16, '#1b9a48') + p('M12 1.6L22 8L12 14.4L2 8Z', '#ffd62e') + '<circle cx="12" cy="8" r="3.7" fill="#21407f"/>' + linea('M8.6 7.4Q12 6.4 15.3 9.2', '#fff', .8)],
  argentina: ['Argentina', fasce('#7cbcec', '#fff', '#7cbcec') + stella(12, 8, 2.5, 1.3, 12, '#f2ae2e')],
  giappone: ['Giappone', q(0, 0, 24, 16, '#fff') + '<circle cx="12" cy="8" r="4.7" fill="#cf2140"/>'],
  grecia: ['Grecia', fasce('#1f66b4', '#fff', '#1f66b4', '#fff', '#1f66b4', '#fff', '#1f66b4', '#fff', '#1f66b4') + q(0, 0, 8.9, 8.9, '#1f66b4') + q(3.55, 0, 1.8, 8.9, '#fff') + q(0, 3.55, 8.9, 1.8, '#fff')],
  romania: ['Romania', tre('#1f3f94', '#ffd21e', '#d3263a')],
  ucraina: ['Ucraina', fasce('#2a6fd0', '#ffd930')],
};
export const ELENCO = Object.keys(STENDARDI), FANTASIA = ELENCO.slice(0, 6);
export const esiste = id => Object.hasOwn(STENDARDI, id);
export const nomeStendardo = id => STENDARDI[id][0];
export const disegnoStendardo = id => STENDARDI[id][1];
export const stendardo = id => `<svg class="stendardo" viewBox="0 0 24 16" aria-hidden="true">${STENDARDI[id][1]}</svg>`;

const immagini = new Map();
for (const id of ELENCO) { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="64" viewBox="0 0 24 16">${STENDARDI[id][1]}</svg>`); immagini.set(id, im); }
/** La bandiera come immagine da disegnare su canvas; null finché non è pronta. */
export const immagineStendardo = id => { const im = immagini.get(id); return im?.complete && im.naturalWidth ? im : null; };

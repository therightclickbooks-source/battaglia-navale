// Le navi viste dall'alto, con la mimetica a zig-zag della Grande Guerra nel colore della squadra.
// Si disegnano in unità di casella: lunghezza L, larghezza 1, prua a destra. Luce da in alto a sinistra.
import { NAVI } from './regole.js';
import { immagineStendardo } from './bandiere.js';

// Otto tinte scelte perché ogni coppia resti distinguibile, anche per chi non distingue bene i colori.
export const SQUADRE = [
  { nome: 'Rosso', a: '#e6402e' }, { nome: 'Giallo', a: '#ffcf3f' }, { nome: 'Rosa', a: '#ff9cc0' }, { nome: 'Azzurro', a: '#8fd6ff' },
  { nome: 'Arancio', a: '#ff8a2a' }, { nome: 'Verde', a: '#4fc06a' }, { nome: 'Blu', a: '#5b8cff' }, { nome: 'Bianco', a: '#f7f7f2' },
];
const INK = '#1b2d34', PONTE = '#f3f1e7', OMBRA = 'rgba(6,30,38,.28)';

function scafo(i, L) {
  const p = new Path2D();
  if (i === 0) { // portaerei: ponte squadrato con pista obliqua
    p.moveTo(.12, .2); p.lineTo(1.1, .14); p.lineTo(2.3, .08); p.lineTo(3.7, .12); p.lineTo(4.55, .3); p.lineTo(4.9, .42);
    p.lineTo(4.9, .6); p.lineTo(4.45, .74); p.lineTo(3.3, .86); p.lineTo(.5, .86); p.lineTo(.12, .78); p.closePath();
  } else if (i === 3) { // sottomarino
    p.moveTo(.1, .5); p.quadraticCurveTo(.5, .24, 1.1, .24); p.lineTo(L - .75, .24);
    p.quadraticCurveTo(L - .08, .26, L - .08, .5); p.quadraticCurveTo(L - .08, .74, L - .75, .76);
    p.lineTo(1.1, .76); p.quadraticCurveTo(.5, .76, .1, .5); p.closePath();
  } else {
    const w = i === 4 ? .25 : i === 2 ? .29 : .34;
    p.moveTo(.22, .5 - w * .72); p.quadraticCurveTo(.06, .5, .22, .5 + w * .72);
    p.quadraticCurveTo(L * .35, .5 + w * 1.12, L * .62, .5 + w);
    p.quadraticCurveTo(L * .86, .5 + w * .74, L - .06, .5);
    p.quadraticCurveTo(L * .86, .5 - w * .74, L * .62, .5 - w);
    p.quadraticCurveTo(L * .35, .5 - w * 1.12, .22, .5 - w * .72); p.closePath();
  }
  return p;
}

function torre(g, x, y, r, verso, canne = 2) {
  g.fillStyle = OMBRA; g.beginPath(); g.arc(x + .03, y + .045, r, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = .05; g.lineCap = 'round';
  for (let k = 0; k < canne; k++) {
    const q = canne === 1 ? 0 : (k - (canne - 1) / 2) * .085;
    g.beginPath(); g.moveTo(x, y + q); g.lineTo(x + verso * (r + .24), y + q); g.stroke();
  }
  g.fillStyle = '#c9cfc9'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = '#eef1ea'; g.beginPath(); g.arc(x - r * .22, y - r * .25, r * .55, 0, 7); g.fill();
}
function blocco(g, x, y, w, h, f = '#dfe3dc') {
  g.fillStyle = OMBRA; g.fillRect(x + .035, y + .05, w, h);
  g.fillStyle = f; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.65)'; g.fillRect(x, y, w, .035);
}
function fumaiolo(g, x, y, r) { blocco(g, x - r, y - r * .8, r * 2, r * 1.6, '#b9c2be'); g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, r * .7, r * .5, 0, 0, 7); g.fill(); }
function aereo(g, x, y, s, a) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = INK;
  g.beginPath(); g.moveTo(.5, 0); g.lineTo(.1, .1); g.lineTo(-.15, .5); g.lineTo(-.25, .5); g.lineTo(-.12, .08); g.lineTo(-.4, .07); g.lineTo(-.5, .2);
  g.lineTo(-.5, -.2); g.lineTo(-.4, -.07); g.lineTo(-.12, -.08); g.lineTo(-.25, -.5); g.lineTo(-.15, -.5); g.lineTo(.1, -.1); g.closePath(); g.fill(); g.restore();
}

/** Disegna la nave i nel contesto g già scalato a caselle. */
export function disegnaNave(g, i, colore) {
  const L = NAVI[i].l, forma = scafo(i, L);
  g.save(); g.translate(.05, .09); g.fillStyle = 'rgba(2,34,42,.38)'; g.fill(forma); g.restore();
  g.save(); g.clip(forma);
  g.fillStyle = PONTE; g.fillRect(0, 0, L, 1);
  // mimetica: cunei alternati, diversi per ogni nave
  const z = [[.3, .9, .2], [1.35, .55, -.35], [2.15, .8, .35], [3.2, .5, -.3], [4.05, .55, .25]];
  z.forEach(([x, w, k], n) => {
    if (x > L) return;
    g.fillStyle = n % 2 ? INK : colore;
    g.beginPath(); g.moveTo(x + k, 0); g.lineTo(x + k + w, 0); g.lineTo(x - k + w * .55, 1); g.lineTo(x - k - .05, 1); g.closePath(); g.fill();
  });
  g.fillStyle = OMBRA; g.fillRect(0, .64, L, .4); // fianco in ombra
  g.restore();

  if (i === 0) {
    g.save(); g.clip(forma);
    g.fillStyle = '#56686c'; g.beginPath(); g.moveTo(.3, .3); g.lineTo(4.55, .38); g.lineTo(4.7, .56); g.lineTo(.3, .68); g.closePath(); g.fill();
    g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = .04; g.setLineDash([.2, .13]); g.beginPath(); g.moveTo(.45, .49); g.lineTo(4.55, .48); g.stroke(); g.setLineDash([]);
    blocco(g, 2.35, .68, .75, .15); fumaiolo(g, 2.95, .755, .075);
    aereo(g, .95, .37, .3, .25); aereo(g, 1.5, .37, .3, .25); aereo(g, 3.75, .5, .34, 0);
  } else if (i === 1) {
    torre(g, .72, .5, .16, -1, 3); blocco(g, 1.15, .32, 1.15, .36); fumaiolo(g, 1.42, .5, .12); blocco(g, 1.72, .38, .38, .24, '#f7f8f2');
    torre(g, 2.58, .5, .15, 1, 3); torre(g, 3.12, .5, .14, 1, 3);
  } else if (i === 2) {
    g.strokeStyle = '#fff'; g.fillStyle = '#56686c'; g.beginPath(); g.arc(.6, .5, .19, 0, 7); g.fill(); g.lineWidth = .035; g.beginPath(); g.arc(.6, .5, .14, 0, 7); g.stroke();
    blocco(g, .95, .34, .8, .32); fumaiolo(g, 1.15, .5, .1); blocco(g, 1.42, .4, .24, .2, '#f7f8f2'); torre(g, 2.08, .5, .13, 1, 2);
  } else if (i === 3) {
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .03; g.beginPath(); g.moveTo(.6, .36); g.lineTo(L - .6, .36); g.stroke();
    g.fillStyle = OMBRA; g.beginPath(); g.ellipse(1.64, .55, .38, .13, 0, 0, 7); g.fill();
    g.fillStyle = '#dfe3dc'; g.beginPath(); g.ellipse(1.6, .5, .38, .13, 0, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(1.72, .5, .05, 0, 7); g.fill(); g.fillRect(.18, .3, .09, .4);
  } else {
    torre(g, .5, .5, .1, -1, 1); blocco(g, .72, .37, .45, .26); fumaiolo(g, .84, .5, .07); torre(g, 1.42, .5, .11, 1, 2);
  }
  g.strokeStyle = 'rgba(4,38,43,.75)'; g.lineWidth = .035; g.stroke(forma);
}

const memoria = new Map();
/** Nave pronta come immagine: orientata, alla misura giusta, eventualmente affondata. */
export function immagineNave(i, d, lato, colore, relitto = false, bandiera = null) {
  const telo = bandiera && immagineStendardo(bandiera), px = Math.round(lato), k = `${i}|${d}|${px}|${colore}|${relitto}|${telo ? bandiera : ''}`;
  if (memoria.has(k)) return memoria.get(k);
  if (memoria.size > 160) memoria.clear();
  const L = NAVI[i].l, bordo = .2, c = document.createElement('canvas');
  c.width = Math.ceil(((d ? 1 : L) + bordo) * px); c.height = Math.ceil(((d ? L : 1) + bordo) * px);
  const g = c.getContext('2d');
  g.scale(px, px);
  g.save(); if (d) { g.translate(1, 0); g.rotate(Math.PI / 2); }
  disegnaNave(g, i, colore);
  if (relitto) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(9,24,30,.7)'; g.fillRect(-1, -1, L + 2, 3);
    g.fillStyle = '#04161b';
    for (let n = 0; n < L; n++) { g.beginPath(); g.ellipse(n + .5, .5, .24, .17, n * 1.7, 0, 7); g.fill(); }
  }
  g.restore();
  if (telo) { // la bandiera sventola a poppa, sempre dritta
    g.globalAlpha = relitto ? .7 : 1;
    g.fillStyle = OMBRA; g.fillRect(.13, .13, .6, .4);
    g.fillStyle = INK; g.fillRect(.04, .02, .06, .62);
    g.drawImage(telo, .1, .05, .6, .4);
    g.strokeStyle = 'rgba(4,38,43,.6)'; g.lineWidth = .025; g.strokeRect(.1, .05, .6, .4);
  }
  memoria.set(k, c);
  return c;
}

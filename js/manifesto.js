// Il manifesto che prende vita: quando una nave affonda la si vede di profilo, grande, spezzarsi e andare giù.
// A fine battaglia, la nave di chi ha vinto. Stesse forme piatte della copertina, luce da sinistra.
import { immagineStendardo } from './bandiere.js';
import { scuro } from './livrea.js';

const TAU = Math.PI * 2, INK = '#16262c', CREMA = '#f3f1e7', OMBRA = '#b8c4c0', CARENA = '#a5301f';
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const limita = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), tratto = (t, a, b) => limita((t - a) / (b - a)), esce = k => 1 - (1 - k) ** 3;

// Profili in unità: linea d'acqua a y = 0, poppa a sinistra, prua a destra. 'c' colore della squadra, 'd' lo stesso in ombra.
// scafo: sagoma; sopra: sovrastrutture; canne: linee; albero: [x, base, cima]; larga: mezza lunghezza.
const PROFILI = [
  { larga: 192, albero: [46, -92, -150], scafo: 'M-190 -50L192 -58L182 -36L160 -26L142 34H-150Q-170 4 -178 -30Z',
    sopra: [['#56686c', 'M-192 -56L194 -64L192 -55L-190 -47Z'], ['c', 'M-18 -56L-13 -90H15L18 -57Z'], ['d', 'M4 -90H15L18 -57H7Z'], [INK, 'M-14 -84L-13 -93H15L16 -84Z'], [CREMA, 'M22 -57L27 -98H66L70 -59Z'], [OMBRA, 'M50 -98H66L70 -59H54Z'], [INK, 'M25 -98H70V-108H33ZM34 -88h32v6h-32z'],
      [INK, 'M-168 -57L-150 -66L-122 -67Q-114 -66 -113 -62L-140 -57ZM-168 -57L-174 -72H-168L-160 -62Z'], [INK, 'M-104 -58L-86 -67L-58 -68Q-50 -67 -49 -63L-76 -58ZM-104 -58L-110 -73H-104L-96 -63Z'], [INK, 'M104 -62L122 -71L150 -72Q158 -71 159 -67L132 -62ZM104 -62L98 -77H104L112 -67Z']] },
  { larga: 176, albero: [52, -126, -196], scafo: 'M-170 -27L175 -41Q166 -6 148 34H-134Q-158 0 -170 -27Z', canne: 'M122 -60L178 -74M122 -53L180 -66M96 -78L146 -92M-116 -48L-174 -58M-116 -44L-174 -51',
    sopra: [['#dfe4dc', 'M-88 -30V-66H92V-38Z'], ['#aebbb7', 'M-88 -30V-46H92V-38Z'], [CREMA, 'M22 -62L30 -116H70L80 -62Z'], [OMBRA, 'M56 -116H70L80 -62H62Z'], [INK, 'M26 -116H76V-128H34ZM36 -106h30v6h-30z'], ['c', 'M-36 -62L-32 -112H4L8 -62Z'], ['d', 'M-10 -112H4L8 -62H-7Z'], [INK, 'M-33 -102L-32 -116H4L5 -102Z'], [CREMA, 'M-74 -62L-70 -94H-48L-44 -62Z'], [OMBRA, 'M-57 -94H-48L-44 -62H-54Z'],
      [CREMA, 'M90 -38V-56Q92 -67 106 -67H120Q130 -64 130 -52V-39Z'], [OMBRA, 'M90 -38V-48H130V-39Z'], [CREMA, 'M70 -64V-76Q72 -86 84 -86H94Q102 -84 102 -72V-64Z'], [OMBRA, 'M70 -64V-72H102V-64Z'], [CREMA, 'M-122 -30V-44Q-120 -56 -108 -56H-96Q-86 -54 -86 -44V-32Z'], [OMBRA, 'M-122 -30V-40H-86V-32Z']] },
  { larga: 174, albero: [34, -104, -172], scafo: 'M-168 -24L172 -42Q162 -8 142 32H-134Q-156 2 -168 -24Z', canne: 'M112 -54L160 -66M112 -48L161 -59M-118 -40L-166 -48M-118 -35L-166 -42',
    sopra: [['#dfe4dc', 'M-74 -28V-54H70V-36Z'], ['#aebbb7', 'M-74 -28V-40H70V-36Z'], [CREMA, 'M12 -52L20 -98H50L60 -52Z'], [OMBRA, 'M38 -98H50L60 -52H44Z'], [INK, 'M16 -98H56V-108H24ZM25 -89h24v6h-24z'], ['c', 'M-46 -52L-50 -94H-20L-12 -52Z'], ['d', 'M-32 -94H-20L-12 -52H-26Z'], [INK, 'M-50 -85L-52 -98H-21L-18 -85Z'],
      [CREMA, 'M82 -37V-50Q84 -60 95 -60H108Q118 -58 118 -47V-38Z'], [OMBRA, 'M82 -37V-45H118V-38Z'], [CREMA, 'M-122 -27V-37Q-120 -47 -110 -47H-98Q-90 -45 -90 -37V-28Z'], [OMBRA, 'M-122 -27V-34H-90V-28Z']] },
  { larga: 184, albero: [2, -84, -142], scafo: 'M-178 0Q-150 -24 -90 -27H96Q158 -25 184 -2Q160 28 96 33H-90Q-150 28 -178 0Z',
    sopra: [[INK, 'M-178 2L-190 -34H-168L-142 -14Z'], ['c', 'M-34 -25L-24 -84H34L46 -25Z'], ['d', 'M14 -84H34L46 -25H20Z'], [INK, 'M-26 -76L-24 -90H34L36 -76ZM-12 -64h36v7h-36z'], [CREMA, 'M-6 -46H70L58 -36H-2Z'], [INK, 'M16 -90V-122H22V-90ZM16 -122H34V-116H16Z']] },
  { larga: 140, albero: [16, -82, -146], scafo: 'M-134 -20L-40 -24L50 -32L142 -54Q132 -12 112 30H-108Q-126 2 -134 -20Z', canne: 'M94 -54L136 -68M-98 -34L-138 -42',
    sopra: [['#dfe4dc', 'M-62 -23V-44H46V-32Z'], ['#aebbb7', 'M-62 -23V-34H46V-32Z'], [CREMA, 'M0 -42L7 -80H36L44 -42Z'], [OMBRA, 'M26 -80H36L44 -42H30Z'], [INK, 'M3 -80H42V-90H12ZM13 -72h22v5h-22z'], ['c', 'M-28 -42L-33 -76H-12L-5 -42Z'], ['c', 'M-58 -42L-63 -72H-42L-35 -42Z'], ['d', 'M-20 -76H-12L-5 -42H-14ZM-50 -72H-42L-35 -42H-44Z'], [INK, 'M-32 -69L-34 -80H-12L-10 -69ZM-62 -65L-64 -76H-42L-40 -65Z'],
      [CREMA, 'M66 -36V-48Q68 -58 78 -58H90Q98 -56 98 -46V-42Z'], [CREMA, 'M-106 -22V-32Q-104 -41 -96 -41H-86Q-78 -39 -78 -32V-23Z']] },
];
const FASCE = [[-186, 40, 40, INK], [-136, 26, 40, 'c'], [-104, 34, -36, INK], [-58, 30, -36, 'c'], [-20, 40, 44, INK], [30, 24, 44, 'c'], [66, 34, -34, INK], [108, 26, -34, 'c'], [146, 40, -20, INK]];

/** La nave i di profilo come immagini: albero con la bandiera, che resta intero, e scafo. Origine: centro della linea d'acqua. */
function profilo(i, colore, bandiera, scala) {
  const P = PROFILI[i], X = 204, SU = 210, GIU = 40, foglio = () => { const c = document.createElement('canvas'), q = c.getContext('2d'); c.width = Math.ceil(X * 2 * scala); c.height = Math.ceil((SU + GIU) * scala); q.scale(scala, scala); q.translate(X, SU); q.lineCap = 'round'; q.strokeStyle = INK; q.lineWidth = 4; return q; };
  let g = foglio(); const albero = g.canvas, tinta = f => f === 'c' ? colore : f === 'd' ? scuro(colore) : f;
  const [ax, giu, su] = P.albero, telo = bandiera && immagineStendardo(bandiera);
  g.beginPath(); g.moveTo(ax, giu); g.lineTo(ax, su); g.moveTo(ax - 13, giu - 22); g.lineTo(ax + 13, giu - 22); g.stroke();
  if (telo) { g.drawImage(telo, ax - 78, su + 2, 76, 50.7); g.lineWidth = 1.5; g.strokeRect(ax - 78, su + 2, 76, 50.7); }
  g = foglio(); g.lineWidth = 4.5; if (P.canne) g.stroke(new Path2D(P.canne));
  for (const [f, d] of P.sopra) { g.fillStyle = tinta(f); g.fill(new Path2D(d)); }
  g.save(); g.clip(new Path2D(P.scafo)); g.fillStyle = CREMA; g.fillRect(-X, -70, X * 2, 120);
  for (const [x, w, k, f] of FASCE) { g.fillStyle = tinta(f); g.beginPath(); g.moveTo(x, -66); g.lineTo(x + w, -66); g.lineTo(x + w + k, 10); g.lineTo(x + k, 10); g.fill(); }
  g.fillStyle = 'rgba(6,46,56,.26)'; g.fillRect(-X, -9, X * 2, 14); g.fillStyle = CARENA; g.fillRect(-X, 4, X * 2, 40); g.fillStyle = CREMA; g.fillRect(-X, 2, X * 2, 3); g.restore();
  return { im: g.canvas, albero, X, SU, larga: P.larga, w: X * 2, h: SU + GIU };
}

const CIELI = { // chi affonda è un altro: il giallo del manifesto. Affonda una mia nave: rosso.
  loro: { cielo: '#ffcf3f', sole: '#fff0bd', monte: ['#f29a3e', '#dc7430'], mare: ['#18a3a5', '#0c6f78', '#07444d'], testo: INK, sotto: '#fff', fumo: ['#33474c', '#4b6064'] },
  mia: { cielo: '#d93a28', sole: '#ff8357', monte: ['#a82a1f', '#7f1c19'], mare: ['#17616b', '#0b3f49', '#052a32'], testo: '#fff3e0', sotto: '#fff3e0', fumo: ['#1d2b31', '#34474c'] },
  sera: { cielo: '#4b3f7c', sole: '#f3a08a', monte: ['#3a3068', '#292450'], mare: ['#2a6b8c', '#174a6c', '#0b2c48'], testo: '#fff', sotto: '#fff', fumo: ['#1d2b31', '#34474c'] },
};
function onde(g, W, y, alto, passo, dx, colore) {
  g.fillStyle = colore; g.beginPath(); g.moveTo(-passo, y); for (let x = -passo + (dx % passo); x < W + passo; x += passo) g.quadraticCurveTo(x + passo / 2, y - alto, x + passo, y); g.lineTo(W + passo, 5000); g.lineTo(-passo, 5000); g.fill();
}
function sfondo(g, W, H, acqua, s, K, xs) {
  g.fillStyle = K.cielo; g.fillRect(0, 0, W, H); g.fillStyle = K.sole; g.beginPath(); g.arc(xs, acqua - 128 * s, 84 * s, 0, TAU); g.fill();
  const m = (f, p) => { g.fillStyle = f; g.beginPath(); g.moveTo(p[0][0] * W, acqua); p.forEach(([x, y], i) => { const q = p[i + 1] || [1.1, 0]; g.quadraticCurveTo(x * W, acqua - y * s, (x + q[0]) / 2 * W, acqua - (y + q[1]) / 2 * s); }); g.lineTo(W * 1.1, acqua); g.fill(); };
  m(K.monte[0], [[-.1, 40], [.12, 120], [.3, 150], [.5, 66], [.8, 34], [1, 40]]); m(K.monte[1], [[.18, 0], [.3, 118], [.42, 74], [.7, 26], [1, 18]]);
  g.fillStyle = K.mare[0]; g.fillRect(0, acqua - 14 * s, W, H);
}
function stella(g, x, y, r, punte, giro, colore) { g.fillStyle = colore; g.beginPath(); for (let i = 0; i < punte * 2; i++) { const a = giro + i / punte * Math.PI, q = r * (i % 2 ? .52 : 1 - (i * 7 % 5) * .07); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
export function esplosione(g, x, y, r, k, giro) { // k da 0 a 1: scoppia in fretta, poi si consuma dal centro
  const su = esce(Math.min(1, k * 3.2)), giu = 1 - tratto(k, .45, 1); if (giu <= 0) return;
  [[1, '#c42d1d', 11], [.8, '#ff8a2a', 10], [.58, '#ffe27a', 9], [.34, '#fffbe8', 8]].forEach(([q, f, n], i) => { const R = r * q * su * (i ? giu ** (.5 + i * .35) : giu ** .4); if (R > .5) stella(g, x, y, R, n, giro + i * .4, f); });
}

/** Riquadro di testo a manifesto: ogni riga riempie la stessa larghezza. Restituisce l'altezza. */
function titolo(g, righe, x, y, w, maxH, colore, k) {
  const misure = righe.map(r => { g.font = '100px Stencil, Impact, sans-serif'; return Math.min(maxH, 100 * w / g.measureText(r).width); }); let yy = y;
  righe.forEach((r, i) => {
    const f = misure[i], q = tratto(k, i * .1, i * .1 + .13); yy += f * .8; if (q > 0) { const z = 1 + (1 - q) ** 2 * .7; g.save(); g.globalAlpha = Math.min(1, q * 2); g.translate(x + w / 2, yy - f * .36); g.scale(z, z); g.font = `${f}px Stencil, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = colore; g.fillText(r, 0, f * .36); g.restore(); } yy += f * .12;
  });
  return yy - y;
}

export class Manifesto {
  constructor(tela) { this.tela = tela; tela.addEventListener('pointerdown', () => { if (this.s && this.s.t > .5) this.s.t = Math.max(this.s.t, this.s.fine - .2); }); }
  /**
   * La nave si spezza e va giù. da: [x, y] nella schermata, il punto da cui si apre e in cui si richiude.
   * coperto(): chiamata quando il manifesto copre tutto, per aggiornare il tabellone dietro.
   */
  affonda({ nave, colore, bandiera, mia, righe, sotto, da, lunga = false }, coperto) {
    const { tela } = this; tela.hidden = false; const W = tela.clientWidth, H = tela.clientHeight, dpr = Math.min(devicePixelRatio || 1, this.lento ? 1 : 2), misura = d => { tela.width = Math.round(W * d); tela.height = Math.round(H * d); }; misura(dpr);
    const largo = W > H * 1.15, s = largo ? Math.min(W * .56 / 400, H / 330) : Math.min(W * 1.1 / (PROFILI[nave].larga * 2), H / 400), K = CIELI[mia ? 'mia' : 'loro'], fermo = calmo.matches;
    const S = this.s = { t: 0, fine: fermo ? 1.3 : lunga ? 2.9 : 2.25, W, H, dpr, largo, s, K, righe, sotto, da, fermo, xc: largo ? W * .69 : W / 2, acqua: largo ? H * .74 : H * .69, P: profilo(nave, colore, bandiera, s * dpr), fumo: [], pezzi: [], giro: Math.random() * TAU, coperto };
    for (let i = 0; i < 26; i++) { const a = -Math.PI * (.12 + Math.random() * .76), v = 190 + Math.random() * 330; S.pezzi.push({ vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3 + Math.random() * 7, a: Math.random() * TAU, w: (Math.random() - .5) * 16, f: [INK, CREMA, colore, '#ff8a2a'][i % 4] }); }
    return new Promise(ok => {
      let prima = 0, n = 0, somma = 0; const giro = ora => {
        const dt = prima ? Math.min(.3, (ora - prima) / 1000) : 0; prima = ora; S.t += dt; // tempo vero: se il telefono arranca si perdono fotogrammi, non secondi
        if (n++ > 1) somma += dt; if (n === 9 && somma > .26 && S.dpr > 1) { this.lento = true; misura(S.dpr = 1); }
        if (S.coperto && S.t > .3) { S.coperto(); S.coperto = null; }
        if (S.t >= S.fine || !tela.offsetParent) { S.coperto?.(); tela.hidden = true; this.s = null; return ok(); }
        this.quadro(S, dt); requestAnimationFrame(giro);
      }; requestAnimationFrame(giro);
    });
  }
  quadro(S, dt) {
    const g = this.tela.getContext('2d'), { W, H, s, K, P, xc, acqua, t, fermo } = S; g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0); g.clearRect(0, 0, W, H); g.save();
    const [x0, y0] = S.da, R = Math.hypot(Math.max(x0, W - x0), Math.max(y0, H - y0)) + 4, apre = fermo ? 1 : esce(tratto(t, 0, .26)), chiude = fermo ? 1 : 1 - tratto(t, S.fine - .24, S.fine) ** 2;
    if (fermo) g.globalAlpha = Math.min(1, t / .2, (S.fine - t) / .2); else if (apre < 1 || chiude < 1) { g.beginPath(); g.arc(x0, y0, Math.max(0, R * Math.min(apre, chiude)), 0, TAU); g.clip(); }
    const botto = .2, tb = fermo ? 1.05 : t - botto, scossa = fermo ? 0 : Math.max(0, 1 - tb / .55) * (tb > 0);
    g.save(); if (scossa) g.translate(Math.sin(t * 83) * scossa * 9, Math.cos(t * 71) * scossa * 9);
    g.save(); g.translate(W / 2, H / 2); g.scale(1.03, 1.03); g.translate(-W / 2, -H / 2); sfondo(g, W, H, acqua, s, K, xc + 96 * s);
    // fumo, dietro la nave
    if (!fermo && tb > .05) { S.colma = (S.colma || 0) + dt; while (S.colma > .045) { S.colma -= .045; S.fumo.push({ x: (Math.random() - .5) * 50, y: -40, r: 16 + Math.random() * 16, vx: -18 - Math.random() * 40, vy: -90 - Math.random() * 70, vr: 20 + Math.random() * 16, e: 0, f: K.fumo[Math.random() * 2 | 0] }); } }
    for (const f of S.fumo) { f.e += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; const r = f.r * (1 - tratto(f.e, .75, 1.5)); if (r > 0) { g.fillStyle = f.f; g.beginPath(); g.arc(xc + f.x * s, acqua + f.y * s, r * s, 0, TAU); g.fill(); } }
    // le due metà: la parte spezzata va giù per prima, prua e poppa si alzano
    const rotta = tratto(tb, 0, 1.75), a = esce(tratto(tb, 0, .9)) * .3 + rotta ** 2 * .42, giu = tb < 0 ? 0 : (esce(tratto(tb, 0, .4)) * 14 + rotta ** 2.1 * 190), ondeggia = tb < 0 ? Math.sin(t * 9) * 1.5 : 0;
    for (const lato of [-1, 1]) {
      g.save(); g.translate(xc + lato * Math.min(1, Math.max(0, tb) * 3) * 7 * s, acqua + (giu + ondeggia) * s); g.scale(s, s); if (tb > 0) g.rotate(-lato * a);
      if (lato > 0 || tb <= 0) g.drawImage(P.albero, -P.X, -P.SU, P.w, P.h);
      g.beginPath(); if (tb > 0) { g.moveTo(lato * 220, -230); g.lineTo(0, -230); for (let i = 0; i <= 12; i++) g.lineTo((i % 2 ? 9 : -7) + (i * 5 % 7 - 3), -150 + i * 16); g.lineTo(lato * 220, 60); g.clip(); } else if (lato > 0) { g.restore(); continue; }
      g.drawImage(P.im, -P.X, -P.SU, P.w, P.h);
      if (tb > 0) { g.strokeStyle = '#ff8a2a'; g.lineWidth = 7; g.beginPath(); for (let i = 5; i <= 12; i++) g.lineTo((i % 2 ? 9 : -7) + (i * 5 % 7 - 3), -150 + i * 16); g.globalAlpha *= .9 * (1 - rotta); g.stroke(); }
      g.restore();
    }
    if (tb > 0 && !fermo) {
      const grande = 158 * s; esplosione(g, xc, acqua - 46 * s, grande, tratto(tb, 0, .62), S.giro); esplosione(g, xc - 92 * s, acqua - 30 * s, grande * .5, tratto(tb, .2, .62), S.giro + 1); esplosione(g, xc + 98 * s, acqua - 34 * s, grande * .55, tratto(tb, .34, .8), S.giro + 2);
      for (const p of S.pezzi) { const y = p.vy * tb + 430 * tb * tb; if (y > 60) continue; g.save(); g.translate(xc + p.vx * tb * s, acqua + (y - 40) * s); g.rotate(p.a + p.w * tb); g.fillStyle = p.f; g.fillRect(-p.r * s, -p.r * .5 * s, p.r * 2 * s, p.r * s); g.restore(); }
    }
    // mare davanti, con la schiuma dove la nave scende
    const y1 = acqua + 7 * s; onde(g, W, y1, 9 * s, 62 * s, t * 26 * s, K.mare[1]);
    if (tb > 0) { g.fillStyle = '#e9fbf6'; for (let i = 0; i < 15; i++) { const f = Math.abs(Math.sin(i * 2.4 + t * 7)), r = (5 + f * 13) * s * (1 - Math.abs(i - 7) / 12) * Math.min(1, tb * 5); g.beginPath(); g.arc(xc + (i - 7) * 17 * s, y1 + 3 * s - f * 5 * s, r, Math.PI, TAU); g.fill(); } }
    onde(g, W, acqua + 40 * s, 12 * s, 88 * s, -t * 38 * s + 900, K.mare[2]); g.restore(); g.restore();
    // parole
    const w = S.largo ? W * .36 : Math.min(W * .88, 560), x = S.largo ? W * .045 : (W - w) / 2, k = fermo ? 1 : t - .16; g.save(); if (scossa) g.translate(-Math.sin(t * 83) * scossa * 4, 0);
    if (S.largo) titolo(g, S.righe, x, H * .16, w, H * .3, K.testo, k); else titolo(g, S.righe, x, Math.max(18, H * .045), w, H * .15, K.testo, k);
    g.restore(); const q = fermo ? 1 : tratto(t, .55, .75); if (q) { const f = Math.max(17, Math.min(26, W * .056)); g.globalAlpha *= q; g.fillStyle = K.sotto; g.font = `700 ${S.largo ? Math.min(24, f) : f}px Saira, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const righe = spezza(g, S.sotto, W * .9), alto = f * 1.3, y = (acqua + 52 * s + H) / 2 - (righe.length - 1) * alto / 2; righe.forEach((r, i) => g.fillText(r, W / 2, y + i * alto)); }
    g.restore();
  }
}
function spezza(g, t, w) { if (g.measureText(t).width <= w) return [t]; const p = t.split(' '), m = p.length / 2 | 0; return [p.slice(0, m + 1).join(' '), p.slice(m + 1).join(' ')]; }

/** Fine battaglia: la nave di chi ha vinto, ferma nel suo manifesto. */
export function ritratto(tela, { colore, bandiera, vinto, sopra = 0 }) {
  const W = tela.clientWidth, H = tela.clientHeight; if (!W || !H) return; const dpr = Math.min(devicePixelRatio || 1, 2.5), g = tela.getContext('2d'), s = Math.min((H - sopra) / 232, W / 380), K = CIELI[vinto ? 'loro' : 'sera'], acqua = H - 26 * s; tela.width = W * dpr; tela.height = H * dpr; g.scale(dpr, dpr);
  sfondo(g, W, H, acqua, s, K, W * .74); const P = profilo(1, colore, bandiera, s * dpr); for (const im of [P.albero, P.im]) g.drawImage(im, W / 2 - P.X * s, acqua - (P.SU - 2) * s, P.w * s, P.h * s); onde(g, W, acqua + 7 * s, 7 * s, 46 * s, 0, K.mare[1]);
}

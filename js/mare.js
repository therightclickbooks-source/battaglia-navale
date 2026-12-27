// Il tabellone: mare che si muove, navi, colpi, fiamme, mirino. Un solo canvas.
import { NAVI, celle, libera, zonaSonar, IGNOTA, ACQUA, COLPITA, AFFONDATA, CERTA } from './regole.js';
import { immagineNave } from './navi.js';
import { esplosione } from './manifesto.js';

const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2;
const VERDE = '#7dffb0';
// Il mio mare è chiaro, quello nemico è profondo: si capisce al volo dove si sta guardando.
// La luce scende con le navi affondate: si comincia di giorno, si finisce di notte. [cielo riflesso in alto, mare, fondo]
const LUCI = [0, .45, .85];
const ACQUE = { mio: [['#35c2bd', '#22b0b0', '#128b92'], ['#f0a183', '#5b93a6', '#2f7393'], ['#5f86bd', '#2f5f97', '#1b4274']], nemico: [['#147e8a', '#0f6f7c', '#0a4f5e'], ['#b9626a', '#454f7c', '#1d3a60'], ['#2c4a80', '#142e58', '#08183a']] };
const FONDO = ['#063f47', '#262a4d', '#0a1530'];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const misto = (a, b, k) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };
const traLuci = (l, t) => { const i = l < LUCI[1] ? 0 : 1, k = Math.max(0, Math.min(1, (l - LUCI[i]) / (LUCI[i + 1] - LUCI[i]))); return misto(t[i], t[i + 1], k); };
/** Il colore dietro al tabellone, a quest'ora della battaglia. */
export const fondoAllaLuce = l => traLuci(l, FONDO);
const molla = k => 1 - (1 - k) ** 3;

export class Mare {
  constructor(tela, { suTiro, suSonar, suFlotta, suTocco } = {}) {
    this.tela = tela; this.g = tela.getContext('2d');
    this.suTiro = suTiro; this.suSonar = suSonar; this.suFlotta = suFlotta; this.suTocco = suTocco;
    this.m = { griglia: new Uint8Array(100), flotta: null, affondate: [], colore: '#fff', tipo: 'mio' };
    this.modo = 'guarda'; // guarda | spara | sonar | posa
    this.mira = null; this.presa = null; this.scossa = 0; this.particelle = []; this.volo = null;
    this.luce = this.sera = 0; this.zoom = { k: 1, a: 1, x: 0, y: 0 }; this.fermo = 0; this.urlo = null; this.cambio = null;
    this.oss = new ResizeObserver(() => this.misura()); this.oss.observe(tela);
    tela.addEventListener('pointerdown', e => this.giu(e));
    tela.addEventListener('pointermove', e => this.muovi(e));
    tela.addEventListener('pointerup', e => this.su(e));
    tela.addEventListener('pointercancel', () => { this.mira = null; this.lascia(true); });
    tela.addEventListener('keydown', e => this.tasto(e));
    tela.addEventListener('blur', () => { if (!this.presa) this.mira = null; });
    this.misura();
    const giro = t => { requestAnimationFrame(giro); if (this.L && tela.offsetParent) this.disegna(t / 1000); };
    requestAnimationFrame(giro);
  }

  misura() {
    const w = this.tela.clientWidth; if (!w) return;
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.W = w; this.dpr = dpr; this.tela.width = this.tela.height = Math.round(w * dpr);
    this.o = Math.max(15, w * .045); this.L = (w - this.o - 3) / 10;
    this.onda = this.tessera(); this.alone = this.bagliore();
  }

  mostra(m) {
    if (m.chi && this.m.chi && m.chi !== this.m.chi && this.L && !calmo.matches) { // si gira lo sguardo: un mare esce, l'altro entra
      const c = document.createElement('canvas'); c.width = c.height = this.tela.width; c.getContext('2d').drawImage(this.tela, 0, 0); this.cambio = { im: c, k: 0, verso: m.tipo === 'nemico' ? 1 : -1 };
    }
    this.m = { ...this.m, ...m };
  }

  // ── sfondo ──
  fondo(g, tipo) {
    const { o, L } = this, A = ACQUE[tipo], v = g.createLinearGradient(o, o, o + L * 3, o + L * 10), c = n => traLuci(this.luce, A.map(q => q[n]));
    v.addColorStop(0, c(0)); v.addColorStop(.42, c(1)); v.addColorStop(1, c(2)); g.fillStyle = v; g.fillRect(o, o, L * 10, L * 10);
  }
  bagliore() {
    const c = document.createElement('canvas'), s = c.width = c.height = 128, g = c.getContext('2d'), v = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    v.addColorStop(0, 'rgba(255,190,90,.95)'); v.addColorStop(.35, 'rgba(255,120,40,.42)'); v.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = v; g.fillRect(0, 0, s, s); return c;
  }
  luna(g, t) { // il riflesso sull'acqua, che trema
    const k = Math.max(0, (this.luce - .3) / .55); if (k <= 0) return; const { o, L } = this;
    for (let i = 0; i < 17; i++) { const a = .5 + .5 * Math.sin(t * 1.7 + i * 2.3), w = L * (.35 + (i * 7 % 5) * .16) * (.6 + a * .5), x = o + L * (7.4 + Math.sin(i * 1.9) * (.25 + i * .05)), y = o + L * (.35 + i * .57); g.fillStyle = `rgba(255,240,205,${(.05 + .2 * a) * Math.min(1, k)})`; g.fillRect(x - w / 2, y, w, L * .055); }
  }
  tessera() {
    const s = Math.round(this.L * 2.5 * this.dpr), c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.17)'; g.lineWidth = Math.max(1, s * .018); g.lineCap = 'round';
    for (const [x, y, w] of [[.12, .2, .26], [.6, .38, .3], [.25, .68, .34], [.74, .86, .18]]) {
      g.beginPath(); g.moveTo(x * s, y * s); g.quadraticCurveTo((x + w / 4) * s, (y - .07) * s, (x + w / 2) * s, y * s); g.quadraticCurveTo((x + w * .75) * s, (y + .06) * s, Math.min(x + w, .98) * s, y * s); g.stroke();
    }
    return c;
  }

  centro(c) { return [this.o + (c % 10 + .5) * this.L, this.o + ((c / 10 | 0) + .5) * this.L]; }

  disegna(ora) {
    let dt = Math.min(.05, ora - (this.ora || ora)); this.ora = ora; const vero = dt; if (this.fermo > 0) { this.fermo -= dt; dt = 0; } // un attimo di gelo quando il colpo arriva
    const { g, W, o, L, dpr, m } = this, t = this.t = (this.t || 0) + dt, lato = L * 10, ferma = calmo.matches;
    this.luce += (this.sera - this.luce) * Math.min(1, vero * (ferma ? 60 : 1.1));
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W); g.save();
    const q = this.cambio; if (q) { q.k += vero / .3; if (q.k >= 1) this.cambio = null; else { const e = molla(q.k); g.drawImage(q.im, -q.verso * e * W, 0, W, W); g.translate(q.verso * (1 - e) * W, 0); } }
    this.scossa = Math.max(0, this.scossa - dt * 2.2);
    if (this.scossa && !ferma) g.translate(Math.sin(t * 70) * this.scossa * 6, Math.cos(t * 57) * this.scossa * 6);
    const z = this.zoom; z.k += (z.a - z.k) * Math.min(1, dt * (z.a > 1 ? 5 : 4)); if (z.k > 1.002 && !ferma) { g.translate(z.x, z.y); g.scale(z.k, z.k); g.translate(-z.x, -z.y); }
    this.fondo(g, m.tipo);

    g.save(); g.beginPath(); g.rect(o, o, lato, lato); g.clip();
    const s = this.onda.width / dpr, dx = ferma ? 0 : (t * 5) % s, dy = ferma ? 0 : Math.sin(t * .5) * 4;
    for (let y = -1; y * s < lato + s; y++) for (let x = -1; x * s < lato + s; x++) g.drawImage(this.onda, o + x * s + dx, o + y * s + dy, s, s);

    this.luna(g, ferma ? 0 : t);
    // caselle già risolte come acqua: il fondale si schiarisce
    for (let c = 0; c < 100; c++) if (m.griglia[c] === ACQUA || m.griglia[c] === CERTA) {
      g.fillStyle = m.griglia[c] === ACQUA ? 'rgba(233,251,246,.2)' : 'rgba(233,251,246,.09)';
      g.fillRect(o + c % 10 * L, o + (c / 10 | 0) * L, L, L);
    }
    g.strokeStyle = 'rgba(255,255,255,.24)'; g.lineWidth = 1; g.beginPath();
    for (let i = 1; i < 10; i++) { g.moveTo(o + i * L, o); g.lineTo(o + i * L, o + lato); g.moveTo(o, o + i * L); g.lineTo(o + lato, o + i * L); }
    g.stroke();

    // le fiamme fanno luce, di più quando fa buio
    g.globalCompositeOperation = 'lighter'; for (let c = 0; c < 100; c++) if (m.griglia[c] === COLPITA) { const [x, y] = this.centro(c), r = L * (1.15 + this.luce * .9) * (1 + (ferma ? 0 : Math.sin(t * 9 + c) * .07)); g.globalAlpha = .4 + this.luce * .4; g.drawImage(this.alone, x - r, y - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    // navi
    const mossa = this.presa?.mossa;
    (m.flotta || []).forEach((n, i) => {
      if (!n || (mossa && this.presa.i === i)) return;
      const giu = m.affondate.includes(i);
      if (!m.visibile && !giu) return;
      if (giu) this.relitto(g, i, n[0], n[1], ferma ? 0 : t); else this.nave(g, i, n[0], n[1], false, ferma ? 0 : Math.sin(t * 1.3 + i * 1.9) * L * .018);
    });
    if (mossa) this.fantasma(g);

    // segni
    for (let c = 0; c < 100; c++) {
      const v = m.griglia[c]; if (v === IGNOTA) continue;
      const [x, y] = this.centro(c);
      if (v === ACQUA) {
        g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = L * .05; g.beginPath(); g.arc(x, y, L * .24, 0, TAU); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, L * .1, 0, TAU); g.fill();
      } else if (v === CERTA) { g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.arc(x, y, L * .06, 0, TAU); g.fill(); }
      else if (v === COLPITA) this.fuoco(g, x, y, ferma ? 1 : t + c * 1.37);
      else if (v === AFFONDATA && !m.flotta) { g.fillStyle = '#04161b'; g.beginPath(); g.arc(x, y, L * .3, 0, TAU); g.fill(); }
    }
    if (m.sonar) this.scoperte(g, m.sonar, ferma ? 0 : t);
    if (this.radar) this.giroRadar(g, dt, ferma);
    if (this.mira != null && this.modo === 'spara') this.mirino(g, this.mira, t);
    if (this.mira != null && this.modo === 'sonar') this.riquadro(g, zonaSonar(this.mira), t);
    g.restore();

    this.coordinate(g);
    // cornice accesa: tocca a me
    const mia = this.modo === 'spara'; g.strokeStyle = mia ? '#ffcf3f' : 'rgba(255,255,255,.55)'; g.lineWidth = mia ? 3 + (ferma ? 0 : Math.sin(t * 5) * .9) : 2; g.strokeRect(o, o, lato, lato);
    this.effetti(g, dt, t); g.restore(); this.grida(g, vero);
  }

  coordinate(g) {
    const { o, L } = this; g.textAlign = 'center'; g.textBaseline = 'middle';
    const f = Math.max(10.5, Math.min(15, o * .72));
    const X = this.mira == null ? -1 : this.mira % 10, Y = this.mira == null ? -1 : this.mira / 10 | 0;
    for (let i = 0; i < 10; i++) {
      g.font = `${i === X ? 800 : 600} ${i === X ? f + 3 : f}px Saira, sans-serif`; g.fillStyle = i === X ? '#ffcf3f' : 'rgba(233,251,246,.78)';
      g.fillText('ABCDEFGHIJ'[i], o + (i + .5) * L, o * .5);
      g.font = `${i === Y ? 800 : 600} ${i === Y ? f + 3 : f}px Saira, sans-serif`; g.fillStyle = i === Y ? '#ffcf3f' : 'rgba(233,251,246,.78)';
      g.fillText(i + 1, o * .48, o + (i + .5) * L);
    }
  }

  nave(g, i, c, d, giu, su = 0) {
    const im = immagineNave(i, d, this.L * this.dpr, this.m.colore, giu, this.m.bandiera);
    g.drawImage(im, this.o + c % 10 * this.L, this.o + (c / 10 | 0) * this.L + su, im.width / this.dpr, im.height / this.dpr);
  }

  /** Quello che resta di una nave: due tronconi scuri, storti, con le braci. */
  relitto(g, i, c, d, t) {
    const { o, L, dpr, m } = this, im = immagineNave(i, d, L * dpr, m.colore, true, m.bandiera), n = NAVI[i].l, x = o + c % 10 * L, y = o + (c / 10 | 0) * L, w = im.width / dpr, h = im.height / dpr;
    g.fillStyle = 'rgba(2,14,20,.34)'; g.beginPath(); g.ellipse(x + (d ? .5 : n / 2) * L, y + (d ? n / 2 : .5) * L, (d ? .56 : n * .54) * L, (d ? n * .54 : .56) * L, 0, 0, TAU); g.fill();
    for (const s of [0, 1]) {
      const m0 = n / 2 * L, cx = x + (d ? .5 * L : m0 + (s ? .5 : -.5) * m0), cy = y + (d ? m0 + (s ? .5 : -.5) * m0 : .5 * L); g.save(); g.translate(cx, cy); g.rotate((s ? -1 : 1) * .09); g.translate(-cx, -cy); g.beginPath();
      if (d) g.rect(x - L * .2, s ? y + m0 + L * .06 : y - L * .2, w + L * .4, m0 + L * .14); else g.rect(s ? x + m0 + L * .06 : x - L * .2, y - L * .2, m0 + L * .14, h + L * .4); g.clip(); g.drawImage(im, x, y, w, h); g.restore();
    }
    for (let k = 0; k < n; k++) { const a = .45 + .4 * Math.sin(t * 3.1 + k * 2.1 + i), px = x + (d ? .5 : k + .5) * L, py = y + (d ? k + .5 : .5) * L; g.fillStyle = `rgba(255,106,60,${a})`; g.beginPath(); g.arc(px, py, L * .085, 0, TAU); g.fill(); }
  }

  fuoco(g, x, y, t) {
    const L = this.L * 1.18;
    g.fillStyle = 'rgba(10,22,27,.62)'; g.beginPath(); g.ellipse(x, y + L * .08, L * .36, L * .3, 0, 0, TAU); g.fill();
    for (const [h, w, f, k] of [[.78, .33, '#e6402e', 7], [.56, .23, '#ff8a2a', 9], [.34, .13, '#ffe27a', 12]]) {
      const H = L * h * (1 + Math.sin(t * k) * .1), W = L * w, s = Math.sin(t * k * .7) * L * .07, b = y + L * .27;
      g.fillStyle = f; g.beginPath(); g.moveTo(x, b); g.bezierCurveTo(x - W * 1.3, b, x - W, b - H * .5, x + s, b - H);
      g.bezierCurveTo(x + W * .9, b - H * .55, x + W * 1.3, b, x, b); g.fill();
    }
  }

  mirino(g, c, t) {
    const { o, L } = this, [x, y] = this.centro(c), ok = this.m.griglia[c] === IGNOTA, col = ok ? '#ffcf3f' : 'rgba(255,255,255,.5)';
    g.fillStyle = ok ? 'rgba(255,207,63,.2)' : 'rgba(255,255,255,.1)';
    g.fillRect(o + c % 10 * L, o, L, L * 10); g.fillRect(o, o + (c / 10 | 0) * L, L * 10, L);
    const r = L * (.42 + Math.sin(t * 8) * .03);
    g.strokeStyle = col; g.lineWidth = L * .08; g.beginPath(); g.arc(x, y, r, 0, TAU);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(x + a * L * .22, y + b * L * .22); g.lineTo(x + a * L * .66, y + b * L * .66); }
    g.stroke();
  }

  // ── sonar ──
  quadrato(zona) { const x = zona[0] % 10, y = zona[0] / 10 | 0, n = Math.sqrt(zona.length); return [this.o + x * this.L, this.o + y * this.L, n * this.L]; }
  riquadro(g, zona, t) { // dove finirà il sonar: angoli marcati, si vede anche attorno al dito
    const [x, y, s] = this.quadrato(zona), q = s * .22, p = Math.sin(t * 7) * this.L * .03;
    g.fillStyle = 'rgba(125,255,176,.24)'; g.fillRect(x, y, s, s);
    g.strokeStyle = VERDE; g.lineWidth = this.L * .1; g.lineCap = 'round'; g.beginPath();
    for (const [a, b, u, v] of [[x - p, y - p, 1, 1], [x + s + p, y - p, -1, 1], [x - p, y + s + p, 1, -1], [x + s + p, y + s + p, -1, -1]]) { g.moveTo(a + u * q, b); g.lineTo(a, b); g.lineTo(a, b + v * q); }
    g.stroke();
  }
  eco(g, c, t, k = 1) {
    const [x, y] = this.centro(c), L = this.L, r = L * (.25 + .03 * Math.sin(t * 4 + c));
    g.globalAlpha = k; g.fillStyle = 'rgba(125,255,176,.3)'; g.beginPath(); g.arc(x, y, r * 1.6, 0, TAU); g.fill(); g.fillStyle = VERDE; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  scoperte(g, { zona, trovate }, t) { // quello che so dal mio sonar resta segnato finché non sparo su quelle caselle
    const ignote = zona.filter(c => this.m.griglia[c] === IGNOTA); if (!ignote.length || this.radar) return;
    const [x, y, s] = this.quadrato(zona); g.save(); g.strokeStyle = VERDE; g.globalAlpha = .7; g.lineWidth = this.L * .05; g.setLineDash([this.L * .2, this.L * .14]); g.strokeRect(x + 1, y + 1, s - 2, s - 2); g.restore();
    for (const c of ignote) {
      if (trovate.includes(c)) { this.eco(g, c, t); continue; }
      g.fillStyle = 'rgba(233,251,246,.12)'; g.fillRect(this.o + c % 10 * this.L, this.o + (c / 10 | 0) * this.L, this.L, this.L);
      const [a, b] = this.centro(c); g.fillStyle = 'rgba(125,255,176,.75)'; g.beginPath(); g.arc(a, b, this.L * .06, 0, TAU); g.fill();
    }
  }
  /** Il radar gira sulla zona. trovate: caselle di nave da far comparire, oppure null per chi guarda soltanto. eco(): a ogni nave trovata. */
  async sonar(zona, trovate, eco) {
    await new Promise(fine => { this.radar = { zona, trovate, eco, fine, k: 0, viste: new Set() }; });
    await pausa(trovate ? 420 : 150);
  }
  giroRadar(g, dt, ferma) {
    const r = this.radar, [x, y, s] = this.quadrato(r.zona), cx = x + s / 2, cy = y + s / 2, R = s * .72; r.k = Math.min(1, r.k + dt / (ferma ? .5 : 1.9));
    const giro = r.k * TAU * 1.5 - TAU / 4, fatto = Math.max(0, r.k * 1.5 - .5) * TAU; // mezzo giro di attesa, poi un giro che scopre
    g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip();
    g.fillStyle = 'rgba(3,38,34,.62)'; g.fillRect(x, y, s, s);
    for (const c of r.zona) { const v = this.m.griglia[c]; if (v === COLPITA) { const [a, b] = this.centro(c); this.fuoco(g, a, b, this.t); } }
    g.strokeStyle = 'rgba(125,255,176,.4)'; g.lineWidth = 1.5; for (const k of [.33, .66, 1]) { g.beginPath(); g.arc(cx, cy, s / 2 * k, 0, TAU); g.stroke(); }
    if (!ferma) for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(125,255,176,${.3 * (1 - i / 14)})`; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, giro - (i + 1) * .075, giro - i * .075 + .01); g.fill(); }
    if (!ferma) { g.strokeStyle = VERDE; g.lineWidth = this.L * .06; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(giro) * R, cy + Math.sin(giro) * R); g.stroke(); }
    for (const c of r.trovate || []) {
      const [a, b] = this.centro(c), ang = ((Math.atan2(b - cy, a - cx) - TAU / 4) % TAU + TAU) % TAU; // la lancetta comincia a scoprire verso il basso
      if (ferma || ang <= fatto) { if (!r.viste.has(c)) { r.viste.add(c); r.eco?.(); } this.eco(g, c, this.t); }
    }
    g.restore(); g.strokeStyle = VERDE; g.lineWidth = this.L * .08; g.strokeRect(x, y, s, s);
    if (r.k >= 1) { this.radar = null; r.fine(); }
  }

  // ── colpi ──
  /** Il proiettile parte, cade sulla casella, poi chiama arrivo(). Si risolve quando l'effetto è finito. */
  async spara(c, esito, corpo, arrivo) {
    const [x, y] = this.centro(c), breve = calmo.matches, L = this.L;
    Object.assign(this.zoom, { x, y, a: 1.1 });
    await new Promise(fine => { this.volo = { x, y, x0: this.W * (x > this.W / 2 ? .1 : .9), y0: this.m.tipo === 'nemico' ? this.W * 1.05 : -this.W * .05, k: 0, durata: breve ? .15 : .74, fine, scia: 0 }; });
    arrivo();
    if (esito === 'acqua') { this.spruzzo(x, y); this.zoom.a = 1; await pausa(breve ? 250 : 560); return; }
    if (!breve) { this.fermo = .075; this.zoom.k = 1.3; } this.zoom.a = 1; this.scoppio(x, y, 1.25); this.scossa = 1;
    await pausa(breve ? 250 : esito === 'affondata' ? 260 : 620);
    if (esito === 'affondata') for (const q of corpo) { const [a, b] = this.centro(q); this.scoppio(a, b, .85); this.scossa = 1; await pausa(breve ? 30 : 85); }
  }
  /** Una parola gridata sul tabellone, lontano dal punto c. */
  grido(testo, c, colore) { this.urlo = { testo, colore, k: 0, y: c < 50 ? .72 : .26 }; }
  grida(g, dt) {
    const u = this.urlo; if (!u) return; u.k += dt; if (u.k > .95) { this.urlo = null; return; }
    const { W } = this, ferma = calmo.matches, e = ferma ? 1 : Math.min(1, u.k / .13), via = Math.max(0, (u.k - .72) / .23); g.save(); g.font = '100px Stencil, Impact, sans-serif'; const f = Math.min(W * .2, 100 * W * .86 / g.measureText(u.testo).width);
    g.translate(W / 2, W * u.y - (ferma ? 0 : via * W * .04)); g.rotate(-.07); const z = 1 + (1 - e) ** 2 * 1.1; g.scale(z, z); g.globalAlpha = Math.min(1, e * 1.4) * (1 - via); g.font = `${f}px Stencil, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = '#04262b'; g.lineWidth = f * .2; g.strokeText(u.testo, 0, f * .05); g.fillStyle = u.colore; g.fillText(u.testo, 0, 0); g.restore();
  }
  aggiungi(p) { if (this.particelle.length < 420) this.particelle.push({ eta: 0, ...p }); }
  spruzzo(x, y) {
    const L = this.L;
    this.aggiungi({ tipo: 'colonna', x, y, r: L * .34, alto: L * 2.1, vita: .62 });
    for (let i = 0; i < 3; i++) this.aggiungi({ tipo: 'anello', x, y, r: L * .2, vr: L * 2, vita: .8, eta: -i * .12 });
    for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, v = L * (.7 + Math.random() * 1.8); this.aggiungi({ tipo: 'goccia', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - L * 4.4 * Math.random() - L, g: L * 9.5, r: L * (.05 + Math.random() * .08), vita: .5 + Math.random() * .4, f: '#f2fffb' }); }
  }
  scoppio(x, y, k) {
    const L = this.L * k;
    for (let i = 0; i < 9; i++) this.aggiungi({ tipo: 'fumo', x: x + (Math.random() - .5) * L * .8, y, vx: (Math.random() - .3) * L * .8, vy: -L * (.6 + Math.random() * 1.1), r: L * (.2 + Math.random() * .2), vr: L * .5, vita: .9 + Math.random() * .7, eta: -.1 - Math.random() * .2 });
    this.aggiungi({ tipo: 'anello', x, y, r: L * .5, vr: L * 5.5, vita: .42, f: '255,226,122' });
    this.aggiungi({ tipo: 'scoppio', x, y, r: L * 1.7, giro: Math.random() * TAU, vita: .52 });
    for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = L * (1.5 + Math.random() * 5.5); this.aggiungi({ tipo: 'goccia', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - L * 1.6, g: L * 7, r: L * (.05 + Math.random() * .1), vita: .4 + Math.random() * .5, f: ['#ffe27a', '#ff8a2a', '#e6402e', '#f3f1e7'][i % 4] }); }
  }
  effetti(g, dt, t) {
    const L = this.L;
    // fumo leggero sulle navi affondate
    this.prossimoFumo = (this.prossimoFumo || 0) - dt;
    if (this.prossimoFumo < 0 && !calmo.matches) {
      this.prossimoFumo = .22;
      const n = this.m.affondate[Math.random() * this.m.affondate.length | 0];
      if (n != null && this.m.flotta?.[n]) { const q = celle(n, ...this.m.flotta[n]), [x, y] = this.centro(q[Math.random() * q.length | 0]); this.aggiungi({ tipo: 'fumo', x, y, vx: L * .16, vy: -L * .35, r: L * .1, vr: L * .16, vita: 1.6 }); }
    }
    this.prossimaVampa = (this.prossimaVampa || 0) - dt; // le caselle colpite continuano a bruciare
    if (this.prossimaVampa < 0 && !calmo.matches) { this.prossimaVampa = .16; const l = []; for (let c = 0; c < 100; c++) if (this.m.griglia[c] === COLPITA) l.push(c); if (l.length) { const [x, y] = this.centro(l[Math.random() * l.length | 0]); this.aggiungi({ tipo: 'fumo', x, y: y - L * .3, vx: L * (.1 + Math.random() * .25), vy: -L * (.5 + Math.random() * .4), r: L * .13, vr: L * .22, vita: 1.3 }); } }
    const v = this.volo;
    if (v) {
      v.k = Math.min(1, v.k + dt / v.durata);
      const k = v.k ** 1.25, x = v.x0 + (v.x - v.x0) * k, y = v.y0 + (v.y - v.y0) * k, h = Math.sin(k * Math.PI), r = L * (.15 + h * .27);
      if (!calmo.matches) { // l'attesa: un cerchio che si stringe sulla casella
        g.strokeStyle = this.m.tipo === 'mio' ? '#ff6a4d' : '#ffcf3f'; g.globalAlpha = Math.min(1, k * 2.5); g.lineWidth = L * .09; const R = L * (.5 + (1 - k) * 1.9); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + k * 1.6; g.moveTo(v.x + Math.cos(a) * R, v.y + Math.sin(a) * R); g.arc(v.x, v.y, R, a, a + TAU / 4 * .66); } g.stroke(); g.globalAlpha = 1;
        v.scia -= dt; if (v.scia < 0) { v.scia = .022; this.aggiungi({ tipo: 'scia', x, y: y - h * L * .8, r: r * .75, vr: L * .25, vita: .34 }); }
      }
      g.fillStyle = 'rgba(2,30,38,.35)'; g.beginPath(); g.ellipse(x + h * L * .7, y + h * L * 1.1, r * .8, r * .6, 0, 0, TAU); g.fill();
      g.fillStyle = '#16262c'; g.beginPath(); g.arc(x, y - h * L * .8, r, 0, TAU); g.fill();
      g.fillStyle = '#fff6d2'; g.beginPath(); g.arc(x - r * .3, y - h * L * .8 - r * .35, r * .32, 0, TAU); g.fill();
      if (k >= 1) { this.volo = null; v.fine(); }
    }
    this.particelle = this.particelle.filter(p => {
      p.eta += dt; if (p.eta < 0) return true; if (p.eta > p.vita) return false;
      const k = 1 - p.eta / p.vita; p.r += (p.vr || 0) * dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.vy += (p.g || 0) * dt;
      if (p.tipo === 'anello') { g.strokeStyle = `rgba(${p.f || '255,255,255'},${k * .9})`; g.lineWidth = L * .09 * k + .5; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * .8, 0, 0, TAU); g.stroke(); }
      else if (p.tipo === 'fumo') { g.fillStyle = `rgba(28,42,48,${k * .42})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
      else if (p.tipo === 'scia') { g.fillStyle = `rgba(233,251,246,${k * .4})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
      else if (p.tipo === 'scoppio') esplosione(g, p.x, p.y, p.r, 1 - k, p.giro);
      else if (p.tipo === 'colonna') { // l'acqua si alza dritta e ricade
        const q = p.eta / p.vita, h = p.alto * Math.sin(Math.min(1, q * 1.15) * Math.PI) ** .7 * (q < .87 ? 1 : 0), w = p.r * (1 + q * .7); if (h > 1) for (const [a, b, f] of [[1, 1, '#bfeee9'], [.62, .86, '#ffffff']]) { g.fillStyle = f; g.beginPath(); g.moveTo(p.x - w * a, p.y); g.quadraticCurveTo(p.x - w * a * .45, p.y - h * b * .5, p.x - w * a * .5, p.y - h * b); g.quadraticCurveTo(p.x, p.y - h * b * 1.22, p.x + w * a * .5, p.y - h * b); g.quadraticCurveTo(p.x + w * a * .45, p.y - h * b * .5, p.x + w * a, p.y); g.quadraticCurveTo(p.x, p.y + w * a * .5, p.x - w * a, p.y); g.fill(); }
      }
      else { g.globalAlpha = Math.min(1, k * 2); g.fillStyle = p.f; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); g.globalAlpha = 1; }
      return true;
    });
  }

  // ── dita ──
  dove(e, bordo = .7) {
    const b = this.tela.getBoundingClientRect(), x = (e.clientX - b.left - this.o) / this.L, y = (e.clientY - b.top - this.o) / this.L;
    if (x < -bordo || y < -bordo || x > 10 + bordo || y > 10 + bordo) return null;
    const q = v => Math.max(0, Math.min(9, Math.floor(v)));
    return { x, y, c: q(y) * 10 + q(x) };
  }
  giu(e) {
    const p = this.dove(e); if (!p) return;
    if (this.modo === 'spara' || this.modo === 'sonar') { this.tela.setPointerCapture(e.pointerId); this.mira = p.c; }
    else if (this.modo === 'posa') {
      const f = this.m.flotta;
      // si prende la nave toccata o, se il dito è un po' fuori, la più vicina entro una casella
      let i = f.findIndex((n, k) => celle(k, n[0], n[1]).includes(p.c));
      if (i < 0) {
        let min = 1.1;
        f.forEach((n, k) => celle(k, n[0], n[1]).forEach(q => { const d = Math.hypot(q % 10 + .5 - p.x, (q / 10 | 0) + .5 - p.y); if (d < min) { min = d; i = k; } }));
      }
      if (i < 0) return;
      this.tela.setPointerCapture(e.pointerId);
      const [c, d] = f[i];
      this.presa = { i, d, dx: p.x - c % 10, dy: p.y - (c / 10 | 0), x0: e.clientX, y0: e.clientY, mossa: false, c, ok: true, tocco: p.c };
    } else this.suTocco?.();
  }
  muovi(e) {
    if ((this.modo === 'spara' || this.modo === 'sonar') && this.mira != null && (e.buttons || e.pointerType !== 'mouse')) { const p = this.dove(e, 1.2); this.mira = p ? p.c : null; if (!p) this.fuori = true; return; }
    const q = this.presa; if (!q) return;
    if (!q.mossa && Math.hypot(e.clientX - q.x0, e.clientY - q.y0) < 7) return;
    q.mossa = true;
    const b = this.tela.getBoundingClientRect(), L = NAVI[q.i].l;
    q.px = (e.clientX - b.left - this.o) / this.L - q.dx; q.py = (e.clientY - b.top - this.o) / this.L - q.dy;
    const x = Math.max(0, Math.min(10 - (q.d ? 1 : L), Math.round(q.px))), y = Math.max(0, Math.min(10 - (q.d ? L : 1), Math.round(q.py)));
    q.c = y * 10 + x; q.ok = libera(this.m.flotta, q.i, q.c, q.d);
  }
  su() {
    if (this.modo === 'spara' && this.mira != null) {
      const c = this.mira; this.mira = null;
      if (this.m.griglia[c] === IGNOTA) this.suTiro?.(c);
      return;
    }
    if (this.modo === 'sonar' && this.mira != null) { const c = this.mira; this.mira = null; return this.suSonar?.(c); }
    this.lascia(false);
  }
  lascia(annulla) {
    const q = this.presa; if (!q) return; this.presa = null; if (annulla) return;
    const f = this.m.flotta.map(n => [...n]);
    if (q.mossa) { if (q.ok) { f[q.i] = [q.c, q.d]; this.suFlotta?.(f, true); } else this.suFlotta?.(null, false); return; }
    // tocco semplice: ruota attorno alla casella toccata, cercando il posto libero più vicino
    const d = 1 - q.d, L = NAVI[q.i].l, X = q.tocco % 10, Y = q.tocco / 10 | 0, posti = [];
    for (let c = 0; c < 100; c++) if (libera(f, q.i, c, d)) {
      const cx = c % 10 + (d ? 0 : (L - 1) / 2), cy = (c / 10 | 0) + (d ? (L - 1) / 2 : 0);
      posti.push([Math.hypot(cx - X, cy - Y), c]);
    }
    posti.sort((a, b) => a[0] - b[0]);
    if (posti.length && posti[0][0] < 3.2) { f[q.i] = [posti[0][1], d]; this.suFlotta?.(f, true); } else this.suFlotta?.(null, false);
  }
  fantasma(g) {
    const q = this.presa, { o, L } = this;
    g.fillStyle = q.ok ? 'rgba(255,255,255,.4)' : 'rgba(230,64,46,.6)';
    celle(q.i, q.c, q.d).forEach(c => g.fillRect(o + c % 10 * L + 1, o + (c / 10 | 0) * L + 1, L - 2, L - 2));
    const im = immagineNave(q.i, q.d, L * this.dpr, this.m.colore, false, this.m.bandiera), z = 1.07;
    g.globalAlpha = .94; g.drawImage(im, o + q.px * L, o + q.py * L - L * .12, im.width / this.dpr * z, im.height / this.dpr * z); g.globalAlpha = 1;
  }
  tasto(e) {
    if (this.modo !== 'spara' && this.modo !== 'sonar') return;
    const d = { ArrowUp: -10, ArrowDown: 10, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) { e.preventDefault(); const c = (this.mira ?? 44) + d; if (c >= 0 && c < 100 && (Math.abs(d) === 10 || (c / 10 | 0) === ((this.mira ?? 44) / 10 | 0))) this.mira = c; }
    else if ((e.key === 'Enter' || e.key === ' ') && this.mira != null) { e.preventDefault(); this.su(); }
  }
}

export const pausa = ms => new Promise(r => setTimeout(r, ms));

/** Miniatura di un mare per la striscia dei giocatori. */
export function miniatura(tela, m) {
  const s = tela.clientWidth || 64, dpr = Math.min(devicePixelRatio || 1, 3), g = tela.getContext('2d');
  tela.width = tela.height = Math.round(s * dpr); const L = tela.width / 10;
  g.fillStyle = m.tipo === 'mio' ? '#1a9fa2' : '#083f4b'; g.fillRect(0, 0, tela.width, tela.width);
  (m.flotta || []).forEach((n, i) => {
    const giu = m.affondate.includes(i); if (!m.visibile && !giu) return;
    g.fillStyle = giu ? '#04161b' : m.colore;
    celle(i, n[0], n[1]).forEach(c => g.fillRect(c % 10 * L, (c / 10 | 0) * L, L + .5, L + .5));
  });
  for (let c = 0; c < 100; c++) {
    const v = m.griglia[c]; if (!v) continue;
    const x = (c % 10 + .5) * L, y = ((c / 10 | 0) + .5) * L;
    g.fillStyle = v === ACQUA ? '#e9fbf6' : v === CERTA ? 'rgba(233,251,246,.35)' : v === COLPITA ? '#ff5a3c' : '#ff7a5c';
    const r = v === COLPITA ? L * .48 : v === ACQUA ? L * .24 : L * .2;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}

// Il tabellone: mare che si muove, navi, colpi, fiamme, mirino. Un solo canvas.
import { NAVI, celle, libera, zonaSonar, IGNOTA, ACQUA, COLPITA, AFFONDATA, CERTA } from './regole.js';
import { immagineNave } from './navi.js';

const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const TAU = Math.PI * 2;
// Il mio mare è turchese, quello nemico è profondo: si capisce al volo dove si sta guardando.
const VERDE = '#7dffb0';
const ACQUE = { mio: ['#22b0b0', '#128b92'], nemico: ['#0f6f7c', '#0a4f5e'] };

export class Mare {
  constructor(tela, { suTiro, suSonar, suFlotta, suTocco } = {}) {
    this.tela = tela; this.g = tela.getContext('2d');
    this.suTiro = suTiro; this.suSonar = suSonar; this.suFlotta = suFlotta; this.suTocco = suTocco;
    this.m = { griglia: new Uint8Array(100), flotta: null, affondate: [], colore: '#fff', tipo: 'mio' };
    this.modo = 'guarda'; // guarda | spara | sonar | posa
    this.mira = null; this.presa = null; this.scossa = 0; this.particelle = []; this.volo = null;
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
    this.fondi = {};
    this.onda = this.tessera();
  }

  mostra(m) { this.m = { ...this.m, ...m }; }

  // ── sfondo ──
  fondo(tipo) {
    if (this.fondi[tipo]) return this.fondi[tipo];
    const { W, o, L, dpr } = this, c = document.createElement('canvas'); c.width = c.height = this.tela.width;
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const v = g.createLinearGradient(0, 0, W * .5, W); v.addColorStop(0, ACQUE[tipo][0]); v.addColorStop(1, ACQUE[tipo][1]);
    g.fillStyle = v; g.fillRect(o, o, L * 10, L * 10);
    return this.fondi[tipo] = c;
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

  disegna(t) {
    const { g, W, o, L, dpr, m } = this, dt = Math.min(.05, t - (this.t || t)); this.t = t;
    const lato = L * 10, ferma = calmo.matches;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, W);
    this.scossa = Math.max(0, this.scossa - dt * 2.2);
    if (this.scossa && !ferma) g.translate(Math.sin(t * 70) * this.scossa * 5, Math.cos(t * 57) * this.scossa * 5);
    g.drawImage(this.fondo(m.tipo), 0, 0, W, W);

    g.save(); g.beginPath(); g.rect(o, o, lato, lato); g.clip();
    const s = this.onda.width / dpr, dx = ferma ? 0 : (t * 5) % s, dy = ferma ? 0 : Math.sin(t * .5) * 4;
    for (let y = -1; y * s < lato + s; y++) for (let x = -1; x * s < lato + s; x++) g.drawImage(this.onda, o + x * s + dx, o + y * s + dy, s, s);

    // caselle già risolte come acqua: il fondale si schiarisce
    for (let c = 0; c < 100; c++) if (m.griglia[c] === ACQUA || m.griglia[c] === CERTA) {
      g.fillStyle = m.griglia[c] === ACQUA ? 'rgba(233,251,246,.2)' : 'rgba(233,251,246,.09)';
      g.fillRect(o + c % 10 * L, o + (c / 10 | 0) * L, L, L);
    }
    g.strokeStyle = 'rgba(255,255,255,.24)'; g.lineWidth = 1; g.beginPath();
    for (let i = 1; i < 10; i++) { g.moveTo(o + i * L, o); g.lineTo(o + i * L, o + lato); g.moveTo(o, o + i * L); g.lineTo(o + lato, o + i * L); }
    g.stroke();

    // navi
    const mossa = this.presa?.mossa;
    (m.flotta || []).forEach((n, i) => {
      if (!n || (mossa && this.presa.i === i)) return;
      const giu = m.affondate.includes(i);
      if (!m.visibile && !giu) return;
      this.nave(g, i, n[0], n[1], giu, ferma ? 0 : Math.sin(t * 1.3 + i * 1.9) * L * .018);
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
      else if (v === AFFONDATA) { g.strokeStyle = '#ff6a4d'; g.lineWidth = L * .09; g.lineCap = 'round'; const q = L * .15; g.beginPath(); g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q); g.stroke(); }
    }
    if (m.sonar) this.scoperte(g, m.sonar, ferma ? 0 : t);
    if (this.radar) this.giroRadar(g, dt, ferma);
    if (this.mira != null && this.modo === 'spara') this.mirino(g, this.mira, t);
    if (this.mira != null && this.modo === 'sonar') this.riquadro(g, zonaSonar(this.mira), t);
    g.restore();

    this.coordinate(g);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.strokeRect(o, o, lato, lato);
    this.effetti(g, dt, t);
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

  fuoco(g, x, y, t) {
    const L = this.L;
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
    const [x, y] = this.centro(c), breve = calmo.matches;
    await new Promise(fine => { this.volo = { x, y, x0: this.W * (x > this.W / 2 ? .1 : .9), y0: this.m.tipo === 'nemico' ? this.W * 1.05 : -this.W * .05, k: 0, durata: breve ? .15 : .62, fine }; });
    arrivo();
    if (esito === 'acqua') { this.spruzzo(x, y); await pausa(breve ? 250 : 520); return; }
    this.scoppio(x, y, 1); this.scossa = .7;
    await pausa(breve ? 250 : 520);
    if (esito === 'affondata') {
      for (const q of corpo) { const [a, b] = this.centro(q); this.scoppio(a, b, .8); this.scossa = 1; await pausa(breve ? 40 : 130); }
      await pausa(breve ? 300 : 650);
    }
  }
  aggiungi(p) { if (this.particelle.length < 420) this.particelle.push({ eta: 0, ...p }); }
  spruzzo(x, y) {
    const L = this.L;
    for (let i = 0; i < 3; i++) this.aggiungi({ tipo: 'anello', x, y, r: L * .15, vr: L * 1.7, vita: .75, eta: -i * .12 });
    for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = L * (.7 + Math.random() * 1.8); this.aggiungi({ tipo: 'goccia', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - L * 3.2 * Math.random() - L, g: L * 8.5, r: L * (.05 + Math.random() * .08), vita: .5 + Math.random() * .35, f: '#f2fffb' }); }
  }
  scoppio(x, y, k) {
    const L = this.L * k;
    this.aggiungi({ tipo: 'lampo', x, y, r: L * .3, vr: L * 5, vita: .22 });
    this.aggiungi({ tipo: 'anello', x, y, r: L * .3, vr: L * 4, vita: .4, f: '255,226,122' });
    for (let i = 0; i < 24; i++) { const a = Math.random() * TAU, v = L * (1 + Math.random() * 4.5); this.aggiungi({ tipo: 'goccia', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - L * 1.4, g: L * 6, r: L * (.05 + Math.random() * .1), vita: .4 + Math.random() * .5, f: ['#ffe27a', '#ff8a2a', '#e6402e', '#16262c'][i % 4] }); }
    for (let i = 0; i < 9; i++) this.aggiungi({ tipo: 'fumo', x: x + (Math.random() - .5) * L * .5, y, vx: (Math.random() - .3) * L * .7, vy: -L * (.5 + Math.random()), r: L * (.14 + Math.random() * .16), vr: L * .4, vita: .9 + Math.random() * .7, eta: -Math.random() * .2 });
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
    const v = this.volo;
    if (v) {
      v.k = Math.min(1, v.k + dt / v.durata);
      const k = v.k, x = v.x0 + (v.x - v.x0) * k, y = v.y0 + (v.y - v.y0) * k, h = Math.sin(k * Math.PI), r = L * (.13 + h * .2);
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
      else if (p.tipo === 'lampo') { g.fillStyle = `rgba(255,240,190,${k})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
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

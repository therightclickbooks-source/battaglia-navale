// Regole della battaglia navale: funzioni pure, senza schermo e senza rete.
// Ogni telefono ricalcola la partita da zero con gli stessi dati, quindi tutti vedono la stessa cosa.

export const NAVI = [
  { nome: 'Portaerei', gen: 'a', l: 5 },
  { nome: 'Corazzata', gen: 'a', l: 4 },
  { nome: 'Incrociatore', gen: 'o', l: 3 },
  { nome: 'Sottomarino', gen: 'o', l: 3 },
  { nome: 'Cacciatorpediniere', gen: 'o', l: 2 },
];

// Valori di una casella: 0 mai colpita, 1 acqua, 2 nave colpita, 3 nave affondata, 4 acqua certa (attorno a un affondamento)
export const IGNOTA = 0, ACQUA = 1, COLPITA = 2, AFFONDATA = 3, CERTA = 4;

export const nomeCasella = c => 'ABCDEFGHIJ'[c % 10] + ((c / 10 | 0) + 1);

/** Caselle della nave i con la prima in c; d: 0 orizzontale, 1 verticale. null se esce dal mare. */
export function celle(i, c, d) {
  const L = NAVI[i].l, x = c % 10, y = c / 10 | 0;
  if (c < 0 || c > 99 || (d ? y + L > 10 : x + L > 10)) return null;
  return Array.from({ length: L }, (_, k) => c + k * (d ? 10 : 1));
}

export function intorno(c) {
  const x = c % 10, y = c / 10 | 0, out = [];
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const X = x + dx, Y = y + dy;
    if ((dx || dy) && X >= 0 && X < 10 && Y >= 0 && Y < 10) out.push(Y * 10 + X);
  }
  return out;
}

/** La nave i può stare in (c, d) senza toccare le altre? */
export function libera(flotta, i, c, d) {
  const mie = celle(i, c, d);
  if (!mie) return false;
  const vietate = new Set();
  flotta.forEach((n, k) => {
    if (k === i || !n) return;
    for (const q of celle(k, n[0], n[1])) { vietate.add(q); intorno(q).forEach(v => vietate.add(v)); }
  });
  return mie.every(q => !vietate.has(q));
}

export function valida(f) {
  return Array.isArray(f) && f.length === NAVI.length
    && f.every(n => Array.isArray(n) && Number.isInteger(n[0]) && (n[1] === 0 || n[1] === 1) && celle(f.indexOf(n), n[0], n[1]))
    && f.every((n, i) => libera(f, i, n[0], n[1]));
}

export function flottaCasuale(rnd = Math.random) {
  for (;;) {
    const f = [];
    for (let i = 0; i < NAVI.length; i++) {
      for (let k = 0; k < 200 && !f[i]; k++) {
        const c = rnd() * 100 | 0, d = rnd() * 2 | 0;
        if (libera(f, i, c, d)) f[i] = [c, d];
      }
      if (!f[i]) break;
    }
    if (f.length === NAVI.length && f.every(Boolean)) return f;
  }
}

// I colpi viaggiano come testo compatto: tre cifre ciascuno, bersaglio + casella.
export const scriviColpo = (bersaglio, c) => bersaglio + String(c).padStart(2, '0');
export function leggiColpi(s) {
  const out = [];
  for (let i = 0; i + 3 <= s.length; i += 3) out.push([+s[i], +s.slice(i + 1, i + 3)]);
  return out;
}

/**
 * Svolge la partita. ordine: id dei giocatori nell'ordine di turno. flotte: {id: flotta|null}.
 * colpi: {id: testo}. fuori: [[id, dopoQuantiColpi]]. ancora: chi colpisce spara di nuovo.
 * fino: fermati dopo tanti eventi (serve per animarli uno alla volta).
 */
export function svolgi({ ordine, flotte, colpi, fuori = [], ancora = true, fino = Infinity }) {
  const M = {}, pos = {}, liste = {}, log = [];
  for (const p of ordine) {
    const mappa = new Int8Array(100).fill(-1);
    (flotte[p] || []).forEach((n, i) => celle(i, n[0], n[1]).forEach(q => { mappa[q] = i; }));
    M[p] = { g: new Uint8Array(100), vite: NAVI.map(n => n.l), vivo: true, ritirato: false, mappa, spari: 0, segno: 0, affondate: 0 };
    pos[p] = 0;
    liste[p] = leggiColpi(colpi[p] || '');
  }
  const uscite = new Map();
  for (const [p, a] of fuori) if (M[p]) uscite.set(p, Math.min(a, uscite.get(p) ?? Infinity));
  const inOrdine = [...uscite].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));

  let t = 0, n = 0, turno = null, vince = null, finita = false;
  const passa = () => { t = (t + 1) % ordine.length; };

  giro: for (;;) {
    for (const [p, a] of inOrdine) {
      if (a > n || !M[p].vivo) continue;
      if (log.length >= fino) break giro;
      M[p].vivo = false; M[p].ritirato = true;
      log.push({ tipo: 'esce', da: p });
    }
    const vivi = ordine.filter(p => M[p].vivo);
    if (vivi.length < 2) { finita = true; vince = vivi[0] ?? null; turno = null; break; }
    while (!M[ordine[t]].vivo) passa();
    const p = turno = ordine[t];
    if (log.length >= fino) break;
    const s = liste[p][pos[p]];
    if (!s) break;
    pos[p]++; n++;
    const a = ordine[s[0]], c = s[1], m = M[a];
    if (!m || a === p || !m.vivo || m.g[c] !== IGNOTA) continue; // colpo a vuoto: non conta e non passa il turno
    const e = { tipo: 'spara', da: p, a, c, esito: 'acqua' };
    M[p].spari++;
    const k = m.mappa[c];
    if (k < 0) { m.g[c] = ACQUA; passa(); }
    else {
      M[p].segno++;
      m.g[c] = COLPITA; e.esito = 'colpita';
      if (--m.vite[k] === 0) {
        e.esito = 'affondata'; e.nave = k; M[p].affondate++;
        const corpo = celle(k, flotte[a][k][0], flotte[a][k][1]);
        corpo.forEach(q => { m.g[q] = AFFONDATA; });
        corpo.forEach(q => intorno(q).forEach(v => { if (m.g[v] === IGNOTA) m.g[v] = CERTA; }));
        if (m.vite.every(v => v === 0)) { m.vivo = false; e.elimina = true; }
      }
      if (!ancora) passa();
    }
    log.push(e);
  }
  return { M, log, turno, vince, finita, n };
}

/** Mossa del computer: conta in quanti modi le navi rimaste possono passare da ogni casella. */
export function mossaComputer(m, rnd = Math.random) {
  const peso = new Float64Array(100);
  const ferite = [];
  m.g.forEach((v, c) => { if (v === COLPITA) ferite.push(c); });
  NAVI.forEach((_, i) => {
    if (!m.vite[i]) return;
    for (let c = 0; c < 100; c++) for (let d = 0; d < 2; d++) {
      const q = celle(i, c, d);
      if (!q || q.some(v => m.g[v] === ACQUA || m.g[v] === AFFONDATA || m.g[v] === CERTA)) continue;
      const tocca = q.filter(v => m.g[v] === COLPITA).length;
      if (ferite.length && !tocca) continue;
      const w = ferite.length ? 50 ** (tocca - 1) : 1;
      q.forEach(v => { if (m.g[v] === IGNOTA) peso[v] += w; });
    }
  });
  const libere = [...m.g.keys()].filter(c => m.g[c] === IGNOTA);
  // A caccia aperta sbaglia apposta una volta su tre, altrimenti è troppo forte.
  if (!ferite.length && rnd() < 0.34) return libere[rnd() * libere.length | 0];
  let max = 0;
  for (const c of libere) max = Math.max(max, peso[c]);
  const buone = libere.filter(c => peso[c] >= max * (ferite.length ? 0.999 : 0.85));
  return buone[rnd() * buone.length | 0];
}

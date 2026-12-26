// La classifica come una regata: ogni giocatore è una nave che avanza o arretra a ogni colpo e sorpassa le altre.
import { stendardo, disegnoStendardo } from './bandiere.js';
import { barchetta } from './livrea.js';

export const virgola = v => v.toFixed(1).replace('.', ',');
const fila = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/** Aggiorna le corsie dentro el. righe: [{p, nome, colore, bandiera, posto, punti, salto, vivo, io}] in ordine fisso, non di classifica. x e scritta: per il torneo, che conta punti interi. */
export function regata(el, righe, { x = r => (r.punti - 24) / 52, scritta = r => virgola(r.punti), titolo = 'Classifica' } = {}) {
  const chiave = righe.map(r => r.p + r.colore + r.bandiera + r.nome).join();
  if (el.dataset.k !== chiave) {
    el.dataset.k = chiave; el.style.setProperty('--n', righe.length); el.classList.toggle('coppia', righe.length === 2);
    el.innerHTML = righe.map(r => `<span class="corsia" style="--c:${r.colore}"><b class="posto"></b>${stendardo(r.bandiera)}<span class="nome"></span><span class="acqua"><span class="nave"><i></i>${barchetta(r.colore, r.bandiera)}</span></span><span class="punti"></span><span class="salto"></span></span>`).join('');
    [...el.children].forEach((c, i) => { c.querySelector('.nome').textContent = righe[i].nome; });
  }
  [...el.children].forEach((c, i) => {
    const r = righe[i], era = +c.dataset.posto || r.posto;
    c.dataset.posto = r.posto; c.style.setProperty('--y', r.posto - 1); c.style.setProperty('--x', Math.max(0, Math.min(1, x(r))).toFixed(3));
    c.classList.toggle('io', r.io); c.classList.toggle('fuori', !r.vivo); c.classList.toggle('primo', r.vivo && r.posto === 1 && r.mossi);
    if (r.posto < era) { c.classList.remove('sorpassa'); void c.offsetWidth; c.classList.add('sorpassa'); }
    c.querySelector('.posto').textContent = r.mossi ? r.posto : '–';
    c.querySelector('.punti').textContent = r.vivo ? scritta(r) : 'a fondo';
    const s = c.querySelector('.salto'), v = r.vivo && r.salto; s.className = 'salto ' + (v > 0 ? 'su' : v < 0 ? 'giu' : '');
    s.textContent = v ? (v > 0 ? '▲' : '▼') + virgola(Math.abs(v)) : '';
  });
  el.setAttribute('aria-label', titolo + ': ' + [...righe].sort((a, b) => a.posto - b.posto).map(r => `${r.posto} ${r.nome} ${r.vivo ? scritta(r) : 'a fondo'}`).join(', '));
}

/** Andamento colpo per colpo. chi: [{p, nome, colore, bandiera, vivo}] in ordine di classifica; racconto(k): testo dell'evento k. */
export function grafico(el, chi, serie, racconto) {
  const W = 344, H = 156, sx = 26, dx = 30, su = 10, giu = 20, n = serie[chi[0].p].length - 1;
  const tutti = chi.flatMap(c => serie[c.p]), min = Math.floor(Math.min(45, ...tutti) / 10) * 10, max = Math.ceil(Math.max(55, ...tutti) / 10) * 10;
  const X = k => sx + (n ? k / n : 0) * (W - sx - dx), Y = v => su + (max - v) / (max - min) * (H - su - giu);
  const passo = (max - min) / 10 > 5 ? 20 : 10, tacche = fila(Math.floor(max / passo) + 1, i => i * passo).filter(v => v >= min);
  // le bandiere in fondo alle linee non si coprono: si distanziano e un filo le lega alla loro linea
  const fine = [...chi].map(c => ({ c, y: Y(serie[c.p][n]), v: serie[c.p][n] })).sort((a, b) => a.y - b.y); let sotto = -9;
  fine.forEach(f => { f.t = Math.max(f.y, sotto + 15); sotto = f.t; }); const troppo = Math.max(0, sotto - (H - giu)); fine.forEach(f => { f.t -= troppo; });
  const passiX = n > 1 ? [...new Set([0, Math.round(n / 2), n])] : [0];
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Andamento dei punti colpo per colpo">
    ${tacche.filter(v => v !== 50).map(v => `<path d="M${sx} ${Y(v)}H${W - dx}" class="griglia"/>`).join('')}<path d="M${sx} ${Y(50)}H${W - dx}" class="media"/>
    ${tacche.map(v => `<text x="${sx - 6}" y="${Y(v) + 3.5}" text-anchor="end">${v}</text>`).join('')}${passiX.map(k => `<text x="${X(k)}" y="${H - 5}" text-anchor="${k === n && n ? 'end' : 'middle'}">${k ? 'colpo ' + k : '0'}</text>`).join('')}
    ${[...chi].reverse().map(c => `<path d="M${serie[c.p].map((v, k) => X(k).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L')}" fill="none" stroke="${c.colore}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" opacity="${c.vivo ? 1 : .6}"/>`).join('')}
    ${fine.map(f => `<path d="M${X(n)} ${f.y}L${W - dx + 9} ${f.t}" stroke="${f.c.colore}" stroke-width="1" opacity=".7"/><circle cx="${X(n)}" cy="${f.y}" r="4" fill="${f.c.colore}" class="punta"/><svg x="${W - dx + 9}" y="${f.t - 6.5}" width="19" height="13" viewBox="0 0 24 16">${disegnoStendardo(f.c.bandiera)}</svg>`).join('')}
    <g class="cursore" visibility="hidden"><path d="M0 ${su}V${H - giu}"/>${chi.map(c => `<circle r="4" fill="${c.colore}" class="punta"/>`).join('')}</g>
  </svg><p class="lettura${chi.length > 2 ? ' alta' : ''}"></p>`;
  const svg = el.querySelector('svg'), cur = el.querySelector('.cursore'), let_ = el.querySelector('.lettura'); let k = n;
  const base = n ? 'Scorri il dito sul grafico per rivedere ogni colpo' : 'Al primo colpo comincia la corsa'; let_.textContent = base;
  const mostra = j => {
    k = Math.max(0, Math.min(n, j)); cur.setAttribute('visibility', 'visible'); cur.setAttribute('transform', `translate(${X(k)} 0)`);
    cur.querySelectorAll('circle').forEach((o, i) => o.setAttribute('cy', Y(serie[chi[i].p][k])));
    const valori = document.createElement('span'); valori.className = 'valori';
    [...chi].sort((a, b) => serie[b.p][k] - serie[a.p][k]).forEach(c => { const s = document.createElement('span'), i = document.createElement('i'), b = document.createElement('strong'); i.style.background = c.colore; b.textContent = virgola(serie[c.p][k]); s.append(i, b, ' ' + c.nome); valori.append(s); });
    let_.replaceChildren(k ? `Colpo ${k}: ${racconto(k)}` : 'Partenza', valori);
  };
  const dove = e => { const b = svg.getBoundingClientRect(); return Math.round(((e.clientX - b.left) / b.width * W - sx) / (W - sx - dx) * n); };
  if (!n) return;
  svg.tabIndex = 0; svg.onpointerdown = svg.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons || e.type === 'pointerdown') mostra(dove(e)); };
  svg.onpointerleave = svg.onblur = () => { cur.setAttribute('visibility', 'hidden'); let_.textContent = base; k = n; };
  svg.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mostra(k + d); } };
}

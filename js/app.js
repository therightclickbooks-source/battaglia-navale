// Schermate e svolgimento della partita.
import * as R from './regole.js';
import { apriRete, dentroClaude } from './rete.js';
import { Mare, miniatura, pausa, fondoAllaLuce } from './mare.js';
import { Manifesto, ritratto } from './manifesto.js';
import { SQUADRE, immagineNave } from './navi.js';
import { bandiera, stendardo, esiste, nomeStendardo, ELENCO, FANTASIA, LETTERE, pavese } from './bandiere.js';
import { scena } from './livrea.js';
import { regata, grafico, virgola } from './regata.js';
import { suona, sveglia, vibra, cambiaModo, modo, MODI } from './suoni.js';
import { telecronaca } from './cronaca.js';
import { prepara, parla, taci, dette } from './voce.js';
import { chiave as voceDi, FISSE } from './copione.js';

const $ = id => document.getElementById(id);
const MEM = {
  leggi(k, dove = 'localStorage') { try { return JSON.parse(window[dove].getItem('bn-' + k)); } catch { return null; } },
  scrivi(k, v, dove = 'localStorage') { try { v == null ? window[dove].removeItem('bn-' + k) : window[dove].setItem('bn-' + k, JSON.stringify(v)); } catch { /* memoria non disponibile */ } },
};
const SEGNI = 'abcdefghijkmnpqrstuvwxyz23456789';
const casuale = (n, da) => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => da[x % da.length]).join('');
const pulito = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g, '').trim().slice(0, 12) || 'Marinaio';
const FRECCIA = '<svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20"/></svg>';
const AUDIO = {
  voce: ['<svg viewBox="0 0 24 24"><path d="M3.5 10V14.5H7L15.5 18.5V6L7 10ZM7.5 14.8L9 20H11.5L10.3 16M18.5 9.5Q20.8 12.2 18.5 15"/></svg>', 'Telecronaca e suoni'],
  suoni: ['<svg viewBox="0 0 24 24"><path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4ZM15.5 9Q17.5 12 15.5 15M18.3 6.5Q22 12 18.3 17.5"/></svg>', 'Solo suoni, senza telecronaca'],
  muto: ['<svg viewBox="0 0 24 24"><path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4ZM16 9.5L21 14.5M21 9.5L16 14.5"/></svg>', 'Silenzio'],
};
const ORDINALI = ['primo', 'secondo', 'terzo', 'quarto'];
const inProva = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search);
const ASSENTE = 13000, SPARITO = +(inProva && inProva.get('sparito')) || 40000; // ms senza notizie: "non collegato" / "si può escludere"

let G = null; // partita in corso
let mare = null;

// ───────────────────────── schermate ─────────────────────────

function vai(id) {
  document.querySelectorAll('.schermo').forEach(s => s.classList.toggle('attivo', s.id === id));
  if (id === 'casa') preparaRiprendi();
}
let orAvviso;
function avviso(t) { const a = $('avviso'); a.textContent = t; a.classList.add('su'); clearTimeout(orAvviso); orAvviso = setTimeout(() => a.classList.remove('su'), Math.max(2600, t.length * 58)); }
const codiceHtml = c => [...c].map(l => `<div>${bandiera(l)}${l}</div>`).join('');

document.querySelectorAll('.indietro').forEach(b => { b.innerHTML = FRECCIA; });
$('pavese').innerHTML = pavese('BATTAGLIA', [372, 309], [252, 122], 26, .74) + pavese('NAVALE', [252, 122], [34, 322], 34, .74);
addEventListener('pointerdown', sveglia, true); addEventListener('keydown', sveglia, true);

/** La stessa schermata serve per sfidare un amico e per giocare contro Nemo: da soli non servono nome e numero di giocatori. */
function apriCrea(solo) {
  $('crea').dataset.solo = solo ? 1 : ''; $('c-titolo').textContent = solo ? 'Contro Nemo' : 'Nuova partita'; $('c-chi').hidden = $('c-gente').hidden = solo; $('c-nome').required = !solo;
  $('c-nome').value = MEM.leggi('nome') || ''; diTorneo(); vai('crea');
}
const quante = () => +document.querySelector('[name=battaglie]:checked').value;
const diTorneo = () => { $('c-torneo').textContent = quante() > 1 ? `${quante()} battaglie di fila con gli stessi avversari: i punti si sommano e alla fine c'è un campione.` : 'Una battaglia sola: vince chi resta a galla.'; };
$('c-battaglie').onchange = diTorneo;
$('v-crea').onclick = () => apriCrea(false);
$('v-entra').onclick = () => apriEntra('');
$('v-solo').onclick = () => apriCrea(true);
$('crea').querySelector('.indietro').onclick = $('entra').querySelector('.indietro').onclick = () => { togliCancelletto(); vai('casa'); };

function apriEntra(codice) {
  $('e-nome').value = MEM.leggi('nome') || ''; $('e-codice').value = codice; $('e-errore').textContent = '';
  $('e-bandiere').innerHTML = codiceHtml(codice); vai('entra');
}
$('e-codice').oninput = e => {
  const v = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); if (v !== e.target.value) e.target.value = v;
  $('e-bandiere').innerHTML = codiceHtml(v); $('e-errore').textContent = '';
};
$('crea').querySelector('form').onsubmit = e => {
  e.preventDefault(); if ($('crea').dataset.solo) return apriLivrea({ azione: 'Disponi le navi', torna: 'crea' }, () => giocaSolo({ t: quante(), ancora: $('c-ancora').checked }));
  const nome = pulito($('c-nome').value); MEM.scrivi('nome', nome);
  const p = casuale(8, SEGNI);
  apriLivrea({ azione: 'Crea la stanza', torna: 'crea' }, () => avvia({ codice: casuale(5, LETTERE), S: nuovoStato(p, nome), stanza: { rv: 1, k: p, max: +document.querySelector('[name=quanti]:checked').value, ancora: $('c-ancora').checked, g: 1, ord: null, t: quante(), tor: [] } }));
};
$('entra').querySelector('form').onsubmit = e => {
  e.preventDefault(); const nome = pulito($('e-nome').value), c = $('e-codice').value;
  if (c.length !== 5 || [...c].some(l => !LETTERE.includes(l))) { $('e-errore').textContent = 'Il codice ha cinque lettere, senza vocali. Ricontrollalo.'; return; }
  MEM.scrivi('nome', nome); const d = recente(MEM.leggi('partita3')); if (d?.codice === c && d.S.n.toLowerCase() === nome.toLowerCase()) return riprendi(d); // questo telefono il posto ce l'ha già
  avvia({ codice: c, S: nuovoStato(casuale(8, SEGNI), nome), stanza: null, osserva: 'stanza' });
};

// ───────────────────────── colore e bandiera ─────────────────────────

const aCaso = l => l[Math.random() * l.length | 0];
const tintaBuona = t => Number.isInteger(t) && t >= 0 && t < SQUADRE.length;
const livrea = () => { const l = MEM.leggi('livrea'); return tintaBuona(l?.t) && esiste(l.b) ? l : { t: aCaso([...SQUADRE.keys()]), b: aCaso(FANTASIA) }; };
let scelta = livrea();
$('l-tinte').innerHTML = SQUADRE.map((c, i) => `<label><input type="radio" name="tinta" value="${i}"><i style="--c:${c.a}"></i></label>`).join('');
$('l-bandiere').innerHTML = ELENCO.map(b => `<label><input type="radio" name="bandiera" value="${b}" aria-label="${nomeStendardo(b)}">${stendardo(b)}</label>`).join('');
/** occupate: Map tinta → nome di chi la usa già. */
function apriLivrea({ azione, torna, attuale, occupate = new Map(), lascia }, fatto) {
  scelta = { ...(attuale || livrea()) };
  $('l-tinte').querySelectorAll('input').forEach((o, i) => { const chi = occupate.get(i); o.disabled = chi != null; o.checked = i === scelta.t; o.setAttribute('aria-label', SQUADRE[i].nome + (chi ? `, già di ${chi}` : '')); });
  $('l-bandiere').querySelectorAll('input').forEach(o => { o.checked = o.value === scelta.b; });
  $('l-via').textContent = azione; disegnaLivrea(); vai('livrea');
  $('livrea').querySelector('.indietro').onclick = () => { lascia?.(); if (torna === 'casa') togliCancelletto(); vai(torna); };
  $('livrea').querySelector('form').onsubmit = e => { e.preventDefault(); MEM.scrivi('livrea', scelta); fatto(scelta); };
}
function disegnaLivrea() { $('l-scena').innerHTML = scena(SQUADRE[scelta.t].a, scelta.b); $('l-nome').textContent = nomeStendardo(scelta.b); }
$('livrea').querySelector('form').onchange = e => { if (e.target.name === 'tinta') scelta.t = +e.target.value; else scelta.b = e.target.value; suona('posa'); vibra(12); disegnaLivrea(); };

function togliCancelletto() { if (location.hash) history.replaceState(null, '', location.pathname + location.search); }

// ───────────────────────── stato condiviso ─────────────────────────
// S è quello che pubblico io: p id, n nome, r revisione, g numero di partita, f flotta, c colpi sparati,
// x giocatori esclusi o arresi [[id, dopo quanti colpi, quale volta, ordine]], q i miei rientri [[dopo quanti colpi, ordine]], w partita successiva che accetto,
// u sono uscito (2: posso tornare, 1: ho finito), a aspetto la prossima battaglia, d la pagina che mi rappresenta, t tinta, b bandiera, s stanza.

const nuovoStato = (p, n) => ({ v: 1, p, n, r: 1, g: 0, f: null, c: '', x: [], q: [], w: 0, u: 0, a: 0, d: '', ...livrea() });

const naturale = n => Number.isInteger(n) && n >= 0;
function sano(o) { // i dati arrivano da altri telefoni: si accetta solo la forma prevista
  if (!o || o.v !== 1 || typeof o.p !== 'string' || !/^[a-z0-9]{3,12}$/.test(o.p) || !Number.isInteger(o.r)) return null;
  const s = o.s, id = x => typeof x === 'string' && /^[a-z0-9]{3,12}$/.test(x);
  const stanza = s && Number.isInteger(s.rv) && Number.isInteger(s.g) && s.g > 0 && id(s.k) && [2, 3, 4].includes(s.max)
    && (s.ord === null || (Array.isArray(s.ord) && s.ord.length >= 2 && s.ord.length <= 4 && s.ord.every(id) && new Set(s.ord).size === s.ord.length))
    ? { rv: s.rv, g: s.g, k: s.k, max: s.max, ancora: !!s.ancora, ord: s.ord, t: [1, 3, 5].includes(s.t) ? s.t : 1,
        tor: Array.isArray(s.tor) && s.tor.length < 5 && s.tor.every(b => Array.isArray(b) && b.length <= 4 && b.every(q => Array.isArray(q) && id(q[0]) && q[1] >= 0 && q[1] <= 100 && (q[2] === 0 || q[2] === 1))) ? s.tor : [] } : null;
  return {
    v: 1, p: o.p, n: pulito(o.n), r: o.r, g: o.g | 0, f: R.valida(o.f) ? o.f : null,
    c: typeof o.c === 'string' && /^([0-7]\d\d){0,400}$/.test(o.c) ? o.c : '',
    x: Array.isArray(o.x) ? o.x.filter(e => Array.isArray(e) && id(e[0]) && naturale(e[1]) && naturale(e[2]) && naturale(e[3])).slice(0, 40) : [],
    q: Array.isArray(o.q) ? o.q.filter(e => Array.isArray(e) && naturale(e[0]) && naturale(e[1])).slice(0, 40) : [], a: o.a ? 1 : 0, d: typeof o.d === 'string' && /^[a-z0-9]{1,8}$/.test(o.d) ? o.d : '',
    w: o.w | 0, u: [1, 2].includes(o.u) ? o.u : 0, t: tintaBuona(o.t) ? o.t : null, b: typeof o.b === 'string' && esiste(o.b) ? o.b : null, s: stanza,
  };
}
function migliore(a, b) { // tra due versioni della stanza vince la più recente; a parità decide l'ordine alfabetico, uguale per tutti
  if (!a || !b) return a || b;
  if (a.g !== b.g) return a.g > b.g ? a : b;
  if (a.rv !== b.rv) return a.rv > b.rv ? a : b;
  return JSON.stringify(a) <= JSON.stringify(b) ? a : b;
}

/** osserva: 'stanza' = guardo chi c'è prima di sedermi; 'posto' = torno al mio posto e prima leggo che cosa è successo. Finché osservo non pubblico niente. */
async function avvia({ codice, S, stanza, osserva = null }) {
  S.d = casuale(6, SEGNI);
  const g = G = { tipo: 'rete', osserva, preso: 0, codice, S, stanza, P: new Map(), arrivi: [], linea: [0, 3], visti: 0, firma: '', vista: null, da: Date.now() };
  vai('sala'); disegnaSala();
  try {
    const rete = await apriRete(codice, osserva === 'stanza' ? null : S.p, {
      stato(id, dati, vivo) {
        if (G !== g) return;
        const st = sano(dati); if (!st || st.p !== id || id === g.S.p) return;
        const era = g.P.get(id), prima = era?.st, mancava = prima && !presente(id); if (prima && prima.r >= st.r) return;
        g.P.set(id, { st, seen: vivo ? Date.now() : era?.seen || 0 });
        if (prima && vivo && !g.osserva && !g.finito && g.stanza?.ord?.includes(id)) {
          if (st.u === 2 && !prima.u && g.fase === 'gioco' && g.R?.turno !== id) avviso(`${st.n} esce un momento: può rientrare con il codice ${g.codice}`);
          else if (!st.u && mancava && st.d !== prima.d) { avviso(`${st.n} torna in gioco`); suona('arriva'); }
        }
        if (!g.arrivi.includes(id)) g.arrivi.push(id);
        aggiorna();
      },
      visto(id) { if (G !== g) return; const q = g.P.get(id); if (q) { const era = presente(id); q.seen = Date.now(); if (!era) aggiorna(); } },
      linea(n, t) { if (G !== g) return; g.linea = [n, t]; aggiorna(); },
      doppio(dati) { // il mio posto, scritto da un'altra pagina: prima di sedermi lo leggo, dopo vuol dire che gioco altrove
        const st = sano(dati); if (G !== g || !st || st.p !== g.S.p) return;
        if (st.r < g.S.r || (st.r === g.S.r && !g.osserva)) return; // copia vecchia
        if (g.osserva) { adotta(st); aggiorna(); }
        else if (Date.now() - g.preso < 4000) { adotta(st); pubblica(); aggiorna(); }
        else cedi();
      },
    });
    if (G !== g) return rete.chiudi();
    g.rete = rete; if (!g.osserva) pubblica(); aggiorna(); luceAccesa();
  } catch (e) { console.error(e); if (G === g) { G = null; vai('casa'); avviso(e.message?.startsWith('Questa') ? e.message : 'Collegamento non riuscito. Riprova.'); } }
}

function pubblica() {
  if (!G) return; G.S.r++; G.S.s = G.stanza;
  if (G.tipo === 'rete') { G.rete?.pubblica(structuredClone(G.S)); salva(); }
}
function salva() { const d = { codice: G.codice, S: G.S, stanza: G.stanza, t: Date.now() }; MEM.scrivi('partita3', d); MEM.scrivi('partita3', d, 'sessionStorage'); }
function dimentica() { MEM.scrivi('partita3', null); MEM.scrivi('partita3', null, 'sessionStorage'); }
const io = () => G.S.p;
const statoDi = p => p === io() ? G.S : G.P.get(p)?.st;
const nomeDi = p => statoDi(p)?.n || 'Marinaio';
const presente = p => p === io() || G.tipo === 'solo' || !statoDi(p)?.u && Date.now() - (G.P.get(p)?.seen || 0) < ASSENTE;
const flottaDi = p => { const s = statoDi(p); return s && s.g === G.stanza.g ? s.f : null; };
const colpiDi = p => { const s = statoDi(p); return s && s.g === G.stanza.g ? s.c : ''; };
/** Il colore di ciascuno: quello scelto se è libero, altrimenti il primo libero. La precedenza è uguale su tutti i telefoni. */
function tinte() {
  const z = G.stanza, l = z?.ord || [io(), ...G.P.keys()], prese = new Set(), m = new Map();
  for (const p of [...l].sort((a, b) => (b === z?.k) - (a === z?.k) || (a < b ? -1 : 1))) {
    let t = statoDi(p)?.t ?? Math.max(0, l.indexOf(p)); while (prese.has(t)) t = (t + 1) % SQUADRE.length;
    prese.add(t); m.set(p, t);
  }
  return m;
}
const coloreDi = p => SQUADRE[tinte().get(p) ?? statoDi(p)?.t ?? 0].a;
const bandieraDi = p => statoDi(p)?.b || FANTASIA[Math.max(0, (G.stanza?.ord || []).indexOf(p))];
function sistemaTinta() { // due persone con lo stesso colore: chi cede tiene quello nuovo e viene avvisato
  if (G.tipo === 'solo' || !G.stanza.ord.every(statoDi)) return;
  const m = tinte(), t = m.get(io()), voluta = G.S.t; if (t === voluta) return;
  const chi = [...m].find(([, x]) => x === voluta)?.[0];
  G.S.t = t; pubblica(); avviso(`${SQUADRE[voluta].nome} già preso${chi ? ' da ' + nomeDi(chi) : ''}: le tue navi sono in ${SQUADRE[t].nome.toLowerCase()}`);
}
function usciti() {
  const l = []; for (const p of [io(), ...G.P.keys()]) { const s = statoDi(p); if (s.g === G.stanza.g) l.push(...s.x); }
  return l;
}

const rientriDi = p => { const s = statoDi(p); return s && s.g === G.stanza.g ? s.q : []; };
/** Quante uscite e quanti rientri ci sono stati finora: numera il prossimo. */
const passaggi = () => new Set(usciti().map(e => e[0] + e[2])).size + [io(), ...G.P.keys()].reduce((n, p) => n + rientriDi(p).length, 0);
/** Chi in questo momento è fuori dalla battaglia: escluso o arreso, e non ancora rientrato. */
const fuoriOra = () => new Set(usciti().filter(e => (e[2] || 0) >= rientriDi(e[0]).length).map(e => e[0]));

// ───────────────────────── rientro ─────────────────────────

function adotta(st) { const { s, ...mio } = st; Object.assign(G.S, mio, { d: G.S.d, u: 0 }); G.stanza = migliore(G.stanza, s); }
/** Si ascolta un attimo, perché tutti abbiano il tempo di farsi vivi, e poi si decide. */
function assesta() {
  const g = G; if (g.timer || !['stanza', 'posto'].includes(g.osserva) || !(g.osserva === 'posto' ? g.linea[0] : g.stanza)) return;
  g.timer = setTimeout(() => { g.timer = 0; if (G === g) decidi(); }, 1200);
}
function decidi() {
  const g = G, z = g.stanza; if (g.osserva === 'posto') return siediti();
  if (g.osserva !== 'stanza') return;
  const d = recente(MEM.leggi('partita3')); // il posto ricordato da questo telefono, se nel frattempo non è di un'altra scheda aperta
  if (z.ord && d?.codice === g.codice && z.ord.includes(d.S.p) && !presente(d.S.p) && statoDi(d.S.p)) return prendi(d.S.p);
  if (!z.ord) { // la partita non è cominciata: si sceglie la nave e si entra
    g.osserva = 'livrea'; const occupate = new Map([...g.P].filter(([p]) => presente(p)).map(([p, q]) => [q.st.t, nomeDi(p)]));
    return apriLivrea({ azione: 'Entra nella stanza', torna: 'entra', occupate, lascia: () => { g.rete?.chiudi(); G = null; } }, l => { if (G !== g) return; Object.assign(g.S, l); if (!g.stanza.ord) return siediti(); g.osserva = 'stanza'; vai('sala'); decidi(); });
  }
  const mancano = z.ord.filter(p => !statoDi(p)); g.giri = (g.giri || 0) + 1;
  if (mancano.length && g.giri < 4) { mancano.forEach(p => g.rete?.chiedi(p)); return assesta(); }
  const miei = posti().filter(q => q.libero && q.nome.toLowerCase() === g.S.n.toLowerCase());
  if (miei.length === 1) return prendi(miei[0].p); // il nome è quello di chi manca: è lui
  g.osserva = 'scelta'; vai('rientro'); disegnaRientro();
}
/** I posti di questa partita: chi è in battaglia adesso e chi ha giocato quelle prima. */
const posti = () => [...new Set([...G.stanza.ord, ...G.stanza.tor.flatMap(b => b.map(q => q[0]))])].filter(statoDi).map(p => ({ p, nome: nomeDi(p), libero: !presente(p) }));
const postiLiberi = () => { const via = fuoriOra(); return G.stanza.max - G.stanza.ord.filter(p => !(statoDi(p)?.u === 1 || via.has(p) && !presente(p))).length; };
function siediti() {
  const g = G, z = g.stanza; g.osserva = null; g.preso = Date.now(); g.ripresa = !!z?.ord?.includes(io()); g.S.u = 0;
  if (g.ripresa) avviso(`Di nuovo a bordo, ${g.S.n}!`);
  g.rete.diventa(io()); vai('sala'); pubblica(); aggiorna();
}
function prendi(p) {
  const { s, ...suo } = structuredClone(G.P.get(p).st); G.S = { ...suo, d: G.S.d }; G.P.delete(p); G.arrivi = G.arrivi.filter(q => q !== p); siediti();
}
function cedi() { // lo stesso posto su due pagine: vale l'ultima aperta
  G.rete.chiudi(); G = null; MEM.scrivi('partita3', null, 'sessionStorage'); riordina(); avviso('Il tuo posto è aperto su un altro telefono o in un’altra scheda');
}
function disegnaRientro() {
  const z = G.stanza, l = posti(), liberi = l.filter(q => q.libero), entro = postiLiberi() > 0;
  $('r-testo').textContent = (z.t > 1 ? `Battaglia ${z.tor.length + 1} di ${z.t}, già cominciata. ` : 'La battaglia è già cominciata. ') + (liberi.length ? 'Tocca il tuo nome e riprendi da dove eri.' : 'I posti sono tutti occupati.');
  const k = l.map(q => q.p + q.libero + q.nome).join(); if ($('r-posti').dataset.k !== k) {
    $('r-posti').dataset.k = k;
    $('r-posti').replaceChildren(...l.map(({ p, nome, libero }) => {
      const b = document.createElement('button'), t = document.createElement('span'), s = document.createElement('small'); b.disabled = !libero; b.innerHTML = stendardo(bandieraDi(p));
      s.textContent = libero ? 'Riprendi questo posto' : 'Sta giocando'; t.append(nome, s); const o = immagineNave(1, 0, 60, coloreDi(p), false, bandieraDi(p)), c = document.createElement('canvas'); c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0);
      b.append(t, c); b.onclick = () => { if (G?.osserva === 'scelta' && !presente(p)) prendi(p); }; return b;
    }));
  }
  $('r-nuovo').hidden = !entro;
  $('r-nota').textContent = liberi.length < l.length ? 'Se il tuo nome è tra chi sta giocando, chiudi il gioco dove lo avevi aperto: il posto si libera in pochi secondi.' : '';
}
$('r-nuovo').onclick = () => { const g = G; g.osserva = 'livrea'; apriLivrea({ azione: 'Entro alla prossima battaglia', torna: 'entra', lascia: () => { g.rete?.chiudi(); G = null; } }, l => { if (G !== g) return; Object.assign(g.S, l); siediti(); }); };
$('rientro').querySelector('.indietro').onclick = () => esci();

/** Sono qui ma risulto fuori dalla battaglia: se si può, torno con la flotta com'era. Vero se qualcosa è cambiato. */
function provaRientro() {
  const z = G.stanza; if (G.tipo !== 'rete' || document.visibilityState === 'hidden' || !z?.ord?.includes(io())) return false;
  const via = fuoriOra(); if (!via.has(io()) || !z.ord.every(p => via.has(p) || statoDi(p)?.g === z.g)) return false;
  let n = 0;
  if (z.ord.every(p => via.has(p) || flottaDi(p))) {
    const r = dati(); n = r.n; if (r.finita && r.log.at(-1)?.elimina) return false;
    if (G.S.f ? !r.M[io()].ritirato || r.M[io()].vite.every(v => !v) : n > 0) return false; // affondato, oppure mai schierato e si spara già: alla prossima
  }
  G.S.q.push([n, passaggi()]); pubblica(); return true;
}

function fase() {
  const z = G.stanza;
  if (!z) return 'cerca';
  if (!z.ord) return 'sala';
  if (!z.ord.includes(io())) return 'piena';
  const via = fuoriOra();
  if (z.ord.filter(p => !via.has(p)).length < 2) return 'gioco';
  if (!G.S.f && !via.has(io())) return 'posa';
  return z.ord.every(p => flottaDi(p) || via.has(p)) ? 'gioco' : 'attesa';
}

const dati = (fino = Infinity) => {
  const z = G.stanza, flotte = {}, colpi = {}, rientri = {};
  z.ord.forEach(p => { flotte[p] = flottaDi(p); colpi[p] = colpiDi(p); rientri[p] = rientriDi(p); });
  return R.svolgi({ ordine: z.ord, flotte, colpi, rientri, fuori: usciti(), ancora: z.ancora, fino });
};

/** Punto unico di aggiornamento: qualunque cosa cambi, si ricalcola tutto da qui. */
function aggiorna() {
  if (!G) return;
  for (const { st } of G.P.values()) G.stanza = migliore(G.stanza, st.s);
  if (G.osserva) { if (G.osserva === 'scelta') disegnaRientro(); else if (G.osserva !== 'livrea') disegnaSala(); return assesta(); }
  const z = G.stanza;
  if (z && G.S.g !== z.g) { // nuova partita (o rivincita): si riparte da un mare vuoto
    Object.assign(G.S, { g: z.g, f: null, c: '', x: [], q: [], w: 0 });
    G.visti = 0; G.firma = ''; G.vista = null; G.bozza = null; G.finito = false; G.mostrato = false; G.R = null; G.chiave = ''; G.ultimoTurno = null; G.bersaglio = null; G.manuale = null; G.arrivato = false; G.capo = null; G.punta = false; G.frase = null; G.sonarDetto = G.sonarAvvisato = false; taci();
    for (const d of ['fine', 'classifica']) if ($(d).open) $(d).close();
    pubblica();
  }
  const panchina = +!!(z?.ord && !z.ord.includes(io())); if (G.S.a !== panchina) { G.S.a = panchina; pubblica(); }
  if (G.tipo === 'rete') { guidaStanza(); provaRientro(); }
  const f = fase();
  if (f !== G.fase) { const prima = G.fase; G.fase = f; cambioFase(f, prima); }
  if (f === 'cerca' || f === 'sala' || f === 'piena') return disegnaSala();
  if (f === 'posa' || f === 'attesa') sistemaTinta();
  if (f === 'gioco') G.R = dati();
  if (G.finito && (f !== 'gioco' || !G.R.finita)) { // era finita perché mancava qualcuno, che adesso è tornato
    G.finito = G.mostrato = false; G.chiave = ''; G.ultimoTurno = null; if ($('fine').open) $('fine').close();
  }
  if (f === 'gioco') recupera();
  disegnaGioco();
}

/** Compiti di chi "tiene" la stanza: chiudere la lista e far partire la rivincita. */
function guidaStanza() {
  const z = G.stanza; if (!z) return;
  if (!z.ord) {
    if (z.k !== io()) return;
    const l = [io(), ...G.arrivi.filter(p => presente(p) && !statoDi(p).u)];
    if (l.length >= z.max && !G.parte) { G.parte = true; const g = G; setTimeout(() => { g.parte = false; if (G === g && !g.stanza.ord) inizia(); }, 1400); }
    return;
  }
  if (!G.finito) return;
  const { restano, nuovi } = prossimi(), qui = restano.filter(presente);
  if (qui[0] === io() && qui.length + nuovi.length > 1 && qui.every(vuole)) {
    G.stanza = { ...z, rv: z.rv + 1, g: z.g + 1, ord: [...restano.slice(1), restano[0], ...nuovi], tor: prossime() }; // comincia chi prima tirava secondo
    queueMicrotask(aggiorna);
  }
}
const vuole = p => { const s = statoDi(p); return s?.g === G.stanza.g && s.w > G.stanza.g; };
/** Chi gioca la prossima battaglia: chi c'è, chi è uscito un momento (il posto gli resta) e chi aspetta in panchina. */
function prossimi() {
  const z = G.stanza, via = fuoriOra(), restano = z.ord.filter(p => statoDi(p) && statoDi(p).u !== 1 && (presente(p) || !via.has(p)));
  return { restano, nuovi: [...G.P.keys()].filter(p => !z.ord.includes(p) && presente(p) && statoDi(p).a).slice(0, z.max - restano.length) };
}
function inizia() {
  const z = G.stanza, l = [io(), ...G.arrivi.filter(p => presente(p) && !statoDi(p).u)].slice(0, z.max);
  if (l.length < 2) return aggiorna();
  for (let i = l.length - 1; i > 0; i--) { const k = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [l[i], l[k]] = [l[k], l[i]]; }
  G.stanza = { ...z, rv: z.rv + 1, ord: l }; pubblica(); aggiorna();
}

// ── torneo: la stanza porta con sé i risultati delle battaglie già finite ──
const punteggi = () => { const k = R.corsa(G.stanza.ord, G.R.log); return G.stanza.ord.map(p => [p, k.serie[p].at(-1), +(p === G.R.vince)]); };
const fatte = () => G.finito ? [...G.stanza.tor, punteggi()] : G.stanza.tor;
const ultima = () => G.stanza.tor.length + 1 >= G.stanza.t;
const prossime = () => ultima() ? [] : fatte();
const battaglia = () => G.stanza.t > 1 ? `Battaglia ${G.stanza.tor.length + 1} di ${G.stanza.t}` : '';

function cambioFase(f, prima) {
  if (f === 'posa' || f === 'attesa') prepara();
  if (f === 'posa') { G.bozza ||= R.flottaCasuale(); vai('gioco'); if (prima === 'sala' || prima === 'cerca') { suona('arriva'); vibra(60); } }
  if (f === 'attesa' || f === 'gioco') vai('gioco');
  if (f === 'gioco' && G.ripresa) { G.saltaRacconto = true; G.ripresa = false; prepara(); } // rientrato a metà: niente replica dei colpi già visti
  else if (f === 'gioco') { const v = !G.stanza.tor.length ? 'via' : ultima() ? 'ultima' : 'ancora', g = G; setTimeout(() => { if (G === g && !g.visti) parla([{ voce: voceDi(v, g.stanza.g % FISSE[v].length), peso: 2 }]); }, 500); }
}

// ───────────────────────── sala d'attesa ─────────────────────────

const linkStanza = () => location.origin + location.pathname.replace(/index\.html$/, '') + '#' + G.codice;
function disegnaSala() {
  if (!G || G.tipo !== 'rete') return;
  const z = G.stanza, f = z && !G.osserva ? fase() : 'cerca', mia = z?.k === io() && !G.osserva, panca = f === 'piena' && postiLiberi() > 0;
  if (f !== 'cerca' && f !== 'sala' && f !== 'piena') return;
  const l = f === 'piena' ? [...z.ord, io()] : f !== 'cerca' ? (mia ? [io(), ...G.arrivi] : [z.k, ...[io(), ...G.arrivi].filter(p => p !== z.k)]).filter(p => p === io() || p === z.k || presente(p)) : [io()];
  $('s-titolo').textContent = panca ? 'Entri alla prossima' : f === 'piena' ? 'Stanza già piena' : G.osserva === 'posto' ? 'Torni a bordo' : f === 'cerca' ? 'Cerco la stanza' : !mia ? 'Sei a bordo' : l.length >= z.max ? 'Si parte' : z.max === 2 ? "Aspetto l'avversario" : 'Aspetto gli altri';
  if ($('s-codice').dataset.c !== G.codice) {
    $('s-codice').dataset.c = G.codice; $('s-codice').innerHTML = codiceHtml(G.codice);
    const claude = dentroClaude();
    $('s-come').textContent = claude ? "Apri questa stessa pagina sull'altro telefono, tocca «Ho un codice» e scrivi queste cinque lettere." : 'Manda il link: chi lo apre entra direttamente nella stanza.';
    ['s-invia', 's-copia', 's-qr', 's-qrtesto'].forEach(i => { $(i).hidden = claude; });
    if (!claude) { const q = qrcode(0, 'M'); q.addData(linkStanza()); q.make(); $('s-qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
  }
  $('s-torneo').textContent = f === 'cerca' ? '' : f === 'piena' && z.t > 1 ? `Torneo: ora si gioca la battaglia ${z.tor.length + 1} di ${z.t}` : z.t > 1 ? `Torneo di ${z.t} battaglie, punti sommati` : 'Sfida singola';
  $('s-invito').hidden = !mia || l.length >= z.max;
  const ul = $('s-equipaggi'); ul.replaceChildren(...l.map(p => {
    const li = document.createElement('li'); li.innerHTML = stendardo(bandieraDi(p)); li.append(nomeDi(p) + (p === io() ? ' (tu)' : ''), naveFerma(1, p)); return li;
  }));
  if (z && f === 'sala') for (let i = l.length; i < z.max; i++) { const li = document.createElement('li'); li.className = 'vuoto'; li.textContent = 'Posto libero'; ul.append(li); }
  $('s-inizia').hidden = !(mia && f === 'sala' && z.max > 2 && l.length >= 2 && l.length < z.max);
  const [n] = G.linea, attesa = Date.now() - G.da;
  $('s-linea').textContent = panca ? 'La battaglia è già cominciata. Tieni aperta questa pagina: quando finisce entri anche tu.'
    : f === 'piena' ? 'I posti sono tutti occupati. Resta qui se qualcuno sta per uscire, oppure fatti mandare un nuovo link.'
    : !n ? (attesa > 9000 ? 'Non riesco a collegarmi. Controlla la connessione: continuo a provare.' : 'Mi collego…')
    : f === 'cerca' ? (attesa > 9000 ? 'Nessuno risponde con questo codice. Ricontrolla le lettere e chiedi al tuo amico di tenere il gioco aperto.' : 'Un attimo…')
    : mia ? 'Collegato. Tieni aperta questa pagina.' : `Collegato. ${nomeDi(z.k)} fa partire la partita quando ci siete tutti.`;
}
$('sala').querySelector('.indietro').onclick = () => esci();
$('s-inizia').onclick = () => inizia();
$('s-copia').onclick = async () => { try { await navigator.clipboard.writeText(linkStanza()); avviso('Link copiato'); } catch { avviso(linkStanza()); } };
$('s-invia').onclick = () => {
  condividi('Ti sfido a battaglia navale! Apri il link e disponi le tue navi:');
};
async function condividi(testo) {
  if (navigator.share) { try { await navigator.share({ title: 'Battaglia navale', text: testo, url: linkStanza() }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  window.open('https://wa.me/?text=' + encodeURIComponent(testo + ' ' + linkStanza()), '_blank', 'noopener');
}

// ───────────────────────── partita ─────────────────────────

function naveFerma(i, p) { const o = immagineNave(i, 0, 60, coloreDi(p), false, bandieraDi(p)), c = document.createElement('canvas'); c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); return c; }
function tavola(p, r, scoperto) {
  const f = flottaDi(p), m = r.M[p];
  return { griglia: m.g, flotta: f, visibile: p === io() || scoperto, affondate: f ? m.vite.map((v, i) => v ? -1 : i).filter(i => i >= 0) : [], colore: coloreDi(p), bandiera: bandieraDi(p), chi: p, tipo: p === io() ? 'mio' : 'nemico', sonar: !G.finito && r.sonar[io()]?.a === p ? r.sonar[io()] : null };
}
const affondata = i => `${R.NAVI[i].nome} affondat${R.NAVI[i].gen}`;
const firmaDi = (log, n) => log.slice(0, n).map(e => e.tipo.slice(0, 2) + e.da + (e.a || '') + (e.c ?? '')).join();

/** Mostra uno alla volta gli eventi non ancora visti. */
async function recupera() {
  const g = G;
  if (g.saltaRacconto || firmaDi(g.R.log, g.visti) !== g.firma) { g.visti = g.R.log.length; g.saltaRacconto = false; }
  g.visti = Math.max(g.visti, g.R.log.length - 6); // dopo una lunga assenza si riassume
  g.firma = firmaDi(g.R.log, g.visti);
  if (g.anima) return; g.anima = true;
  try {
    while (G === g && g.R && g.visti < g.R.log.length) {
      const partita = g.stanza.g, valida = () => G === g && g.stanza.g === partita && !!g.R; // si può uscire a colpo in volo
      await racconta(g.R.log[g.visti], valida);
      if (!valida()) break;
      g.scena = g.arrivato = false; g.visti++; g.firma = firmaDi(g.R.log, g.visti); disegnaGioco();
      const n = g.visti, t = g.frase; g.frase = null; if (t) setTimeout(() => { if (valida() && g.visti === n && !g.anima && !g.R.finita && !g.sonarDetto) scrivi([['voce', t]]); }, 520);
    }
  } finally { g.anima = g.scena = g.arrivato = false; }
  if (G === g && g.fase === 'gioco' && g.R) { if (g.visti < g.R.log.length) recupera(); else dopo(); }
}

/** Telecronaca dell'evento appena visto: la voce parte subito, la scritta dopo l'esito del colpo. */
function commenta() {
  const ordine = G.stanza.ord, log = G.R.log.slice(0, G.visti + 1), t = tinte(), g = G, e = log.at(-1);
  const l = telecronaca({ ordine, log, C: R.corsa(ordine, log), M: dati(G.visti + 1).M, tinta: p => t.get(p), nome: nomeDi, io: io(), finita: G.R.finita && log.length === G.R.log.length });
  G.frase = l.filter(f => f.testo).sort((a, b) => b.peso - a.peso)[0]?.testo || null; G.sonarDetto = false;
  if (l.length) setTimeout(() => { if (G === g) parla(l); }, e.esito === 'affondata' ? 650 : e.tipo === 'spara' ? 260 : 0);
}
/** Quanto è vicina la fine, da 0 a 1: navi perse da tutti, tranne chi sta meglio. La luce sul mare la segue. */
function sera(r) {
  const perse = G.stanza.ord.map(p => r.M[p].vivo ? r.M[p].vite.filter(v => !v).length : 5).sort((a, b) => b - a).slice(0, -1);
  return perse.reduce((a, b) => a + b, 0) / (5 * perse.length);
}
const ultimaNave = (r, p) => r.M[p].vivo && r.M[p].vite.filter(Boolean).length === 1;
/** Quanti colpi di fila ha messo a segno chi ha sparato, compreso questo. */
function diFila(e) {
  let n = 1; for (let i = G.visti - 1; i >= 0; i--) { const q = G.R.log[i]; if (q.tipo === 'sonar') continue; if (q.da !== e.da || !['colpita', 'affondata'].includes(q.esito)) break; n++; } return n;
}
const GRIDA = ['', 'Colpito!', 'Due di fila!', 'Tre di fila!', 'Quattro di fila!', 'Cinque di fila!'];
let manifesto = null;
async function mostraAffondata(e, valida) {
  const r = dati(G.visti + 1), mia = e.a === io(), restano = r.M[e.a].vite.filter(Boolean).length, chi = nomeDi(e.a), n = R.NAVI[e.nave], b = $('gioco').getBoundingClientRect(), t = $('g-tela').getBoundingClientRect(), [x, y] = mare.centro(e.c);
  manifesto ||= new Manifesto($('g-manifesto'));
  await manifesto.affonda({
    nave: e.nave, colore: coloreDi(e.a), bandiera: bandieraDi(e.a), mia, lunga: !!e.elimina, da: [t.left - b.left + x, t.top - b.top + y], righe: [n.nome, `affondat${n.gen}`],
    sotto: e.elimina ? (mia ? 'La tua flotta è finita' : `${chi} non ha più navi`) : restano === 1 ? (mia ? 'Ti resta una sola nave' : `Ultima nave per ${chi}`) : mia ? `Ti restano ${restano} navi` : `${chi} ne ha ancora ${restano}`,
  }, () => { if (valida()) { mare.mostra(tavola(e.a, r, false)); mare.sera = sera(r); } });
}
async function racconta(e, valida) {
  const mio = e.da === io(), chi = mio ? 'Tu' : nomeDi(e.da);
  if (e.tipo === 'esce') { scrivi([mio ? 'Sei fuori dalla battaglia' : `${chi} lascia la battaglia`]); commenta(); await pausa(900); return; }
  if (e.tipo === 'rientra') { scrivi([['voce', mio ? 'Sei di nuovo in battaglia!' : `${chi} torna in battaglia!`]]); suona('arriva'); commenta(); await pausa(1100); return; }
  if (G.vista !== e.a) { G.vista = e.a; disegnaGioco(); await pausa(380); if (!valida()) return; }
  const cas = R.nomeCasella(e.c), su = e.a === io() ? 'te' : nomeDi(e.a), molti = G.stanza.ord.length > 2 && !mio && e.a !== io();
  if (e.tipo === 'sonar') {
    const zona = `${R.nomeCasella(e.zona[0])}-${R.nomeCasella(e.zona.at(-1))}`, n = e.trovate.length;
    scrivi([mio ? `Il tuo sonar ascolta ${zona}` : `${chi} usa il sonar su ${e.a === io() ? 'di te' : su}: ${zona}`]); G.scena = true; suona('sonar'); commenta(); if (e.a === io()) vibra([40, 60, 40]);
    await mare.sonar(e.zona, mio ? e.trovate : null, () => { suona('eco'); vibra(30); });
    if (valida() && mio) scrivi([['voce', n ? `Trovat${n > 1 ? 'e' : 'a'} ${n} casell${n > 1 ? 'e' : 'a'} di nave: spara!` : 'Qui è solo acqua: spara altrove']]);
    return;
  }
  const inizio = mio ? `Spari in ${cas}` : `${chi} spara${molti ? ` a ${su}` : ''} in ${cas}`;
  scrivi([inizio]); suona('cannone'); if (e.a === io() && ultimaNave(dati(G.visti), io())) { suona('cuore'); vibra([40, 90, 40]); }
  const corpo = e.esito === 'affondata' ? R.celle(e.nave, ...flottaDi(e.a)[e.nave]) : [];
  G.scena = true;
  await mare.spara(e.c, e.esito, corpo, () => {
    if (!valida()) return;
    // la casella si scopre all'arrivo del colpo; la nave intera solo dopo la catena di esplosioni
    const r = dati(G.visti + 1), t = tavola(e.a, r, false);
    if (e.esito === 'affondata') { const g = Uint8Array.from(dati(G.visti).M[e.a].g); g[e.c] = R.COLPITA; t.griglia = g; t.affondate = t.affondate.filter(i => i !== e.nave); }
    mare.mostra(t); G.arrivato = true; disegnaCorsa(); commenta();
    if (e.esito === 'acqua') { suona('acqua'); scrivi([inizio + ': ', ['b', 'acqua']]); }
    else { const k = diFila(e); suona('colpita', k); if (e.esito !== 'affondata') mare.grido(GRIDA[k] || `${k} di fila!`, e.c, e.a === io() ? '#ff6a4d' : '#ffcf3f'); vibra(e.a === io() ? [80, 40, 120] : 45); scrivi(e.esito === 'affondata' ? [['fuoco', `${affondata(e.nave)}!`]] : [inizio + ': ', ['fuoco', 'colpito!']]); }
  });
  if (valida() && e.esito === 'affondata') { suona('affondata'); if (e.a === io()) vibra([120, 60, 260]); await mostraAffondata(e, valida); }
  if (valida() && e.esito === 'affondata') scrivi(e.elimina ? [['fuoco', `Affondat${R.NAVI[e.nave].gen}! `], e.a === io() ? 'La tua flotta è finita' : `${nomeDi(e.a)} non ha più navi`] : [['fuoco', `${affondata(e.nave)}!`]]);
}
let scritto = '';
function scrivi(parti) { // parti: testo semplice oppure [classe, testo]
  const chiave = JSON.stringify(parti); if (chiave === scritto) return; scritto = chiave;
  $('g-testo').replaceChildren(...parti.filter(Boolean).map(p => { if (typeof p === 'string') return document.createTextNode(p); const b = document.createElement('b'); if (p[0] !== 'b') b.className = p[0]; b.textContent = p[1]; return b; }));
}

/** Finite le animazioni: si decide che cosa mostrare e chi deve muovere. */
function dopo() {
  const g = G, r = g.R, ord = g.stanza.ord;
  if (r.finita) {
    if (!g.finito) { g.finito = true; disegnaGioco(); setTimeout(() => { if (G === g && g.finito) mostraFine(); }, r.log.length ? 900 : 100); guidaStanza(); }
    return;
  }
  const chiave = r.turno + '/' + g.visti;
  if (g.chiave === chiave) return; g.chiave = chiave; if (r.turno !== io()) g.punta = false;
  const vivi = ord.filter(p => p !== io() && r.M[p].vivo);
  if (r.turno === io()) {
    const mioPrima = g.ultimoTurno === io(), navi = p => r.M[p].vite.filter(Boolean).length;
    // davanti arriva chi ha più navi; se ho scelto io un altro mare resta quello, finché non perde una nave
    if (g.manuale && (!vivi.includes(g.manuale.p) || navi(g.manuale.p) < g.manuale.navi)) g.manuale = null;
    if (g.manuale) g.bersaglio = g.manuale.p;
    else if (!mioPrima || !vivi.includes(g.bersaglio)) g.bersaglio = R.bersaglioConsigliato(r.M, vivi, g.bersaglio);
    setTimeout(() => {
      if (G !== g || g.anima || g.chiave !== chiave) return;
      g.vista = g.bersaglio; if (!mioPrima) { suona('tocca'); vibra(35); }
      disegnaGioco();
      const s = R.puoSonar(r, ord, io()) === 'si'; if (!s) g.sonarAvvisato = false; // si avvisa quando arriva, non a ogni colpo
      else if (!g.sonarAvvisato) { g.sonarAvvisato = g.sonarDetto = true; scrivi([['voce', 'Sei ultimo: hai il sonar!']]); suona('eco'); vibra([30, 40, 30]); parla([{ voce: voceDi('tuosonar'), peso: 3 }]); }
    }, mioPrima ? 0 : 420);
  } else {
    if (r.M[io()].vivo) setTimeout(() => { if (G === g && !g.anima && g.chiave === chiave) { g.vista = io(); disegnaGioco(); } }, g.visti ? 650 : 0);
    else g.vista ??= vivi[0];
    if (g.tipo === 'solo') setTimeout(() => { if (G === g && !g.anima && g.R?.turno === 'computer' && g.chiave === chiave) tiraComputer(); }, 1250);
  }
  g.ultimoTurno = r.turno;
  g.vista ??= r.turno === io() ? vivi[0] : io();
  disegnaGioco();
}
const possoSparare = () => G?.fase === 'gioco' && !G.anima && G.R && !G.R.finita && G.R.turno === io() && G.vista !== io() && G.R.M[G.vista]?.vivo;

function tiro(c) {
  if (!possoSparare() || G.R.M[G.vista].g[c] !== R.IGNOTA) return;
  G.bersaglio = G.vista; G.S.c += R.scriviColpo(G.stanza.ord.indexOf(G.vista), c); pubblica(); aggiorna();
}

function ascolta(c) { // il sonar parte: come un colpo, viaggia nello stesso elenco
  if (!possoSparare() || !G.punta) return;
  if (!R.zonaSonar(c).some(q => G.R.M[G.vista].g[q] === R.IGNOTA)) return avviso('Qui hai già scoperto tutto: scegli un altro punto');
  G.punta = false; G.bersaglio = G.vista; G.manuale = { p: G.vista, navi: G.R.M[G.vista].vite.filter(Boolean).length }; // quello che scopro lo devo poter usare
  G.S.c += R.scriviSonar(G.stanza.ord.indexOf(G.vista), c); pubblica(); aggiorna();
}
const REGOLA = () => `Il sonar scopre ${R.SONAR.lato ** 2} caselle, una volta a partita. Lo riceve chi è ultimo nella regata e ha ${G.stanza.ord.length === 2 ? `${R.SONAR.inDue} navi in meno dell'avversario` : 'meno navi di chi ne ha di più'}.`;
function disegnaSonar() {
  const b = $('g-sonar'), s = R.puoSonar(G.R, G.stanza.ord, io()), ora = s === 'si' && !G.R.finita, pronto = ora && G.R.turno === io() && !G.anima;
  if (!pronto && !G.anima) G.punta = false;
  b.className = G.punta ? 'attivo' : pronto ? 'pronto' : ora ? 'carico' : s === 'usato' ? 'usato' : '';
  b.lastElementChild.textContent = G.punta ? 'Annulla' : s === 'usato' ? 'Usato' : 'Sonar';
  b.setAttribute('aria-label', G.punta ? 'Annulla il sonar' : pronto ? 'Usa il sonar' : s === 'usato' ? 'Sonar già usato' : 'Sonar non ancora disponibile');
}
$('g-sonar').onclick = () => {
  if (G?.fase !== 'gioco' || !G.R || G.R.finita) return;
  const s = R.puoSonar(G.R, G.stanza.ord, io());
  if (s !== 'si') return avviso(s === 'usato' ? 'Il sonar si usa una volta sola a partita' : REGOLA());
  if (G.R.turno !== io() || G.anima) return avviso('Il sonar è tuo: usalo quando tocca a te');
  if (G.vista === io() || !G.R.M[G.vista]?.vivo) G.vista = G.bersaglio;
  G.punta = !G.punta; suona('posa'); vibra(20); disegnaGioco(); scrivi([['voce', G.punta ? 'Tocca il centro della zona da ascoltare' : 'Sonar in attesa: puoi sparare']]);
};

function disegnaGioco() {
  if (!G) return;
  const sez = $('gioco'), f = G.fase, z = G.stanza;
  if (!['posa', 'attesa', 'gioco'].includes(f)) return;
  $('g-gara').textContent = z.t > 1 ? `Torneo, battaglia ${z.tor.length + 1} di ${z.t}` : 'Sfida singola';
  mare ||= new Mare($('g-tela'), { suTiro: tiro, suSonar: ascolta, suFlotta: spostata, suTocco: () => { if (G?.fase === 'gioco' && !G.anima && G.R?.turno === io() && G.vista === io()) avviso('Questo è il tuo mare: tocca quello nemico in alto'); } });
  sez.classList.toggle('posa', f === 'posa');
  $('g-escludi').hidden = $('g-richiama').hidden = true;
  if (f !== 'gioco') {
    sez.classList.remove('mio', 'ultima'); mare.sera = 0; sez.style.backgroundColor = '';
    const pronta = f === 'attesa';
    mare.modo = pronta ? 'guarda' : 'posa';
    mare.mostra({ griglia: new Uint8Array(100), flotta: pronta ? G.S.f || null : G.bozza, visibile: true, affondate: [], colore: coloreDi(io()), bandiera: bandieraDi(io()), chi: io(), tipo: 'mio', sonar: null });
    $('g-turno').textContent = pronta ? (G.S.f ? 'Flotta pronta' : 'Sei in panchina') : 'Disponi le tue navi';
    const via = fuoriOra(), mancano = z.ord.filter(p => p !== io() && !flottaDi(p) && !via.has(p));
    const assente = mancano.find(p => !presente(p));
    scrivi([pronta ? (via.has(io()) ? `Dispongono le navi: ${elenco(mancano.map(nomeDi))}. Tu rientri alla prossima battaglia.` : assente && Date.now() - G.da > ASSENTE ? doveSei(assente) : `Aspetto ${elenco(mancano.map(nomeDi))}`) : 'Trascina per spostare, tocca per girare. Le navi non possono toccarsi.']);
    $('g-mari').replaceChildren(); $('g-flotta').replaceChildren(); $('g-corsa').replaceChildren(); delete $('g-corsa').dataset.k; G.striscia = '';
    if (pronta) offriEsclusione(mancano);
    return;
  }
  const r = dati(G.visti), vero = G.R, tocca = !G.anima && !vero.finita && vero.turno === io();
  G.vista ??= tocca ? z.ord.find(p => p !== io() && vero.M[p].vivo) : io();
  if (!G.scena) mare.mostra(tavola(G.vista, r, G.finito));
  mare.sera = sera(r); sez.style.backgroundColor = fondoAllaLuce(mare.sera); sez.classList.toggle('ultima', !vero.finita && ultimaNave(r, io()));
  disegnaSonar();
  mare.modo = possoSparare() ? (G.punta ? 'sonar' : 'spara') : 'guarda';
  if (mare.modo === 'guarda') mare.mira = null;
  sez.classList.toggle('mio', tocca);
  const vivo = vero.M[io()].vivo;
  $('g-turno').textContent = vero.finita && !G.anima ? 'Partita finita' : tocca ? (z.ord.length > 2 && G.vista !== io() && vero.M[G.vista].vivo ? `Spara a ${nomeDi(G.vista)}` : 'Tocca a te: spara') : !vivo ? (vero.M[io()].ritirato ? 'Sei in panchina' : 'Flotta affondata') : G.anima ? (G.R.log[G.visti]?.tipo === 'sonar' ? (G.R.log[G.visti].da === io() ? 'Sonar!' : `Sonar di ${nomeDi(G.R.log[G.visti].da)}`) : r.turno === io() ? 'Fuoco!' : `Spara ${nomeDi(r.turno ?? io())}`) : `Tocca a ${nomeDi(vero.turno)}`;
  striscia(r, vero);
  disegnaCorsa();
  flottiglia(G.vista, r);
  if (!G.anima && !vero.finita && !presente(vero.turno)) { scrivi([doveSei(vero.turno)]); offriEsclusione([vero.turno]); }
  else if (!G.anima && !G.visti) scrivi([tocca ? 'Tocca una casella del mare nemico' : `Comincia ${nomeDi(vero.turno ?? io())}`]);
  if (!G.linea[0] && G.tipo === 'rete') scrivi(['Connessione persa: mi ricollego…']);
  if (G.mostrato && !$('fine').open) mostraRiapri();
}
const elenco = l => l.length < 2 ? l[0] || 'gli altri' : l.slice(0, -1).join(', ') + ' e ' + l.at(-1);

const doveSei = p => statoDi(p)?.u ? `${nomeDi(p)} è fuori un momento. Può rientrare con il codice ${G.codice}` : `${nomeDi(p)} non risponde. Può rientrare con il codice ${G.codice}`;
function offriEsclusione(chi) {
  if (!G.linea[0]) return; const manca = q => Date.now() - Math.max(G.P.get(q)?.seen || 0, G.da);
  $('g-richiama').hidden = dentroClaude() || !chi.some(q => !presente(q) && manca(q) > ASSENTE || statoDi(q)?.u);
  const p = chi.find(q => statoDi(q)?.u || manca(q) > SPARITO); if (!p) return;
  const b = $('g-escludi'); b.hidden = false; b.textContent = `${G.stanza.ord.length === 2 ? 'Chiudi' : 'Continua'} senza ${nomeDi(p)}`;
  b.onclick = () => { G.S.x.push([p, G.fase === 'gioco' ? G.R.n : 0, rientriDi(p).length, passaggi()]); pubblica(); aggiorna(); };
}
$('g-richiama').onclick = () => condividi('Torna a bordo! Apri il link e riprendi il tuo posto nella battaglia:');

function striscia(r, vero) {
  const nav = $('g-mari'), ord = [io(), ...G.stanza.ord.filter(p => p !== io())], chiave = G.stanza.g + ord.map(p => p + coloreDi(p) + bandieraDi(p)).join();
  nav.classList.toggle('tanti', ord.length > 2);
  if (G.striscia !== chiave) {
    G.striscia = chiave;
    nav.replaceChildren(...ord.map(p => {
      const b = document.createElement('button'); b.dataset.p = p; b.style.setProperty('--c', coloreDi(p));
      b.innerHTML = '<span class="mappa"><canvas></canvas>' + stendardo(bandieraDi(p)) + '</span><span><span class="nome"></span><span class="tacche"><i></i><i></i><i></i><i></i><i></i></span></span>';
      b.onclick = () => { if (G.anima) return; G.vista = p; if (p !== io() && G.R.M[p].vivo) { G.bersaglio = p; G.manuale = { p, navi: G.R.M[p].vite.filter(Boolean).length }; } disegnaGioco(); };
      return b;
    }));
  }
  for (const b of nav.children) {
    const p = b.dataset.p, m = r.M[p], t = tavola(p, r, G.finito);
    b.setAttribute('aria-pressed', p === G.vista); b.classList.toggle('morto', !m.vivo); b.classList.toggle('turno', !vero.finita && r.turno === p);
    b.querySelector('.nome').textContent = p === io() ? (ord.length > 2 ? 'Tu' : 'Il tuo mare') : nomeDi(p);
    b.setAttribute('aria-label', `${p === io() ? 'Il tuo mare' : 'Mare di ' + nomeDi(p)}, navi a galla ${m.vite.filter(Boolean).length} su 5`);
    b.querySelectorAll('i').forEach((i, k) => i.classList.toggle('giu', !m.vite[k] || m.ritirato));
    const firma = m.g.join('') + G.finito; if (b.firma !== firma || !b.larga) { b.firma = firma; const c = b.querySelector('canvas'); b.larga = c.clientWidth; miniatura(c, t); }
  }
}
function flottiglia(p, r) {
  const el = $('g-flotta'), k = p + coloreDi(p) + bandieraDi(p), m = r.M[p];
  if (el.dataset.k !== k || !el.children.length) {
    el.dataset.k = k;
    el.replaceChildren(...R.NAVI.map((n, i) => { const c = naveFerma(i, p); c.setAttribute('role', 'img'); return c; }));
  }
  [...el.children].forEach((c, i) => { const giu = !m.vite[i]; c.classList.toggle('giu', giu); c.setAttribute('aria-label', giu ? affondata(i) : R.NAVI[i].nome + ' a galla'); });
}

// ── classifica ──
const righeCorsa = () => {
  const log = G.R.log.slice(0, G.visti + (G.arrivato ? 1 : 0)).filter(e => e.tipo !== 'sonar'), n = log.length, k = R.corsa(G.stanza.ord, log), posti = k.ordini[n];
  return { k, log, n, righe: G.stanza.ord.map(p => { const s = k.serie[p]; return { p, nome: p === io() ? 'Tu' : nomeDi(p), colore: coloreDi(p), bandiera: bandieraDi(p), posto: posti.indexOf(p) + 1, punti: s[n], salto: n ? s[n] - s[n - 1] : 0, vivo: k.voci[p].vivo, io: p === io(), mossi: n > 0 }; }) };
};
function disegnaCorsa() {
  if (!G?.R || G.fase !== 'gioco') return;
  const c = righeCorsa(), capo = c.n ? c.k.ordini[c.n][0] : null;
  regata($('g-corsa'), c.righe, { titolo: 'Classifica, tocca per i dettagli' });
  if (capo === io() && G.capo && G.capo !== capo && !G.R.finita) setTimeout(() => suona('sorpasso'), 420);
  G.capo = capo;
  if ($('classifica').open) mostraClassifica(c);
}
const raccontoDi = log => i => { const e = log[i - 1], chi = e.da === io() ? 'tu' : nomeDi(e.da); return e.tipo === 'esce' ? `${chi} lascia` : e.tipo === 'rientra' ? `${chi} di nuovo in gioco` : `${chi} su ${e.a === io() ? 'di te' : nomeDi(e.a)} in ${R.nomeCasella(e.c)}, ${e.esito === 'acqua' ? 'acqua' : e.esito === 'affondata' ? affondata(e.nave).toLowerCase() : 'a segno'}`; };
function cella(...x) { const td = document.createElement('td'); td.append(...x); return td; }
function giocatore(r) { const s = document.createElement('span'); s.className = 'chi'; s.innerHTML = `<b>${r.posto}</b>${stendardo(r.bandiera)}<i style="background:${r.colore}"></i>`; const n = document.createElement('span'); n.textContent = r.nome; s.append(n); return cella(s); }
function mostraClassifica({ k, log, n, righe } = righeCorsa()) {
  const l = [...righe].sort((a, b) => a.posto - b.posto), firma = n + l.map(r => r.p + r.colore).join();
  if ($('classifica').open && $('k-dati').dataset.k === firma) return; $('k-dati').dataset.k = firma;
  for (const [v, w] of Object.entries(R.PESI)) $('k-' + v).textContent = `vale ${w}`;
  const t = G.stanza.tor.length && !G.finito ? R.torneo(G.stanza.tor, G.stanza.ord) : null; $('k-torneo').hidden = !t; if (t) $('k-torneo').textContent = `${battaglia()}. Torneo finora: ${t.map(q => `${q.p === io() ? 'tu' : nomeDi(q.p)} ${q.totale}`).join(', ')}.`;
  grafico($('k-grafico'), l, k.serie, raccontoDi(log));
  $('k-dati').replaceChildren(...l.map(r => {
    const v = k.voci[r.p], tr = document.createElement('tr'), f = document.createElement('span'); f.className = 'forma'; f.setAttribute('aria-label', `${v.ultimi.filter(Boolean).length} a segno negli ultimi ${v.ultimi.length}`);
    f.innerHTML = Array.from({ length: 5 }, (_, i) => { const u = v.ultimi[i - (5 - v.ultimi.length)]; return `<i class="${u === undefined ? 'niente' : u ? 'colto' : ''}"></i>`; }).join('');
    tr.classList.toggle('fuori', !r.vivo); tr.append(giocatore(r), cella(`${v.segno}/${v.spari}`), cella(f), cella(v.affondate), cella(Math.round(v.flotta * 100) + '%'), cella(virgola(r.punti))); return tr;
  }));
}
$('g-corsa').onclick = () => { if (!G?.R) return; $('k-codice').textContent = G.tipo === 'rete' ? `Codice della stanza: ${G.codice}. Serve a chi esce per rientrare.` : ''; delete $('k-dati').dataset.k; mostraClassifica(); $('classifica').showModal(); };
$('k-chiudi').onclick = () => $('classifica').close();

function spostata(f, ok) { if (!ok) { suona('no'); vibra(30); return; } G.bozza = f; suona('posa'); vibra(12); disegnaGioco(); }
$('p-mescola').onclick = () => { G.bozza = R.flottaCasuale(); suona('posa'); disegnaGioco(); };
$('p-livrea').onclick = () => {
  const m = tinte(), occupate = new Map([...m].filter(([p]) => p !== io()).map(([p, t]) => [t, nomeDi(p)]));
  apriLivrea({ azione: 'Torna alle navi', torna: 'gioco', attuale: { t: m.get(io()), b: bandieraDi(io()) }, occupate }, l => { if (!G) return; Object.assign(G.S, l); pubblica(); vai('gioco'); aggiorna(); });
};
$('p-pronto').onclick = () => { if (!R.valida(G.bozza)) return; G.S.f = G.bozza; suona('arriva'); pubblica(); aggiorna(); };

const mostraAudio = () => { $('g-audio').innerHTML = AUDIO[modo][0]; $('g-audio').setAttribute('aria-label', 'Audio: ' + AUDIO[modo][1]); };
mostraAudio();
$('g-audio').onclick = () => { cambiaModo(MODI[(MODI.indexOf(modo) + 1) % MODI.length]); if (modo !== 'voce') taci(); mostraAudio(); avviso(AUDIO[modo][1]); };
$('g-esci').onclick = () => {
  if (G.finito) return esci(); const rete = G.tipo === 'rete';
  $('x-testo').textContent = rete ? `Se esci un momento il posto resta tuo: rientri dalla prima pagina o con il codice ${G.codice}.` : 'La battaglia contro Nemo finisce qui.';
  $('x-pausa').hidden = !rete; $('x-si').textContent = rete ? 'Mi arrendo' : 'Esco'; $('esci').showModal();
};
$('x-pausa').onclick = () => { $('esci').close(); esci(); };
$('x-no').onclick = () => $('esci').close();
$('x-si').onclick = () => { $('esci').close(); esci(true); };

/** Si esce sempre potendo tornare, tranne quando è finito tutto. arreso: la battaglia va avanti subito senza di me. */
function esci(arreso = false) {
  const g = G; if (!g) return vai('casa');
  if (g.tipo === 'rete' && g.rete && !g.osserva) {
    const dentro = g.stanza?.ord?.includes(io()), tutto = g.finito && ultima();
    if (dentro && arreso && !g.finito && !fuoriOra().has(io())) g.S.x.push([io(), g.fase === 'gioco' && g.R ? g.R.n : 0, g.S.q.length, passaggi()]);
    g.S.u = tutto ? 1 : 2; pubblica();
    // finché c'è da giocare la mia copia resta sui server, così rientro da qualunque telefono; altrimenti si ripulisce
    g.rete.chiudi(dentro && !tutto ? [] : [io(), ...[...g.P].filter(([, q]) => q.st.u === 1).map(([p]) => p)]);
    if (tutto) dimentica(); else MEM.scrivi('partita3', null, 'sessionStorage');
  } else { g.rete?.chiudi(); MEM.scrivi('partita3', null, 'sessionStorage'); }
  G = null; riordina();
}
function riordina() { taci(); togliCancelletto(); for (const d of ['fine', 'classifica', 'esci']) if ($(d).open) $(d).close(); vai('casa'); lampada?.release?.().catch(() => {}); lampada = null; }

// ───────────────────────── fine ─────────────────────────

function mostraFine() {
  const r = G.R, vinto = r.vince === io(), z = G.stanza, tor = z.t > 1 ? R.torneo(fatte(), z.ord) : null, chiuso = tor && ultima(), campione = chiuso ? tor[0].p : null;
  $('f-titolo').textContent = vinto ? 'Vittoria!' : r.vince ? `Vince ${nomeDi(r.vince)}` : 'Partita chiusa';
  const riti = z.ord.filter(p => p !== io() && r.M[p].ritirato).map(nomeDi);
  $('f-testo').textContent = vinto ? (riti.length === z.ord.length - 1 ? `${elenco(riti)} ${riti.length > 1 ? 'hanno' : 'ha'} lasciato il mare.` : 'La tua flotta è padrona del mare.') : 'La tua flotta è sul fondo. La rivincita è lì sotto.';
  if (tor) {
    const mia = tor.findIndex(q => q.p === io()), punti = tor[mia].totale;
    if (chiuso) { $('f-titolo').textContent = campione === io() ? 'Campione!' : `Campione: ${nomeDi(campione)}`; $('f-testo').textContent = campione === io() ? `Hai vinto il torneo con ${punti} punti.` : `Hai chiuso il torneo da ${ORDINALI[mia]}, con ${punti} punti.`; }
    else $('f-testo').textContent = `${vinto ? 'Mare tuo.' : 'Flotta a fondo.'} Dopo ${tor[0].parziali.length === 1 ? 'una battaglia' : tor[0].parziali.length + ' battaglie'} su ${z.t} sei ${ORDINALI[mia]} nel torneo.`;
    disegnaTorneo(tor);
  }
  $('f-schede').hidden = !tor; scheda(chiuso ? 'torneo' : 'battaglia');
  const eroe = chiuso ? campione : r.vince, festa = eroe === io(); $('f-ritratto').hidden = !eroe;
  $('f-testa').classList.toggle('campione', !!chiuso && festa); $('f-pavese').innerHTML = chiuso && festa ? `<svg viewBox="0 0 400 64">${pavese('VITTORIAVITTORIA', [0, 8], [400, 8], 44, .95)}</svg>` : '';
  const c = righeCorsa(), l = [...c.righe].sort((a, b) => a.posto - b.posto);
  $('f-dati').replaceChildren(...l.map(q => {
    const m = r.M[q.p], tr = document.createElement('tr');
    tr.append(giocatore(q), cella(virgola(q.punti)), cella(m.spari), cella(m.spari ? Math.round(m.segno / m.spari * 100) + '%' : '–'), cella(m.affondate)); return tr;
  }));
  $('f-grafico').hidden = !c.n; if (c.n) grafico($('f-grafico'), l, c.k.serie, raccontoDi(c.log));
  if ($('classifica').open) $('classifica').close();
  aggiornaRivincita(); G.mostrato = true; $('fine').showModal(); if (eroe) ritratto($('f-ritratto'), { colore: coloreDi(eroe), bandiera: bandieraDi(eroe), vinto: festa, sopra: chiuso && festa ? 40 : 0 }); suona(vinto ? 'vince' : 'perde'); vibra(vinto ? [60, 60, 60, 60, 200] : 200);
  const g = G, m = tinte(), voci = [r.vince && ['vince', r.vince], tor && [chiuso ? 'campione' : 'torneo', tor[0].p]].filter(Boolean).map(([k, p]) => ({ voce: voceDi(k, m.get(p)), peso: 5 }));
  setTimeout(() => { if (G === g) parla(voci); }, 900);
}
function scheda(k) { $('f-schede').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.s === k)); $('f-battaglia').hidden = k !== 'battaglia'; $('f-torneo').hidden = k !== 'torneo'; }
$('f-schede').onclick = e => { if (e.target.dataset.s) scheda(e.target.dataset.s); };
/** Il torneo: le stesse navi in corsa, con i punti sommati, e sotto il conto battaglia per battaglia. */
function disegnaTorneo(tor) {
  const z = G.stanza, n = tor[0].parziali.length, meta = Math.max(1, tor[0].totale) * z.t / n;
  const righe = z.ord.map(p => { const i = tor.findIndex(q => q.p === p), q = tor[i]; return { p, nome: p === io() ? 'Tu' : nomeDi(p), colore: coloreDi(p), bandiera: bandieraDi(p), posto: i + 1, punti: q.totale, salto: 0, vivo: true, io: p === io(), mossi: true }; });
  regata($('f-gara'), righe, { x: r => r.punti / meta, scritta: r => String(r.punti), titolo: 'Classifica del torneo' });
  const th = t => { const c = document.createElement('th'); c.textContent = t; return c; };
  $('f-giornate').replaceChildren(th('Giocatore'), ...Array.from({ length: z.t }, (_, i) => th(`${i + 1}ª`)), th('Totale'));
  $('f-somme').replaceChildren(...tor.map((q, i) => { const tr = document.createElement('tr'); tr.append(giocatore(righe.find(r => r.p === q.p)), ...Array.from({ length: z.t }, (_, k) => { const c = cella(q.parziali[k] ?? '–'); c.classList.toggle('vinta', !!fatte()[k]?.some(x => x[0] === q.p && x[2])); return c; }), cella(String(q.totale))); return tr; }));
}
function aggiornaRivincita() {
  const b = $('f-rivincita'); if (!G) return;
  const ancora = G.stanza.t < 2 ? 'Rivincita' : ultima() ? 'Nuovo torneo' : `Battaglia ${G.stanza.tor.length + 2} di ${G.stanza.t}`;
  if (G.tipo === 'solo') { b.disabled = false; b.textContent = ancora; return; }
  const { restano, nuovi } = prossimi(), altri = [...restano.filter(p => p !== io()), ...nuovi], ci = p => vuole(p) || nuovi.includes(p);
  if (!altri.length) { b.disabled = true; b.textContent = 'Non è rimasto nessuno'; return; }
  const voglio = vuole(io()), chi = altri.filter(p => !ci(p) || !presente(p)), qui = chi.filter(presente); // chi è fuori si aspetta solo se senza di lui non si può giocare
  b.disabled = voglio; b.textContent = voglio ? `Aspetto ${elenco((qui.length ? qui : chi).map(nomeDi))}…` : chi.length < altri.length ? `${ancora}: ${elenco(altri.filter(p => !chi.includes(p)).map(nomeDi))} ci sta` : ancora;
}
$('f-rivincita').onclick = () => {
  if (G.tipo === 'solo') { $('fine').close(); return giocaSolo({ t: G.stanza.t, ancora: G.stanza.ancora, tor: prossime(), ord: [...G.stanza.ord].reverse(), nemo: G.P.get('computer').st, g: G.stanza.g + 1 }); }
  G.S.w = G.stanza.g + 1; pubblica(); aggiorna(); aggiornaRivincita();
};
$('f-guarda').onclick = () => { $('fine').close(); scrivi(['Tocca i mari in alto per vedere dove erano le navi']); $('g-turno').textContent = 'Partita finita'; mostraRiapri(); };
$('f-esci').onclick = () => esci();
$('fine').addEventListener('cancel', e => { e.preventDefault(); $('f-guarda').click(); });
function mostraRiapri() { const b = $('g-escludi'); b.hidden = false; b.textContent = 'Torna al risultato'; b.onclick = () => { b.hidden = true; aggiornaRivincita(); $('fine').showModal(); }; }

// ───────────────────────── da solo ─────────────────────────

/** nemo, tor, ord, g: la battaglia dopo, nello stesso torneo e contro lo stesso Nemo. */
function giocaSolo({ t, ancora, ...seguito }) {
  const S = nuovoStato('tu0', pulito(MEM.leggi('nome') || 'Tu')), ord = seguito.ord || (Math.random() < .5 ? ['tu0', 'computer'] : ['computer', 'tu0']), g = seguito.g || 1, tor = seguito.tor || [];
  if (seguito.nemo) { S.t = G.S.t; S.b = G.S.b; }
  const nemo = { ...nuovoStato('computer', 'Nemo'), ...(seguito.nemo ? { t: seguito.nemo.t, b: seguito.nemo.b } : { t: (S.t + 1 + Math.random() * (SQUADRE.length - 1) | 0) % SQUADRE.length, b: S.b === 'pirati' ? 'squalo' : 'pirati' }), g, f: R.flottaCasuale() };
  $('g-corsa').replaceChildren(); delete $('g-corsa').dataset.k;
  G = { tipo: 'solo', S, stanza: { rv: 1, k: 'tu0', max: 2, ancora, g, ord, t, tor }, P: new Map([['computer', { st: nemo, seen: 0 }]]), arrivi: [], linea: [1, 1], visti: 0, firma: '', vista: null, da: Date.now() };
  G.S.g = g; aggiorna(); luceAccesa();
}
function tiraComputer() {
  const b = G.P.get('computer').st, i = G.stanza.ord.indexOf('tu0'), m = G.R.M.tu0;
  b.c += R.puoSonar(G.R, G.stanza.ord, 'computer') === 'si' ? R.scriviSonar(i, R.sonarComputer(m)) : R.scriviColpo(i, R.mossaComputer(m, Math.random, G.R.sonar.computer)); aggiorna();
}

// ───────────────────────── vita della pagina ─────────────────────────

let lampada = null; // tiene acceso lo schermo durante la partita
async function luceAccesa() { try { if (!lampada || lampada.released) lampada = await navigator.wakeLock?.request('screen'); } catch { /* non permesso */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && G) luceAccesa(); });

setInterval(() => { // ricontrolla presenze e attese anche quando non arriva nulla
  if (!G || G.tipo !== 'rete') return;
  if (G.osserva) return aggiorna();
  if (['cerca', 'sala', 'piena', undefined].includes(G.fase)) { guidaStanza(); disegnaSala(); }
  else if (G.finito) { guidaStanza(); if ($('fine').open) aggiornaRivincita(); }
  else if (!G.anima) disegnaGioco();
}, 2000);

const recente = d => d?.codice && d.S && Date.now() - d.t < 6 * 3600e3 ? d : null;
function riprendi(d) { avvia({ codice: d.codice, S: d.S, stanza: d.stanza, osserva: 'posto' }); }
function preparaRiprendi() {
  const d = recente(MEM.leggi('partita3')), b = $('riprendi'); b.hidden = !d;
  if (d) { b.textContent = `Rientra nella partita ${d.codice}`; b.onclick = () => riprendi(d); }
  $('v-crea').className = d ? 'b2' : 'b1';
}
function daIndirizzo() {
  const c = location.hash.slice(1).toUpperCase(); if (!/^[A-Z]{5}$/.test(c) || [...c].some(l => !LETTERE.includes(l))) return false;
  if (G?.codice === c) return true;
  const d = recente(MEM.leggi('partita3')); if (d?.codice === c) { riprendi(d); return true; }
  if (G) return false;
  apriEntra(c); return true;
}
addEventListener('hashchange', daIndirizzo);
const qui = recente(MEM.leggi('partita3', 'sessionStorage'));
if (qui && (!location.hash || location.hash.slice(1).toUpperCase() === qui.codice)) riprendi(qui); // pagina ricaricata a metà partita
else if (!daIndirizzo()) preparaRiprendi();

window.__bn = { get G() { return G; }, fase: () => G && fase(), dati: () => dati(), ridisegna: () => disegnaGioco(), corsa: () => righeCorsa(), dette, torneo: () => R.torneo(fatte(), G.stanza.ord), sonar: () => R.puoSonar(G.R, G.stanza.ord, io()) }; // usato solo dalle prove automatiche

// Collegamento tra i telefoni.
// Ogni giocatore pubblica il PROPRIO stato completo; gli altri lo leggono. Nessun messaggio è "di differenza",
// quindi se uno si perde basta quello dopo, e chi rientra dopo aver bloccato lo schermo recupera tutto da solo.
//
// Due strade, stessa interfaccia:
//  - sito normale: tre server MQTT pubblici insieme (basta che ne risponda uno), contenuto cifrato con il codice stanza
//  - pagina aperta dentro Claude: la "room" della pagina, perché lì i WebSocket esterni sono bloccati

const SERVER = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];
const PREFISSO = 'battaglia-navale-v3'; // cambia quando i telefoni con la pagina vecchia non capirebbero quella nuova

export const dentroClaude = () => typeof window.claude?.use === 'function';

/**
 * id: chi sono, oppure null se per ora guardo e basta (chi arriva con il codice prima vede chi c'è, poi si siede con diventa()).
 * cb: stato(id, dati, dalVivo) · visto(id) · linea(collegati, totale) · doppio(dati): il mio posto pubblicato da un'altra pagina.
 */
export async function apriRete(codice, id, cb) {
  if (dentroClaude()) {
    const room = await window.claude.use('room').catch(() => null);
    if (!room) throw new Error('Questa pagina di Claude non può collegare due telefoni: apri il gioco dal suo indirizzo web.');
    return reteClaude(room, codice, id, cb);
  }
  return reteMqtt(codice, id, cb);
}

// ───────────────────────── MQTT ─────────────────────────

const enc = new TextEncoder(), dec = new TextDecoder();
const impronta = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const esa = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');

async function reteMqtt(codice, id, cb) {
  const radice = `${PREFISSO}/${esa((await impronta(`stanza/${codice}`)).slice(0, 12))}`;
  const chiave = await crypto.subtle.importKey('raw', await impronta(`chiave/${codice}`), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const cifra = async o => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave, enc.encode(JSON.stringify(o))));
    const out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return out;
  };
  const decifra = async u => {
    try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, chiave, u.slice(12)))); }
    catch { return null; } // messaggio di altri o rovinato: si ignora
  };

  let ultimo = null, chiusa = false;
  const viste = new Map(), note = new Map(), vivi = new Map(); // id → revisione più alta ricevuta, ultimo stato, ultima volta che si è fatto vivo
  const locale = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('server');
  const fili = (locale ? locale.split(',') : SERVER).map(url => new Filo(url, `${radice}/#`, {
    aperto: async f => { linea(); if (ultimo) { f.invia(`${radice}/s/${id}`, await cifra(ultimo), true); batti(); } else f.invia(`${radice}/h`, await cifra({ chiama: 1 }), false); },
    chiuso: () => linea(),
    arriva: async (tema, corpo, tenuto) => {
      if (chiusa || !corpo.length) return;
      const o = await decifra(corpo);
      if (!o || typeof o !== 'object') return;
      const [, , tipo, chi] = tema.split('/');
      if (tipo === 's') {
        if (o.p !== chi) return;
        if (chi === id) { if (o.d !== ultimo?.d) cb.doppio(o); return; }
        if (!tenuto && !o.u) { vivi.set(chi, Date.now()); cb.visto(chi); }
        if ((viste.get(chi) ?? -1) >= o.r) return; // stesso messaggio arrivato da un altro server
        viste.set(chi, o.r); note.set(chi, o);
        cb.stato(chi, o, !tenuto);
      } else if (tipo === 'h') {
        if (o.chiama) return batti(); // è arrivato qualcuno: ci si fa vivi subito
        if (o.chiedi) {
          if (o.chiedi === id && ultimo) return manda(`${radice}/s/${id}`, ultimo, true);
          const suo = note.get(o.chiedi); // il suo stato lo rimanda chi ce l'ha, se lui non c'è
          if (suo && Date.now() - (vivi.get(o.chiedi) || 0) > 5000) setTimeout(() => { if (!chiusa) manda(`${radice}/s/${o.chiedi}`, note.get(o.chiedi), true); }, Math.random() * 300);
          return;
        }
        if (!o.p || o.p === id) return;
        vivi.set(o.p, Date.now()); cb.visto(o.p);
        if (o.r > (viste.get(o.p) ?? -1)) manda(`${radice}/h`, { chiedi: o.p }, false); // mi manca qualcosa: richiedilo
      }
    },
  }));
  const linea = () => { if (!chiusa) cb.linea(fili.filter(f => f.pronto).length, fili.length); };
  const manda = async (tema, o, tieni) => { const c = o ? await cifra(o) : new Uint8Array(); fili.forEach(f => f.invia(tema, c, tieni)); };
  // con la pagina nascosta si tace: così chi riapre il gioco da un'altra parte trova libero il suo posto
  const batti = () => { if (ultimo && !chiusa && document.visibilityState !== 'hidden') manda(`${radice}/h`, { p: id, r: ultimo.r }, false); };
  const orologio = setInterval(batti, 4000);
  const sveglia = () => { if (document.visibilityState === 'visible') { fili.forEach(f => f.controlla()); batti(); } };
  document.addEventListener('visibilitychange', sveglia);
  addEventListener('online', sveglia);

  return {
    pubblica(s) { ultimo = s; return manda(`${radice}/s/${id}`, s, true); },
    diventa(p) { id = p; },
    chiedi(p) { manda(`${radice}/h`, { chiedi: p }, false); },
    /** pulisci: id di cui cancellare la copia rimasta sui server */
    async chiudi(pulisci = []) {
      if (chiusa) return;
      for (const p of pulisci) await manda(`${radice}/s/${p}`, null, true);
      chiusa = true;
      clearInterval(orologio);
      document.removeEventListener('visibilitychange', sveglia);
      removeEventListener('online', sveglia);
      setTimeout(() => fili.forEach(f => f.chiudi()), 400);
    },
  };
}

/** Client MQTT 3.1.1 ridotto all'osso: collegati, ascolta un tema, pubblica (QoS 0). */
export class Filo {
  constructor(url, tema, cb) { Object.assign(this, { url, tema, cb, pronto: false, attesa: 1000, finito: false }); this.apri(); }

  apri() {
    clearTimeout(this.riprova);
    let ws;
    try { ws = new WebSocket(this.url, ['mqtt']); } catch { return this.caduto(); }
    this.ws = ws; this.resto = new Uint8Array();
    ws.binaryType = 'arraybuffer';
    this.limite = setTimeout(() => ws.close(), 9000);
    ws.onopen = () => {
      const nome = 'bn' + esa(crypto.getRandomValues(new Uint8Array(9)));
      ws.send(pacchetto(0x10, [...testo('MQTT'), 4, 2, 0, 40, ...testo(nome)]));
    };
    ws.onmessage = e => { if (ws === this.ws) this.leggi(new Uint8Array(e.data)); };
    ws.onclose = () => { if (ws === this.ws) this.caduto(); };
    ws.onerror = () => {};
  }

  caduto() {
    clearTimeout(this.limite); clearInterval(this.ping); clearTimeout(this.silenzio);
    const era = this.pronto; this.pronto = false; this.ws = null;
    if (era) this.cb.chiuso();
    if (this.finito) return;
    this.riprova = setTimeout(() => this.apri(), this.attesa * (0.8 + Math.random() * 0.4));
    this.attesa = Math.min(this.attesa * 2, 12000);
  }

  leggi(u) {
    let b = this.resto.length ? unisci(this.resto, u) : u;
    for (;;) {
      if (b.length < 2) break;
      let n = 0, k = 0, i = 1, fine = false;
      while (i < b.length && i < 5) { const x = b[i++]; n += (x & 127) << (7 * k++); if (!(x & 128)) { fine = true; break; } }
      if (!fine || b.length < i + n) break;
      this.pacchetto(b[0], b.subarray(i, i + n));
      b = b.subarray(i + n);
    }
    this.resto = b.slice();
  }

  pacchetto(testa, p) {
    clearTimeout(this.silenzio);
    const tipo = testa >> 4;
    if (tipo === 2) {
      if (p[1] !== 0) return this.ws.close();
      this.ws.send(pacchetto(0x82, [0, 1, ...testo(this.tema), 0]));
    } else if (tipo === 9) {
      clearTimeout(this.limite);
      this.pronto = true; this.attesa = 1000;
      this.ping = setInterval(() => this.controlla(), 25000);
      this.cb.aperto(this);
    } else if (tipo === 3) {
      const n = p[0] << 8 | p[1], q = testa >> 1 & 3, i = 2 + n + (q ? 2 : 0);
      this.cb.arriva(dec.decode(p.subarray(2, 2 + n)), p.slice(i), !!(testa & 1));
    }
  }

  invia(tema, corpo, tieni) {
    if (!this.pronto || this.ws?.readyState !== 1) return;
    this.ws.send(unisci(pacchetto(0x30 | (tieni ? 1 : 0), testo(tema), corpo.length), corpo));
  }

  /** Il filo è vivo? Se non risponde in 5 secondi lo riapre (capita dopo il blocco schermo). */
  controlla() {
    if (this.finito) return;
    if (!this.ws) { this.attesa = 1000; return this.apri(); }
    if (!this.pronto || this.ws.readyState !== 1) return;
    this.ws.send(new Uint8Array([0xC0, 0]));
    clearTimeout(this.silenzio);
    this.silenzio = setTimeout(() => { const w = this.ws; this.attesa = 1000; this.caduto(); w?.close(); }, 5000);
  }

  chiudi() { this.finito = true; clearTimeout(this.riprova); const w = this.ws; this.caduto(); w?.close(); }
}

const testo = s => { const u = enc.encode(s); return [u.length >> 8, u.length & 255, ...u]; };
const unisci = (a, b) => { const o = new Uint8Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
function pacchetto(testa, corpo, extra = 0) {
  let n = corpo.length + extra; const l = [];
  do { let x = n % 128; n = n / 128 | 0; if (n) x |= 128; l.push(x); } while (n);
  return new Uint8Array([testa, ...l, ...corpo]);
}

// ───────────────────────── Claude ─────────────────────────

async function reteClaude(room, codice, id, cb) {
  const r = await room.join(`bn3-${codice.toLowerCase()}`);
  let presenti = [], mio = null, tenuti = '';
  const note = new Map(), va = s => s && typeof s === 'object' && typeof s.p === 'string';
  // qui lo stato di chi esce sparisce con lui: lo tengono gli altri, finché ci sta (4 KB per pagina)
  const assenti = () => [...note.values()].filter(s => !presenti.some(q => q.p === s.p)), firma = () => assenti().map(s => s.p + s.r).join();
  const annuncia = () => {
    if (!mio) return; const tengo = [];
    for (const s of assenti()) if (JSON.stringify([mio, ...tengo, s]).length < 3700) tengo.push(s);
    tenuti = firma(); return r.presence({ stato: mio, tengo }).catch(() => {});
  };
  const guarda = peers => {
    const tutti = peers.map(p => p.presence?.stato).filter(va), doppio = tutti.find(s => s.p === id && s.d !== mio?.d);
    presenti = tutti.filter(s => s.p !== id);
    for (const s of peers.flatMap(p => p.presence?.tengo || []).filter(va)) {
      if (presenti.some(q => q.p === s.p) || (note.get(s.p)?.r ?? -1) >= s.r) continue;
      if (s.p === id) { if (s.d !== mio?.d) cb.doppio(structuredClone(s)); continue; }
      note.set(s.p, structuredClone(s)); cb.stato(s.p, structuredClone(s), false);
    }
    presenti.forEach(s => { note.set(s.p, structuredClone(s)); if (!s.u) cb.visto(s.p); cb.stato(s.p, structuredClone(s), !s.u); });
    if (doppio) cb.doppio(structuredClone(doppio));
    if (mio && firma() !== tenuti) annuncia();
  };
  const via1 = r.onPeers(c => guarda(c.peers), () => cb.linea(0, 1));
  const via2 = r.onConnection(ok => cb.linea(ok ? 1 : 0, 1), () => cb.linea(0, 1));
  const orologio = setInterval(() => presenti.forEach(s => { if (!s.u) cb.visto(s.p); }), 4000);
  return {
    pubblica: s => { mio = s; return annuncia(); },
    diventa(p) { id = p; note.delete(p); },
    chiedi() {},
    async chiudi() { clearInterval(orologio); via1(); via2(); setTimeout(() => r.leave().catch(() => {}), 500); },
  };
}

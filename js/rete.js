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
const PREFISSO = 'battaglia-navale-v2'; // cambia quando i telefoni con la pagina vecchia non capirebbero quella nuova

export const dentroClaude = () => typeof window.claude?.use === 'function';

/** cb: stato(id, dati, dalVivo) · visto(id) · linea(collegati, totale) */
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
  const viste = new Map(); // id → revisione più alta ricevuta
  const locale = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('server');
  const fili = (locale ? locale.split(',') : SERVER).map(url => new Filo(url, `${radice}/#`, {
    aperto: async f => { linea(); if (ultimo) f.invia(`${radice}/s/${id}`, await cifra(ultimo), true); batti(); },
    chiuso: () => linea(),
    arriva: async (tema, corpo, tenuto) => {
      if (chiusa || !corpo.length) return;
      const o = await decifra(corpo);
      if (!o || typeof o !== 'object') return;
      const [, , tipo, chi] = tema.split('/');
      if (tipo === 's') {
        if (chi === id || o.p !== chi) return;
        if (!tenuto) cb.visto(chi);
        if ((viste.get(chi) ?? -1) >= o.r) return; // stesso messaggio arrivato da un altro server
        viste.set(chi, o.r);
        cb.stato(chi, o, !tenuto);
      } else if (tipo === 'h') {
        if (o.chiedi === id && ultimo) return manda(`${radice}/s/${id}`, ultimo, true);
        if (!o.p || o.p === id) return;
        cb.visto(o.p);
        if (o.r > (viste.get(o.p) ?? -1)) manda(`${radice}/h`, { chiedi: o.p }, false); // mi manca qualcosa: richiedilo
      }
    },
  }));
  const linea = () => { if (!chiusa) cb.linea(fili.filter(f => f.pronto).length, fili.length); };
  const manda = async (tema, o, tieni) => { const c = o ? await cifra(o) : new Uint8Array(); fili.forEach(f => f.invia(tema, c, tieni)); };
  const batti = () => { if (ultimo && !chiusa) manda(`${radice}/h`, { p: id, r: ultimo.r }, false); };
  const orologio = setInterval(batti, 4000);
  const sveglia = () => { if (document.visibilityState === 'visible') { fili.forEach(f => f.controlla()); batti(); } };
  document.addEventListener('visibilitychange', sveglia);
  addEventListener('online', sveglia);

  return {
    pubblica(s) { ultimo = s; return manda(`${radice}/s/${id}`, s, true); },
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
  const r = await room.join(`bn2-${codice.toLowerCase()}`);
  let presenti = [];
  const guarda = peers => {
    presenti = peers.map(p => p.presence?.stato).filter(s => s && typeof s === 'object' && typeof s.p === 'string' && s.p !== id);
    presenti.forEach(s => { cb.visto(s.p); cb.stato(s.p, structuredClone(s), true); });
  };
  const via1 = r.onPeers(c => guarda(c.peers), () => cb.linea(0, 1));
  const via2 = r.onConnection(ok => cb.linea(ok ? 1 : 0, 1), () => cb.linea(0, 1));
  const orologio = setInterval(() => presenti.forEach(s => cb.visto(s.p)), 4000);
  return {
    pubblica: s => r.presence({ stato: s }).catch(() => {}),
    async chiudi() { clearInterval(orologio); via1(); via2(); setTimeout(() => r.leave().catch(() => {}), 500); },
  };
}

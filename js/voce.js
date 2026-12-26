// Fa parlare la telecronaca: scarica una volta il pacchetto delle registrazioni e ne suona un pezzo alla volta.
import { contesto, abbassa, modo } from './suoni.js';

let indice = null, pacco = null, caricamento = null, attuale = null, coda = [];
const pronti = new Map();
export const dette = []; // ultime frasi dette, per le prove

export const prepara = () => caricamento ||= Promise.all([fetch('suoni/voci.json').then(r => r.ok ? r.json() : null), fetch('suoni/voci.mp3').then(r => r.ok ? r.arrayBuffer() : null)])
  .then(([i, p]) => { if (i && p) { indice = i; pacco = p; } else caricamento = null; }).catch(() => { caricamento = null; });

/** frasi: [{voce, peso}] da dire in fila. Se sta già parlando passano solo le cose importanti, e quelle vecchie si buttano. */
export function parla(frasi) {
  const { ac } = contesto(), l = frasi.filter(f => indice?.[f.voce]);
  if (!l.length || modo !== 'voce' || ac?.state !== 'running' || document.hidden) return;
  const t = performance.now(), nuove = l.map(f => ({ ...f, t }));
  if (!attuale) { coda = nuove; return avanti(); }
  const buone = nuove.filter(f => f.peso >= 3); if (!buone.length) return;
  coda = buone; if (attuale.peso < 2) attuale.sfuma();
}
export function taci() { coda = []; attuale?.sfuma(); }

async function avanti() {
  const f = coda.shift(); if (!f) { attuale = null; abbassa(false); return; }
  if (performance.now() - f.t > 4200) return avanti();
  const io = attuale = { peso: f.peso, sfuma: () => { io.muta = true; } }, { ac, voce } = contesto();
  try {
    if (!pronti.has(f.voce)) { const [da, n] = indice[f.voce]; pronti.set(f.voce, await ac.decodeAudioData(pacco.slice(da, da + n))); }
    if (io.muta) throw 0;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pronti.get(f.voce); s.connect(g).connect(voce);
    io.sfuma = () => { g.gain.setTargetAtTime(0, ac.currentTime, .05); s.stop(ac.currentTime + .2); };
    s.onended = () => { if (attuale === io) avanti(); }; abbassa(true); s.start(); dette.push(f.voce); if (dette.length > 60) dette.shift();
  } catch { if (attuale === io) avanti(); }
}

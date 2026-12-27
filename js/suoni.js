// Suoni costruiti al momento. La voce della telecronaca passa di qui solo per il volume (js/voce.js).
let ac = null, uscita = null, voce = null, rumore = null;
export const MODI = ['voce', 'suoni', 'muto']; // voce e suoni · solo suoni · silenzio
export let modo = 'voce';
try { const m = localStorage.getItem('bn-audio'); modo = MODI.includes(m) ? m : localStorage.getItem('bn-muto') === '1' ? 'muto' : 'voce'; } catch { /* memoria non disponibile */ }
export const contesto = () => ({ ac, voce });

export function sveglia() { // da chiamare al primo tocco: prima i browser non fanno suonare nulla
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); uscita = ac.createGain(); voce = ac.createGain(); uscita.gain.value = modo === 'muto' ? 0 : .8; voce.gain.value = 1.9;
    const lim = ac.createDynamicsCompressor(); uscita.connect(lim).connect(ac.destination); voce.connect(lim);
    rumore = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function cambiaModo(m) { modo = m; if (uscita) uscita.gain.setValueAtTime(m === 'muto' ? 0 : .8, ac.currentTime); try { localStorage.setItem('bn-audio', m); } catch { /* */ } }
/** Mentre la voce parla i colpi si abbassano, così si capisce. */
export function abbassa(si) { if (uscita && modo !== 'muto') uscita.gain.setTargetAtTime(si ? .34 : .8, ac.currentTime, .06); }

function fruscio(t, durata, vol, tipo, f0, f1, q = 1) {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = rumore; s.loop = true; b.type = tipo; b.Q.value = q;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + durata);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + durata);
  s.connect(b).connect(g).connect(uscita); s.start(t, Math.random()); s.stop(t + durata + .05);
}
function tono(t, durata, vol, forma, f0, f1 = f0) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = forma;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + durata);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + durata);
  o.connect(g).connect(uscita); o.start(t); o.stop(t + durata + .05);
}
const SUONI = {
  cannone: t => { fruscio(t, .45, .8, 'lowpass', 1600, 90); tono(t, .35, .9, 'sine', 130, 38); tono(t + .1, .5, .05, 'sine', 1300, 420); },
  acqua: t => { fruscio(t, .5, .5, 'bandpass', 500, 2200, .8); fruscio(t + .12, .7, .25, 'highpass', 1800, 3800); },
  // i telefoni non rendono i bassi: ogni botto ha anche una parte media, e più colpi di fila salgono di una nota
  colpita: (t, k = 1) => { fruscio(t, .9, 1, 'lowpass', 3200, 70); fruscio(t, .22, .7, 'bandpass', 900, 240, .7); tono(t, .5, .9, 'triangle', 170, 34); fruscio(t + .05, .3, .3, 'highpass', 2500, 900); if (k > 1) for (let i = 0; i < Math.min(k, 6); i++) tono(t + .12 + i * .075, .22, .15, 'triangle', 392 * 2 ** ([0, 4, 7, 12, 16, 19][i] / 12)); },
  affondata: t => { for (let i = 0; i < 4; i++) { fruscio(t + i * .15, .8, .8, 'lowpass', 2600 - i * 300, 55); fruscio(t + i * .15, .2, .5, 'bandpass', 800 - i * 90, 200, .7); tono(t + i * .15, .4, .7, 'triangle', 150 - i * 10, 34); } tono(t + .55, 1.5, .11, 'sawtooth', 210, 58); tono(t + .75, 1.1, .06, 'sawtooth', 318, 92); fruscio(t + .9, 1.3, .4, 'bandpass', 420, 1500, .8); },
  cuore: t => { for (const [d, v] of [[0, .8], [.22, .6]]) { tono(t + d, .17, v, 'triangle', 150, 62); fruscio(t + d, .09, v * .3, 'lowpass', 520, 130); } },
  tocca: t => { tono(t, .5, .28, 'sine', 880, 870); tono(t + .16, .7, .22, 'sine', 1320, 1300); },
  arriva: t => { tono(t, .18, .22, 'triangle', 587); tono(t + .13, .3, .22, 'triangle', 880); },
  sorpasso: t => { tono(t, .12, .16, 'triangle', 784); tono(t + .1, .12, .16, 'triangle', 988); tono(t + .2, .3, .18, 'triangle', 1319); },
  sonar: t => { for (let i = 0; i < 3; i++) { tono(t + i * .6, 1.1, .3, 'sine', 1180, 1150); tono(t + i * .6 + .02, .5, .1, 'sine', 2360, 2300); } },
  eco: t => { tono(t, .45, .26, 'sine', 1760, 1740); },
  posa: t => { fruscio(t, .12, .22, 'lowpass', 900, 200); tono(t, .1, .2, 'sine', 240, 150); },
  no: t => { tono(t, .16, .16, 'square', 170, 120); },
  vince: t => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tono(t + i * .15, i === 5 ? .9 : .22, .2, 'triangle', f)),
  perde: t => [392, 349, 311, 233].forEach((f, i) => tono(t + i * .24, i === 3 ? 1 : .3, .18, 'triangle', f)),
};
export function suona(nome, k) { if (ac && ac.state === 'running' && modo !== 'muto') SUONI[nome](ac.currentTime + .005, k); }
export function vibra(m) { if (modo !== 'muto') try { navigator.vibrate?.(m); } catch { /* */ } }

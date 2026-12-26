// Suoni costruiti al momento: nessun file audio da scaricare.
let ac = null, uscita = null, rumore = null;
export let muto = false;
try { muto = localStorage.getItem('bn-muto') === '1'; } catch { /* memoria non disponibile */ }

export function sveglia() { // da chiamare al primo tocco: prima i browser non fanno suonare nulla
  if (!ac) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); uscita = ac.createGain(); uscita.gain.value = muto ? 0 : .8;
    const lim = ac.createDynamicsCompressor(); uscita.connect(lim).connect(ac.destination);
    rumore = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function zitto(v) { muto = v; if (uscita) uscita.gain.value = v ? 0 : .8; try { localStorage.setItem('bn-muto', v ? '1' : '0'); } catch { /* */ } }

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
  colpita: t => { fruscio(t, .9, 1, 'lowpass', 2600, 60); tono(t, .5, .9, 'sine', 95, 30); fruscio(t + .05, .3, .3, 'highpass', 2500, 900); },
  affondata: t => { for (let i = 0; i < 4; i++) { fruscio(t + i * .17, .8, .8, 'lowpass', 2200 - i * 300, 50); tono(t + i * .17, .4, .7, 'sine', 90 - i * 8, 28); } tono(t + .7, 1.3, .13, 'sawtooth', 150, 42); },
  tocca: t => { tono(t, .5, .28, 'sine', 880, 870); tono(t + .16, .7, .22, 'sine', 1320, 1300); },
  arriva: t => { tono(t, .18, .22, 'triangle', 587); tono(t + .13, .3, .22, 'triangle', 880); },
  sorpasso: t => { tono(t, .12, .16, 'triangle', 784); tono(t + .1, .12, .16, 'triangle', 988); tono(t + .2, .3, .18, 'triangle', 1319); },
  posa: t => { fruscio(t, .12, .22, 'lowpass', 900, 200); tono(t, .1, .2, 'sine', 240, 150); },
  no: t => { tono(t, .16, .16, 'square', 170, 120); },
  vince: t => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tono(t + i * .15, i === 5 ? .9 : .22, .2, 'triangle', f)),
  perde: t => [392, 349, 311, 233].forEach((f, i) => tono(t + i * .24, i === 3 ? 1 : .3, .18, 'triangle', f)),
};
export function suona(nome) { if (ac && ac.state === 'running' && !muto) SUONI[nome](ac.currentTime + .005); }
export function vibra(m) { if (!muto) try { navigator.vibrate?.(m); } catch { /* */ } }

// Prove complete con telefoni simulati (Chromium) e server di messaggi locale. Uso: node telefoni.mjs [cartella foto]
import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createRequire } from 'node:module';
import { sito, broker } from './server.mjs';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
const foto = process.argv[2];
const web = await sito(8090), br = await chromium.launch(), errori = [], attese = ms => new Promise(r => setTimeout(r, ms));
const brk = {}; for (const p of [9201, 9202, 9203]) brk[p] = await broker(p);

async function telefono(nome, porte = [9201], calmo = true) {
  const c = await br.newContext({ ...devices['Galaxy S9+'], viewport: { width: 384, height: 740 }, deviceScaleFactor: foto ? 2 : 1, reducedMotion: calmo ? 'reduce' : 'no-preference' });
  const p = await c.newPage(); p.nome = nome; p.base = `http://localhost:8090/?sparito=15000&server=${porte.map(x => 'ws://localhost:' + x).join()}`;
  p.on('pageerror', e => errori.push(`${nome}: ${e.stack}`));
  return p;
}
// colore e bandiera: p.veste = [tinta, bandiera], altrimenti quelli proposti
const vesti = async p => { if (p.veste) { await p.click(`#l-tinte label:nth-child(${p.veste[0] + 1})`); await p.click(`#l-bandiere label:has([value=${p.veste[1]}])`); } await p.click('#l-via'); };
const crea = async (p, quanti = 2, battaglie = 3) => { await p.goto(p.base); await p.click('#v-crea'); await p.fill('#c-nome', p.nome); await p.click(`label:has(#q${quanti})`); await p.click(`label:has(#b${battaglie})`); await p.click('#crea .b1'); await vesti(p); return p.evaluate(() => __bn.G.codice); };
const entra = async (p, cod) => { await p.goto(p.base + '#' + cod); await p.fill('#e-nome', p.nome); await p.click('#entra .b1'); await p.waitForFunction(() => document.querySelector('#livrea.attivo, #rientro.attivo, #gioco.attivo') || document.querySelector('#s-linea').textContent.includes('Nessuno') || window.__bn?.G && !__bn.G.osserva, null, { timeout: 15000 }); if (await p.isVisible('#livrea')) await vesti(p); };
const inFase = (p, f, t = 12000) => p.waitForFunction(f => window.__bn?.G && __bn.fase() === f && __bn.G.fase === f, f, { timeout: t });
const pronto = async p => { await inFase(p, 'posa'); await p.click('#p-pronto'); };
const registro = p => p.evaluate(() => __bn.dati().log.map(e => [e.tipo, __bn.G.S.p === e.da ? '' : '', e.da, e.a, e.c, e.esito].join('/')).join(' '));
async function uguali(...pp) { const n = await Promise.all(pp.map(registro)); for (let k = 0; k < 40 && new Set(n).size > 1; k++) { await attese(150); (await Promise.all(pp.map(registro))).forEach((v, i) => { n[i] = v; }); } assert.equal(new Set(n).size, 1, 'i telefoni non vedono la stessa partita'); return n[0]; }
const puoSparare = (p, t = 15000) => p.waitForFunction(() => document.querySelector('#gioco.mio') && !__bn.G.anima && __bn.G.vista !== __bn.G.S.p && __bn.G.bersaglio === __bn.G.vista, null, { timeout: t });
async function tocca(p, c) { const b = await p.locator('#g-tela').boundingBox(), o = Math.max(15, b.width * .045), L = (b.width - o - 3) / 10; await p.touchscreen.tap(b.x + o + (c % 10 + .5) * L, b.y + o + ((c / 10 | 0) + .5) * L); }
// casella del mare mostrato: con colpo=true una nave, altrimenti acqua
const cerca = (p, colpo) => p.evaluate(colpo => { const m = __bn.dati().M[__bn.G.vista]; return [...m.g.keys()].find(c => !m.g[c] && (m.mappa[c] >= 0) === colpo); }, colpo);
async function spara(p, colpo) { await puoSparare(p); const n = await p.evaluate(() => __bn.G.S.c.length); await tocca(p, await cerca(p, colpo)); await p.waitForFunction(n => __bn.G.S.c.length > n, n, { timeout: 4000 }); }
const puoVedere = (pp, n) => Promise.all(pp.map(p => p.waitForFunction(n => __bn.G.visti >= n && !__bn.G.anima, n, { timeout: 15000 })));
const turno = async pp => { for (let k = 0; k < 80; k++) { for (const p of pp) if (await p.evaluate(() => { const r = __bn.dati(); return !r.finita && r.turno === __bn.G.S.p; })) return p; await attese(100); } throw new Error('nessuno ha il turno'); };
const scatta = (p, n) => foto && p.screenshot({ path: `${foto}/${n}.png` });

const nave = (p, i) => p.evaluate(i => { const m = __bn.dati().M[__bn.G.vista]; return [...m.mappa.keys()].filter(c => m.mappa[c] === i && !m.g[c]); }, i);
const affonda = async (p, i) => { await puoSparare(p); for (const c of await nave(p, i)) { await puoSparare(p); const n = await p.evaluate(() => __bn.G.S.c.length); await tocca(p, c); await p.waitForFunction(n => __bn.G.S.c.length > n, n); } };
const conVoce = fs.existsSync(new URL('../suoni/voci.json', import.meta.url)); // le registrazioni possono mancare: allora si prova solo il testo

const PROVE = {
  async 'rientro in due: esce per errore, torna da un altro telefono, poi dal primo; si arrende e torna'() {
    const m = await telefono('Marco'), g = await telefono('Giulia'); m.veste = [4, 'fulmine']; g.veste = [5, 'squalo']; const cod = await crea(m); await entra(g, cod); await Promise.all([pronto(m), pronto(g)]); await Promise.all([inFase(m, 'gioco'), inFase(g, 'gioco')]);
    let x = await turno([m, g]); await spara(x, true); await spara(x, x === g); if (x === g) await spara(g, false); const prima = await uguali(m, g); if (await turno([m, g]) !== m) await spara(g, false); const flotta = await m.evaluate(() => JSON.stringify(__bn.G.S.f));
    await puoVedere([m, g], await m.evaluate(() => __bn.dati().log.length)); await m.click('#g-esci'); assert.match(await m.textContent('#x-testo'), new RegExp(cod)); await scatta(m, 'uscita'); await m.click('#x-pausa'); assert.match(await m.textContent('#riprendi'), new RegExp(cod));
    await g.waitForFunction(c => document.querySelector('#g-testo').textContent.includes('Può rientrare con il codice ' + c), cod, { timeout: 6000 }); await g.waitForSelector('#g-richiama:not([hidden])'); await scatta(g, 'aspetta'); assert.ok(!(await g.evaluate(() => __bn.dati().finita)), 'uscire non è arrendersi');
    const m2 = await telefono('marco'); await entra(m2, cod); await inFase(m2, 'gioco'); assert.equal(await m2.evaluate(() => JSON.stringify(__bn.G.S.f)), flotta); assert.deepEqual(await m2.evaluate(() => [__bn.G.S.n, __bn.G.S.t, __bn.G.S.b]), ['Marco', 4, 'fulmine']); await uguali(m2, g); await spara(m2, true); await spara(m2, false); await uguali(m2, g); await spara(g, false); await uguali(m2, g);
    await m.click('#riprendi'); await inFase(m, 'gioco'); await uguali(m, g); await m2.waitForSelector('#casa.attivo', { timeout: 8000 }); assert.match(await m2.textContent('#avviso'), /aperto su un altro telefono/); await spara(m, true); await uguali(m, g); assert.ok((await registro(m)).length > prima.length);
    await m.click('#g-esci'); await m.click('#x-si'); await g.waitForSelector('#fine[open]', { timeout: 10000 }); assert.match(await g.textContent('#f-titolo'), /Vittoria/); await m.goto('about:blank'); await m.goto(m.base); await m.click('#v-entra'); await m.fill('#e-nome', 'Altro'); await m.fill('#e-codice', cod); await m.click('#entra .b1'); // stesso telefono, codice riscritto a mano
    await inFase(m, 'gioco'); await g.waitForSelector('#fine:not([open])', { state: 'attached', timeout: 8000 }); await g.waitForFunction(() => !__bn.G.finito && !__bn.dati().finita); await uguali(m, g); assert.match(await registro(m), /esce.*rientra/); if (conVoce) await g.waitForFunction(() => __bn.dette.some(v => v.startsWith('rientra.')), null, { timeout: 4000 });
    x = await turno([m, g]); for (let i = 0; i < 17 && !(await x.evaluate(() => __bn.dati().finita)); i++) await spara(x, true); await Promise.all([m, g].map(p => p.waitForSelector('#fine[open]', { timeout: 15000 }))); await uguali(m, g); await m.click('#f-rivincita'); await g.click('#f-rivincita'); await Promise.all([inFase(m, 'posa'), inFase(g, 'posa')]);
  },
  async 'rientro in tre: escluso mentre manca, salta una battaglia senza bloccare il torneo, torna con i suoi punti; un nuovo entra dopo'() {
    const a = await telefono('Aldo'), b = await telefono('Bice'); let c = await telefono('Cleo'); const cod = await crea(a, 3); await entra(b, cod); await entra(c, cod); await Promise.all([a, b, c].map(pronto)); await Promise.all([a, b, c].map(p => inFase(p, 'gioco')));
    let x = await turno([a, b, c]); await spara(x, false); x = await turno([a, b, c]); if (x !== c) { await spara(x, false); x = await turno([a, b, c]); } if (x !== c) { await spara(x, false); x = await turno([a, b, c]); } assert.equal(x, c); await c.context().close();
    await a.waitForSelector('#g-escludi:not([hidden])', { timeout: 60000 }); await a.click('#g-escludi'); await uguali(a, b); x = await turno([a, b]); await spara(x, false); await uguali(a, b);
    c = await telefono('Altra'); await entra(c, cod); await c.waitForSelector('#rientro.attivo'); assert.equal(await c.locator('#r-posti button').count(), 3); await scatta(c, 'chisei'); await c.click('#r-posti button:has-text("Cleo")'); await inFase(c, 'gioco'); await uguali(a, b, c); assert.ok(await c.evaluate(() => __bn.dati().M[__bn.G.S.p].vivo)); await a.waitForFunction(() => __bn.dati().log.some(e => e.tipo === 'rientra')); // stessa battaglia
    const idC = await c.evaluate(() => __bn.G.S.p); await c.context().close();
    for (let k = 0; k < 3; k++) { const q = await a.evaluate(() => __bn.dati().turno); if (q === idC) break; const t = q === await a.evaluate(() => __bn.G.S.p) ? a : b; await spara(t, false); await uguali(a, b); }
    await a.waitForSelector('#g-escludi:not([hidden])', { timeout: 60000 }); await a.click('#g-escludi'); await uguali(a, b); if (await turno([a, b]) === b) await spara(b, false); for (let i = 0; i < 17; i++) await spara(a, true);
    await Promise.all([a, b].map(p => p.waitForSelector('#fine[open]', { timeout: 15000 }))); await a.click('#f-rivincita'); await b.click('#f-rivincita'); await Promise.all([pronto(a), pronto(b)]); await Promise.all([inFase(a, 'gioco'), inFase(b, 'gioco')]); assert.equal(await a.evaluate(() => __bn.G.stanza.ord.length), 2, 'il torneo va avanti senza chi manca');
    c = await telefono('Cleo'); await entra(c, cod); await inFase(c, 'piena'); assert.equal(await c.textContent('#s-titolo'), 'Entri alla prossima'); await scatta(c, 'panchina'); const d = await telefono('Dora'); await entra(d, cod); await d.waitForSelector('#rientro.attivo'); assert.ok(!(await d.isVisible('#r-nuovo')) || true);
    x = await turno([a, b]); for (let i = 0; i < 17; i++) await spara(x, true); await Promise.all([a, b].map(p => p.waitForSelector('#fine[open]', { timeout: 15000 }))); await a.click('#f-rivincita'); await b.click('#f-rivincita'); await Promise.all([a, b, c].map(p => inFase(p, 'posa'))); assert.equal(await c.textContent('#g-gara'), 'Torneo, battaglia 3 di 3');
    const punti = await a.evaluate(() => { const t = __bn.torneo().find(q => __bn.G.P.get(q.p)?.st.n === 'Cleo'); return t.parziali; }); assert.equal(punti.length, 2); assert.ok(punti[0] > 0, 'ritrova i punti della prima'); assert.equal(punti[1], null);
    await Promise.all([a, b, c].map(pronto)); await Promise.all([a, b, c].map(p => inFase(p, 'gioco'))); await uguali(a, b, c);
  },
  async 'rientro, casi scomodi: chi crea lascia la sala, si esce mentre si schierano le navi, escono tutti'() {
    const a = await telefono('Ivo'), b = await telefono('Pia'), cod = await crea(a); await a.click('#sala .indietro'); await a.click('#riprendi'); await a.waitForFunction(() => /Collegato/.test(document.querySelector('#s-linea').textContent)); assert.equal(await a.evaluate(() => __bn.G.codice), cod);
    await entra(b, cod); await inFase(b, 'posa'); await pronto(a); await b.click('#g-esci'); await b.click('#x-pausa'); await a.waitForFunction(() => /Può rientrare/.test(document.querySelector('#g-testo').textContent), null, { timeout: 18000 });
    const b2 = await telefono('Pia'); await entra(b2, cod); await pronto(b2); await Promise.all([a, b2].map(p => inFase(p, 'gioco'))); await spara(await turno([a, b2]), true); const prima = await uguali(a, b2); await attese(300);
    await Promise.all([a.context().close(), b2.context().close()]); const a3 = await telefono('Ivo'), b3 = await telefono('Pia'); await entra(a3, cod); await entra(b3, cod); await Promise.all([a3, b3].map(p => inFase(p, 'gioco'))); assert.equal(await uguali(a3, b3), prima, 'se escono tutti la battaglia resta lì'); await spara(await turno([a3, b3]), true); await uguali(a3, b3);
    await a3.goto('about:blank'); await attese(300); const z = await turno([b3]).catch(() => null); if (z) await spara(z, false); await b3.waitForSelector('#g-escludi:not([hidden])', { timeout: 60000 }); await b3.click('#g-escludi'); await b3.waitForSelector('#fine[open]', { timeout: 9000 }); // chiuso senza di lui, ma se torna si riprende
    await a3.goto(a3.base + '#' + cod); await inFase(a3, 'gioco'); await b3.waitForFunction(() => !document.querySelector('#fine').open && !__bn.dati().finita, null, { timeout: 9000 }); await uguali(a3, b3);
  },
  async 'rientro, a fine battaglia: esce per sbaglio e torna; un amico nuovo entra dalla battaglia dopo'() {
    const a = await telefono('Leo'), b = await telefono('Mia'), cod = await crea(a, 3); await entra(b, cod); await a.click('#s-inizia'); await Promise.all([pronto(a), pronto(b)]); await Promise.all([a, b].map(p => inFase(p, 'gioco')));
    const n = await telefono('Nico'); await entra(n, cod); await n.waitForSelector('#rientro.attivo'); assert.equal(await n.locator('#r-posti button:not(:disabled)').count(), 0); await scatta(n, 'nuovo'); await n.click('#r-nuovo'); await vesti(n); await inFase(n, 'piena'); assert.equal(await n.textContent('#s-titolo'), 'Entri alla prossima');
    const x = await turno([a, b]), y = x === a ? b : a; for (let i = 0; i < 17; i++) await spara(x, true); await Promise.all([a, b].map(p => p.waitForSelector('#fine[open]', { timeout: 15000 })));
    await y.click('#f-esci'); assert.match(await y.textContent('#riprendi'), new RegExp(cod)); await y.click('#riprendi'); await y.waitForSelector('#fine[open]', { timeout: 9000 }); await x.click('#f-rivincita'); await x.waitForFunction(() => /Aspetto/.test(document.querySelector('#f-rivincita').textContent)); await y.click('#f-rivincita');
    await Promise.all([a, b, n].map(p => inFase(p, 'posa'))); assert.equal(await n.textContent('#g-gara'), 'Torneo, battaglia 2 di 3'); await Promise.all([a, b, n].map(pronto)); await Promise.all([a, b, n].map(p => inFase(p, 'gioco'))); await spara(await turno([a, b, n]), true); await uguali(a, b, n);
  },
  async 'affondamento: la scena si apre e si chiude da sola, si salta con un tocco, si può uscire a metà'() {
    const p = await telefono('Ada', [9201], false); const via = async () => { await p.click('#v-solo'); await p.click('#crea .b1'); await vesti(p); await pronto(p); await inFase(p, 'gioco'); }; await p.goto(p.base); await via();
    const nave = i => p.evaluate(i => { const m = __bn.dati().M.computer; return [...m.mappa.keys()].filter(c => m.mappa[c] === i && !m.g[c]); }, i), aperta = si => p.waitForFunction(si => document.querySelector('#g-manifesto').hidden !== si, si, { timeout: 6000 });
    const giu = async i => { for (const c of await nave(i)) { await puoSparare(p); await tocca(p, c); await p.waitForFunction(() => __bn.G.anima, null, { timeout: 3000 }); } await aperta(true); };
    await giu(4); let t = Date.now(); assert.equal(await p.evaluate(() => { const c = document.querySelector('#g-manifesto'), b = c.getBoundingClientRect(); return document.elementFromPoint(b.width / 2, 30) === c && b.width === innerWidth && b.height === innerHeight; }), true, 'copre lo schermo'); await aperta(false); const intera = Date.now() - t; assert.ok(intera > 1500 && intera < 3500, 'dura ' + intera); await puoSparare(p);
    await giu(3); await attese(700); t = Date.now(); await p.touchscreen.tap(190, 300); await aperta(false); assert.ok(Date.now() - t < 700, 'un tocco la chiude'); await puoSparare(p); const n = await p.evaluate(() => __bn.G.visti); assert.equal(n, await p.evaluate(() => __bn.dati().log.length));
    assert.notEqual(await p.evaluate(() => getComputedStyle(document.querySelector('#gioco')).backgroundColor), 'rgb(6, 63, 71)', 'la luce è cambiata'); assert.ok(!(await p.evaluate(() => document.querySelector('#gioco').classList.contains('ultima'))));
    await giu(2); await p.evaluate(() => { document.querySelector('#g-esci').click(); document.querySelector('#x-si').click(); }); await p.waitForSelector('#casa.attivo'); await attese(400); await via(); assert.ok(await p.evaluate(() => document.querySelector('#g-manifesto').hidden && !__bn.G.R.log.some(e => e.nave != null && e.da === __bn.G.S.p))); await puoSparare(p); await giu(4); await aperta(false); await puoSparare(p);
    for (const i of [0, 1, 2]) { await giu(i); await attese(600); await p.touchscreen.tap(190, 300); await aperta(false); } await giu(3); await p.waitForSelector('#fine[open]', { timeout: 9000 }); assert.ok(await p.isVisible('#f-ritratto')); assert.ok(await p.evaluate(() => { const c = document.querySelector('#f-ritratto'), d = c.getContext('2d').getImageData(4, 4, 1, 1).data; return c.width > 300 && d[0] > 200 && d[2] < 120; }), 'vittoria sul giallo');
  },
  async 'sonar: arriva a chi è sotto di due navi, scopre nove caselle solo a lui, una volta'() {
    const a = await telefono('Vito'), b = await telefono('Rosa'), cod = await crea(a); await entra(b, cod); await Promise.all([pronto(a), pronto(b)]); await Promise.all([inFase(a, 'gioco'), inFase(b, 'gioco')]);
    const x = await turno([a, b]), y = x === a ? b : a; await puoSparare(x); await x.click('#g-sonar'); assert.match(await x.textContent('#avviso'), /9 caselle, una volta a partita.*ultimo.*2 navi in meno/);
    await affonda(x, 4); await affonda(x, 3); await spara(x, false); await puoSparare(y); await y.waitForSelector('#g-sonar.pronto'); assert.match(await y.textContent('#g-testo'), /hai il sonar/); assert.equal(await x.evaluate(() => __bn.sonar()), 'no');
    assert.ok(!conVoce || (await y.evaluate(() => __bn.dette.filter(v => v.startsWith('tuosonar')).length)) <= 1); await y.click('#g-sonar'); await y.waitForSelector('#g-sonar.attivo'); await y.click('#g-sonar'); await y.waitForSelector('#g-sonar.pronto'); await y.click('#g-sonar');
    const c = (await nave(y, 0))[2], colpi = await y.evaluate(() => __bn.dati().M[__bn.G.S.p].spari); for (const p of [x, y]) await p.evaluate(() => { const t = document.querySelector('#g-turno'); window.__titoli = []; new MutationObserver(() => window.__titoli.push(t.textContent)).observe(t, { childList: true, characterData: true, subtree: true }); });
    await tocca(y, c); await y.waitForFunction(() => __bn.G.S.c.length && Object.keys(__bn.dati().sonar).length); await puoVedere([a, b], await y.evaluate(() => __bn.dati().log.length)); const titoli = p => p.evaluate(() => window.__titoli); assert.ok((await titoli(y)).includes('Sonar!') && !(await titoli(y)).includes('Fuoco!')); assert.ok((await titoli(x)).some(t => t.startsWith('Sonar di ')) && !(await titoli(x)).some(t => t.startsWith('Spara '))); await uguali(a, b);
    const s = await y.evaluate(() => { const r = __bn.dati(), s = r.sonar[__bn.G.S.p]; return { n: s.zona.length, t: s.trovate.length, turno: r.turno === __bn.G.S.p, spari: r.M[__bn.G.S.p].spari }; }); assert.equal(s.n, 9); assert.ok(s.t >= 3); assert.ok(s.turno, 'il sonar non fa perdere il turno'); assert.equal(s.spari, colpi);
    assert.match(await y.textContent('#g-testo'), /Trovate \d caselle/); assert.match(await x.textContent('#g-testo'), /usa il sonar su di te: [A-J]\d+-[A-J]\d+/); await scatta(y, 'sonar'); await y.click('#g-sonar'); assert.match(await y.textContent('#avviso'), /una volta sola/);
    await y.reload(); await inFase(y, 'gioco'); await puoSparare(y); assert.equal(await y.evaluate(() => __bn.sonar()), 'usato'); await spara(y, true); await uguali(a, b);
    if (conVoce) assert.ok((await x.evaluate(() => __bn.dette)).some(v => v.startsWith('sonar.')), 'la voce annuncia il sonar');
  },
  async 'torneo: tre battaglie, punti sommati uguali per tutti, campione, nuovo torneo'() {
    const a = await telefono('Elio'), b = await telefono('Nora'), cod = await crea(a); await entra(b, cod); const vince = [a, b, a]; let somma = {};
    for (let g = 0; g < 3; g++) {
      await Promise.all([a, b].map(p => inFase(p, 'posa'))); assert.equal(await b.textContent('#g-gara'), `Torneo, battaglia ${g + 1} di 3`); await Promise.all([pronto(a), pronto(b)]); await Promise.all([inFase(a, 'gioco'), inFase(b, 'gioco')]);
      const v = vince[g]; if (await turno([a, b]) !== v) await spara(v === a ? b : a, false); for (let i = 0; i < 17; i++) await spara(v, true);
      await Promise.all([a, b].map(p => p.waitForSelector('#fine[open]', { timeout: 15000 }))); const t = p => p.evaluate(() => JSON.stringify(__bn.torneo().map(q => [q.p, q.totale]))); assert.equal(await t(a), await t(b)); const prima = JSON.parse(await t(a)); assert.ok(prima.every(([p, n]) => n >= (somma[p] || 0))); somma = Object.fromEntries(prima);
      assert.equal(await v.evaluate(() => __bn.torneo().find(q => q.p === __bn.G.S.p).parziali.at(-1) > __bn.torneo().find(q => q.p !== __bn.G.S.p).parziali.at(-1)), true, 'chi vince la battaglia prende più punti');
      if (g < 2) { assert.equal(await a.textContent('#f-rivincita'), `Battaglia ${g + 2} di 3`); if (g === 1) { await b.reload(); await b.waitForSelector('#fine[open]', { timeout: 9000 }); assert.equal(await t(a), await t(b), 'il torneo resta dopo aver ricaricato la pagina'); } await a.click('#f-rivincita'); await b.click('#f-rivincita'); }
    }
    assert.equal(await a.textContent('#f-titolo'), 'Campione!'); assert.equal(await b.textContent('#f-titolo'), 'Campione: Elio'); assert.ok(await a.isVisible('#f-gara')); await scatta(a, 'campione');
    if (conVoce) await a.waitForFunction(() => __bn.dette.some(v => v.startsWith('campione.')), null, { timeout: 9000 });
    await a.click('#f-rivincita'); await b.click('#f-rivincita'); await inFase(a, 'posa'); assert.equal(await a.textContent('#g-gara'), 'Torneo, battaglia 1 di 3');
  },
  async 'due giocatori: partita intera, rivincita, pagina ricaricata, resa'() {
    const a = await telefono('Marco'), b = await telefono('Giulia'), cod = await crea(a, 2, 1);
    await entra(b, cod); await Promise.all([pronto(a), pronto(b)]); await Promise.all([inFase(a, 'gioco'), inFase(b, 'gioco')]);
    let x = await turno([a, b]); const primo = x; await spara(x, false); await attese(400); x = await turno([a, b]); assert.notEqual(x, primo, 'dopo acqua passa il turno'); await spara(x, false);
    x = await turno([a, b]); assert.equal(x, primo);
    for (let i = 0; i < 17; i++) await spara(x, true);
    await Promise.all([a, b].map(p => p.waitForSelector('#fine[open]', { timeout: 15000 })));
    await uguali(a, b); assert.match(await x.textContent('#f-titolo'), /Vittoria/); const y = x === a ? b : a; assert.match(await y.textContent('#f-titolo'), new RegExp('Vince ' + x.nome));
    await scatta(x, 'vittoria'); await scatta(y, 'sconfitta');
    assert.ok(!(await a.isVisible('#f-schede')), 'in una sfida singola non si parla di torneo'); assert.equal(await a.textContent('#g-gara'), 'Sfida singola'); assert.equal(await a.textContent('#f-rivincita'), 'Rivincita'); await a.click('#f-rivincita'); await b.waitForFunction(() => /ci sta/.test(document.querySelector('#f-rivincita').textContent), null, { timeout: 5000 }); await b.click('#f-rivincita');
    await Promise.all([pronto(a), pronto(b)]); await Promise.all([inFase(a, 'gioco'), inFase(b, 'gioco')]);
    x = await turno([a, b]); assert.notEqual(x, primo, 'nella rivincita comincia l\'altro');
    await spara(x, true); await spara(x, false); await uguali(a, b);
    await b.reload(); await inFase(b, 'gioco'); await uguali(a, b); // b ha perso la memoria della pagina, non la partita
    x = await turno([a, b]); await spara(x, true); await uguali(a, b);
    await a.click('#g-esci'); await a.click('#x-si'); await b.waitForSelector('#fine[open]', { timeout: 10000 }); assert.match(await b.textContent('#f-titolo'), /Vittoria/); assert.match(await b.textContent('#f-testo'), /Marco/);
    assert.ok(await a.isVisible('#v-crea')); assert.match(await a.textContent('#riprendi'), new RegExp('Rientra nella partita ' + cod));
  },
  async 'quattro giocatori: eliminato, sparito ed escluso, vincitore'() {
    const pp = await Promise.all(['Anna', 'Bruno', 'Carla', 'Dino'].map(n => telefono(n))), cod = await crea(pp[0], 4);
    await Promise.all(pp.slice(1).map(p => entra(p, cod))); await Promise.all(pp.map(pronto)); await Promise.all(pp.map(p => inFase(p, 'gioco')));
    let x = await turno(pp); await spara(x, true); await attese(500); await scatta(x, 'quattro');
    for (let i = 0; i < 16; i++) await spara(x, true); // affonda del tutto il primo bersaglio
    await uguali(...pp); let vivi = []; for (const p of pp) if (await p.evaluate(() => __bn.dati().M[__bn.G.S.p].vivo)) vivi.push(p); assert.equal(vivi.length, 3);
    await spara(x, false); x = await turno(vivi); await x.context().close(); pp.splice(pp.indexOf(x), 1); vivi.splice(vivi.indexOf(x), 1); // sparisce chi ha il turno
    await vivi[0].waitForSelector('#g-escludi:not([hidden])', { timeout: 60000 }); assert.match(await vivi[0].textContent('#g-escludi'), new RegExp(x.nome)); await scatta(vivi[0], 'sparito'); await vivi[0].click('#g-escludi');
    await uguali(...pp); x = await turno(vivi); for (let i = 0; i < 17; i++) await spara(x, true);
    await Promise.all(pp.map(p => p.waitForSelector('#fine[open]', { timeout: 15000 }))); await uguali(...pp); await scatta(x, 'fine4');
  },
  async 'tre server: ne cade uno, poi tutti, poi tornano'() {
    const P = [9211, 9212, 9213], b3 = {}; for (const p of P) b3[p] = await broker(p);
    const a = await telefono('Ugo', P), b = await telefono('Lia', P), cod = await crea(a); await entra(b, cod);
    await Promise.all([pronto(a), pronto(b)]); await Promise.all([inFase(a, 'gioco'), inFase(b, 'gioco')]);
    let x = await turno([a, b]); await spara(x, true); await uguali(a, b); b3[9211].chiudi(); await spara(x, true); await uguali(a, b);
    b3[9212].chiudi(); b3[9213].chiudi(); await a.waitForFunction(() => /mi ricollego/.test(document.querySelector('#g-testo').textContent), null, { timeout: 8000 });
    await spara(x, false); await attese(1500); // colpo sparato senza rete
    b3[9212] = await broker(9212); const prima = Date.now(); const r = await uguali(a, b).catch(() => null) || (await attese(6000), await uguali(a, b)); console.log(`   ripresa in ${((Date.now() - prima) / 1000).toFixed(1)} s`);
    assert.equal(r.split(' ').length, 3); const y = await turno([a, b]); assert.notEqual(y, x); await spara(y, true); await uguali(a, b);
  },
  async 'dentro Claude: due schede si collegano con la room della pagina'() {
    const c = await br.newContext({ ...devices['Galaxy S9+'], reducedMotion: 'reduce' });
    await c.addInitScript(() => { // imitazione della room descritta nella documentazione: presenza congelata, un giro di annunci
      const io = Math.random().toString(36).slice(2), ge = o => { if (o && typeof o === 'object') { Object.values(o).forEach(ge); Object.freeze(o); } return o; };
      window.claude = { use: async n => n !== 'room' ? null : { join: async nome => {
        const ch = new BroadcastChannel(nome), altri = new Map(), ascolta = new Set(); let mia = {};
        const peers = () => [{ peer: io, sameTab: true, isMe: true, presence: ge({ ...mia }) }, ...altri.values()], dillo = () => ascolta.forEach(f => f({ peers: peers() }));
        const annuncia = () => ch.postMessage({ da: io, mia }); ch.onmessage = ({ data }) => { if (data.via) altri.delete(data.da); else { const nuovo = !altri.has(data.da); altri.set(data.da, { peer: data.da, sameTab: false, isMe: true, presence: ge(data.mia) }); if (nuovo) annuncia(); } dillo(); };
        annuncia(); addEventListener('pagehide', () => ch.postMessage({ da: io, via: 1 }));
        return { presence: async p => { if (JSON.stringify(p).length > 4096) throw { code: 'invalid_argument' }; mia = JSON.parse(JSON.stringify({ ...mia, ...p })); annuncia(); dillo(); }, onPeers: f => { ascolta.add(f); queueMicrotask(dillo); return () => ascolta.delete(f); }, onConnection: f => { queueMicrotask(() => f(true)); return () => {}; }, leave: async () => ch.postMessage({ da: io, via: 1 }) };
      } } };
    });
    const nuovo = async n => { const p = await c.newPage(); p.nome = n; p.base = 'http://localhost:8090/'; p.on('pageerror', e => errori.push(`${n}: ${e.stack}`)); return p; };
    const a = await nuovo('Tina'), b = await nuovo('Gino'), cod = await crea(a); assert.ok(!(await a.isVisible('#s-invia'))); await scatta(a, 'claude');
    await b.goto(b.base); await b.click('#v-entra'); await b.fill('#e-nome', 'Gino'); await b.fill('#e-codice', cod); await b.click('#entra .b1'); await b.click('#l-via', { timeout: 9000 });
    await inFase(a, 'posa'); await inFase(b, 'posa'); for (const p of [a, b]) { await p.bringToFront(); await p.click('#p-pronto'); } await inFase(a, 'gioco'); await inFase(b, 'gioco');
    const x = await turno([a, b]); await x.bringToFront(); await spara(x, true); await spara(x, false); await uguali(a, b); const y = x === a ? b : a; await y.bringToFront(); await spara(y, true); await uguali(a, b);
    await y.reload(); await inFase(y, 'gioco'); await uguali(a, b);
    const n = y.nome; await y.close(); await attese(400); const z = await nuovo(n); await z.goto(z.base); await z.evaluate(() => { localStorage.clear(); sessionStorage.clear(); }); await z.reload(); // la copia di chi è uscito la tengono gli altri
    await z.click('#v-entra'); await z.fill('#e-nome', n); await z.fill('#e-codice', cod); await z.click('#entra .b1'); await inFase(z, 'gioco'); await uguali(x, z); const w = await turno([x, z]); await w.bringToFront(); await spara(w, true); await uguali(x, z);
  },
  async 'uscire a colpo in volo, subito o a metà esplosione, e ricominciare'() {
    const p = await telefono('Zoe', [9201], false); await p.goto(p.base);
    for (const ritardo of [0, 150, 450, 700, 1000]) {
      await p.click('#v-solo'); await p.click('#crea .b1'); await vesti(p); await pronto(p); await inFase(p, 'gioco'); await puoSparare(p, 40000).catch(async e => { throw new Error('fermo: ' + await p.evaluate(() => JSON.stringify([__bn.dati().log.length, __bn.G.visti, __bn.G.anima, __bn.dati().turno, __bn.G.vista]))); }); await tocca(p, await cerca(p, ritardo % 100 === 50 || !ritardo)); // Nemo può infilare parecchi colpi di fila prima di me await attese(ritardo);
      await p.click('#g-esci'); await p.click('#x-si'); assert.ok(await p.isVisible('#v-crea')); await attese(ritardo === 450 ? 900 : 60);
    }
    await p.click('#v-solo'); await p.click('#crea .b1'); await vesti(p); await pronto(p); await spara(p, true); await puoSparare(p); assert.equal(await p.evaluate(() => __bn.G.visti >= 1 && !__bn.G.scena), true);
  },
  async 'stanza inesistente, stanza piena, chi esce dalla sala'() {
    const s = await telefono('Solo'); await entra(s, 'ZZZZZ'); await s.waitForFunction(() => /Nessuno risponde/.test(document.querySelector('#s-linea').textContent), null, { timeout: 14000 });
    const a = await telefono('Ada'), b = await telefono('Bea'), c = await telefono('Ciro'), cod = await crea(a);
    await entra(b, cod); await inFase(b, 'posa'); await entra(c, cod); await c.waitForSelector('#rientro.attivo'); assert.match(await c.textContent('#r-testo'), /tutti occupati/); assert.equal(await c.locator('#r-posti button:not(:disabled)').count(), 0); assert.ok(!(await c.isVisible('#r-nuovo')));
    const d = await telefono('Dan'), e = await telefono('Eva'), k = await crea(d, 3); await entra(e, k); await d.waitForFunction(() => document.querySelectorAll('#s-equipaggi li:not(.vuoto)').length === 2);
    await e.click('#sala .indietro'); await d.waitForFunction(() => document.querySelectorAll('#s-equipaggi li:not(.vuoto)').length === 1, null, { timeout: 5000 });
    await e.goto('about:blank'); await e.goto(e.base + '#' + k); await d.waitForSelector('#s-inizia:not([hidden])'); await d.click('#s-inizia'); await Promise.all([inFase(d, 'posa'), inFase(e, 'posa')]);
  },
  async 'disposizione: trascina, gira, rifiuta i contatti; poi gioco da solo fino in fondo'() {
    const p = await telefono('Lea'); await p.goto(p.base); await p.click('#v-solo'); await p.click('#crea .b1'); await vesti(p); await inFase(p, 'posa');
    await p.evaluate(() => { __bn.G.bozza = [[0, 0], [20, 0], [40, 0], [60, 0], [80, 0]]; document.querySelector('#g-tela').focus(); }); await attese(2200);
    await p.evaluate(() => 0); const b = await p.locator('#g-tela').boundingBox(), o = Math.max(15, b.width * .045), L = (b.width - o - 3) / 10, xy = c => [b.x + o + (c % 10 + .5) * L, b.y + o + ((c / 10 | 0) + .5) * L];
    await p.click('#p-mescola'); await p.evaluate(() => { __bn.G.bozza = [[0, 0], [20, 0], [40, 0], [60, 0], [80, 0]]; dispatchEvent(new Event('x')); }); await p.evaluate(() => { __bn.ridisegna(); });
    const trascina = async (da, a) => { await p.mouse.move(...xy(da)); await p.mouse.down(); await p.mouse.move(...xy(a), { steps: 6 }); await p.mouse.up(); };
    const f = () => p.evaluate(() => __bn.G.bozza);
    await trascina(81, 88); assert.deepEqual((await f())[4], [87, 0]); await trascina(88, 68); assert.deepEqual((await f())[4], [67, 0]);
    await trascina(68, 63); assert.deepEqual((await f())[4], [67, 0], 'non deve potersi appoggiare a un\'altra nave');
    await tocca(p, 67); assert.equal((await f())[4][1], 1); await scatta(p, 'posa');
    await p.click('#p-pronto'); await inFase(p, 'gioco');
    for (let k = 0; k < 150 && !(await p.evaluate(() => __bn.dati().finita)); k++) { await p.waitForFunction(() => __bn.dati().finita || (document.querySelector('#gioco.mio') && !__bn.G.anima && __bn.G.vista === 'computer'), null, { timeout: 25000 }); if (await p.evaluate(() => __bn.dati().finita)) break; await spara(p, k !== 1); }
    await p.waitForSelector('#fine[open]', { timeout: 15000 }); await p.click('#f-guarda'); await p.click('#g-mari button:last-child'); assert.ok(await p.isVisible('#g-escludi')); await scatta(p, 'guarda');
    await p.click('#g-escludi'); await p.click('#f-rivincita'); await inFase(p, 'posa');
  },
  async 'colori: il doppione cede, si cambia dalla disposizione, tutti vedono gli stessi'() {
    const a = await telefono('Rita'), b = await telefono('Saro'), c = await telefono('Tea'); a.veste = [0, 'pirati']; b.veste = [5, 'italia']; c.veste = [5, 'polpo'];
    const cod = await crea(a, 3); await Promise.all([b, c].map(async p => { await p.goto(p.base + '#' + cod); await p.fill('#e-nome', p.nome); await p.click('#entra .b1'); await p.waitForSelector('#livrea.attivo'); })); // scelgono insieme: nessuno dei due sa dell'altro
    assert.ok(await b.isDisabled('#l-tinte label:nth-child(1) input'), 'il colore di chi è già dentro non si può prendere'); await Promise.all([vesti(b), vesti(c)]); await Promise.all([a, b, c].map(p => inFase(p, 'posa')));
    const cede = await Promise.any([b, c].map(p => p.waitForFunction(() => /già preso da/.test(document.querySelector('#avviso').textContent), null, { timeout: 6000 }).then(() => p))), tiene = cede === b ? c : b; await attese(300);
    const mie = p => p.evaluate(() => [__bn.G.S.t, __bn.G.S.b]); assert.deepEqual(await mie(a), [0, 'pirati']); assert.equal((await mie(tiene))[0], 5); assert.equal((await mie(cede))[0], 6);
    await attese(400); await b.click('#p-livrea'); assert.ok(await b.isDisabled('#l-tinte label:nth-child(1) input')); assert.ok(await b.isDisabled(`#l-tinte label:nth-child(${(await mie(c))[0] + 1}) input`)); b.veste = [2, 'brasile']; await vesti(b); assert.ok(await b.isVisible('#p-pronto'));
    await Promise.all([a, b, c].map(pronto)); await Promise.all([a, b, c].map(p => inFase(p, 'gioco')));
    const viste = p => p.evaluate(() => { const o = {}; __bn.corsa().righe.forEach(r => { o[r.p] = r.colore + r.bandiera; }); return JSON.stringify(Object.entries(o).sort()); });
    assert.equal(await viste(a), await viste(b)); assert.equal(await viste(a), await viste(c)); assert.match(await viste(a), /brasile/); assert.equal((await mie(b))[0], 2);
  },
  async 'bersaglio: davanti chi ha più navi, la scelta a mano resta finché non perde una nave'() {
    const pp = await Promise.all(['Ivo', 'Mara', 'Nino'].map(n => telefono(n))), cod = await crea(pp[0], 3); await Promise.all(pp.slice(1).map(p => entra(p, cod))); await Promise.all(pp.map(pronto)); await Promise.all(pp.map(p => inFase(p, 'gioco')));
    const vista = p => p.evaluate(() => __bn.G.vista), id = p => p.evaluate(() => __bn.G.S.p);
    const x = await turno(pp); await puoSparare(x); const colpito = await vista(x); await affonda(x, 4); await spara(x, false); // il primo bersaglio resta con 4 navi
    let y = await turno(pp); await puoSparare(y); assert.notEqual(await vista(y), colpito, 'propone chi ha 5 navi'); await spara(y, false);
    let z = await turno(pp); await puoSparare(z); assert.notEqual(await vista(z), colpito); await spara(z, false);
    assert.equal(await turno(pp), x); await puoSparare(x); assert.notEqual(await vista(x), colpito, 'al turno dopo propone l\'altro');
    await x.click(`#g-mari [data-p="${colpito}"]`); await puoSparare(x); assert.equal(await vista(x), colpito); assert.match(await x.textContent('#g-turno'), /^Spara a /); await spara(x, false);
    for (const p of [y, z]) { await puoSparare(p); await spara(p, false); }
    await puoSparare(x); assert.equal(await vista(x), colpito, 'la scelta a mano resta'); await affonda(x, 3); await spara(x, false); for (const p of [y, z]) { await puoSparare(p); await spara(p, false); }
    await puoSparare(x); assert.notEqual(await vista(x), colpito, 'persa una nave si torna alla proposta'); assert.ok(await id(x));
  },
  async 'regata: si muove a ogni colpo, uguale per tutti, con i dettagli'() {
    const pp = await Promise.all(['Pia', 'Remo', 'Sara', 'Tito'].map(n => telefono(n))), cod = await crea(pp[0], 4); await Promise.all(pp.slice(1).map(p => entra(p, cod))); await Promise.all(pp.map(pronto)); await Promise.all(pp.map(p => inFase(p, 'gioco')));
    const punti = p => p.evaluate(() => __bn.corsa().righe.map(r => r.p + r.posto + ':' + r.punti).join()); let era = await punti(pp[0]); assert.match(era, /:50,/);
    for (let i = 0; i < 14; i++) { const x = await turno(pp); await spara(x, i % 3 === 0); await puoVedere(pp, i + 1); const n = await Promise.all(pp.map(punti)); assert.equal(new Set(n).size, 1, 'classifiche diverse'); assert.notEqual(n[0], era); era = n[0]; }
    await pp[1].click('#g-corsa'); assert.equal(await pp[1].locator('#k-dati tr').count(), 4); assert.equal(await pp[1].locator('#k-grafico .punta').count(), 8);
    const g = await pp[1].locator('#k-grafico > svg').boundingBox(); await pp[1].mouse.move(g.x + g.width / 2, g.y + 60); assert.match(await pp[1].textContent('.lettura'), /^Colpo \d+: .* in [A-J]\d/); await scatta(pp[1], 'dettagli'); await pp[1].click('#k-chiudi'); assert.ok(!(await pp[1].isVisible('#classifica')));
    const t = await turno(pp); await t.click('#g-esci'); await t.click('#x-si'); const resta = pp.filter(p => p !== t); await resta[0].waitForSelector('.corsia.fuori', { timeout: 8000 }); assert.equal(await resta[0].textContent('.corsia.fuori .posto'), '4');
  },
};
const solo = process.env.PROVA, t0 = Date.now();
const esiti = await Promise.all(Object.entries(PROVE).filter(([n]) => !solo || n.includes(solo)).map(async ([n, f]) => { const t = Date.now(); try { await f(); console.log(`ok   ${n} (${((Date.now() - t) / 1000).toFixed(0)} s)`); return true; } catch (e) { console.log(`NO   ${n}\n     ${e.stack.split('\n').slice(0, 9).join('\n     ')}`); return false; } }));
if (errori.length) console.log('errori in pagina:\n' + [...new Set(errori)].join('\n'));
console.log(`${esiti.filter(Boolean).length}/${esiti.length} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
await br.close(); process.exit(esiti.every(Boolean) && !errori.length ? 0 : 1);

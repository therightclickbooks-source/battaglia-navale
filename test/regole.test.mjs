import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/regole.js';

const A = [[0, 0], [20, 0], [40, 0], [60, 0], [80, 0]]; // cinque navi in riga, una riga d'acqua tra l'una e l'altra
const colpi = (...l) => l.map(([b, c]) => R.scriviColpo(b, c)).join('');
const base = { ordine: ['a', 'b'], flotte: { a: A, b: A }, colpi: { a: '', b: '' } };

test('flotte casuali sempre valide, senza navi che si toccano', () => {
  for (let i = 0; i < 2000; i++) assert.ok(R.valida(R.flottaCasuale()));
  assert.ok(!R.valida([[0, 0], [10, 0], [40, 0], [60, 0], [80, 0]]));
  assert.ok(!R.valida([[6, 0], [20, 0], [40, 0], [60, 0], [80, 0]]));
  assert.ok(!R.valida(null)); assert.ok(!R.valida([1, 2, 3, 4, 5])); assert.ok(!R.valida([[0, 2], [20, 0], [40, 0], [60, 0], [80, 0]]));
});
test('acqua passa il turno, colpita lo mantiene; con la regola classica passa sempre', () => {
  let r = R.svolgi({ ...base, colpi: { a: colpi([1, 99]), b: '' } }); assert.equal(r.turno, 'b'); assert.equal(r.log[0].esito, 'acqua');
  r = R.svolgi({ ...base, colpi: { a: colpi([1, 0]), b: '' } }); assert.equal(r.turno, 'a'); assert.equal(r.log[0].esito, 'colpita');
  r = R.svolgi({ ...base, ancora: false, colpi: { a: colpi([1, 0]), b: '' } }); assert.equal(r.turno, 'b');
});
test('affondamento segna la nave e l\'acqua attorno', () => {
  const r = R.svolgi({ ...base, colpi: { a: colpi([1, 80], [1, 81]), b: '' } });
  assert.equal(r.log[1].esito, 'affondata'); assert.equal(r.log[1].nave, 4);
  assert.equal(r.M.b.g[80], 3); assert.equal(r.M.b.g[82], 4); assert.equal(r.M.b.g[90], 4); assert.equal(r.M.b.g[70], 4);
});
test('un colpo doppio, su se stessi o fuori turno non fa danni', () => {
  let r = R.svolgi({ ...base, colpi: { a: colpi([1, 0], [1, 0], [0, 5], [7, 5]), b: '' } }); assert.equal(r.log.length, 1); assert.equal(r.turno, 'a');
  r = R.svolgi({ ...base, colpi: { a: '', b: colpi([0, 0]) } }); assert.equal(r.log.length, 0); assert.equal(r.turno, 'a');
});
test('vittoria quando affondano tutte', () => {
  const tutte = A.flatMap((n, i) => R.celle(i, ...n)).map(c => [1, c]);
  const r = R.svolgi({ ...base, colpi: { a: colpi(...tutte), b: '' } });
  assert.equal(r.vince, 'a'); assert.ok(r.finita); assert.equal(r.M.a.affondate, 5); assert.ok(r.log.at(-1).elimina);
});
test('in tre: eliminato salta il turno, chi esce viene saltato, colpo su chi è uscito non pesa', () => {
  const q = { ordine: ['a', 'b', 'c'], flotte: { a: A, b: A, c: A }, colpi: { a: colpi([1, 99]), b: '', c: '' } };
  let r = R.svolgi({ ...q, fuori: [['b', 1]] }); assert.equal(r.turno, 'c'); assert.ok(r.M.b.ritirato);
  r = R.svolgi({ ...q, fuori: [['b', 0]] }); assert.equal(r.turno, 'a'); assert.equal(r.log.filter(e => e.tipo === 'spara').length, 0);
  r = R.svolgi({ ...q, fuori: [['b', 1], ['c', 1]] }); assert.equal(r.vince, 'a');
});
test('fermarsi a metà dà lo stesso inizio della partita intera', () => {
  for (let k = 0; k < 40; k++) {
    const ids = ['a', 'b', 'c', 'd'].slice(0, 2 + k % 3), S = { ordine: ids, flotte: {}, colpi: {} };
    ids.forEach(p => { S.flotte[p] = R.flottaCasuale(); S.colpi[p] = ''; });
    let r = R.svolgi(S), giri = 0;
    while (!r.finita && giri++ < 500) {
      const bers = ids.filter(p => p !== r.turno && r.M[p].vivo)[0];
      S.colpi[r.turno] += R.scriviColpo(ids.indexOf(bers), R.mossaComputer(r.M[bers])); r = R.svolgi(S);
    }
    assert.ok(r.finita && r.vince, 'la partita deve finire');
    const m = r.log.length >> 1, h = R.svolgi({ ...S, fino: m });
    assert.deepEqual(h.log, r.log.slice(0, m)); assert.equal(h.finita, false);
  }
});
test('forza del computer: né ridicolo né imbattibile', () => {
  let tot = 0; const N = 150;
  for (let k = 0; k < N; k++) {
    const S = { ordine: ['a', 'b'], flotte: { a: A, b: R.flottaCasuale() }, colpi: { a: '', b: '' }, ancora: true };
    let r = R.svolgi(S), n = 0;
    while (!r.finita) { if (r.turno === 'a') { S.colpi.a += R.scriviColpo(1, R.mossaComputer(r.M.b)); n++; } else S.colpi.b += R.scriviColpo(0, [...r.M.a.g.keys()].find(c => r.M.a.g[c] === 0 && r.M.a.mappa[c] < 0)); r = R.svolgi(S); }
    tot += n;
  }
  const media = tot / N; console.log('colpi medi del computer per vincere:', media.toFixed(1)); assert.ok(media > 34 && media < 60);
});

test('corsa: pesi a 100, partenza in parità, a ogni colpo si muove chi spara e il gruppo resta attorno a 50', () => {
  assert.equal(Object.values(R.PESI).reduce((a, b) => a + b), 100);
  let r = R.corsa(['a', 'b', 'c'], []); assert.deepEqual(Object.values(r.serie), [[50], [50], [50]]);
  const e = (da, a, esito, x = {}) => ({ tipo: 'spara', da, a, c: 0, esito, ...x });
  r = R.corsa(['a', 'b', 'c'], [e('a', 'b', 'colpita')]); assert.ok(r.serie.a[1] > 50 && r.serie.c[1] < 50 && r.serie.b[1] < r.serie.c[1]); assert.deepEqual(r.ordini[1], ['a', 'c', 'b']);
  r = R.corsa(['a', 'b'], [e('a', 'b', 'acqua')]); assert.ok(r.serie.a[1] < 50 && r.serie.b[1] > 50); assert.equal(r.ordini[1][0], 'b');
});
test('corsa: a parità di bersagli presi sta davanti chi ha sparato meno', () => {
  const l = []; const e = (da, esito) => ({ tipo: 'spara', da, a: da === 'a' ? 'b' : 'a', c: 0, esito });
  for (let i = 0; i < 12; i++) l.push(e('b', 'acqua')); for (let i = 0; i < 6; i++) l.push(e('a', 'colpita'), e('b', 'colpita'));
  const r = R.corsa(['a', 'b'], l); assert.ok(r.serie.a.at(-1) > r.serie.b.at(-1));
});
test('corsa: chi affonda va in coda, chi vince è sempre primo, i sorpassi sono frequenti', () => {
  let sorpassi = 0, colpi = 0, primo = 0, fermi = 0, tiratore = 0; const N = 60;
  for (let k = 0; k < N; k++) {
    const ids = ['a', 'b', 'c', 'd'], S = { ordine: ids, flotte: {}, colpi: {} }; ids.forEach(p => { S.flotte[p] = R.flottaCasuale(); S.colpi[p] = ''; });
    let r = R.svolgi(S); while (!r.finita) { const b = R.bersaglioConsigliato(r.M, ids.filter(p => p !== r.turno && r.M[p].vivo)); S.colpi[r.turno] += R.scriviColpo(ids.indexOf(b), R.mossaComputer(r.M[b])); r = R.svolgi(S); }
    const c = R.corsa(ids, r.log); assert.equal(c.ordini.at(-1)[0], r.vince); assert.equal(c.ordini.length, r.log.length + 1);
    for (let i = 1; i < c.ordini.length; i++) { colpi++; if (c.ordini[i].join() !== c.ordini[i - 1].join()) sorpassi++; if (ids.every(p => c.serie[p][i] === c.serie[p][i - 1])) fermi++; const d = r.log[i - 1].da; if (c.serie[d][i] === c.serie[d][i - 1]) tiratore++; assert.ok(ids.every(p => c.serie[p][i] > 0 && c.serie[p][i] < 100)); }
    if (ids.every(p => c.serie[p].at(-1) <= c.serie[r.vince].at(-1))) primo++;
  }
  assert.equal(fermi, 0, 'ogni colpo deve muovere la classifica'); assert.ok(tiratore / colpi < .01, `chi spara resta fermo nel ${tiratore / colpi}`); assert.ok(colpi / sorpassi < 3.5, `un sorpasso ogni ${colpi / sorpassi} colpi`); assert.ok(primo / N > .85, `vincitore primo per punti nel ${primo / N}`);
});
test('bersaglio consigliato: più navi, poi più caselle intatte, poi quello che avevo davanti', () => {
  const M = { b: { vite: [5, 4, 3, 3, 0] }, c: { vite: [5, 4, 3, 3, 2] }, d: { vite: [5, 4, 3, 2, 2] }, e: { vite: [5, 4, 3, 3, 2] } };
  assert.equal(R.bersaglioConsigliato(M, ['b', 'c', 'd']), 'c'); assert.equal(R.bersaglioConsigliato(M, ['b', 'd'], 'b'), 'd'); assert.equal(R.bersaglioConsigliato(M, ['c', 'e'], 'e'), 'e'); assert.equal(R.bersaglioConsigliato(M, ['b']), 'b');
});

// ── sonar, torneo, telecronaca ──
const seq = (r, S, p, l) => { for (const c of l) S.colpi[p] += R.scriviColpo(1 - S.ordine.indexOf(p), c); return R.svolgi(S); };
function dueNaviSotto() { // b ha perso due navi e tocca a lui
  const S = { ordine: ['a', 'b'], flotte: { a: A, b: A }, colpi: { a: '', b: '' } };
  return { S, r: seq(null, S, 'a', [80, 81, 60, 61, 62, 99]) };
}
test('sonar: zona sempre di nove caselle, anche negli angoli', () => {
  for (let c = 0; c < 100; c++) { const z = R.zonaSonar(c); assert.equal(new Set(z).size, 9); assert.ok(z.every(q => q >= 0 && q < 100)); const X = z.map(q => q % 10); assert.equal(Math.max(...X) - Math.min(...X), 2); }
  assert.deepEqual(R.zonaSonar(0), R.zonaSonar(11)); assert.deepEqual(R.zonaSonar(99), R.zonaSonar(88));
});
test('sonar: solo a chi è ultimo con due navi in meno, una volta, senza perdere il turno né muovere la regata', () => {
  let { S, r } = dueNaviSotto(); assert.equal(r.turno, 'b'); assert.equal(R.puoSonar(r, S.ordine, 'b'), 'si'); assert.equal(R.puoSonar(r, S.ordine, 'a'), 'no');
  const prima = r.log.length, C = R.corsa(S.ordine, r.log); S.colpi.b += R.scriviSonar(0, 0); r = R.svolgi(S);
  assert.equal(r.log.length, prima + 1); assert.equal(r.turno, 'b'); assert.deepEqual(r.log.at(-1).trovate, [0, 1, 2, 20, 21, 22]); assert.deepEqual(R.corsa(S.ordine, r.log).serie, C.serie); assert.equal(R.puoSonar(r, S.ordine, 'b'), 'usato');
  S.colpi.b += R.scriviSonar(0, 55); assert.equal(R.svolgi(S).log.length, prima + 1, 'il secondo non conta');
  const T = { ...base, colpi: { a: R.scriviSonar(1, 0) + R.scriviColpo(1, 99), b: '' } }, q = R.svolgi(T); assert.equal(q.log.length, 1, 'senza diritto non conta'); assert.equal(q.turno, 'b');
  const U = { ordine: ['a', 'b'], flotte: { a: A, b: A }, colpi: { a: '', b: '' } }; assert.equal(R.puoSonar(seq(null, U, 'a', [80, 81, 99]), U.ordine, 'b'), 'no', 'una nave in meno non basta in due');
});
test('sonar in tre: basta una nave in meno; il computer usa quello che ha visto', () => {
  const S = { ordine: ['a', 'b', 'c'], flotte: { a: A, b: A, c: A }, colpi: { a: R.scriviColpo(1, 80) + R.scriviColpo(1, 81) + R.scriviColpo(1, 99), b: '', c: '' } }, r = R.svolgi(S);
  assert.equal(r.turno, 'b'); assert.equal(R.puoSonar(r, S.ordine, 'b'), 'si');
  S.colpi.b = R.scriviSonar(2, 0); const s = R.svolgi(S); assert.equal(R.mossaComputer(s.M.c, () => .9, s.sonar.b), 0);
  for (let k = 0; k < 60; k++) { const c = R.mossaComputer(s.M.a, Math.random, { zona: R.zonaSonar(44), trovate: [] }); assert.ok(!R.zonaSonar(44).includes(c), 'non spara dove sa che è vuoto'); }
});
test('torneo: punti sommati, premio a chi vince, ordine e assenti', () => {
  const t = R.torneo([[['a', 84.7, 1], ['b', 15.3, 0]], [['a', 40.2, 0], ['b', 59.8, 1]]], ['b', 'a']);
  assert.deepEqual(t.map(q => [q.p, q.totale, q.vinte]), [['a', 145, 1], ['b', 95, 1]]); assert.deepEqual(t[0].parziali, [105, 40]);
  assert.deepEqual(R.torneo([[['a', 50, 1]]], ['a', 'z'])[1].parziali, [null]);
});
test('telecronaca: ogni frase esiste, i momenti importanti ci sono, vince sempre chi prende più punti nel torneo', async () => {
  const { telecronaca } = await import('../js/cronaca.js'), { tutte } = await import('../js/copione.js'), T = tutte(), conta = {}; let eventi = 0, dette = 0, meglio = 0, lunghe = 0; const N = 24;
  for (let g = 0; g < N; g++) {
    const ids = ['a', 'b', 'c', 'd'].slice(0, 2 + g % 3), S = { ordine: ids, flotte: {}, colpi: {} }; ids.forEach(p => { S.flotte[p] = R.flottaCasuale(); S.colpi[p] = ''; }); let r = R.svolgi(S);
    while (!r.finita) { const p = r.turno, b = R.bersaglioConsigliato(r.M, ids.filter(q => q !== p && r.M[q].vivo)); S.colpi[p] += R.puoSonar(r, ids, p) === 'si' ? R.scriviSonar(ids.indexOf(b), R.sonarComputer(r.M[b])) : R.scriviColpo(ids.indexOf(b), R.mossaComputer(r.M[b])); r = R.svolgi(S); }
    for (let k = 1; k <= r.log.length; k++) {
      const log = r.log.slice(0, k), l = telecronaca({ ordine: ids, log, C: R.corsa(ids, log), M: R.svolgi({ ...S, fino: k }).M, tinta: p => ids.indexOf(p), nome: p => 'Massimiliano'.slice(0, 12), io: 'a', finita: k === r.log.length });
      assert.ok(l.length <= 2); eventi++; if (l.length) dette++; for (const f of l) { assert.ok(T[f.voce], 'manca ' + f.voce); conta[f.voce.split('.')[0]] = (conta[f.voce.split('.')[0]] || 0) + 1; if ((f.testo || '').length > 42) lunghe++; }
    }
    const c = R.corsa(ids, r.log), t = R.torneo([ids.map(p => [p, c.serie[p].at(-1), +(p === r.vince)])], ids); if (t[0].p === r.vince) meglio++;
  }
  console.log(`telecronaca: parla in ${(dette / eventi * 100).toFixed(0)}% degli eventi`, JSON.stringify(conta)); assert.equal(meglio, N); assert.equal(lunghe, 0);
  for (const k of ['testa', 'comanda', 'rimonta', 'raffica', 'sonar', 'fuori', 'sola', 'uno', 'secca', 'colpito', 'acqua']) assert.ok(conta[k], 'mai detto: ' + k); assert.ok(dette / eventi > .3 && dette / eventi < .75);
});

// ── uscire e rientrare ──
test('rientro: chi era uscito ritrova flotta e turno, la battaglia chiusa per abbandono riprende', () => {
  const S = { ordine: ['a', 'b'], flotte: { a: A, b: A }, colpi: { a: '', b: '' } }; seq(null, S, 'a', [80, 99]); // b tocca a lui
  let r = R.svolgi({ ...S, fuori: [['b', 2, 0]] }); assert.ok(r.finita); assert.equal(r.vince, 'a');
  r = R.svolgi({ ...S, fuori: [['b', 2, 0]], rientri: { b: [[2, 1]] } }); assert.ok(!r.finita); assert.equal(r.turno, 'b'); assert.deepEqual(r.log.slice(-2).map(e => e.tipo), ['esce', 'rientra']); assert.equal(r.M.b.vite.reduce((x, y) => x + y), 16);
  r = R.svolgi({ ...S, fuori: [['b', 2, 0], ['b', 2, 1]], rientri: { b: [[2]] } }); assert.ok(r.finita, 'può uscire di nuovo'); assert.equal(R.svolgi({ ...S, fuori: [['b', 2, 0], ['b', 2, 1]], rientri: { b: [[2], [2]] } }).turno, 'b');
  assert.ok(R.svolgi({ ...S, colpi: { a: '', b: '' }, fuori: [['b', 0, 0]], rientri: { b: [[0]] }, flotte: { a: A, b: null } }).finita, 'senza flotta non si rientra');
});
test('rientro: in tre si saltano i turni persi; una vittoria per affondamento non si riapre', () => {
  const S = { ordine: ['a', 'b', 'c'], flotte: { a: A, b: A, c: A }, colpi: { a: '', b: '', c: '' } }, sp = (p, a, ...l) => l.forEach(c => { S.colpi[p] += R.scriviColpo(a, c); });
  sp('a', 1, 99); sp('b', 0, 99); S.fuori = [['c', 2, 0]]; let r = R.svolgi(S); assert.equal(r.turno, 'a'); sp('a', 1, 98); S.rientri = { c: [[3]] }; r = R.svolgi(S); assert.ok(r.M.c.vivo); assert.equal(r.turno, 'b'); sp('b', 0, 98); assert.equal(R.svolgi(S).turno, 'c');
  S.rientri = {}; const tutte = A.flatMap((n, i) => R.celle(i, n[0], n[1])); sp('a', 1, ...tutte); r = R.svolgi(S); assert.ok(r.finita); assert.equal(r.vince, 'a'); assert.ok(R.svolgi({ ...S, rientri: { c: [[r.n]] } }).finita);
});
test('rientro: rivedere la battaglia evento per evento dà sempre lo stesso racconto, e la regata regge', () => {
  for (let k = 0; k < 60; k++) {
    const ids = ['a', 'b', 'c'], S = { ordine: ids, flotte: {}, colpi: {}, fuori: [], rientri: { a: [], b: [], c: [] } }; ids.forEach(p => { S.flotte[p] = R.flottaCasuale(); S.colpi[p] = ''; });
    let r = R.svolgi(S), giri = 0, o = 0; while (!(r.finita && r.log.at(-1).elimina) && giri++ < 400) {
      const via = ids.filter(p => r.M[p].ritirato);
      if (r.finita || (via.length && Math.random() < .2)) S.rientri[via[0]].push([r.n, o++]);
      else if (Math.random() < .06) { const p = ids.find(q => r.M[q].vivo); S.fuori.push([p, r.n, S.rientri[p].length, o++]); }
      else { const b = ids.find(q => q !== r.turno && r.M[q].vivo); S.colpi[r.turno] += R.scriviColpo(ids.indexOf(b), R.mossaComputer(r.M[b])); }
      const prima = r; r = R.svolgi(S); assert.deepEqual(r.log.slice(0, prima.log.length), prima.log, 'quello che è successo non cambia');
    }
    assert.ok(giri < 400); for (const f of [0, r.log.length >> 1, r.log.length]) assert.deepEqual(R.svolgi({ ...S, fino: f }).log, r.log.slice(0, f)); const c = R.corsa(ids, r.log); assert.equal(c.ordini.at(-1)[0], r.vince); assert.ok(ids.every(p => c.serie[p].every(v => v > 0 && v < 100)));
  }
});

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

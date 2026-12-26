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

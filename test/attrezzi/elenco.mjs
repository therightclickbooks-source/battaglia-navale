// Stampa le frasi della telecronaca come [chiave, testo, come si pronuncia]: accenti scritti dove la voce sintetica sbaglierebbe.
import { tutte } from '../../js/copione.js';
const ACCENTI = { ultimo: 'ùltimo', ultima: 'ùltima', Ultima: 'Ùltima', Incredibile: 'Incredìbile', sonar: 'sònar', portaerei: 'portaèrei', cacciatorpediniere: 'cacciatorpedinière', vicinissimi: 'vicinìssimi', apertissimo: 'apertìssimo', succedere: 'succèdere', Usalo: 'Ùsalo', piccolo: 'pìccolo', Resta: 'Rèsta' };
console.log(JSON.stringify(Object.entries(tutte()).map(([k, t]) => [k, t, t.replace(/[A-Za-zÀ-ù]+/g, w => ACCENTI[w] || w)])));

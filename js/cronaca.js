// La telecronaca: decide che cosa dire dopo ogni evento. Funzione pura e senza caso, quindi tutti i telefoni dicono la stessa cosa.
import { chiave, FISSE } from './copione.js';

const scegli = (evento, n) => chiave(evento, n % FISSE[evento].length);

/**
 * log: eventi fino a quello appena successo; C: corsa(ordine, log); M: mari dopo l'evento; tinta(p): numero del colore; nome(p); io: chi guarda.
 * Restituisce fino a due frasi [{voce, peso, testo}] nell'ordine in cui si dicono. peso: 0 riempitivo … 5 da non perdere. testo: scritta a schermo, se serve.
 */
export function telecronaca({ ordine, log, C, M, tinta, nome, io, finita }) {
  const e = log.at(-1), out = [], di = (evento, p, peso, testo) => ({ voce: chiave(evento, tinta(p)), peso, testo });
  if (e.tipo === 'esce') return finita ? [] : [{ voce: chiave('esce'), peso: 3 }];
  if (e.tipo === 'rientra') return [di('rientra', e.da, 4)];
  if (e.tipo === 'sonar') return [di('sonar', e.da, 3)];
  const n = C.ordini.length - 1, suoi = log.filter(x => x.tipo === 'spara' && x.da === e.da), fila = x => { let k = 0; while (k < suoi.length && (suoi.at(-1 - k).esito !== 'acqua') === x) k++; return k; };
  const m = M[e.a], mio = e.da === io, navi = m.vite.filter(Boolean).length, celle = m.vite.reduce((a, b) => a + b, 0);
  if (e.elimina) { if (finita) return [{ voce: scegli('nave' + e.nave, n), peso: 2 }]; out.push(di('fuori', e.a, 4, e.a === io ? 'Sei fuori dai giochi' : `${nome(e.a)} è fuori dai giochi`)); }
  else if (e.esito === 'affondata') out.push({ voce: scegli('nave' + e.nave, n), peso: 2 });

  const vivi = o => o.filter(p => M[p].vivo), ora = C.ordini[n][0], prima = C.ordini[n - 1][0];
  if (n > 3 && ora !== prima) {
    // la grande rimonta si annuncia di rado, altrimenti non stupisce più: mai due volte in 25 colpi
    const daUltimo = i => i > 6 && C.ordini[i][0] !== C.ordini[i - 1][0] && C.ordini.slice(i - 3, i).some(o => vivi(o).at(-1) === C.ordini[i][0]);
    if (vivi(ordine).length > 2 && daUltimo(n) && !Array.from({ length: 25 }, (_, k) => n - 1 - k).some(daUltimo)) out.push(di('rimonta', ora, 5, ora === io ? 'Da ultimo a primo!' : `${nome(ora)}: da ultimo a primo!`));
    else out.push(di(n % 2 ? 'testa' : 'comanda', ora, 4, ora === io ? 'Passi in testa!' : `${nome(ora)} passa in testa!`));
  } else if (e.elimina) { /* basta l'annuncio di chi è fuori */ }
  else if (celle === 1) out.push({ voce: chiave('uno'), peso: 3, testo: 'Manca un colpo solo!' });
  else if (e.esito === 'affondata' && navi === 1) out.push({ voce: chiave('sola'), peso: 3, testo: e.a === io ? 'Ti resta una nave sola' : `A ${nome(e.a)} resta una nave sola` });
  else if (fila(true) === 3) out.push(di('raffica', e.da, 3, mio ? 'Tre a segno di fila!' : `${nome(e.da)}: tre a segno di fila!`));
  else if (out.length) return out;
  else if (fila(false) === 4) out.push({ voce: scegli('secca', n), peso: 2, testo: mio ? 'Quattro colpi, solo acqua' : `${nome(e.da)}: quattro colpi, solo acqua` });
  else if (n > 10 && n % 5 === 0 && Math.abs(C.serie[ora][n] - C.serie[C.ordini[n][1]][n]) < 1.5) out.push({ voce: chiave('vicini'), peso: 1 });
  else if (n % 3 === 0) out.push({ voce: scegli(e.esito === 'acqua' ? 'acqua' : 'colpito', (n / 3 | 0) + e.c), peso: 0 });
  return out;
}

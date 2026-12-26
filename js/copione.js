// Tutto quello che la telecronaca può dire a voce. Ogni frase ha una registrazione con la stessa chiave in suoni/voci.json:
// se si cambia un testo bisogna registrarlo di nuovo (test/attrezzi/voci.py), altrimenti la frase resta muta.
// La voce è registrata, quindi non conosce i nomi: i giocatori si chiamano con il colore delle loro navi. A schermo c'è il nome.

const COLORI = ['il rosso', 'il giallo', 'il rosa', "l'azzurro", "l'arancio", 'il verde', 'il blu', 'il bianco']; // stesso ordine di SQUADRE
const grande = s => s[0].toUpperCase() + s.slice(1);

/** Frasi con un colore: una registrazione per ognuno degli otto. */
export const DI_COLORE = {
  testa: q => `${grande(q)} passa in testa!`,
  comanda: q => `Sorpasso! Adesso comanda ${q}!`,
  rimonta: q => `Incredibile! ${grande(q)} era ultimo, e adesso è primo!`,
  raffica: q => `${grande(q)} non sbaglia più un colpo!`,
  sonar: q => `${grande(q)} accende il sonar!`,
  rientra: q => `${grande(q)} è tornato in battaglia!`,
  fuori: q => `${grande(q)} è affondato. Fuori dai giochi!`,
  vince: q => `Ha vinto ${q}! Che battaglia!`,
  torneo: q => `Nel torneo comanda ${q}!`,
  campione: q => `${grande(q)} è il campione del torneo! Complimenti!`,
};
export const FISSE = {
  via: ['Tutti ai posti di combattimento. Si comincia!', 'Navi in posizione. Che la battaglia cominci!'],
  ancora: ['Nuova battaglia! Il torneo è ancora apertissimo.'],
  ultima: ['Ultima battaglia del torneo. Qui si decide tutto!'],
  nave0: ['Affondata la portaerei! Che spettacolo!', 'La portaerei va giù! Era la più grande!'],
  nave1: ['Affondata la corazzata! Che botta!', 'La corazzata va a fondo!'],
  nave2: ["Affondato l'incrociatore!", "L'incrociatore va a fondo!"],
  nave3: ['Affondato il sottomarino!', 'Il sottomarino va giù. E stavolta non risale!'],
  nave4: ['Affondato il cacciatorpediniere! Era il più piccolo, che mira!', 'Preso anche il cacciatorpediniere!'],
  colpito: ['Colpito!', 'Preso in pieno!', 'A segno!', 'Centro!', 'Che mira!'],
  acqua: ['Acqua!', 'Niente, solo acqua.', 'A vuoto!', 'Solo schizzi.'],
  secca: ['Ancora acqua. Qui serve una svolta!', 'Quattro colpi di fila, e solo acqua!'],
  sola: ['Resta una nave sola. Adesso si trema!'],
  uno: ['Manca un colpo solo!'],
  vicini: ['Sono vicinissimi. Può succedere di tutto!'],
  tuosonar: ['Sei ultimo, ma adesso hai il sonar. Usalo bene!'],
  esce: ['Un giocatore ha lasciato il mare.'],
};
export const chiave = (evento, quale = 0) => `${evento}.${quale}`;
/** Elenco completo: {chiave: testo}. */
export const tutte = () => Object.fromEntries([
  ...Object.entries(FISSE).flatMap(([k, l]) => l.map((t, i) => [chiave(k, i), t])),
  ...Object.entries(DI_COLORE).flatMap(([k, f]) => COLORI.map((q, i) => [chiave(k, i), f(q)])),
]);

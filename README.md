# Battaglia navale

Battaglia navale per 2, 3 o 4 giocatori, ognuno dal proprio telefono, oppure da soli contro Nemo (il computer). È una pagina web: si manda un link, chi lo apre entra nella stanza.

## Regole
- Mare 10×10, cinque navi: Portaerei 5, Corazzata 4, Incrociatore 3, Sottomarino 3, Cacciatorpediniere 2. Le navi non possono toccarsi, nemmeno in diagonale.
- Chi colpisce spara ancora (si può spegnere creando la stanza). Quando una nave affonda, l'acqua attorno viene segnata da sola.
- In 3 o 4 è tutti contro tutti: a ogni turno si sceglie il mare da colpire. Vince l'ultima flotta a galla. A ogni turno il gioco propone il mare di chi ha più navi; toccandone un altro si cambia, e la scelta resta finché quella flotta non perde una nave.
- Prima di giocare ognuno sceglie il colore delle navi (8) e la bandiera (18). Se due scelgono lo stesso colore, uno riceve il primo libero e viene avvisato.

## La regata (classifica in tempo reale)
Quattro voci, pesi in `PESI` (`js/regole.js`), calcolo in `corsa()`:

| Voce | Peso | Che cosa misura |
|---|---|---|
| Mira | 30 | colpi a segno / colpi sparati, con i primi colpi attenuati |
| Forma | 30 | gli ultimi colpi: ognuno pesa il 40% di quello che resta |
| Affondate | 20 | navi mandate a fondo |
| Flotta | 20 | quanta parte della propria flotta è intatta |

I punti sono relativi: 50 è la media di tutti, quindi ogni colpo sposta tutti. Chi è affondato o si ritira sta sotto chi è in mare, perciò chi vince è sempre primo. I pesi sono stati scelti simulando centinaia di partite: in quattro c'è un sorpasso ogni 2-3 colpi.

## Com'è fatto
- Nessuna compilazione: `index.html`, `css/`, `js/`. Si pubblica così com'è su GitHub Pages.
- `js/regole.js` regole pure · `js/rete.js` collegamento · `js/mare.js` tabellone · `js/navi.js` navi dall'alto e colori · `js/livrea.js` nave di profilo · `js/regata.js` classifica e grafico · `js/bandiere.js` segnali e bandiere · `js/suoni.js` suoni · `js/app.js` schermate e partita.
- I telefoni si scambiano lo stato attraverso tre server MQTT pubblici insieme (EMQX, HiveMQ, Mosquitto): basta che ne risponda uno. Il contenuto è cifrato con una chiave ricavata dal codice stanza. Sono server gratuiti di prova, senza garanzie: per un uso commerciale serve un server proprio (si cambia l'elenco `SERVER` in `js/rete.js`).
- Ogni telefono conosce la posizione di tutte le navi e la nasconde a schermo: va bene tra amici, non per tornei con premi.

## Prove
```bash
cd test && npm install && npm run regole && npm run telefoni
```
`npm run telefoni` richiede Playwright con Chromium. `node server.mjs` avvia il gioco in locale.

Caratteri Saira e Saira Stencil One (licenza OFL). Codici QR: qrcode-generator di Kazuhiko Arase (licenza MIT).

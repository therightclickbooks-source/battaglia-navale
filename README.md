# Battaglia navale

Battaglia navale per 2, 3 o 4 giocatori, ognuno dal proprio telefono, oppure da soli contro Nemo (il computer). È una pagina web: si manda un link, chi lo apre entra nella stanza.

## Regole
- Mare 10×10, cinque navi: Portaerei 5, Corazzata 4, Incrociatore 3, Sottomarino 3, Cacciatorpediniere 2. Le navi non possono toccarsi, nemmeno in diagonale.
- Chi colpisce spara ancora (si può spegnere creando la stanza). Quando una nave affonda, l'acqua attorno viene segnata da sola.
- In 3 o 4 è tutti contro tutti: a ogni turno si sceglie il mare da colpire. Vince l'ultima flotta a galla.

## Com'è fatto
- Nessuna compilazione: `index.html`, `css/`, `js/`. Si pubblica così com'è su GitHub Pages.
- `js/regole.js` regole pure · `js/rete.js` collegamento · `js/mare.js` tabellone · `js/navi.js` disegni delle navi · `js/bandiere.js` codice dei segnali · `js/suoni.js` suoni · `js/app.js` schermate e partita.
- I telefoni si scambiano lo stato attraverso tre server MQTT pubblici insieme (EMQX, HiveMQ, Mosquitto): basta che ne risponda uno. Il contenuto è cifrato con una chiave ricavata dal codice stanza. Sono server gratuiti di prova, senza garanzie: per un uso commerciale serve un server proprio (si cambia l'elenco `SERVER` in `js/rete.js`).
- Ogni telefono conosce la posizione di tutte le navi e la nasconde a schermo: va bene tra amici, non per tornei con premi.

## Prove
```bash
cd test && npm install && npm run regole && npm run telefoni
```
`npm run telefoni` richiede Playwright con Chromium. `node server.mjs` avvia il gioco in locale.

Caratteri Saira e Saira Stencil One (licenza OFL). Codici QR: qrcode-generator di Kazuhiko Arase (licenza MIT).

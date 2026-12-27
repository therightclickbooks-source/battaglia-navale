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

## Luce, colpi e affondamenti
- La luce sul mare segue la battaglia: si comincia di giorno, si passa al tramonto, si finisce di notte. Dipende dalle navi affondate, quindi è uguale su tutti i telefoni.
- Il colpo a segno e quello in acqua si distinguono al volo: il primo fa esplosione, inquadratura stretta e scritta gridata, che conta i colpi di fila; il secondo solo la colonna d'acqua.
- Quando una nave affonda la si vede di profilo, a tutto schermo, con i colori e la bandiera di chi la perde: giallo se è di un altro, rosso se è tua. Dura poco più di 2 secondi; un tocco la salta.
- Chi resta con una sola nave ha il bordo dello schermo che pulsa e sente il battito prima di ogni colpo che riceve.
- Chi ha chiesto al telefono meno animazioni vede tutto fermo e più breve. Se il telefono è lento la scena abbassa da sola la definizione.

## Il sonar
Regola in `SONAR`, `puoSonar()` e `zonaSonar()` (`js/regole.js`):
- **Chi**: l'ultimo della regata, se ha meno navi di chi ne ha di più. In due servono 2 navi in meno, in tre o quattro ne basta 1.
- **Quando**: al proprio turno, una volta a partita. Non fa perdere il turno e non muove la regata.
- **Quanto**: un quadrato 3×3, sempre nove caselle anche sui bordi. Chi lo usa vede le caselle di nave; gli altri vedono solo quale zona è stata ascoltata.

La condizione sulle navi viene dalle simulazioni: se bastasse essere ultimi lo avrebbero quasi tutti e non aiuterebbe a rimontare. In due, chi lo riceve passa dal 25% al 30% di vittorie; in tre o quattro l'effetto sulle vittorie è trascurabile.

## Il torneo
Chi crea la stanza sceglie 1, 3 o 5 battaglie. Ogni battaglia vale i punti finali della regata, arrotondati, più 20 a chi vince (`PREMIO`). I risultati viaggiano con la stanza, quindi restano anche ricaricando la pagina. Con 1 è una sfida singola: niente somma, e alla fine c'è la rivincita. In partita la riga sotto il titolo dice sempre quale delle due si sta giocando. La scelta c'è anche contro Nemo.

## Uscire e rientrare
Il posto di chi esce resta suo. Si rientra in qualunque momento, con flotta, colpi e punti com'erano:
- dallo stesso telefono, con "Rientra nella partita" nella prima pagina, oppure scrivendo il codice;
- da un altro telefono o browser, con il codice o il link: se il nome è lo stesso si torna al proprio posto, altrimenti si tocca il proprio nome nell'elenco.

Quando tocca a chi manca, gli altri possono aspettare, rimandare il link o andare avanti senza (subito se è uscito dal pulsante, dopo 40 secondi se è sparito). Chi è stato escluso o si è arreso può tornare finché la battaglia non è stata vinta per affondamento. Se in due la battaglia si era chiusa per abbandono, il rientro la riapre.

Chi manca non blocca il torneo: la battaglia dopo parte con chi c'è, e lui rientra a quella successiva con i punti che aveva. Se c'è un posto libero, un giocatore nuovo entra allo stesso modo.

Lo stesso posto aperto su due pagine vale per l'ultima aperta. Chiunque abbia il codice può sedersi al posto di chi manca: è un gioco tra amici, non c'è password.

## La telecronaca
`js/cronaca.js` decide che cosa dire dopo ogni colpo, `js/copione.js` contiene le frasi, `js/voce.js` le fa sentire. I giocatori si chiamano con il colore delle navi, perché la voce è registrata e non conosce i nomi; a schermo compare il nome. Il pulsante in alto passa da voce e suoni, a solo suoni, a silenzio.

Le registrazioni stanno in `suoni/voci.mp3` e `suoni/voci.json`. Se mancano, il gioco funziona lo stesso con le sole scritte. Se si cambia una frase va registrata di nuovo con `test/attrezzi/voci.py`. La voce è ricreata da una registrazione vera, con il consenso di chi parla (Qwen3-TTS, Apache 2.0), e appartiene a quella persona: si ascolta giocando, non va riutilizzata altrove.

## Com'è fatto
- Nessuna compilazione: `index.html`, `css/`, `js/`. Si pubblica così com'è su GitHub Pages.
- `js/regole.js` regole pure · `js/rete.js` collegamento · `js/mare.js` tabellone · `js/navi.js` navi dall'alto e colori · `js/livrea.js` nave di profilo · `js/regata.js` classifica e grafico · `js/bandiere.js` segnali e bandiere · `js/suoni.js` suoni · `js/cronaca.js`, `js/copione.js`, `js/voce.js` telecronaca · `js/app.js` schermate e partita.
- I telefoni si scambiano lo stato attraverso tre server MQTT pubblici insieme (EMQX, HiveMQ, Mosquitto): basta che ne risponda uno. Il contenuto è cifrato con una chiave ricavata dal codice stanza. Sono server gratuiti di prova, senza garanzie: per un uso commerciale serve un server proprio (si cambia l'elenco `SERVER` in `js/rete.js`).
- Ogni telefono conosce la posizione di tutte le navi e la nasconde a schermo: va bene tra amici, non per tornei con premi.

## Prove
```bash
cd test && npm install && npm run regole && npm run telefoni
```
`npm run telefoni` richiede Playwright con Chromium. `node server.mjs` avvia il gioco in locale.

Caratteri Saira e Saira Stencil One (licenza OFL). Codici QR: qrcode-generator di Kazuhiko Arase (licenza MIT).

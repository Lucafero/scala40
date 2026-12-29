# Scala 40 Trofeo

Segnapunti della Scala 40 di Luca e Michela: partite a 201/251, metà del mese, bella, mese in palio, trofei, penalità e palmares. Funziona offline e si sincronizza con Firebase (progetto "Viaggi in Moto", raccolta `scala40`).

- Codice: `src/app.js` (interfaccia e regole), `src/main.js` (Firebase, link d'invito), `src/novita.js` (pulsante nuova versione e schermata Novità), `src/backup.js` (pulsante Backup: scarica e ripristina i dati, senza il codice della partita), `src/seed.json` (dati iniziali importati dalla vecchia pagina)
- File statici in `public/`
- Build: `npm install && node build.mjs`, poi copiare `dist/` in `docs/`
- Test: `npm test`
- Pubblicata con GitHub Pages dalla cartella `docs/`
- Accesso: link `#g=CODICE` (scrive) oppure `#g=CODICE&vedi` (solo lettura). Il codice non è nel repository.

## Aggiornamenti e Novità — regola per ogni PR

Quando c'è una versione nuova, nell'app compare il pulsante "🔄 Nuova versione disponibile · tocca per aggiornare" (controllo all'apertura, al ritorno in primo piano e ogni 30 minuti). L'app si aggiorna solo al tocco: il service worker nuovo resta in attesa (`SKIP_WAITING` solo dal pulsante, mai `skipWaiting` silenzioso all'installazione), così la pagina non si ricarica mai durante una partita o mentre si segnano i punti. Dopo l'aggiornamento compare una sola volta, alla prima apertura sicura, la schermata "✨ Novità dell'aggiornamento"; si rilegge dal pulsante "✨ Novità delle versioni" in fondo alla pagina.

**Ogni futura PR con un cambiamento visibile per Luca o Michela deve, nella stessa PR:**

1. aggiungere una voce in cima a `NOVITA` in `src/novita.js`, in italiano semplice, con data e solo le cose davvero cambiate;
2. aumentare `VERSIONE` in `src/novita.js` (è il confronto con la versione già vista sul telefono che fa comparire la schermata una sola volta);
3. rifare la build e copiare `dist/` in `docs/`: la versione di cache (`__VERSION__` in `index.html`/`sw.js`) la mette `build.mjs` da solo con data e ora, non va scritta a mano;
4. far passare `npm test` e verificare che `docs/` sia coerente con `src/` e `public/`.

Senza i punti 1–2 l'aggiornamento arriva ma la schermata Novità non compare; senza il punto 3 GitHub Pages continua a pubblicare la copia vecchia in `docs/`.

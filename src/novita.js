// Pulsante "nuova versione" e schermata Novità, come in Conti di Casa.
// Regola per ogni futura modifica visibile: aggiungere una voce in cima a
// NOVITA e aumentare VERSIONE (vedi README). La versione di cache/build
// (__VERSION__) la mette build.mjs da solo, con data e ora.
//
// L'app non si ricarica mai da sola: il service worker nuovo resta in attesa
// e si attiva solo quando Luca o Michela toccano il pulsante. La schermata
// Novità compare una sola volta, alla prima apertura sicura dopo
// l'aggiornamento (mai mentre si segnano i punti o con una finestra aperta).

export const VERSIONE = '1.2';

// Novità mostrate una volta, al primo avvio dopo l'aggiornamento (la più recente in cima).
export const NOVITA = [
  { v: '1.2', data: '29 dicembre 2026', cose: [
    '💾 In fondo alla pagina c’è il pulsante «Backup»: scarica una copia di partite, mani e palmares in un file.',
    '↩️ Chi può modificare la partita può anche ripristinare i dati da quel file, dopo aver visto il riepilogo e confermato. Il ripristino si può annullare con «Annulla».',
  ] },
  { v: '1.1', data: '29 dicembre 2026', cose: [
    '🔄 Da ora, quando c’è una versione nuova dell’app, compare il pulsante «Nuova versione disponibile»: l’app si aggiorna solo quando lo tocchi tu, mai da sola mentre stai segnando i punti.',
    '✨ Dopo l’aggiornamento compare questa finestra con l’elenco delle modifiche.',
    '📜 Puoi rileggere le novità quando vuoi dal pulsante «Novità delle versioni» in fondo alla pagina.',
  ] },
  { v: '1.0', data: '24 dicembre 2026', cose: [
    '✉️ Chi può modificare la partita trova in fondo alla pagina i pulsanti «Invita Michela» e «Solo lettura», per mandare a Michela il link della partita o quello per guardare senza modificare.',
  ] },
];

const CHIAVE_VISTA = 's40-novita-vista';

export const verNum = (v) => String(v).split('.').map(Number).reduce((a, x) => a * 1000 + x, 0);
const versioneValida = (v) => typeof v === 'string' && /^\d+(\.\d+)*$/.test(v);

// Quali voci mostrare all'avvio, in base alla versione già vista su questo telefono.
// - vista valida: solo le voci più nuove di quella (una sola volta: alla
//   chiusura si segna VERSIONE come vista);
// - nessuna vista ma app già usata prima di questa funzione (partita già
//   salvata sul telefono): le voci note finora, così Luca e Michela vedono
//   anche i pulsanti invito del 24 dicembre;
// - prima installazione: solo l'ultima voce, niente elenco storico.
export function novitaDaMostrare(vista, giaUsata) {
  if (versioneValida(vista)) return NOVITA.filter((n) => verNum(n.v) > verNum(vista));
  return giaUsata ? [...NOVITA] : NOVITA.slice(0, 1);
}

// La schermata Novità può comparire solo in un momento sicuro: app avviata,
// nessuna finestra/modale aperta, nessuna penalità o correzione in corso,
// nessuna conferma risultato in attesa, nessun campo a fuoco e nessun punto
// già scritto ma non ancora segnato.
export function momentoSicuro(s) {
  return !s.nascosta && !s.avvio && !s.modale && !s.penalita && !s.correzione
    && !s.conferma && !s.campoAFuoco && !s.puntiScritti;
}

function statoSchermata() {
  const ae = document.activeElement;
  const punti = ['hL', 'hM', 'eL', 'eM'].some((id) => {
    const e = document.getElementById(id);
    return e && e.value.trim() !== '';
  });
  return {
    nascosta: document.visibilityState !== 'visible',
    avvio: !!document.getElementById('boot'),
    modale: !!document.querySelector('dialog[open], [aria-modal="true"], .sheet-wrap'),
    penalita: !!document.getElementById('pen'),
    correzione: !!document.querySelector('tr.ed'),
    conferma: !!document.getElementById('confirm'),
    campoAFuoco: !!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)),
    puntiScritti: punti,
  };
}

const ls = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// giaUsata: sul telefono c'era già una partita salvata prima di questa apertura.
export function avviaNovita({ giaUsata = false } = {}) {
  let pendenti = novitaDaMostrare(ls.get(CHIAVE_VISTA), giaUsata);
  let dialogo = null;
  let ultimoFuoco = null;

  function segnaVista() {
    const vista = ls.get(CHIAVE_VISTA);
    // Non abbassare mai la versione segnata (es. ritorno a una copia vecchia).
    if (!versioneValida(vista) || verNum(vista) < verNum(VERSIONE)) ls.set(CHIAVE_VISTA, VERSIONE);
    pendenti = [];
  }

  function apriNovita(lista, nuove) {
    if (dialogo && dialogo.open) return;
    ultimoFuoco = document.activeElement;
    if (!dialogo) {
      dialogo = document.createElement('dialog');
      dialogo.className = 'novita-dialog';
      dialogo.setAttribute('aria-labelledby', 'novita-titolo');
      document.body.appendChild(dialogo);
      dialogo.addEventListener('close', () => {
        if (pendenti.length) segnaVista();
        if (ultimoFuoco && ultimoFuoco.focus) ultimoFuoco.focus();
        ultimoFuoco = null;
      });
      dialogo.addEventListener('click', (e) => {
        if (e.target === dialogo) dialogo.close(); // tocco sullo sfondo
        else if (e.target.closest('[data-novita-chiudi]')) dialogo.close();
      });
    }
    dialogo.innerHTML =
      '<div class="novita-head"><h2 id="novita-titolo">' + (nuove ? '✨ Novità dell’aggiornamento' : '✨ Novità delle versioni') + '</h2>'
      + '<button type="button" class="novita-x" data-novita-chiudi aria-label="Chiudi le novità">✕</button></div>'
      + lista.map((n) => '<section class="novita-voce"><p class="novita-v">Versione ' + esc(n.v)
        + ' <span>· ' + esc(n.data) + '</span></p><ul>'
        + n.cose.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul></section>').join('')
      + '<button type="button" class="btn wide novita-ok" data-novita-chiudi>' + (nuove ? 'Ho capito' : 'Chiudi') + '</button>';
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
    dialogo.querySelector('.novita-ok')?.focus();
  }

  // Pulsante per rileggere le novità, in fondo alla pagina (anche in sola
  // lettura, così lo vede anche Michela). Sta nella stessa striscia dei
  // pulsanti invito quando ci sono, altrimenti ne crea una sua.
  const piede = document.querySelector('.invite-foot') || (() => {
    const f = document.createElement('footer');
    f.className = 'invite-foot';
    document.body.appendChild(f);
    return f;
  })();
  const rileggi = document.createElement('button');
  rileggi.type = 'button';
  rileggi.className = 'invite-btn novita-btn';
  rileggi.textContent = '✨ Novità delle versioni';
  rileggi.addEventListener('click', () => apriNovita(NOVITA, false));
  piede.appendChild(rileggi);

  // Mostra le novità pendenti alla prima apertura sicura; se ora non è il
  // momento (punti da segnare, finestra aperta…), rimanda e riprova.
  let riprova = null;
  function provaNovita() {
    if (!pendenti.length) { clearInterval(riprova); riprova = null; return; }
    if (momentoSicuro(statoSchermata())) {
      const lista = pendenti;
      clearInterval(riprova); riprova = null;
      apriNovita(lista, true);
    }
  }
  if (pendenti.length) {
    riprova = setInterval(provaNovita, 1500);
    document.addEventListener('visibilitychange', provaNovita);
    addEventListener('pageshow', provaNovita);
    document.addEventListener('focusout', () => setTimeout(provaNovita, 50));
    setTimeout(provaNovita, 400);
  }

  // ---------- pulsante nuova versione ----------
  let registrazione = null;
  let pulsante = null;
  let aggiornando = false;

  function sistemaPulsante() {
    if (!pulsante) return;
    // In cima all'app (sopra il panno verde), appiccicato in alto mentre si
    // scorre: non copre i comandi in basso (Segna la mano, schede).
    const felt = document.querySelector('.felt');
    const casa = felt ? felt.parentElement : document.body;
    if (pulsante.parentElement !== casa) casa.prepend(pulsante);
  }

  function mostraAggiornamento() {
    if (pulsante) { pulsante.hidden = false; sistemaPulsante(); return; }
    pulsante = document.createElement('button');
    pulsante.type = 'button';
    pulsante.className = 'update-btn';
    pulsante.textContent = '🔄 Nuova versione disponibile · tocca per aggiornare';
    pulsante.addEventListener('click', async () => {
      if (aggiornando) return;
      aggiornando = true;
      pulsante.disabled = true;
      pulsante.textContent = 'Aggiornamento in corso…';
      try {
        const reg = registrazione || await navigator.serviceWorker?.getRegistration();
        if (reg && reg.waiting) {
          // Solo ora, al tocco, la copia nuova si attiva e la pagina si ricarica.
          const ricarica = () => location.reload();
          navigator.serviceWorker.addEventListener('controllerchange', ricarica, { once: true });
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          setTimeout(ricarica, 2500);
          return;
        }
      } catch {}
      location.reload();
    });
    sistemaPulsante();
    // Se l'app si avvia dopo (il panno verde compare più tardi), il pulsante
    // si sposta in cima all'app invece di restare sotto.
    new MutationObserver(sistemaPulsante).observe(document.body, { childList: true });
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then((reg) => {
        registrazione = reg;
        if (reg.waiting && navigator.serviceWorker.controller) mostraAggiornamento();
        reg.addEventListener('updatefound', () => {
          const nuovo = reg.installing;
          if (!nuovo) return;
          nuovo.addEventListener('statechange', () => {
            if (nuovo.state === 'installed' && navigator.serviceWorker.controller) mostraAggiornamento();
          });
        });
      })
      .catch(() => {});
  }

  // Controllo all'apertura, al ritorno in primo piano e ogni 30 minuti.
  // Confronta la versione scritta nella pagina pubblicata con la propria;
  // se è diversa mostra il pulsante, senza ricaricare niente.
  const mia = document.querySelector('meta[name="app-version"]')?.content;
  let controlloInCorso = false;
  async function controllaAggiornamento() {
    if (controlloInCorso || !navigator.onLine || !mia || mia.startsWith('__')) return;
    controlloInCorso = true;
    try {
      if (registrazione) registrazione.update().catch(() => {});
      if (registrazione && registrazione.waiting && navigator.serviceWorker?.controller) mostraAggiornamento();
      const r = await fetch('index.html?c=' + Date.now(), { cache: 'no-store' });
      const m = (await r.text()).match(/name="app-version" content="([^"]+)"/);
      if (m && m[1] !== mia) mostraAggiornamento();
    } catch {} finally { controlloInCorso = false; }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') controllaAggiornamento();
  });
  addEventListener('focus', controllaAggiornamento);
  addEventListener('pageshow', controllaAggiornamento);
  setInterval(() => {
    if (document.visibilityState === 'visible') controllaAggiornamento();
  }, 30 * 60 * 1000);
  controllaAggiornamento();
}

// Backup manuale dei dati di Scala 40.
//
// Il pulsante "Backup" in fondo alla pagina apre una finestra con due azioni:
// scaricare una copia dei dati in un file JSON e, solo per chi può modificare,
// ripristinare i dati da un file scaricato in precedenza.
//
// Nel file NON entra il codice della partita: il backup contiene soltanto
// partite, mani, palmares e revisione. Il ripristino sostituisce i dati
// correnti per entrambi i telefoni, ma prima l'app mostra un riepilogo e
// chiede conferma; inoltre il ripristino resta annullabile con "Annulla".

const TIPI_PARTITA = new Set(['meta1', 'meta2', 'bella', 'palio', 'trofeo']);
const GIOCATORI = new Set(['L', 'M']);

const oggetto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const testo = (v, max = 300) => typeof v === 'string' && v.length > 0 && v.length <= max;
const numero = (v, min = 0, max = 100000) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const copia = (v) => JSON.parse(JSON.stringify(v));

function manoValida(h) {
  if (!oggetto(h) || !numero(h.L, 0, 10000) || !numero(h.M, 0, 10000)) return false;
  if (h.pen !== undefined && !GIOCATORI.has(h.pen)) return false;
  if (h.why !== undefined && !testo(h.why, 300)) return false;
  return true;
}

function partitaValida(m) {
  if (!oggetto(m) || !testo(m.id, 100) || !TIPI_PARTITA.has(m.kind)) return false;
  if (!numero(m.target, 1, 10000) || !Array.isArray(m.hands) || m.hands.length > 10000) return false;
  if (!m.hands.every(manoValida)) return false;
  if (m.first !== undefined && m.first !== null && !GIOCATORI.has(m.first)) return false;
  if (m.done !== undefined && typeof m.done !== 'boolean') return false;
  if (m.winner !== undefined && m.winner !== null && !GIOCATORI.has(m.winner)) return false;
  for (const campo of ['month', 'name', 'start', 'end']) {
    if (m[campo] !== undefined && m[campo] !== null && !testo(m[campo], 300)) return false;
  }
  if (m.kind === 'palio') {
    if (!oggetto(m.stakes) || !testo(m.stakes.L, 100) || !testo(m.stakes.M, 100)) return false;
  } else if (m.stakes !== undefined && !oggetto(m.stakes)) return false;
  return true;
}

function vocePalmaresValida(p) {
  if (!oggetto(p) || !testo(p.id, 100) || !['mese', 'trofeo'].includes(p.t)) return false;
  if (!GIOCATORI.has(p.owner) || !testo(p.at, 100)) return false;
  if (p.name !== undefined && !testo(p.name, 300)) return false;
  if (p.t === 'trofeo' && !testo(p.name, 300)) return false;
  if (!Array.isArray(p.log) || p.log.length > 10000) return false;
  return p.log.every((voce) => oggetto(voce)
    && (voce.d === undefined || testo(voce.d, 100))
    && (voce.why === undefined || testo(voce.why, 1000)));
}

function idUnici(lista) {
  return new Set(lista.map((x) => x.id)).size === lista.length;
}

// Dati salvabili: tutto lo stato tranne Annulla/Ripristina, che restano sul
// telefono e non devono viaggiare nel file.
export function datiBackup(stato) {
  const { undo, redo, ...dati } = stato || {};
  return copia(dati);
}

export function creaBackup(stato, adesso = new Date()) {
  return {
    app: 'scala40',
    tipo: 'backup',
    versione: 1,
    creatoIl: adesso.toISOString(),
    dati: datiBackup(stato),
  };
}

export function nomeFileBackup(adesso = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return 'scala40-backup-' + adesso.getFullYear() + '-' + p(adesso.getMonth() + 1) + '-' + p(adesso.getDate())
    + '-' + p(adesso.getHours()) + p(adesso.getMinutes()) + '.json';
}

// Accetta il file creato da questa funzione e, per prudenza, anche un file
// che contenga direttamente i dati. Rifiuta tutto il resto con un motivo
// leggibile: un ripristino sbagliato non deve mai passare in silenzio.
export function leggiBackup(contenuto) {
  let parsed;
  try { parsed = JSON.parse(contenuto); } catch { throw new Error('Il file non è un backup JSON leggibile.'); }

  let dati = parsed;
  let creatoIl = null;
  if (oggetto(parsed) && (parsed.app !== undefined || parsed.tipo !== undefined || parsed.dati !== undefined)) {
    if (parsed.app !== 'scala40' || parsed.tipo !== 'backup' || parsed.versione !== 1 || !oggetto(parsed.dati)) {
      throw new Error('Questo file non è un backup di Scala 40.');
    }
    dati = parsed.dati;
    creatoIl = testo(parsed.creatoIl, 100) ? parsed.creatoIl : null;
  }

  if (!oggetto(dati) || !Array.isArray(dati.matches) || !Array.isArray(dati.pal)) {
    throw new Error('Nel backup mancano partite o palmares.');
  }
  if (dati.matches.length > 10000 || dati.pal.length > 10000) {
    throw new Error('Il backup contiene troppi dati e non sembra di Scala 40.');
  }
  if (!dati.matches.every(partitaValida) || !idUnici(dati.matches)) {
    throw new Error('Nel backup ci sono partite non valide.');
  }
  if (!dati.pal.every(vocePalmaresValida) || !idUnici(dati.pal)) {
    throw new Error('Nel backup ci sono voci del palmares non valide.');
  }
  if (dati.rev !== undefined && !numero(dati.rev, 0, Number.MAX_SAFE_INTEGER)) {
    throw new Error('Nel backup la revisione dei dati non è valida.');
  }

  const puliti = copia(dati);
  delete puliti.undo;
  delete puliti.redo;
  return { dati: puliti, creatoIl, riepilogo: riepilogoBackup(puliti) };
}

export function riepilogoBackup(dati) {
  return {
    partite: dati.matches.length,
    mani: dati.matches.reduce((totale, m) => totale + m.hands.length, 0),
    palmares: dati.pal.length,
  };
}

function dataLeggibile(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' });
}

// getState: stato corrente dell'app. restore(dati): sostituisce i dati e salva.
// In sola lettura si può scaricare il backup, ma non ripristinarlo.
export function avviaBackup({ getState, restore, readOnly = false }) {
  const piede = document.querySelector('.invite-foot') || (() => {
    const f = document.createElement('footer');
    f.className = 'invite-foot';
    document.body.appendChild(f);
    return f;
  })();

  const pulsante = document.createElement('button');
  pulsante.type = 'button';
  pulsante.className = 'invite-btn backup-btn';
  pulsante.textContent = '💾 Backup';
  piede.appendChild(pulsante);

  let dialogo = null;
  let inAttesa = null;

  function messaggio(testoMessaggio, errore = false) {
    const el = dialogo?.querySelector('[data-backup-msg]');
    if (!el) return;
    el.textContent = testoMessaggio;
    el.classList.toggle('backup-errore', errore);
    el.hidden = !testoMessaggio;
  }

  async function scarica() {
    const adesso = new Date();
    const contenuto = JSON.stringify(creaBackup(getState(), adesso), null, 2);
    const nome = nomeFileBackup(adesso);
    const file = new File([contenuto], nome, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Backup Scala 40' });
        messaggio('Backup pronto: salvalo dove preferisci, per esempio in Drive o nei Download.');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    messaggio('Backup scaricato: ' + nome);
  }

  async function scegliFile(file) {
    inAttesa = null;
    dialogo.querySelector('[data-backup-conferma]').hidden = true;
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      messaggio('Il file è troppo grande per essere un backup di Scala 40.', true);
      return;
    }
    try {
      const letto = leggiBackup(await file.text());
      inAttesa = letto.dati;
      const quando = dataLeggibile(letto.creatoIl);
      dialogo.querySelector('[data-backup-riepilogo]').textContent =
        (quando ? 'Backup del ' + quando + '. ' : '')
        + letto.riepilogo.partite + ' partite, ' + letto.riepilogo.mani + ' mani e '
        + letto.riepilogo.palmares + ' voci nel palmares. '
        + 'Ripristinandolo, questi dati sostituiranno quelli attuali su entrambi i telefoni.';
      dialogo.querySelector('[data-backup-conferma]').hidden = false;
      messaggio('');
    } catch (e) {
      messaggio(e?.message || 'Non riesco a leggere questo backup.', true);
    }
  }

  function apri() {
    if (!dialogo) {
      dialogo = document.createElement('dialog');
      dialogo.className = 'novita-dialog backup-dialog';
      dialogo.setAttribute('aria-labelledby', 'backup-titolo');
      dialogo.innerHTML =
        '<div class="novita-head"><h2 id="backup-titolo">💾 Backup</h2>'
        + '<button type="button" class="novita-x" data-backup-chiudi aria-label="Chiudi il backup">✕</button></div>'
        + '<p>Scarica una copia di partite, mani e palmares. Il file non contiene il link della partita.</p>'
        + '<button type="button" class="btn wide" data-backup-scarica>Scarica backup</button>'
        + (readOnly
          ? '<p class="muted">In sola lettura puoi scaricare il backup, ma non ripristinarlo.</p>'
          : '<p>Per tornare a una copia precedente, scegli il file di backup: prima di sostituire i dati vedrai un riepilogo e dovrai confermare.</p>'
            + '<label class="btn wide backup-file">Scegli file di backup'
            + '<input type="file" accept="application/json,.json" data-backup-input hidden></label>'
            + '<div data-backup-conferma hidden><p data-backup-riepilogo></p>'
            + '<button type="button" class="btn wide backup-restore" data-backup-ripristina>Ripristina questi dati</button></div>')
        + '<p class="backup-msg" data-backup-msg role="status" hidden></p>'
        + '<button type="button" class="btn wide novita-ok" data-backup-chiudi>Chiudi</button>';
      document.body.appendChild(dialogo);
      dialogo.addEventListener('click', (e) => {
        if (e.target === dialogo || e.target.closest('[data-backup-chiudi]')) dialogo.close();
      });
      dialogo.querySelector('[data-backup-scarica]').addEventListener('click', () => {
        scarica().catch(() => messaggio('Non riesco a preparare il backup su questo telefono.', true));
      });
      const input = dialogo.querySelector('[data-backup-input]');
      if (input) input.addEventListener('change', () => {
        const file = input.files?.[0];
        input.value = '';
        scegliFile(file);
      });
      const ripristina = dialogo.querySelector('[data-backup-ripristina]');
      if (ripristina) ripristina.addEventListener('click', () => {
        if (!inAttesa) return;
        const dati = inAttesa;
        inAttesa = null;
        dialogo.close();
        restore(dati);
      });
    }
    inAttesa = null;
    const conferma = dialogo.querySelector('[data-backup-conferma]');
    if (conferma) conferma.hidden = true;
    messaggio('');
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
    dialogo.querySelector('[data-backup-scarica]')?.focus();
  }

  pulsante.addEventListener('click', apri);
}

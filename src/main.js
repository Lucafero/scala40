// Avvio: legge il codice della partita dal link, si collega a Firebase e avvia l'app.
import { initializeApp } from 'firebase/app';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { startApp } from './app.js';
import { avviaNovita } from './novita.js';
import SEED from './seed.json';

const firebaseConfig = {
  apiKey: 'AIzaSyA8O1yktVgans0148h63o7kmRlFwkexBeI',
  authDomain: 'viaggi-in-moto-be45b.firebaseapp.com',
  projectId: 'viaggi-in-moto-be45b',
  storageBucket: 'viaggi-in-moto-be45b.firebasestorage.app',
  messagingSenderId: '1017066358983',
  appId: '1:1017066358983:web:1e7e590a31776ba71d16e2',
};

const boot = document.getElementById('boot');
const say = (t) => { if (boot) boot.querySelector('p').textContent = t; };
const LSG = 's40-gioco', LSV = 's40-vedi', LSU = 's40-annulla';
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

// Il link d'invito è #g=CODICE (per scrivere) oppure #g=CODICE&vedi (solo per vedere).
// giaUsata va letto prima di salvare il codice del link: distingue chi usava
// già l'app (novità da mostrargli) dalla prima installazione.
const giaUsata = !!ls.get(LSG);
const h = new URLSearchParams(location.hash.slice(1));
let g = h.get('g');
if (g) {
  ls.set(LSG, g);
  ls.set(LSV, h.has('vedi') ? '1' : '0');
  history.replaceState(null, '', location.pathname);
} else g = ls.get(LSG);
const view = ls.get(LSV) === '1';

if (!g || g.length < 16) {
  say('Per entrare apri il link che ti è stato mandato su WhatsApp.');
} else {
  const app = initializeApp(firebaseConfig);
  const fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  const ref = doc(fs, 'scala40', g);
  let started = false, remoteCb = null;

  const save = (S) => {
    const { undo, redo, ...data } = S;
    ls.set(LSU + g, JSON.stringify({ undo: undo || [], redo: redo || [] }));
    setDoc(ref, data).catch((e) => console.error(e));
  };

  // Condivisione delle immagini: menu Condividi del telefono, altrimenti download.
  const D = {
    async save({ filename, data }) {
      const file = new File([data], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'Scala 40' }); return { status: 'saved' }; } catch (e) { throw { code: e && e.name === 'AbortError' ? 'declined' : 'unavailable' }; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(data); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      return { status: 'saved' };
    },
  };

  const start = (d) => {
    started = true;
    let u = {}; try { u = JSON.parse(ls.get(LSU + g) || '{}'); } catch {}
    d.undo = u.undo || []; d.redo = u.redo || [];
    if (boot) boot.remove();
    startApp({ state: d, readOnly: view, save, D, onRemote: (cb) => { remoteCb = cb; } });
  };

  onSnapshot(ref, { includeMetadataChanges: true }, (s) => {
    document.documentElement.dataset.sync = s.metadata.hasPendingWrites ? 'attesa' : s.metadata.fromCache ? 'offline' : 'ok';
    if (!s.exists()) {
      if (s.metadata.fromCache) return; // aspettiamo la risposta del server
      if (!view && !started) { setDoc(ref, SEED).catch((e) => { console.error(e); say('Non riesco a creare la partita: controlla la connessione.'); }); }
      else if (!started) say('La partita non è ancora stata creata: aspetta che Luca apra l\'app.');
      return;
    }
    const d = s.data();
    if (!started) { start(d); return; }
    if (s.metadata.hasPendingWrites) return; // è una nostra modifica non ancora arrivata
    if (remoteCb) remoteCb(d);
  }, (e) => { console.error(e); if (!started) say('Non riesco a leggere i dati: controlla la connessione.'); });
}

// Pulsante nuova versione + schermata Novità: parte sempre, anche prima
// dell'accesso alla partita; le novità aspettano la prima apertura sicura.
avviaNovita({ giaUsata });

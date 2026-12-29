// Test mirati: confronto versione, una sola volta, rilettura, momento sicuro,
// aggiornamento mai automatico, coerenza della copia pubblicata in docs/.
// Solo codice e dati finti: nessuna partita vera, nessun Firebase.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VERSIONE, NOVITA, verNum, novitaDaMostrare, momentoSicuro } from '../src/novita.js';

const leggi = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('elenco novità: versione corrente in cima, versioni in ordine decrescente', () => {
  assert.equal(NOVITA[0].v, VERSIONE);
  for (let i = 1; i < NOVITA.length; i++) assert.ok(verNum(NOVITA[i - 1].v) > verNum(NOVITA[i].v));
  for (const n of NOVITA) {
    assert.ok(n.data && n.cose.length > 0);
    for (const c of n.cose) assert.ok(c.trim().length > 10);
  }
});

test('confronto versione: mostra solo le voci più nuove di quella vista', () => {
  assert.deepEqual(novitaDaMostrare('1.0', true).map((n) => n.v), NOVITA.filter((n) => verNum(n.v) > verNum('1.0')).map((n) => n.v));
  assert.deepEqual(novitaDaMostrare('0.9', true).map((n) => n.v), NOVITA.map((n) => n.v));
});

test('una sola volta: con la versione corrente già vista non compare niente', () => {
  assert.deepEqual(novitaDaMostrare(VERSIONE, true), []);
  assert.deepEqual(novitaDaMostrare(VERSIONE, false), []);
  // versione segnata più nuova (copia vecchia riaperta): niente schermata
  assert.deepEqual(novitaDaMostrare('99.0', true), []);
});

test('chi usava già l’app senza segno vede anche i pulsanti invito del 24 dicembre', () => {
  const voci = novitaDaMostrare(null, true);
  assert.deepEqual(voci.map((n) => n.v), NOVITA.map((n) => n.v));
  const invito = voci.find((n) => n.v === '1.0');
  assert.match(invito.cose.join(' '), /Invita Michela/);
  assert.match(invito.cose.join(' '), /Solo lettura/);
  assert.match(voci.find((n) => n.v === '1.1').cose.join(' '), /Nuova versione disponibile/);
});

test('prima installazione: solo l’ultima voce, niente elenco storico', () => {
  assert.deepEqual(novitaDaMostrare(null, false).map((n) => n.v), [VERSIONE]);
  assert.deepEqual(novitaDaMostrare('spazzatura', false).map((n) => n.v), [VERSIONE]);
});

test('momento sicuro: rimanda durante punti, penalità, correzione, conferma, modale', () => {
  const libero = {
    nascosta: false, avvio: false, modale: false, penalita: false,
    correzione: false, conferma: false, campoAFuoco: false, puntiScritti: false,
  };
  assert.equal(momentoSicuro(libero), true);
  for (const k of Object.keys(libero)) {
    assert.equal(momentoSicuro({ ...libero, [k]: true }), false, k);
  }
});

test('aggiornamento mai automatico: niente skipWaiting silenzioso, solo al tocco', () => {
  const sw = leggi('public/sw.js');
  const install = sw.match(/addEventListener\('install'[\s\S]*?\n\}\);/)[0];
  assert.ok(!install.includes('skipWaiting'), 'install non deve attivare la copia nuova da solo');
  assert.match(sw, /addEventListener\('message'/);
  assert.match(sw, /SKIP_WAITING/);
  const novita = leggi('src/novita.js');
  // il ricaricamento sta solo nel gestore del tocco sul pulsante
  assert.match(novita, /pulsante\.addEventListener\('click'/);
  assert.match(novita, /postMessage\(\{ type: 'SKIP_WAITING' \}\)/);
  // ogni location.reload sta dopo il gestore del tocco, mai nel controllo periodico
  const tocco = novita.indexOf("pulsante.addEventListener('click'");
  const controllo = novita.indexOf('async function controllaAggiornamento');
  for (const m of novita.matchAll(/location\.reload/g)) {
    assert.ok(m.index > tocco && m.index < controllo, 'reload solo al tocco');
  }
});

test('controllo aggiornamento: apertura, ritorno in primo piano, ogni 30 minuti', () => {
  const novita = leggi('src/novita.js');
  assert.match(novita, /visibilitychange/);
  assert.match(novita, /addEventListener\('focus', controllaAggiornamento\)/);
  assert.match(novita, /addEventListener\('pageshow', controllaAggiornamento\)/);
  assert.match(novita, /30 \* 60 \* 1000/);
  assert.match(novita, /Nuova versione disponibile · tocca per aggiornare/);
  // rilettura dal fondo pagina, anche in sola lettura
  assert.match(novita, /Novità delle versioni/);
  assert.match(novita, /apriNovita\(NOVITA, false\)/);
});

test('coerenza docs/: stessa versione di build in index, sw e app.js', () => {
  const index = leggi('docs/index.html');
  const sw = leggi('docs/sw.js');
  const mia = index.match(/name="app-version" content="([^"]+)"/);
  assert.ok(mia, 'meta app-version in docs/index.html');
  assert.ok(!mia[1].startsWith('__'), 'versione di build sostituita');
  assert.ok(index.includes('app.js?v=' + mia[1]), 'app.js con la stessa versione');
  assert.ok(sw.includes("const VERSION = '" + mia[1] + "'"), 'sw.js con la stessa versione');
  assert.ok(!sw.match(/addEventListener\('install'[\s\S]*?\n\}\);/)[0].includes('skipWaiting'));
  const app = leggi('docs/app.js');
  assert.ok(app.includes('Nuova versione disponibile'), 'pulsante nella copia pubblicata');
  // nel bundle minificato le lettere accentate sono escape (Novit\xE0)
  assert.ok(app.includes('delle versioni') && app.includes('s40-novita-vista'), 'rilettura nella copia pubblicata');
  assert.ok(app.includes('SKIP_WAITING'), 'attivazione solo al tocco nella copia pubblicata');
  assert.ok(app.includes('Invita Michela'), 'pulsanti invito ancora presenti');
  assert.ok(index.includes('Invita Michela') && index.includes('Solo lettura'));
  assert.ok(app.includes('Scarica backup') && app.includes('Ripristina questi dati'), 'pulsante Backup nella copia pubblicata');
});

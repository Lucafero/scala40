import test from 'node:test';
import assert from 'node:assert/strict';
import { creaBackup, leggiBackup, nomeFileBackup, riepilogoBackup } from '../src/backup.js';

const stato = () => ({
  rev: 42,
  matches: [
    {
      id: 'm1', kind: 'meta1', month: '2026-12', target: 201, first: 'L',
      hands: [{ L: 12, M: 0 }, { L: 0, M: 25, pen: 'M', why: 'Penalità' }],
      start: '2026-12-01', done: false,
    },
    {
      id: 'p1', kind: 'palio', target: 251, first: 'M',
      stakes: { L: 'm2605', M: 'm2606' }, hands: [{ L: 0, M: 4 }],
      start: '2026-12-02', done: true, winner: 'L', end: '2026-12-03',
    },
  ],
  pal: [
    { id: 'm2605', t: 'mese', at: '2026-05', owner: 'L', log: [] },
    { id: 't1', t: 'trofeo', name: 'Coppa', at: '2026-06', owner: 'M', log: [{ d: '2026-06-01', why: 'Vinto' }] },
  ],
  undo: [{ label: 'vecchia azione', s: '{}' }],
  redo: [{ label: 'altra azione', s: '{}' }],
});

test('il backup contiene i dati ma non Annulla/Ripristina né codici', () => {
  const backup = creaBackup(stato(), new Date('2026-12-29T15:30:00.000Z'));
  assert.equal(backup.app, 'scala40');
  assert.equal(backup.tipo, 'backup');
  assert.equal(backup.creatoIl, '2026-12-29T15:30:00.000Z');
  assert.equal(backup.dati.rev, 42);
  assert.equal(backup.dati.matches.length, 2);
  assert.equal('undo' in backup.dati, false);
  assert.equal('redo' in backup.dati, false);
  assert.equal(JSON.stringify(backup).includes('s40-gioco'), false);
});

test('un backup scaricato si rilegge identico, con riepilogo', () => {
  const originale = stato();
  const letto = leggiBackup(JSON.stringify(creaBackup(originale)));
  const { undo, redo, ...attesi } = originale;
  assert.deepEqual(letto.dati, attesi);
  assert.deepEqual(letto.riepilogo, { partite: 2, mani: 3, palmares: 2 });
  assert.deepEqual(riepilogoBackup(letto.dati), letto.riepilogo);
});

test('accetta anche i soli dati, togliendo Annulla/Ripristina', () => {
  const letto = leggiBackup(JSON.stringify(stato()));
  assert.equal(letto.creatoIl, null);
  assert.equal('undo' in letto.dati, false);
  assert.equal('redo' in letto.dati, false);
});

test('rifiuta file che non sono backup di Scala 40', () => {
  assert.throws(() => leggiBackup('non json'), /non è un backup JSON/);
  assert.throws(() => leggiBackup('{"app":"altro","tipo":"backup","versione":1,"dati":{}}'), /non è un backup di Scala 40/);
  assert.throws(() => leggiBackup('{"matches":[]}'), /mancano partite o palmares/);
});

test('rifiuta partite o palmares malformati', () => {
  const partitaRotta = stato();
  partitaRotta.matches[0].hands[0].L = -1;
  assert.throws(() => leggiBackup(JSON.stringify(partitaRotta)), /partite non valide/);

  const duplicata = stato();
  duplicata.matches[1].id = duplicata.matches[0].id;
  assert.throws(() => leggiBackup(JSON.stringify(duplicata)), /partite non valide/);

  const palmaresRotto = stato();
  palmaresRotto.pal[0].owner = 'X';
  assert.throws(() => leggiBackup(JSON.stringify(palmaresRotto)), /palmares non valide/);
});

test('il nome del file porta data e ora', () => {
  assert.equal(nomeFileBackup(new Date(2026, 11, 29, 16, 5)), 'scala40-backup-2026-12-29-1605.json');
});

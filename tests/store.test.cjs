'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeChar } = require('./helpers.cjs');
const G = globalThis;

function freshStore() {
  return G.DND_STORE.createStore(G.DND_STORE.createLocalAdapter(G.DND_STORE.memoryStorage()));
}

test('salvar, listar, buscar e remover', async () => {
  const s = freshStore();
  const c = makeChar({ name: 'Ayla' });
  await s.save(c);
  assert.equal((await s.list()).length, 1);
  assert.equal((await s.get(c.id)).name, 'Ayla');
  await s.save({ ...c, name: 'Ayla II' });
  assert.equal((await s.list()).length, 1);
  assert.equal((await s.get(c.id)).name, 'Ayla II');
  await s.remove(c.id);
  assert.equal((await s.list()).length, 0);
});

test('exportar e importar JSON (ids repetidos ganham novo id)', async () => {
  const s = freshStore();
  const a = await s.save(makeChar({ name: 'A' }));
  const json = s.exportJSON([a]);
  const imported = await s.importJSON(json);
  assert.equal(imported.length, 1);
  assert.notEqual(imported[0].id, a.id);
  assert.equal((await s.list()).length, 2);
  const single = await s.importJSON(JSON.stringify(makeChar({ name: 'Solto' })));
  assert.equal(single[0].name, 'Solto');
  await assert.rejects(() => s.importJSON('{"foo":1}'));
});

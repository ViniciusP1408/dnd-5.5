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

// fichas de exemplo dos 12 Escolhidos de Grand Chase (20/12)
test('fichas de exemplo: 16 (12 Escolhidos + Dio, Zero, Lire e Ryan), nível 3, sem escolhas pendentes', () => {
  require('../scripts/content/exemplos.js');
  const ex = G.DND_EXAMPLES;
  assert.equal(ex.length, 16);
  assert.equal(new Set(ex.map((c) => c.id)).size, 16);
  for (const c of ex) {
    assert.equal(c.level, 3, c.name);
    assert.deepEqual(G.DND_CHARACTER.validate(c).map((i) => i.msg), [], c.name);
  }
});

test('fichas de exemplo entram uma vez; excluída não volta; restaurar devolve', async () => {
  const mem = G.DND_STORE.memoryStorage();
  const s = G.DND_STORE.createStore(G.DND_STORE.createLocalAdapter(mem));
  const ex = G.DND_EXAMPLES;
  assert.equal(G.DND_STORE.seedExamples(ex, { storage: mem }), 16);
  assert.equal((await s.list()).length, 16);
  const first = await s.get(ex[0].id);
  first.state.hp = 1;
  await s.save(first);
  await s.remove(ex[1].id);
  assert.equal(G.DND_STORE.seedExamples(ex, { storage: mem }), 0);
  assert.equal((await s.list()).length, 15);
  assert.equal((await s.get(ex[0].id)).state.hp, 1);
  assert.equal(G.DND_STORE.seedExamples(ex, { storage: mem, restore: true }), 16);
  assert.equal((await s.list()).length, 16);
  assert.equal((await s.get(ex[0].id)).state.hp, null);
});

test('ficha de exemplo já salva sem imagem recebe a imagem nova uma vez, sem perder o que mudou', async () => {
  const mem = G.DND_STORE.memoryStorage();
  const s = G.DND_STORE.createStore(G.DND_STORE.createLocalAdapter(mem));
  const ex = G.DND_EXAMPLES[0];
  G.DND_STORE.seedExamples([{ ...ex, portrait: '' }], { storage: mem });
  const old = await s.get(ex.id);
  old.state.hp = 3;
  await s.save(old);
  G.DND_STORE.seedExamples([ex], { storage: mem });
  const now = await s.get(ex.id);
  assert.equal(now.portrait, ex.portrait);
  assert.equal(now.state.hp, 3);
  now.portrait = '';
  await s.save(now);
  G.DND_STORE.seedExamples([ex], { storage: mem });
  assert.equal((await s.get(ex.id)).portrait, '');
});

test('ficha de exemplo com revisão nova se atualiza sozinha (sem Restaurar); a mesma revisão mantém o que foi mexido', async () => {
  const mem = G.DND_STORE.memoryStorage();
  const s = G.DND_STORE.createStore(G.DND_STORE.createLocalAdapter(mem));
  const ex = G.DND_EXAMPLES.find((c) => c.id === 'gc-zero');
  assert.ok(ex.exampleRev);
  // cópia antiga, de antes das revisões (sem exampleRev): é trocada
  G.DND_STORE.seedExamples([{ ...ex, exampleRev: undefined, classId: 'bruxo' }], { storage: mem });
  assert.equal((await s.get(ex.id)).classId, 'bruxo');
  assert.equal(G.DND_STORE.seedExamples([ex], { storage: mem }), 1);
  assert.equal((await s.get(ex.id)).classId, 'guerreiro');
  // jogando com a ficha: salvar mantém a revisão, e recarregar o site não apaga o que mudou
  const cur = await s.get(ex.id);
  cur.state.hp = 5;
  await s.save(cur);
  assert.equal((await s.get(ex.id)).exampleRev, ex.exampleRev);
  assert.equal(G.DND_STORE.seedExamples([ex], { storage: mem }), 0);
  assert.equal((await s.get(ex.id)).state.hp, 5);
  // excluída continua excluída mesmo com revisão nova
  await s.remove(ex.id);
  G.DND_STORE.seedExamples([{ ...ex, exampleRev: 'outra' }], { storage: mem });
  assert.equal(await s.get(ex.id), null);
});

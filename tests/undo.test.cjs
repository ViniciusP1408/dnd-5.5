'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
require('../scripts/rules/undo.js');
const { criar } = globalThis.DND_UNDO;
const ficha = () => ({ id: 'x', level: 3, portrait: 'img1', items: [], state: { hp: 20, slotsUsed: {}, rollLog: [] } });

test('desfazer: cada ação volta sozinha, o mesmo grupo volta junto', () => {
  const u = criar();
  let c = ficha();
  u.comecar(c);
  c.state.hp = 15; u.marcar(c, 1);
  c.state.slotsUsed = { 1: 1 }; u.marcar(c, 1);
  c.state.hp = 9; u.marcar(c, 2);
  assert.equal(u.tamanho, 2);
  assert.equal(u.nome(), 'PV 15 → 9');
  let r = u.desfazer(['rolagem']);
  assert.equal(r.ficha.state.hp, 15);
  assert.deepEqual(r.ficha.state.rollLog, ['rolagem']);
  assert.equal(r.ficha.portrait, 'img1');
  u.comecar(r.ficha);
  r = u.desfazer([]);
  assert.equal(r.ficha.state.hp, 20);
  assert.deepEqual(r.ficha.state.slotsUsed, {});
  assert.equal(u.desfazer([]), null);
});

test('desfazer: rolagem não conta, ida e volta no mesmo grupo some, imagem volta', () => {
  const u = criar(2);
  const c = ficha();
  u.comecar(c);
  c.state.rollLog.push(1); u.marcar(c, 1);
  assert.equal(u.tamanho, 0);
  c.state.hp = 1; u.marcar(c, 2);
  c.state.hp = 20; u.marcar(c, 2);
  assert.equal(u.tamanho, 0);
  c.portrait = 'img2'; u.marcar(c, 3, 'imagem do personagem');
  assert.equal(u.nome(), 'imagem do personagem');
  assert.equal(u.desfazer([]).ficha.portrait, 'img1');
  u.comecar(c);
  for (let i = 1; i < 6; i++) { c.state.hp = i; u.marcar(c, 10 + i); }
  assert.equal(u.tamanho, 2);
});

test('imagens usadas pelos efeitos e pelo Despertar existem', () => {
  for (const f of ['scripts/ui/golpes.js', 'scripts/ui/estados.js', 'scripts/ui/despertar.js', 'styles/estados.css']) {
    const s = fs.readFileSync(path.join(raiz, f), 'utf8');
    for (const [, p] of s.matchAll(/(images\/[\w./-]+\.(?:webp|png))/g)) assert.ok(fs.existsSync(path.join(raiz, p)), f + ': ' + p);
    for (const [, p] of s.matchAll(/IMG \+ '([\w-]+\.webp)'/g)) assert.ok(fs.existsSync(path.join(raiz, 'images/golpes', p)), p);
  }
});

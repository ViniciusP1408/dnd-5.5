'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./helpers.cjs');
require(path.join(ROOT, 'scripts/core/nav.js'));
const { anterior, telaMae, contigua } = globalThis.DND_NAV;
const p = (url, x) => ({ url, ...x });

test('Voltar vai para a parada anterior', () => {
  assert.equal(anterior([p('a'), p('b'), p('c')], 2), 1);
  assert.equal(anterior([p('a')], 0), -1);
});
test('Voltar não cai no criador depois de salvar, nem na mesma ficha', () => {
  assert.equal(anterior([p('personagens'), p('criador', { pular: true }), p('ficha')], 2), 0);
  assert.equal(anterior([p('personagens'), p('ficha'), p('criador', { pular: true }), p('ficha')], 3), 0);
});
test('sem caminho guardado, volta para a tela que contém esta', () => {
  assert.equal(telaMae('http://x/index.html'), null);
  assert.equal(telaMae('http://x/'), null);
  assert.equal(telaMae('http://x/ficha.html?id=7'), 'personagens.html');
  assert.equal(telaMae('http://x/criador.html'), 'personagens.html');
  assert.equal(telaMae('http://x/criador.html?id=7'), 'ficha.html?id=7');
  assert.equal(telaMae('http://x/compendio.html#magias/bola-de-fogo'), 'compendio.html#magias');
  assert.equal(telaMae('http://x/compendio.html#magias'), 'index.html');
  assert.equal(telaMae('http://x/grandchase.html#armas/vajra'), 'grandchase.html#armas');
});
test('parada que veio de fora do site não usa o histórico do navegador', () => {
  assert.equal(contigua([p('a'), p('b'), p('c')], 2, 0), true);
  assert.equal(contigua([p('a'), p('b', { solta: true }), p('c')], 2, 0), false);
});
test('todas as páginas carregam a navegação', () => {
  for (const { file } of require(path.join(ROOT, 'tools/build-pages.cjs')).PAGES) assert.ok(fs.readFileSync(path.join(ROOT, file), 'utf8').includes('scripts/core/nav.js'), file);
});

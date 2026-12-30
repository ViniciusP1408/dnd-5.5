'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const raiz = path.join(__dirname, '..');
require('./helpers.cjs');
require('../scripts/content/homebrew.js');
const { items, artifact } = globalThis.DND_HOMEBREW;

// carrega a tabela sem navegador: só os dados interessam
const w = { DND_GCVFX: {}, DND_GOLPES: { util: { TIPOS: new Proxy({}, { get: () => ({ src: '' }) }) }, ARMAS: {} }, document: {} };
w.window = w;
vm.runInNewContext(fs.readFileSync(path.join(raiz, 'scripts/ui/golpes-armas.js'), 'utf8'), w);
const { ARMAS, GOLPES, MOV } = w.DND_GOLPES.CENAS;
const HOLY = [...fs.readFileSync(path.join(raiz, 'scripts/ui/golpes.js'), 'utf8').match(/golpes: \{(.+)\},\n/)[1].matchAll(/'?([a-z-]+)'?: \{/g)].map((m) => m[1]);
// sem cena de propósito: efeito que dura, ajudante, e o golpe do Jin que já tem vídeo e fala
const SEM = ['armadura', 'maldicao', 'kormet', 'punhos-ceu-terra'];

test('todo golpe de dano com nome tem cena da arma', () => {
  for (const id of Object.keys(items)) {
    const cenas = id === 'luz-de-serdin' ? HOLY : Object.keys(GOLPES[id] || {});
    const poderes = artifact(id, 20).powers;
    for (const p of poderes) {
      if (!p.roll || p.awaken || SEM.includes(p.id)) continue;
      const r = p.roll(20, 6, { pb: 6 });
      if (r.kind && r.kind !== 'dano') continue;
      assert.ok(cenas.includes(p.id), id + ': falta ' + p.id);
    }
    for (const g of cenas) assert.ok(poderes.some((p) => p.id === g), id + ': golpe inexistente ' + g);
  }
});

test('cenas usam movimentos, tipos e imagens que existem', () => {
  const tipos = [...fs.readFileSync(path.join(raiz, 'scripts/ui/golpes.js'), 'utf8').matchAll(/^    ([a-z]+): \{ src:/gm)].map((m) => m[1]);
  for (const [id, gs] of Object.entries(GOLPES)) {
    assert.ok(fs.existsSync(path.join(raiz, ARMAS[id].src)), ARMAS[id].src);
    assert.ok(fs.existsSync(path.join(raiz, 'images/golpes/heroi-' + ARMAS[id].heroi + '.webp')), ARMAS[id].heroi);
    for (const [g, d] of Object.entries(gs)) {
      assert.ok(MOV.includes(d.mov), g);
      if (d.tipo) assert.ok(tipos.includes(d.tipo), g + ' ' + d.tipo);
    }
  }
});

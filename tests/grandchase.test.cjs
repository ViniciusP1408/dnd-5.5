'use strict';
// Seção Grand Chase (27/12): os dados precisam apontar para coisas que existem no site
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.join(__dirname, '..');
const W = {};
W.window = W;
W.globalThis = W;
vm.createContext(W);
const carregar = (f) => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), W, { filename: f });
const pagina = fs.readFileSync(path.join(ROOT, 'grandchase.html'), 'utf8');
for (const m of pagina.matchAll(/<script[^>]+src="(scripts\/(?:catalogs|rules|content)\/[^"]+)"/g)) carregar(m[1]);
const GC = W.DND_GC;
const existe = (f) => fs.existsSync(path.join(ROOT, f));

test('cada herói tem arma de quatro estágios, ficha de exemplo e imagens', () => {
  assert.equal(GC.HEROIS.length, 16);
  assert.equal(new Set(GC.HEROIS.map((h) => h.arma)).size, 16);
  for (const h of GC.HEROIS) {
    const arma = W.DND_HOMEBREW.items[h.arma];
    assert.ok(arma, h.id + ' sem arma');
    assert.equal(arma.stages.length, 4, h.id);
    assert.ok(existe(arma.image + '.webp'), arma.image);
    const ficha = W.DND_EXAMPLES.find((e) => e.id === h.ficha);
    assert.ok(ficha, h.ficha);
    assert.equal(GC.heroiDaFicha(ficha), h, 'a ficha escolhe o visual do próprio herói');
    for (const k of ['arteSrc', 'rosto', 'explosao', 'particulas', 'circulo']) assert.ok(existe(h[k]), h.id + ' ' + h[k]);
  }
});

test('toda classe, subclasse e espécie do site tem selo próprio', () => {
  const selos = [
    ...W.DND_CLASSES.map((c) => GC.selo('classe', c.id)),
    ...W.DND_CLASSES.flatMap((c) => c.subclasses.map((s) => GC.selo('subclasse', s.id) || assert.fail(s.id))),
    ...W.DND_SPECIES.map((s) => GC.selo('especie', s.id) || assert.fail(s.id)),
  ];
  assert.ok(selos.every((s) => s && existe(s.src)));
  assert.equal(new Set(selos.map((s) => [s.src, s.col, s.lin].join())).size, selos.length);
  for (const c of W.DND_CLASSES) assert.ok(GC.heroi(GC.FX_CLASSE[c.id]), c.id);
  for (const s of W.DND_SPECIES) assert.ok(GC.heroi(GC.FX_ESPECIE[s.id]), s.id);
});

test('ficha comum não recebe o visual e os lugares apontam para heróis reais', () => {
  assert.equal(GC.heroiDaFicha({ id: 'abc', items: [] }), null);
  for (const l of GC.LUGARES) {
    assert.ok(existe(l.img), l.img);
    for (const id of l.herois) assert.ok(GC.heroi(id), id);
  }
});

test('todo áudio citado nas cenas de Despertar está na pasta', () => {
  const codigo = fs.readFileSync(path.join(ROOT, 'scripts/ui/despertar.js'), 'utf8');
  const arquivos = [...codigo.matchAll(/'([^'\n]+\.ogg)'/g)].map((m) => m[1]);
  assert.ok(arquivos.length >= 17, 'áudios: ' + arquivos.length);
  for (const a of arquivos) assert.ok(existe('sounds/falas/' + a), a);
});

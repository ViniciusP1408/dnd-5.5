'use strict';
// Carrega catálogos e regras no globalThis, como o navegador faz com <script>.
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
{
  const m = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) } });
}
for (const f of ['classes', 'species', 'backgrounds', 'feats', 'spells', 'equipment', 'rules']) require(path.join(ROOT, 'scripts/catalogs', f + '.js'));
for (const f of ['core', 'class-core', 'species-core', 'inventory', 'dice', 'spell-auto', 'summon', 'character']) require(path.join(ROOT, 'scripts/rules', f + '.js'));
require(path.join(ROOT, 'scripts/content/homebrew.js'));
require(path.join(ROOT, 'scripts/core/store.js'));

function makeChar(over) {
  const CH = globalThis.DND_CHARACTER;
  return CH.normalize(Object.assign(CH.blank(), { baseScores: { for: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 } }, over || {}));
}
module.exports = { ROOT, makeChar };

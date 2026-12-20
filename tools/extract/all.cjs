'use strict';
// Gera todos os catálogos a partir de fontes/phb55-raw.txt.
// Uso: node tools/extract/all.cjs
for (const m of ['spells', 'feats', 'classes', 'origins', 'rules', 'gear']) {
  try {
    require('./' + m + '.cjs').run();
  } catch (e) {
    if (e.code === 'MODULE_NOT_FOUND' && String(e.message).includes(m)) continue;
    throw e;
  }
}

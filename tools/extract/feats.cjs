'use strict';
const { loadLines, cleanSlice, findLine, writeCatalog, slug, reflow, splitTitle } = require('./source.cjs');

const HEAD = /^Talento (de Origem|Geral|de Estilo de Luta|de Dádiva Épica)(?: \(Pré-requisito: (.+)\))?$/;
const CATEGORY = { 'de Origem': 'origem', Geral: 'geral', 'de Estilo de Luta': 'estilo-de-luta', 'de Dádiva Épica': 'dadiva-epica' };

function run() {
  const lines = loadLines();
  const start = findLine(lines, /^Talentos de Origem$/, 14000);
  const end = findLine(lines, /^Cap(í|i)tulo 6$|^CAPÍTULO 6$|^Equipamento$/, start);
  const body = cleanSlice(lines, start, end > 0 ? end : start + 700);
  const heads = [];
  for (let i = 1; i < body.length; i++) if (HEAD.test(body[i])) heads.push(i);
  const feats = [];
  for (let h = 0; h < heads.length; h++) {
    const i = heads[h];
    const m = body[i].match(HEAD);
    const stop = h + 1 < heads.length ? heads[h + 1] - 1 : body.length;
    let blockLines = body.slice(i + 1, stop);
    // remove cabeçalhos de seção que sobram no fim do bloco
    blockLines = blockLines.filter((l) => !/^Talentos (de Origem|Gerais|de Estilo de Luta|de Dádiva Épica)$/.test(l) && !/^Estes talentos estão na categoria/.test(l));
    const paras = reflow(blockLines);
    const benefits = paras.map(splitTitle);
    const name = body[i - 1].replace(/\*$/, '');
    feats.push({
      id: slug(name),
      name,
      category: CATEGORY[m[1]],
      prerequisite: m[2] || null,
      repeatable: benefits.some((b) => b.title === 'Repetível'),
      benefits,
    });
  }
  const out = writeCatalog('feats.js', 'DND_FEATS', feats);
  console.log(`Talentos: ${feats.length} → ${out}`);
}

if (require.main === module) run();
module.exports = { run };

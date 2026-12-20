'use strict';
const { loadLines, cleanSlice, findLine, paragraphs, writeCatalog, slug } = require('./source.cjs');
const { applyTables, readJSON } = require('./tabelas.cjs');
const { applyCreatures } = require('./fichas.cjs');
const { applySpellFigures } = require('./ilustracoes.cjs');

const SCHOOLS = 'Abjuração|Adivinhação|Encantamento|Evocação|Ilusão|Invocação|Necromancia|Transmutação';
const HEAD = new RegExp(`^(?:([1-9])[º°] Círculo, (${SCHOOLS})|Truque de (${SCHOOLS})) \\(([^)]+)\\)\\s*(.*)$`);
const DURATION =
  /^(Instantânea|Concentração, até \d+ (?:rodadas?|minutos?|horas?|dias?)|Até ser dissipada(?: ou ativada| ou acionada)?|Especial|Até \d+ (?:minutos?|horas?)|\d+ (?:rodadas?|minutos?|horas?|dias?))/;

function parseFields(s) {
  const m = s.match(/^Tempo de Conjuração: (.+?) Alcance: (.+?) Componentes?: (.+?) Duração: (.*)$/);
  if (!m) return null;
  const [, time, range, comps, rest] = m;
  const d = rest.match(DURATION);
  const duration = d ? d[1] : rest.split(/(?<=[a-zá])\s(?=[A-ZÀ-Ú])/)[0];
  const after = rest.slice(duration.length).trim();
  return { time: time.trim(), range: range.trim(), components: comps.trim(), duration: duration.trim(), after };
}

/**
 * Palavra partida na virada de coluna/página ("altere o está-" + "gio em um…") volta a ser uma palavra só.
 * Só junta quando a linha seguinte começa com minúscula (continuação da frase); "bem-su-" + "cedido" = "bem-sucedido".
 */
function joinBrokenWords(paras) {
  const out = [];
  for (const p of paras) {
    const prev = out[out.length - 1];
    if (prev && /[a-zà-ú]-$/.test(prev) && /^[a-zà-ú]/.test(p)) out[out.length - 1] = prev.slice(0, -1) + p;
    else out.push(p);
  }
  return out;
}

function run() {
  const lines = loadLines();
  const start = findLine(lines, /^Descrições da Magias$/);
  const end = findLine(lines, /^APÊNDICE A$/, start);
  const body = cleanSlice(lines, start + 2, end);

  // Localiza índices dos cabeçalhos
  const heads = [];
  for (let i = 1; i < body.length; i++) if (HEAD.test(body[i])) heads.push(i);

  const spells = [];
  for (let h = 0; h < heads.length; h++) {
    const i = heads[h];
    const name = body[i - 1];
    const stop = h + 1 < heads.length ? heads[h + 1] - 1 : body.length;
    const m = body[i].match(HEAD);
    const level = m[1] ? Number(m[1]) : 0;
    const school = m[2] || m[3];
    const classes = m[4].split(',').map((c) => c.trim());
    // campos: podem estar no restante desta linha ou nas linhas seguintes (até achar "Duração:")
    let fieldText = m[5] || '';
    let j = i + 1;
    while (!/Duração:/.test(fieldText) && j < stop) fieldText += (fieldText ? ' ' : '') + body[j++];
    // a duração pode quebrar linha ("Concentração, até 1" / "minuto")
    let f = parseFields(fieldText.replace(/\s+/g, ' '));
    if (f && /^Concentração, até \d+$|^Até ser$/.test(f.duration) && j < stop) {
      fieldText += ' ' + body[j++];
      f = parseFields(fieldText.replace(/\s+/g, ' '));
    }
    if (!f) {
      console.warn('Campos não reconhecidos:', name, '|', fieldText.slice(0, 120));
      continue;
    }
    const descLines = [];
    if (f.after) descLines.push(f.after);
    // Cada linha do corpo vira um parágrafo (o pdftotext separa parágrafos por linha)
    for (let k = j; k < stop; k++) descLines.push(body[k]);
    const paras = joinBrokenWords(descLines.filter(Boolean).map((p) => p.replace(/\s+/g, ' ').trim()));
    let higher = null;
    let cantrip = null;
    const text = [];
    for (const p of paras) {
      if (/^Usando um Espaço de Magia de Círculo Superior\./.test(p)) higher = p.replace(/^Usando um Espaço de Magia de Círculo Superior\.\s*/, '');
      else if (/^Aprimoramento de Truque\./.test(p)) cantrip = p.replace(/^Aprimoramento de Truque\.\s*/, '');
      else text.push(p);
    }
    const ritual = /Ritual/.test(f.time);
    const concentration = /^Concentração/.test(f.duration);
    spells.push({
      id: slug(name),
      name,
      level,
      school,
      classes,
      castingTime: f.time,
      ritual,
      range: f.range,
      components: f.components,
      duration: f.duration,
      concentration,
      text,
      higherLevels: higher,
      cantripUpgrade: cantrip,
    });
  }
  // fichas de criatura das magias de invocação (ver fichas.cjs); antes das tabelas, que guardam posição de parágrafo
  for (const sp of applyCreatures(spells, readJSON('fichas-magias.json'))) sp.text = joinBrokenWords(sp.text);
  // ilustrações das criaturas, com a legenda tirada do texto (ver ilustracoes.cjs)
  applySpellFigures(spells);
  // tabelas do livro (ver tabelas.cjs): cada magia é um bloco
  const tables = readJSON('tabelas-magias.json');
  const frags = readJSON('tabelas-magias-fragmentos.json');
  for (const name of new Set(tables.map((t) => t.spell))) {
    const sp = spells.find((x) => x.name === name);
    if (!sp) throw new Error('magia da tabela não existe: ' + name);
    applyTables([{ name, paragraphs: sp.text, owner: sp }], tables.filter((t) => t.spell === name), frags.filter((f) => f.spell === name));
  }
  const out = writeCatalog('spells.js', 'DND_SPELLS', spells);
  console.log(`Magias: ${spells.length} → ${out}`);
  return spells;
}

if (require.main === module) run();
module.exports = { run };

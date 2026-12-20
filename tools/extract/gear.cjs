'use strict';
const { loadLines, findLine, writeCatalog, slug, isNoise } = require('./source.cjs');
const { applyTables, readJSON } = require('./tabelas.cjs');

// Tabelas de armas e armaduras: digitadas a partir do Cap. 6 (a extração colunar do PDF é ilegível).
// [nome, dano, tipo, propriedades, maestria, peso, custo]
const W = {
  'simples-corpo': [
    ['Adaga', '1d4', 'Perfurante', 'Acuidade, Arremesso (Alcance 6/18), Leve', 'Ágil', '0,5 kg', '2 PO'],
    ['Azagaia', '1d6', 'Perfurante', 'Arremesso (Alcance 9/36)', 'Lentidão', '1 kg', '5 PP'],
    ['Cajado', '1d6', 'Contundente', 'Versátil (1d8)', 'Derrubar', '2 kg', '2 PP'],
    ['Clava', '1d4', 'Contundente', 'Leve', 'Lentidão', '1 kg', '1 PP'],
    ['Clava Grande', '1d8', 'Contundente', 'Duas Mãos', 'Empurrar', '5 kg', '2 PP'],
    ['Foice', '1d4', 'Cortante', 'Leve', 'Ágil', '1 kg', '1 PO'],
    ['Lança', '1d6', 'Perfurante', 'Arremesso (Alcance 6/18), Versátil (1d8)', 'Drenar', '1,5 kg', '1 PO'],
    ['Maça', '1d6', 'Contundente', '—', 'Drenar', '2 kg', '5 PO'],
    ['Machadinha', '1d6', 'Cortante', 'Arremesso (Alcance 6/18), Leve', 'Afligir', '1 kg', '5 PO'],
    ['Martelo Leve', '1d4', 'Contundente', 'Arremesso (Alcance 6/18), Leve', 'Ágil', '1 kg', '2 PO'],
  ],
  'simples-distancia': [
    ['Arco Curto', '1d6', 'Perfurante', 'Duas Mãos, Munição (Alcance 24/96; Flecha)', 'Afligir', '1 kg', '25 PO'],
    ['Besta Leve', '1d8', 'Perfurante', 'Duas Mãos, Munição (Alcance 24/96; Virote), Recarga', 'Lentidão', '2,5 kg', '25 PO'],
    ['Dardo', '1d4', 'Perfurante', 'Acuidade, Arremesso (Alcance 6/18)', 'Afligir', '150 g', '5 PC'],
    ['Funda', '1d4', 'Contundente', 'Munição (Alcance 9/36; Bala)', 'Lentidão', '—', '1 PP'],
  ],
  'marcial-corpo': [
    ['Alabarda', '1d10', 'Cortante', 'Duas Mãos, Extensão, Pesada', 'Trespassar', '3 kg', '20 PO'],
    ['Chicote', '1d4', 'Cortante', 'Acuidade, Extensão', 'Lentidão', '1,5 kg', '2 PO'],
    ['Cimitarra', '1d6', 'Cortante', 'Acuidade, Leve', 'Ágil', '1,5 kg', '25 PO'],
    ['Espada Curta', '1d6', 'Perfurante', 'Acuidade, Leve', 'Afligir', '1 kg', '10 PO'],
    ['Espada Grande', '2d6', 'Cortante', 'Duas Mãos, Pesada', 'Garantido', '3 kg', '50 PO'],
    ['Espada Longa', '1d8', 'Cortante', 'Versátil (1d10)', 'Drenar', '1,5 kg', '15 PO'],
    ['Glaive', '1d10', 'Cortante', 'Duas Mãos, Extensão, Pesada', 'Garantido', '3 kg', '20 PO'],
    ['Lança de Montaria', '1d10', 'Perfurante', 'Duas Mãos (a menos que montado), Extensão, Pesada', 'Derrubar', '3 kg', '10 PO'],
    ['Lança Longa', '1d10', 'Perfurante', 'Duas Mãos, Extensão, Pesada', 'Empurrar', '4,5 kg', '5 PO'],
    ['Maça Estrela', '1d8', 'Perfurante', '—', 'Drenar', '2 kg', '15 PO'],
    ['Machado de Batalha', '1d8', 'Cortante', 'Versátil (1d10)', 'Derrubar', '2 kg', '10 PO'],
    ['Machado Grande', '1d12', 'Cortante', 'Duas Mãos, Pesada', 'Trespassar', '3,5 kg', '30 PO'],
    ['Malho', '2d6', 'Contundente', 'Duas Mãos, Pesada', 'Derrubar', '5 kg', '10 PO'],
    ['Mangual', '1d8', 'Contundente', '—', 'Drenar', '1 kg', '10 PO'],
    ['Martelo de Guerra', '1d8', 'Contundente', 'Versátil (1d10)', 'Empurrar', '2,5 kg', '15 PO'],
    ['Picareta de Guerra', '1d8', 'Perfurante', 'Versátil (1d10)', 'Drenar', '1 kg', '5 PO'],
    ['Rapieira', '1d8', 'Perfurante', 'Acuidade', 'Afligir', '1 kg', '25 PO'],
    ['Tridente', '1d8', 'Perfurante', 'Arremesso (Alcance 6/18), Versátil (1d10)', 'Derrubar', '2 kg', '5 PO'],
  ],
  'marcial-distancia': [
    ['Arco Longo', '1d8', 'Perfurante', 'Duas Mãos, Munição (Alcance 45/180; Flecha), Pesada', 'Lentidão', '1 kg', '50 PO'],
    ['Besta de Mão', '1d6', 'Perfurante', 'Leve, Munição (Alcance 9/36; Virote), Recarga', 'Afligir', '1,5 kg', '75 PO'],
    ['Besta Pesada', '1d10', 'Perfurante', 'Duas Mãos, Munição (Alcance 30/120; Virote), Pesada, Recarga', 'Empurrar', '9 kg', '50 PO'],
    ['Mosquete', '1d12', 'Perfurante', 'Duas Mãos, Munição (Alcance 12/36; Bala), Recarga', 'Lentidão', '5 kg', '500 PO'],
    ['Pistola', '1d10', 'Perfurante', 'Munição (Alcance 9/27; Bala), Recarga', 'Afligir', '1,5 kg', '250 PO'],
    ['Zarabatana', '1', 'Perfurante', 'Munição (Alcance 7,5/30; Agulha), Recarga', 'Afligir', '0,5 kg', '10 PO'],
  ],
};
const WCAT = {
  'simples-corpo': ['simples', 'corpo'],
  'simples-distancia': ['simples', 'distancia'],
  'marcial-corpo': ['marcial', 'corpo'],
  'marcial-distancia': ['marcial', 'distancia'],
};

// [nome, categoria, CA base, somaDes, maxDes, Força mín., desvantagem Furtividade, peso, custo]
const A = [
  ['Armadura Acolchoada', 'leve', 11, true, null, null, true, '4 kg', '5 PO'],
  ['Armadura de Couro', 'leve', 11, true, null, null, false, '5 kg', '10 PO'],
  ['Armadura de Couro Batido', 'leve', 12, true, null, null, false, '6,5 kg', '45 PO'],
  ['Gibão de Pele', 'media', 12, true, 2, null, false, '6 kg', '10 PO'],
  ['Cota de Malha Parcial', 'media', 13, true, 2, null, false, '10 kg', '50 PO'],
  ['Loriga de Escamas', 'media', 14, true, 2, null, true, '22,5 kg', '50 PO'],
  ['Couraça Peitoral', 'media', 14, true, 2, null, false, '10 kg', '400 PO'],
  ['Armadura de Placas Parcial', 'media', 15, true, 2, null, true, '20 kg', '750 PO'],
  ['Cota de Anéis', 'pesada', 14, false, 0, null, true, '20 kg', '30 PO'],
  ['Cota de Malha', 'pesada', 16, false, 0, 13, true, '27,5 kg', '75 PO'],
  ['Armadura de Tala', 'pesada', 17, false, 0, 15, true, '30 kg', '200 PO'],
  ['Armadura de Placas', 'pesada', 18, false, 0, 15, true, '32,5 kg', '1.500 PO'],
  ['Escudo', 'escudo', 2, false, 0, null, false, '3 kg', '10 PO'],
];

function defs(lines, fromRe, toRe, from) {
  const s = findLine(lines, fromRe, from);
  const e = findLine(lines, toRe, s + 1);
  const out = [];
  let cur = null;
  for (let i = s + 1; i < e; i++) {
    const l = lines[i];
    if (!l || isNoise(l)) continue;
    if (l.length < 40 && /^[A-ZÀ-Ú]/.test(l) && !/[.:]$/.test(l)) {
      if (cur) out.push(cur);
      cur = { id: slug(l), name: l, text: '' };
    } else if (cur) cur.text += (cur.text ? ' ' : '') + l;
    else if (!out.intro) out.intro = l;
  }
  if (cur) out.push(cur);
  return out.filter((d) => d.text && !/^Armas Improvisadas/.test(d.name));
}

const ITEM = /^(.+?) \((\d[\d.,]* (?:PC|PP|PE|PO|PL)|[Vv]aria)\)$/;

function entries(lines, s, e, kind) {
  const out = [];
  let cur = null;
  const src = [];
  for (let i = s; i < e; i++) {
    const l = lines[i];
    if (!l || isNoise(l)) continue;
    src.push(...l.split(/ (?=(?:Atributo|Peso|Usar Objeto|Fabricação|Variantes?): )/));
  }
  for (const l of src) {
    const m = /^\(/.test(l) ? null : l.match(ITEM);
    if (m) {
      if (cur) out.push(cur);
      cur = { id: slug(m[1]), name: m[1], cost: m[2], kind, fields: {}, text: [] };
      continue;
    }
    if (!cur) continue;
    const f = l.match(/^(Atributo|Peso|Usar Objeto|Fabricação|Variantes?): (.*)$/);
    if (f) {
      cur._last = f[1];
      cur.fields[f[1]] = f[2];
    } else if (cur._last && /^[a-zà-ú(A-ZÀ-Ú]/.test(l) && l.length < 70 && !/[.!]$/.test(cur.fields[cur._last])) {
      cur.fields[cur._last] += ' ' + l;
    } else if (l.length > 25 || /[.!]$/.test(l)) {
      cur._last = null;
      if (cur.text.length && /^[a-zà-ú]/.test(l)) cur.text[cur.text.length - 1] += ' ' + l;
      else cur.text.push(l);
    }
  }
  if (cur) out.push(cur);
  return out.map(({ _last, ...x }) => {
    for (const k of Object.keys(x.fields)) x.fields[k] = x.fields[k].replace(/\s+/g, ' ').replace(/(\p{L})- (\p{L})/gu, '$1$2').trim();
    return x;
  });
}

function run() {
  const lines = loadLines();
  const ch6 = findLine(lines, /^Propriedades$/, 14900);
  const properties = defs(lines, /^Propriedades$/, /^Propriedades de Maestria$/, ch6 - 2);
  const masteries = defs(lines, /^Propriedades de Maestria$/, /^Armas$/, ch6);
  const weapons = [];
  for (const [cat, list] of Object.entries(W)) {
    for (const [name, dmg, type, props, mastery, weight, cost] of list) {
      weapons.push({ id: slug(name), name, category: WCAT[cat][0], range: WCAT[cat][1], damage: dmg, damageType: type, properties: props === '—' ? [] : props.split(/, (?![^()]*\))/), mastery, weight, cost });
    }
  }
  const armor = A.map(([name, category, ac, dex, maxDex, str, stealth, weight, cost]) => ({ id: slug(name), name, category, ac, addDex: dex, maxDex, strength: str, stealthDisadvantage: stealth, weight, cost }));
  const toolsStart = findLine(lines, /^Ferramentas de Artesão$/, ch6);
  const gearStart = findLine(lines, /^Equipamento de Aventura$/, toolsStart);
  const mountsStart = findLine(lines, /^Montarias e Veículos$/, gearStart);
  const tools = entries(lines, toolsStart, gearStart, 'ferramenta');
  const gear = entries(lines, gearStart, mountsStart, 'aventura');
  const armorRules = defs(lines, /^Armaduras$/, /^Ferramentas$/, findLine(lines, /^Treinamento com Armadura$/, ch6) - 8);
  // tabelas do livro (ver tabelas.cjs): cada item de aventura é um bloco
  const tables = readJSON('tabelas-equipamento.json');
  const frags = readJSON('tabelas-equipamento-fragmentos.json');
  for (const name of new Set(tables.map((t) => t.item))) {
    const it = gear.find((x) => x.name === name);
    if (!it) throw new Error('item da tabela não existe: ' + name);
    applyTables([{ name, paragraphs: it.text, owner: it }], tables.filter((t) => t.item === name), frags.filter((f) => f.item === name));
  }
  const data = { weapons, armor, properties, masteries, tools, gear, armorRules };
  writeCatalog('equipment.js', 'DND_EQUIPMENT', data);
  console.log(`Equipamento: ${weapons.length} armas, ${armor.length} armaduras, ${properties.length} propriedades, ${masteries.length} maestrias, ${tools.length} ferramentas, ${gear.length} itens`);
}

if (require.main === module) run();
module.exports = { run };

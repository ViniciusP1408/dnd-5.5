'use strict';
const { appendixB } = require('./criaturas.cjs');
const { applyCreatureFigures } = require('./ilustracoes.cjs');
const { loadLines, cleanSlice, findLine, writeCatalog, slug, reflow } = require('./source.cjs');
const { applyTables, readJSON } = require('./tabelas.cjs');

const CONDS = /^(Agarrado|Amedrontado|Atordoado|Caído|Cego|Contido|Enfeitiçado|Envenenado|Exaustão|Imobilizado|Incapacitado|Inconsciente|Invisível|Paralisado|Petrificado|Surdo)$/;
/** Linha da tabela de nomes de condições (não é título nem parte de um parágrafo). */
function isCondList(l) {
  const w = String(l || '').trim().split(/\s+/);
  return w.length >= 3 && w.every((x) => CONDS.test(x));
}

function isHeading(l, next) {
  if (!l || l.length > 55 || /[.:;,]$/.test(l) || !/^[A-ZÀ-Ú]/.test(l)) return false;
  if (/\d{2,}/.test(l) && !/D20/.test(l)) return false;
  if (!next || next.length < 50 || !/^[A-ZÀ-Ú"“(•]/.test(next)) return false;
  const words = l.split(/\s+/);
  if (words.length > 9) return false;
  if (l === l.toUpperCase() && l.length > 3) return false;
  if (/[+]|\bmod\./.test(l)) return false;
  // fragmentos de tabela: vários nomes de atributo/ação/forma em sequência
  const LIST = /^(Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma|Atributo|Preparar|Procurar|Usar|Magia|Objeto|Tempo|de|Conjuração|Alcance|Uma|Qualquer|uma)$/;
  if (words.length >= 3 && words.every((w) => LIST.test(w))) return false;
  // cabeçalho da tabela de condições (ex.: "Inconsciente Invisível Paralisado Petrificado Surdo")
  if (isCondList(l)) return false;
  return true;
}

/** Divide um trecho em seções por títulos detectados. */
function sections(body) {
  const out = [];
  let cur = { title: null, lines: [] };
  for (let i = 0; i < body.length; i++) {
    const l = body[i];
    if (!l) continue;
    let j = i + 1;
    while (j < body.length && !body[j]) j++;
    if (isHeading(l, body[j])) {
      if (cur.lines.length || cur.title) out.push(cur);
      cur = { title: l, lines: [] };
      continue;
    }
    // descarta fragmentos de tabela (linhas muito curtas sem pontuação final)
    if (l.length < 40 && !/[.!?:]$/.test(l) && !/^[•]/.test(l)) continue;
    cur.lines.push(l);
  }
  out.push(cur);
  const list = out
    .map((s) => ({ id: slug(s.title || 'introducao'), title: s.title, paragraphs: reflowParas(s.lines) }))
    .filter((s) => s.paragraphs.length);
  return dedupe(list);
}

/*
 * Títulos repetidos (pedido de 18/12: "existem vários elementos repetidos na listagem do compendio"):
 * - mesmo título logo em seguida = continuação (em geral uma tabela): junta na seção anterior;
 * - mesmo título em lugares diferentes = subtítulo do livro sob outro tópico (ex.: "Modificador de
 *   Atributo" em Testes de Atributo, Salvaguardas e Jogadas de Ataque): ganha `context` com o tópico
 *   e as seguintes um id único, para a lista mostrar "em Salvaguardas" e o link levar ao lugar certo.
 */
/** Subtítulos que o livro repete sob vários tópicos (ex.: em Testes de Atributo, Salvaguardas e Jogadas de Ataque). */
const SUBHEADS = new Set(['Modificador de Atributo', 'Bônus de Proficiência', 'Classe de Dificuldade', 'Eles Não Acumulam', 'Não Acumula']);

function dedupe(list) {
  const merged = [];
  for (const sec of list) {
    const prev = merged[merged.length - 1];
    if (prev && sec.title && prev.title === sec.title) prev.paragraphs.push(...sec.paragraphs);
    else merged.push(sec);
  }
  const count = {};
  for (const sec of merged) if (sec.title) count[sec.id] = (count[sec.id] || 0) + 1;
  const used = new Set();
  merged.forEach((sec, i) => {
    if (!sec.title || count[sec.id] < 2) return;
    let ctx = null;
    // tópico = título anterior que não seja um subtítulo genérico do livro
    for (let k = i - 1; k >= 0 && !ctx; k--) {
      const t = merged[k].title;
      if (t && t !== sec.title && !SUBHEADS.has(t)) ctx = t;
    }
    if (ctx) sec.context = ctx;
    // a primeira ocorrência mantém o id antigo (links e busca continuam valendo)
    let id = used.has(sec.id) ? sec.id + (ctx ? '--' + slug(ctx) : '--2') : sec.id;
    for (let n = 2; used.has(id); n++) id = sec.id + '--' + n;
    sec.id = id;
    used.add(id);
  });
  return merged;
}

/** Cada linha do pdftotext costuma ser um parágrafo; linhas iniciadas em minúscula continuam a anterior. */
function reflowParas(lines) {
  const paras = [];
  for (const l of lines) {
    const last = paras[paras.length - 1];
    // a lista de condições fica num parágrafo só dela
    if (paras.length && isCondList(l) && isCondList(last)) paras[paras.length - 1] += ' ' + l;
    else if (paras.length && (isCondList(l) || isCondList(last))) paras.push(l);
    else if (paras.length && (/^[a-zà-ú(]/.test(l) || /[a-zà-ú,]$/.test(last))) paras[paras.length - 1] += ' ' + l;
    else paras.push(l);
  }
  return paras.map((p) => p.replace(/\s+/g, ' ').replace(/([a-zà-ú])- ([a-zà-ú])/g, '$1$2').trim());
}

function glossary(lines) {
  const start = findLine(lines, /^Definições de Regras$/);
  const end = findLine(lines, /^Índice$/, start);
  const body = cleanSlice(lines, start + 1, end).filter((l) => !/^\d{3}$/.test(l));
  const entries = [];
  let cur = null;
  for (let i = 0; i < body.length; i++) {
    const l = body[i];
    let j = i + 1;
    while (j < body.length && !body[j]) j++;
    const next = body[j];
    const head = l && l.length < 50 && /^[A-ZÀ-Ú]/.test(l) && !/[.:,;]$/.test(l) && next && /^[A-ZÀ-Ú]/.test(next) && (next.length > 50 || /^Enquanto tem a condição/.test(next));
    const tagged = l && /^[A-ZÀ-Ú][^.]{1,40} \[(Ação|Condição|Área de Efeito|Atitude|Risco)\]$/.test(l);
    if (head || tagged) {
      if (cur) entries.push(cur);
      const m = l.match(/^(.*?)(?: \[(.+)\])?$/);
      cur = { term: m[1], tag: m[2] || null, lines: [] };
      continue;
    }
    if (cur && l) cur.lines.push(l);
  }
  if (cur) entries.push(cur);
  const FAKE = /[\d(),]|^(Áreas|História|Esfera Linha|Percepção Sobrevivência|Energia que consome a vida)$|^(Amedrontado|Ínfero) /;
  const merged = [];
  for (const e of entries) {
    if (FAKE.test(e.term) && merged.length) merged[merged.length - 1].lines.push(...e.lines);
    else merged.push(e);
  }
  return merged.map((e) => ({ id: slug(e.term), term: e.term, tag: e.tag, text: reflow(e.lines.filter((x) => x.length > 30 || /[.!?]$/.test(x))) }));
}

/*
 * Apêndice A (pedido de 18/12: "planos externos é uma tabelinha, do jeito que está fica confuso demais e pode
 * usar a página 345 do pdf inteira é uma ilustração muito boa dos planos").
 * A tabela Planos Externos vem do texto corrido como um parágrafo só: vira { head, rows }.
 */
const OUTER_PLANES = ['Abismo', 'Aqueronte', 'Arbórea', 'Arcádia', 'Bitopia', 'Cárceri', 'Elísio', 'Gehenna', 'Hades', 'Limbo', 'Mecânos', 'Monte Celéstia', 'Nove Infernos de Baator', 'Pandemônio', 'Terras Além', 'Terras Ferais', 'Ysgard'];
function outerPlanesTable(sec) {
  const i = sec.paragraphs.findIndex((x) => /^Plano Externo .* Alinhamento /.test(x));
  if (i < 0) throw new Error('tabela Planos Externos não encontrada');
  const p = sec.paragraphs[i];
  const [names, aligns] = p.replace(/^Plano Externo /, '').split(' Alinhamento ');
  if (names !== OUTER_PLANES.join(' ')) throw new Error('nomes da tabela Planos Externos mudaram: ' + names);
  // cada alinhamento: "Caótico e Mau" ou "Neutro"; vírgula junta dois no mesmo plano
  const items = aligns.match(/(?:Caótico|Ordeiro|Neutro)(?: e (?:Bom|Mau|Neutro))?,?/g);
  const rows = [];
  let cur = [];
  for (const it of items) {
    cur.push(it.replace(/,$/, ''));
    if (!it.endsWith(',')) {
      rows.push(cur.join(', '));
      cur = [];
    }
  }
  if (rows.length !== OUTER_PLANES.length) throw new Error('alinhamentos: ' + rows.length);
  sec.paragraphs.splice(i, 1);
  sec.tables = [{ title: 'Planos Externos', head: ['Plano Externo', 'Alinhamento'], rows: OUTER_PLANES.map((n, k) => [n, rows[k]]) }];
  return sec;
}
/*
 * Tabelas do livro nos capítulos de regras: transcritas em tabelas-regras.json, pedaços achatados conferidos em
 * tabelas-regras-fragmentos.json (ver tabelas.cjs). A seção de título igual ao `section` da tabela recebe a tabela no fim.
 */
function attachTables(ch) {
  const tables = readJSON('tabelas-regras.json').filter((t) => t.chapter === ch.id).map(({ section, ...t }) => (section ? { ...t, atEnd: section } : t));
  const frags = readJSON('tabelas-regras-fragmentos.json').filter((f) => f.chapter === ch.id);
  applyTables(ch.sections.map((sec) => ({ name: sec.title, paragraphs: sec.paragraphs, owner: sec })), tables, frags);
  return ch;
}

/** Ilustração da pág. 345 (PDF 351), tirada com tools/extract/pdf-imagens.cjs; nomes com a posição do livro. */
function multiverseFigure() {
  return {
    src: 'images/multiverso.jpg',
    mask: 'images/multiverso-mascara.png',
    width: 792,
    height: 1065,
    caption: 'O Multiverso — Livro do Jogador, pág. 345',
    labels: JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'multiverso-rotulos.json'), 'utf8')),
  };
}

function run() {
  const lines = loadLines();
  const ch1s = findLine(lines, /^Jogando o Jogo$/, 150);
  const ch2s = findLine(lines, /^Criação de Personagens$/, ch1s);
  const ch3s = findLine(lines, /^Classes de Personagem$/, ch2s);
  const ch6s = findLine(lines, /^Equipamento$/, 14700);
  const ch7s = findLine(lines, /^Magias$/, 16300);
  const spellDesc = findLine(lines, /^Descrições da Magias$/, ch7s);
  const apA = findLine(lines, /^APÊNDICE A$/, spellDesc);
  const apB = findLine(lines, /^APÊNDICE B$/, apA);
  const chapters = [
    attachTables({ id: 'jogando-o-jogo', title: 'Cap. 1 — Jogando o Jogo', sections: sections(cleanSlice(lines, ch1s + 1, ch2s - 2)) }),
    attachTables({ id: 'criacao-de-personagens', title: 'Cap. 2 — Criação de Personagens', sections: sections(cleanSlice(lines, ch2s + 1, ch3s - 2)) }),
    attachTables({ id: 'conjurando-magias', title: 'Cap. 7 — Conjurando Magias', sections: sections(cleanSlice(lines, ch7s + 1, spellDesc)) }),
    { id: 'o-multiverso', title: 'Apêndice A — O Multiverso', figure: multiverseFigure(), sections: sections(cleanSlice(lines, apA + 2, apB)).map((x) => ({ ...x, title: { 'O R M': 'Os Reinos Materiais', 'P T': 'Planos Transitivos', 'O P I': 'Os Planos Internos', 'P E': 'Planos Externos' }[x.title] || x.title })).map((x) => (x.title === 'Planos Externos' ? outerPlanesTable(x) : x)) },
  ];
  // Apêndice B (pedido de 18/12: "traga o apendice B para o compendio também"): ver criaturas.cjs
  const apendiceB = appendixB();
  applyCreatureFigures(apendiceB.creatures, apendiceB.captions);
  chapters.push({
    id: 'estatisticas-de-criaturas',
    title: 'Apêndice B — Estatísticas de Criaturas',
    sections: [{ id: 'introducao', title: null, paragraphs: apendiceB.intro }, ...apendiceB.creatures.map((c) => ({ id: slug(c.name), title: c.name, paragraphs: [], creature: c }))],
  });
  const gl = glossary(lines);
  const out = writeCatalog('rules.js', 'DND_RULES', { chapters, glossary: gl });
  console.log(`Regras: ${chapters.map((c) => c.title + ' (' + c.sections.length + ' seções)').join('; ')}; glossário ${gl.length} → ${out}`);
}

if (require.main === module) run();
module.exports = { run };

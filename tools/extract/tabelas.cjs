'use strict';
/*
 * Tabelas do livro que o texto do PDF achata (pedido de 18/12/2026: "veja se em outros lugares também era uma tabela
 * e faça o mesmo ajuste"). As tabelas foram transcritas da página do livro em arquivos JSON ao lado deste; aqui elas
 * entram no texto e os pedaços achatados que sobraram como parágrafo saem — só depois de provar que cada pedaço é
 * feito apenas de palavras da tabela (o conteúdo continua nela). Qualquer coisa fora do lugar faz a extração parar.
 *
 * Um "bloco" é um trecho de texto com nome: uma seção de capítulo ({ name: título, paragraphs }) ou uma magia
 * ({ name: nome, paragraphs: text }). A tabela vai para bloco.owner.tables com afterParagraph = índice do parágrafo
 * depois do qual aparece.
 */
const fs = require('fs');
const path = require('path');

const fold = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const words = (x) => fold(x).split(/[\s.,…()"“”;:]+/).filter(Boolean);
const readJSON = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));

/**
 * Fragmentos conferidos:
 *   { text }        tira o parágrafo inteiro;
 *   { cut }         tira só esse trecho de dentro do parágrafo (o resto do texto fica);
 *   { start, end }  fica só com o começo e o fim (a tabela estava colada no meio).
 * `table` é o título da tabela (ou lista de títulos) de onde vêm todas as palavras do pedaço.
 */
function removeFragments(blocks, frags, tables) {
  for (const frag of frags) {
    const match = (x) => (frag.text ? x === frag.text : frag.cut ? x.includes(frag.cut) : x.startsWith(frag.start) && x.endsWith(frag.end));
    const hits = blocks.flatMap((b) => b.paragraphs.map((x, i) => [b, i]).filter(([, i]) => match(b.paragraphs[i])));
    // `count`: o mesmo pedaço aparece essa quantidade de vezes (ex.: "—" de células vazias); sai de todos os lugares
    if (hits.length !== (frag.count || 1)) throw new Error('fragmento em ' + hits.length + ' lugares: ' + (frag.text || frag.cut || frag.start));
    if (frag.count) {
      if (!frag.text) throw new Error('count só vale com text');
      hits.reverse().forEach(([b, i]) => b.paragraphs.splice(i, 1));
      continue;
    }
    const [b, idx] = hits[0];
    const para = b.paragraphs[idx];
    const body = frag.text || frag.cut || para.slice(frag.start.length, para.length - frag.end.length);
    const titles = [].concat(frag.table);
    const ts = titles.map((n) => tables.find((x) => (x.key || x.title) === n));
    if (ts.some((t) => !t)) throw new Error('tabela do fragmento não existe: ' + titles.join(', '));
    const vocab = new Set(words(ts.map((t) => [t.title, ...t.head, ...t.rows.flat(), t.note || ''].join(' ')).join(' ')));
    const missing = words(body).filter((w) => !vocab.has(w));
    if (missing.length) throw new Error('fragmento tem texto fora da tabela ' + titles.join(', ') + ': ' + missing.join(' '));
    if (frag.text) b.paragraphs.splice(idx, 1);
    else if (frag.cut) b.paragraphs[idx] = para.replace(frag.cut, '').replace(/\s{2,}/g, ' ').trim();
    else b.paragraphs[idx] = [frag.start, frag.end].filter(Boolean).join(' ');
  }
}

/** Cada tabela vai depois do parágrafo que contém `after` ou, com `atEnd`, no fim do bloco de nome `atEnd`. */
function placeTables(blocks, tables) {
  for (const t of tables) {
    const hits = [];
    for (const b of blocks) {
      if (t.after) b.paragraphs.forEach((p, i) => p.includes(t.after) && hits.push([b, i]));
      else if (b.name === t.atEnd) hits.push([b, b.paragraphs.length - 1]);
    }
    if (hits.length !== 1) throw new Error('tabela "' + (t.key || t.title) + '": ' + hits.length + ' lugares');
    const [b, i] = hits[0];
    // tabela sem título no livro: title "" (a legenda some) e `key` só para os fragmentos acharem a tabela
    const table = { title: t.title };
    if (t.page) table.page = t.page;
    Object.assign(table, { afterParagraph: i, head: t.head, rows: t.rows });
    if (t.note) table.note = t.note;
    for (const r of t.rows) if (r.length !== t.head.length) throw new Error('tabela "' + (t.key || t.title) + '": linha com ' + r.length + ' colunas');
    (b.owner.tables = b.owner.tables || []).push(table);
  }
}

function applyTables(blocks, tables, frags) {
  if (!tables.length) return;
  removeFragments(blocks, frags, tables);
  placeTables(blocks, tables);
}

/*
 * Tabelas das classes e subclasses (tabelas-classes.json, pedido de 20/12/2026). O trecho achatado vai de `from` até `to`
 * dentro de um parágrafo da característica; o que vem depois dele vira outro parágrafo, e a tabela fica entre os dois, como
 * no livro. As palavras conferem nos dois sentidos: nada sai do texto sem estar na tabela, e nada entra na tabela sem
 * estar no texto (menos números e "—", que a extração perdia e foram lidos da página). `after`: a tabela não tinha deixado
 * trecho no texto; vai depois do parágrafo que contém a frase. As tabelas de uma característica vêm na ordem do livro.
 */
function applyClassTables(classes, tables) {
  const isNumber = (w) => /^[\d—–º/-]+$/.test(w);
  for (const t of tables) {
    const cls = classes.find((c) => c.id === t.class);
    const own = t.subclass ? cls.subclasses.find((s) => s.id === t.subclass) : cls;
    const f = own && own.features.find((x) => x.name === t.feature);
    if (!f) throw new Error('característica da tabela não existe: ' + t.title);
    for (const r of t.rows) if (r.length !== t.head.length) throw new Error('tabela "' + t.title + '": linha com ' + r.length + ' colunas');
    const key = t.from || t.after;
    const hits = f.text.map((p, i) => (p.includes(key) ? i : -1)).filter((i) => i >= 0);
    if (hits.length !== 1 || f.text[hits[0]].split(key).length !== 2) throw new Error('tabela "' + t.title + '": ' + hits.length + ' lugares');
    let i = hits[0];
    if (t.from) {
      const p = f.text[i];
      const a = p.indexOf(t.from);
      // `to` pode estar dentro do próprio `from` (tabela que perdeu quase tudo na extração) ou depois dele
      const b = p.indexOf(t.to, a) + t.to.length;
      if (p.indexOf(t.to, a) < 0) throw new Error('tabela "' + t.title + '": fim não encontrado');
      const cut = words(p.slice(a, b));
      const own2 = words([t.title, ...t.head, ...t.rows.flat(), t.note || ''].join(' '));
      const lost = cut.filter((w) => !own2.includes(w));
      const extra = own2.filter((w) => !isNumber(w) && !cut.includes(w));
      if (lost.length || extra.length) throw new Error('tabela "' + t.title + '": fora da tabela [' + lost + '], fora do texto [' + extra + ']');
      const before = p.slice(0, a).trim();
      const rest = p.slice(b).trim();
      f.text.splice(i, 1, ...[before, rest].filter(Boolean));
      if (!before) i--;
      if (i < 0) throw new Error('tabela "' + t.title + '" sem parágrafo antes');
    }
    const table = { title: t.title, page: t.page, afterParagraph: i, head: t.head, rows: t.rows };
    if (t.note) table.note = t.note;
    (f.tables = f.tables || []).push(table);
  }
}

module.exports = { applyTables, applyClassTables, readJSON };

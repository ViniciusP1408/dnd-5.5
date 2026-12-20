'use strict';
/*
 * Apêndice B — Estatísticas de Criaturas (pedido de 18/12/2026: "traga o apendice B para o compendio também").
 * Cada bloco de estatísticas do texto do PDF vira uma ficha estruturada (mesmo formato de spell.creature, desenhado
 * por DND_DOM.creatureBlock). O texto achatado tem os atributos em ordens variadas ("Des 8 Sab 11" e os MOD/SG na
 * linha seguinte); a leitura abaixo junta cada valor com o seu MOD/SG e para se sobrar qualquer pedaço sem dono.
 * Conferência contra a página do livro: tests/catalogs.test.cjs e a nota da Entrega 16 no Cofre D&D.
 */
const fs = require('fs');
const path = require('path');
const { slug } = require('./source.cjs');

const SIZES = 'Minúscul[oa]|Pequen[oa]|Médi[oa]|Grande|Enorme|Imens[oa]';
const TYPE = new RegExp(`^[A-ZÀ-Ú][\\wÀ-ú-]*(?: [\\wÀ-ú-]+)? (?:${SIZES})(?: ou (?:${SIZES}|Menor))?(?: \\([^)]+\\))?, `);
const ABIL = ['For', 'Des', 'Con', 'Int', 'Sab', 'Car'];
const HEADS = ['Traços', 'Ações', 'Ações Bônus', 'Reações'];
const LINE_LABELS = ['Perícias', 'Vulnerabilidades', 'Resistências', 'Imunidades', 'Equipamento', 'Sentidos', 'Idiomas', 'ND'];
const NUM = /^[+–-]\d+$/;

/** Ficha a partir das linhas de um bloco (nome, tipo e o resto até a próxima criatura). */
function parseBlock(name, type, body) {
  const head = {};
  const abilities = {};
  const pending = [];
  const info = [];
  const sections = [];
  const extra = [];
  for (const raw of body) {
    const l = raw.trim();
    if (!l || l === 'MOD SG') continue;
    if (sections.length) {
      if (HEADS.includes(l)) sections.push({ title: l, entries: [] });
      else {
        const sec = sections[sections.length - 1];
        const last = sec.entries[sec.entries.length - 1];
        const m = l.match(/^([A-ZÀ-Ú][^.]{0,80}?(?:\([^)]*\))?)\. (.+)$/);
        // pedaço de legenda de ilustração cortado pela divisória das colunas ("Aranhas Gigant" + "es")
        if (/^[a-zà-ú]{1,3}$/.test(l)) extra.push(l);
        else if (/^[a-zà-ú(]/.test(l) && last) last.text = /[a-zà-ú]-$/.test(last.text) ? last.text.slice(0, -1) + l : last.text + ' ' + l;
        else if (m) sec.entries.push({ name: m[1], text: m[2] });
        else extra.push(l); // legenda de ilustração no meio da coluna
      }
      continue;
    }
    if (HEADS.includes(l)) {
      sections.push({ title: l, entries: [] });
      continue;
    }
    // CA / Iniciativa / PV / Deslocamento: juntos numa linha ou separados
    if (/^(CA|Iniciativa|PV|Deslocamento) /.test(l)) {
      for (const m of l.matchAll(/(CA|Iniciativa|PV|Deslocamento) (.+?)(?= (?:CA|Iniciativa|PV|Deslocamento) |$)/g)) head[m[1]] = m[2];
      continue;
    }
    if (ABIL.some((a) => l.startsWith(a + ' ')) || NUM.test(l.split(' ')[0])) {
      const toks = l.split(/\s+/);
      for (let k = 0; k < toks.length; k++) {
        if (ABIL.includes(toks[k])) {
          const e = { v: Number(toks[++k]) };
          if (abilities[toks[k - 1]]) throw new Error(name + ': atributo repetido ' + toks[k - 1]);
          abilities[toks[k - 1]] = e;
          if (NUM.test(toks[k + 1] || '') && NUM.test(toks[k + 2] || '')) {
            e.mod = toks[++k];
            e.sg = toks[++k];
          } else pending.push(e);
        } else if (NUM.test(toks[k]) && NUM.test(toks[k + 1] || '')) {
          const e = pending.shift();
          if (!e) throw new Error(name + ': MOD/SG sem atributo em "' + l + '"');
          e.mod = toks[k];
          e.sg = toks[++k];
        } else throw new Error(name + ': pedaço "' + toks[k] + '" em "' + l + '"');
      }
      continue;
    }
    info.push(l);
  }
  if (pending.length) throw new Error(name + ': atributo sem MOD/SG');
  for (const a of ABIL) if (!abilities[a] || abilities[a].mod == null) throw new Error(name + ': falta ' + a);
  for (const k of ['CA', 'PV', 'Deslocamento']) if (!head[k]) throw new Error(name + ': falta ' + k);
  const txt = info.join(' ').replace(/\s+/g, ' ');
  const re = new RegExp(`(${LINE_LABELS.join('|')}):? `, 'g');
  const marks = [...txt.matchAll(re)];
  if (!marks.length || marks[0].index !== 0) throw new Error(name + ': texto antes das linhas: ' + txt.slice(0, 60));
  const lines = marks.map((m, j) => [m[1], txt.slice(m.index + m[0].length, j + 1 < marks.length ? marks[j + 1].index : undefined).trim()]);
  // "Mortos-" + "Vivos" na quebra de linha do livro: o pdftotext junta sem o hífen
  for (const s of sections) for (const e of s.entries) e.text = e.text.replace(/\s+/g, ' ').replace(/\bMortosVivos\b/g, 'Mortos-Vivos').trim();
  const c = { name, type, ca: head.CA };
  if (head.Iniciativa) c.initiative = head.Iniciativa;
  Object.assign(c, { pv: head.PV, speed: head.Deslocamento, abilities: ABIL.map((a) => [a, abilities[a].v, abilities[a].mod, abilities[a].sg]), lines, sections });
  // legendas das ilustrações (só o nome da criatura desenhada; as ilustrações não estão no site) não entram na ficha
  for (const x of extra) if (/[.:;]/.test(x) || x.length > 40) throw new Error(name + ': linha fora da ficha: ' + x);
  const nd = lines.find((x) => x[0] === 'ND');
  if (!nd || !/^[\d/]+ \(XP [\d.]+; BP \+\d\)$/.test(nd[1])) throw new Error(name + ': ND estranho: ' + (nd && nd[1]));
  if (extra.length) Object.defineProperty(c, 'captions', { value: extra }); // fora do JSON
  return c;
}

/** Linhas cruas do apêndice (sem cabeçalho, rodapé e número de página) → introdução + criaturas. */
function parseAppendix(body, pages) {
  const starts = [];
  for (let i = 0; i + 1 < body.length; i++) if (body[i] && TYPE.test(body[i + 1]) && !/[.:]$/.test(body[i])) starts.push(i);
  if (!starts.length) throw new Error('Apêndice B: nenhuma criatura');
  const intro = body.slice(0, starts[0]).filter((l) => l.length > 40); // sem os pedaços do título cortado pela coluna
  const creatures = [];
  starts.forEach((s, n) => {
    const end = n + 1 < starts.length ? starts[n + 1] : body.length;
    const c = parseBlock(body[s], body[s + 1], body.slice(s + 2, end));
    creatures.push(Object.defineProperty({ page: pages[s], ...c }, 'captions', { value: c.captions }));
  });
  // legendas das ilustrações (o pedaço cortado pela divisória das colunas volta para a linha de cima)
  const captions = [];
  for (const c of creatures) for (const x of c.captions || []) if (/^[a-zà-ú]{1,3}$/.test(x) && captions.length) captions[captions.length - 1] += x;
  else captions.push(x);
  return { intro, creatures, captions };
}

/** Linhas da fonte coluna por coluna (ver apendice-b-fonte.cjs), sem marcadores, cabeçalho, número de página e créditos. */
function appendixB() {
  const file = path.join(__dirname, '..', '..', 'fontes', 'phb55-apendice-b.txt');
  const body = [];
  const pages = [];
  let page = 0;
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const mark = raw.match(/^@@ página (\d+)/);
    if (mark) page = Number(mark[1]);
    // o cabeçalho corrido às vezes fica colado no fim de uma frase ("…Contundente. APÊNDICE B | ESTATÍSTICAS DE CRIATURAS")
    const l = raw.replace(/\s*APÊNDICE B \| ESTATÍSTICAS DE CRIATURAS\s*$/, '').trim();
    if (!l || mark || /^\d+$/.test(l)) continue;
    if (/^APÊNDICE B( \|.*)?$|^(APÊND|ICE B|Estatísticas d|de Criaturas)$|^Estatísticas de Criaturas$/.test(l)) continue;
    if (/^[A-ZÀ-Ú][A-ZÀ-Ú .,'-]+$/.test(l) && l.length > 4) continue; // crédito do ilustrador
    body.push(l);
    pages.push(page);
  }
  return parseAppendix(body, pages);
}

module.exports = { appendixB, parseBlock, slug };

if (require.main === module) {
  const { intro, creatures } = appendixB();
  console.log(intro);
  for (const c of creatures) console.log(c.name, '|', c.type, '|', c.ca, '|', c.initiative, '|', c.pv, '|', c.abilities.map((a) => a.slice(1).join(' ')).join(' / '), '|', c.lines.map((l) => l[0]).join(','), '|', c.sections.map((s) => s.title + ':' + s.entries.length).join(' '), c.captions ? '| LEG: ' + c.captions.join(' ¦ ') : '');
  console.log(creatures.length);
}

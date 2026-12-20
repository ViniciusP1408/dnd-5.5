'use strict';
const { loadLines, cleanSlice, findLine, writeCatalog, slug, reflow } = require('./source.cjs');
const { applyClassFigures } = require('./ilustracoes.cjs');
const { applyClassTables, readJSON } = require('./tabelas.cjs');
const { applyClassCreatures } = require('./fichas.cjs');

const CLASSES = ['Bárbaro', 'Bardo', 'Bruxo', 'Clérigo', 'Druida', 'Feiticeiro', 'Guardião', 'Guerreiro', 'Ladino', 'Mago', 'Monge', 'Paladino'];
const TRAIT_DEFS = [
  ['primaryAbility', 'Atributo Primário'],
  ['hitDieText', 'Dado de Ponto de Vida'],
  ['savingThrows', 'Proficiências? em Salvaguardas?'],
  ['skills', 'Proficiências? em Perícias'],
  ['weapons', 'Proficiências? com Armas'],
  ['tools', 'Proficiências? com Ferramentas'],
  ['armor', 'Treinamento com Armaduras?'],
  ['equipment', 'Equipamento Inicial'],
];
const FEATURE = /^Nível (\d+): (.+)$/;

function parseTraits(lines) {
  const text = lines.join(' ').replace(/\s+/g, ' ');
  const re = new RegExp('(' + TRAIT_DEFS.map((d) => d[1]).join('|') + ')', 'g');
  const parts = {};
  const idx = [];
  let m;
  while ((m = re.exec(text))) {
    const def = TRAIT_DEFS.find((d) => new RegExp('^(?:' + d[1] + ')$').test(m[1]));
    idx.push({ key: def[0], at: m.index, end: re.lastIndex });
  }
  idx.forEach((it, k) => {
    parts[it.key] = text.slice(it.end, k + 1 < idx.length ? idx[k + 1].at : text.length).trim();
  });
  return parts;
}

/** Linhas de colunas da tabela: "Rótulo v1 v2 ... v20" */
function parseColumns(lines) {
  const cols = {};
  const VAL = '(?:[+\\-—–]?\\d+(?:d\\d+)?(?: m)?|D\\d+|—|[+]?\\d+d\\d+)';
  const ROW = new RegExp(`^(.*?[A-Za-zÀ-ú)])\\s+((?:${VAL}\\s+){19}${VAL})$`);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(ROW);
    if (!m) continue;
    let label = m[1].trim();
    const prev = lines[i - 1] || '';
    if (prev && prev.length < 25 && /^[A-ZÀ-Ú]/.test(prev) && !/\d$/.test(prev) && !/^Nível|Característica|Bônus de/.test(prev)) label = prev + ' ' + label;
    cols[label] = m[2].trim().split(/\s+/);
  }
  return cols;
}

/** Tabela de conjuração: após "Preparadas ...", pares (preparadas, espaços por círculo). */
function parseSpellTable(lines) {
  const at = lines.findIndex((l) => /^Preparadas\b/.test(l) || /Magias Preparadas$/.test(l));
  if (at < 0) return null;
  const nums = [];
  for (let i = at + 1; i < lines.length && nums.length < 40; i++) {
    const l = lines[i].trim();
    if (!/^[\d —–-]+$/.test(l)) {
      if (nums.length) break;
      continue;
    }
    nums.push(l);
  }
  const rows = [];
  let i = 0;
  while (i < nums.length && rows.length < 20) {
    const a = nums[i];
    if (/^\d+$/.test(a) && i + 1 < nums.length && !/^\d+$/.test(nums[i + 1]) ) {
      rows.push({ prepared: Number(a), slots: digits(nums[i + 1]) });
      i += 2;
    } else {
      const d = a.split(/\s+/);
      rows.push({ prepared: Number(d[0]), slots: digits(d.slice(1).join(' ')) });
      i += 1;
    }
  }
  return rows.length === 20 ? rows : null;
}
function digits(s) {
  return (s.match(/\d/g) || []).map(Number);
}

function isTableJunk(l) {
  return /^[+]?\d+$/.test(l) || l === '—' || /^(Bônus de|Nível|Proficiência Características de Classe|Nível Proficiência Características de Classe)$/.test(l);
}

/** Remove blocos de tabela de características que caem no meio do texto de uma característica. */
function stripTables(lines) {
  const out = [];
  let skipping = false;
  for (const l of lines) {
    if (/^Características d[eo] [A-ZÀ-Ú]/.test(l) && l.length < 40) {
      skipping = true;
      continue;
    }
    if (skipping) {
      const prose = /^[a-zà-ú]/.test(l) || (l.length > 90 && /[a-zà-ú]{4,}/.test(l) && !/\d \d \d \d/.test(l));
      if (!prose) continue;
      skipping = false;
    }
    if (isTableJunk(l)) continue;
    const nums = (l.match(/(^|\s)([+]?\d+|D\d+|—)(?=\s|$)/g) || []).length;
    if (nums >= 10) {
      // linha de coluna da tabela colada no meio do texto: mantém só o texto antes dela
      const cut = l.search(/(\s|^)(?:[A-ZÀ-Ú][\wÀ-ú]* ){0,3}(?:[+]?\d+|D\d+|—)(?:\s+(?:[+]?\d+|D\d+|—)){9}/);
      if (cut > 20) out.push(l.slice(0, cut));
      continue;
    }
    out.push(l);
  }
  return out;
}

/** Pedaços soltos da tabela "Características de <classe>" (que o site monta em Progressão) e um espaço perdido na capitular. */
function fixLeftovers(classes) {
  const cut = (id, name, junk, by) => {
    const f = classes.find((c) => c.id === id).features.find((x) => x.name === name);
    const hits = f.text.filter((p) => p.includes(junk)).length;
    if (hits !== 1) throw new Error('resto de tabela em ' + hits + ' lugares: ' + junk);
    f.text = f.text.flatMap((p) => (p.includes(junk) ? p.replace(junk, by).split('\n') : [p]));
  };
  cut('bruxo', 'Magia de Pacto', 'ma- Magias Espaço Círculo gias', 'magias');
  cut(
    'mago',
    'Conjuração',
    ' Características de Classe Adepto de Ritual, Conjuração, Recuperação Arcana Acadêmico Subclasse de Mago Aumento no Valor de Atributo Memorizar Magia Característica de Subclasse — Aumento no Valor de Atributo — Característica de Subclasse — Aumento no Valor de Atributo — Característica de Subclasse — Aumento no Valor de Atributo — Maestria de Magias Dádiva Épica Assinatura Mágica ',
    '\n'
  );
  for (const c of classes) for (const s of c.subclasses) for (const f of s.features) f.text = f.text.map((p) => p.replace(/^Amagia /, 'A magia '));
}

/** Remove restos de tabela de espaços de magia que vazam para dentro de um parágrafo. */
function scrubSlotTable(p) {
  if (!/——/.test(p)) return p;
  const last = p.lastIndexOf('—');
  const starts = [/\s(?:de )?Atributo [A-ZÀ-Ú][a-zà-ú]+ [A-ZÀ-Ú]/, /\sTruques \d/, /\sEspaços de Magia por Círculo/, /\sMagias Espaços/]
    .map((re) => p.search(re))
    .filter((i) => i >= 0 && i < last);
  if (!starts.length) return p;
  const st = Math.min(...starts);
  return (p.slice(0, st) + ' ' + p.slice(last + 1)).replace(/\s+/g, ' ').trim();
}
const scrubAll = (arr) => arr.map(scrubSlotTable).flatMap((p) => p.split(/ (?=Atributo de Conjuração\. |Foco de Conjuração\. )/));

const OPTIONS_HEAD = /^Opções de (.+)$/;
const SPELL_LIST_HEAD = /^Lista de Magias d[eo] /;

/** Itens de uma lista de opções (invocações, metamagia, manobras): título curto + pré-requisito + texto. */
function parseOptionItems(lines) {
  const items = [];
  let cur = null;
  const isHead = (l, next) =>
    l.length <= 48 && /^[A-ZÀ-Ú]/.test(l) && !/[.,:;!?]/.test(l) && !/\d/.test(l) && next && (/^(Pré-requisitos?|Custo):/.test(next) || next.length > 45);
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l) continue;
    let j = i + 1;
    while (j < lines.length && !lines[j]) j++;
    if (isHead(l, lines[j])) {
      if (cur) items.push(cur);
      cur = { name: l, prerequisite: null, cost: null, lines: [] };
      continue;
    }
    if (!cur) continue;
    const cm = l.match(/^Custo: (.+)$/);
    if (cm && !cur.lines.length) {
      cur.cost = cm[1];
      continue;
    }
    const pm = l.match(/^Pré-requisitos?: (.+)$/);
    if (pm && !cur.lines.length && !cur.prerequisite) {
      // às vezes o texto começa na mesma linha do pré-requisito
      const split = pm[1].match(/^(.*?(?:superior|Pacto d[aoe] [A-ZÀ-Ú][a-zà-ú]+|Truque de Bruxo que Cause Dano(?: com uma Jogada de Ataque)?|Lâmina Sedenta))\s+([A-ZÀ-Ú].*)$/);
      if (split) {
        cur.prerequisite = split[1];
        cur.lines.push(split[2]);
      } else cur.prerequisite = pm[1];
      continue;
    }
    cur.lines.push(l);
  }
  if (cur) items.push(cur);
  let out = items.map((it) => ({ id: slug(it.name), name: it.name, prerequisite: it.prerequisite, cost: it.cost, text: reflow(stripTables(it.lines)) })).filter((it) => it.text.length);
  if (!out.length) {
    // formato "Título. Texto" em parágrafos corridos (ex.: Opções de Manobra)
    for (const para of reflow(stripTables(lines))) {
      const m = para.match(/^([A-ZÀ-Ú][^.]{1,40})\. (.+)$/);
      if (m && !/^(As |Os |Jogue )/.test(m[1])) out.push({ id: slug(m[1]), name: m[1], prerequisite: null, cost: null, text: [m[2]] });
      else if (out.length) out[out.length - 1].text.push(para);
      else {
        const first = para.match(/^(.*?alfabética\.)\s+([A-ZÀ-Ú][^.]{1,40})\. (.+)$/);
        if (first) out.push({ id: slug(first[2]), name: first[2], prerequisite: null, cost: null, text: [first[3]] });
      }
    }
  }
  return out;
}

function splitFeatures(lines, from, to) {
  const feats = [];
  const options = [];
  let cur = null;
  let mode = 'feature'; // feature | options | skip
  let opt = null;
  const nextLong = (i) => {
    let j = i + 1;
    while (j < to && !lines[j]) j++;
    return (lines[j] || '').length > 45;
  };
  for (let i = from; i < to; i++) {
    const l = lines[i];
    const m = l.match(FEATURE);
    if (m) {
      if (cur) feats.push(cur);
      if (opt) options.push(opt);
      opt = null;
      mode = 'feature';
      cur = { level: Number(m[1]), name: m[2].trim(), lines: [] };
      continue;
    }
    const om = l.match(OPTIONS_HEAD);
    if (om && nextLong(i)) {
      if (opt) options.push(opt);
      opt = { group: om[1], lines: [] };
      mode = 'options';
      continue;
    }
    if (SPELL_LIST_HEAD.test(l)) {
      if (opt) options.push(opt);
      opt = null;
      mode = 'skip';
      continue;
    }
    if (mode === 'options') opt.lines.push(l);
    else if (mode === 'feature' && cur) cur.lines.push(l);
  }
  if (cur) feats.push(cur);
  if (opt) options.push(opt);
  const features = feats.map((f) => ({ level: f.level, name: f.name, text: scrubAll(reflow(stripTables(f.lines))) }));
  features.options = options.map((o) => ({ group: o.group, intro: null, items: parseOptionItems(o.lines) }));
  return features;
}

function run() {
  const lines = loadLines();
  const chapterStart = findLine(lines, /^Bárbaro$/, 2400);
  const chapterEnd = findLine(lines, /^Origens dos Personagens$/, chapterStart);
  const all = cleanSlice(lines, chapterStart - 2, chapterEnd);
  const starts = CLASSES.map((c) => {
    const re = new RegExp(`^Traços Básicos d[eo] ${c}$`);
    let i = all.findIndex((l) => re.test(l));
    if (i < 0) {
      // sem título da tabela: ancora na linha "Atributo Primário" após o nome da classe
      const nameAt = all.findIndex((l, k) => l === c && /^Um[a]? /.test(all[k + 1] || ''));
      if (nameAt >= 0) i = nameAt + 1;
    }
    if (i < 0) throw new Error('Classe não encontrada: ' + c);
    return i;
  });
  const classes = [];
  CLASSES.forEach((name, k) => {
    const s = starts[k];
    const e = k + 1 < CLASSES.length ? starts[k + 1] - 3 : all.length;
    const sec = all.slice(s, e);
    const tagline = all[s - 1] && all[s - 1] !== name && /^Um/.test(all[s - 1]) ? all[s - 1] : /^Um/.test(sec[0]) ? sec[0] : null;
    let t = 1;
    while (t < sec.length && !(sec[t].length > 110)) t++;
    const traits = parseTraits(sec.slice(1, t));
    const featStart = sec.findIndex((l) => /^Características de Classe d[eo] /.test(l));
    const becoming = sec.findIndex((l, i) => i > t && /^Tornando-se/.test(l));
    const intro = reflow(sec.slice(t, becoming));
    const subFeat = sec.findIndex((l) => /^Nível 3: Subclasse d[eo]/.test(l));
    let subNames = [];
    if (subFeat >= 0) {
      const txt = sec.slice(subFeat + 1, subFeat + 6).join(' ');
      const m = txt.match(/As subclasses (.+?) (?:estão|são) detalhadas/);
      if (m) subNames = m[1].replace(/ e (?=[^,]+$)/, ', ').split(/,\s*/).map((x) => x.trim());
    }
    const subPos = subNames.map((sn) => {
      const alt = sn.replace(/ de (?=[A-ZÀ-Ú])/, ' da ');
      let i = sec.findIndex((l, i2) => i2 > subFeat + 5 && (l === sn || l === alt));
      if (i < 0) {
        const short = sn.split(' ').slice(-2).join(' ');
        i = sec.findIndex((l, i2) => i2 > subFeat + 5 && l.endsWith(short) && l.length < sn.length + 12 && !FEATURE.test(l));
      }
      return { name: sn, at: i };
    });
    const found = subPos.filter((p) => p.at > 0);
    const firstSub = found.length ? Math.min(...found.map((p) => p.at)) : sec.length;
    const features = splitFeatures(sec, featStart, firstSub);
    const head = sec.slice(0, firstSub);
    const columns = parseColumns(head);
    const spellTable = parseSpellTable(head);
    const ordered = found.sort((a, b) => a.at - b.at);
    const subclasses = ordered.map((p, j) => {
      const end = j + 1 < ordered.length ? ordered[j + 1].at : sec.length;
      const block = sec.slice(p.at, end);
      const tag = block[1] && block[1].length < 80 && !FEATURE.test(block[1]) ? block[1] : null;
      const f0 = block.findIndex((l) => FEATURE.test(l));
      return {
        id: slug(p.name),
        name: p.name,
        tagline: tag,
        intro: reflow(block.slice(tag ? 2 : 1, f0 > 0 ? f0 : block.length)),
        ...(() => {
          const fs2 = f0 > 0 ? splitFeatures(block, f0, block.length) : [];
          return { features: [...fs2], options: fs2.options || [] };
        })(),
      };
    });
    const missing = subPos.filter((p) => p.at < 0).map((p) => p.name);
    if (missing.length) console.warn(name, 'subclasses não localizadas:', missing);
    classes.push({
      id: slug(name),
      name,
      tagline,
      ...traits,
      hitDie: Number((traits.hitDieText || '').match(/D(\d+)/)?.[1] || 0),
      intro,
      features: [...features],
      options: features.options,
      columns,
      spellTable,
      subclasses,
    });
  });
  // ilustrações do capítulo, com legendas e rótulos tirados do meio do texto (ver ilustracoes.cjs)
  const chapterFigure = applyClassFigures(classes);
  // tabelas das características (ver tabelas.cjs); antes, dois restos da tabela da classe colados no meio do texto
  fixLeftovers(classes);
  applyClassTables(classes, readJSON('tabelas-classes.json'));
  // fichas das feras do Senhor das Feras (ver fichas.cjs)
  applyClassCreatures(classes, readJSON('fichas-classes.json'));
  const out = writeCatalog('classes.js', 'DND_CLASSES', classes);
  require('fs').appendFileSync(out, `window.DND_CLASSES_FIGURE = ${JSON.stringify(chapterFigure, null, 1)};\n`, 'utf8');
  console.log(`Classes: ${classes.length} → ${out}`);
  for (const c of classes)
    console.log(
      `${c.name}: d${c.hitDie}, ${c.features.length} caract., colunas [${Object.keys(c.columns).join('; ')}], magias ${c.spellTable ? 'sim' : 'não'}, subclasses: ${c.subclasses.map((s) => s.name + '(' + s.features.length + ')').join(', ')}`
    );
}

if (require.main === module) run();
module.exports = { run };

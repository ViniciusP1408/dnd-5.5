'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('./helpers.cjs');
const G = globalThis;

const uniq = (arr) => new Set(arr).size === arr.length;

test('contagens dos catálogos batem com o Livro do Jogador', () => {
  assert.equal(G.DND_CLASSES.length, 12);
  assert.equal(G.DND_CLASSES.reduce((n, c) => n + c.subclasses.length, 0), 48);
  assert.equal(G.DND_SPECIES.filter((s) => !s.homebrew).length, 10); // homebrew (scripts/content/homebrew.js) fora da conta do livro
  assert.equal(G.DND_BACKGROUNDS.length, 16);
  assert.equal(G.DND_FEATS.length, 75);
  assert.ok(G.DND_SPELLS.length >= 390, 'magias: ' + G.DND_SPELLS.length);
  assert.equal(G.DND_EQUIPMENT.weapons.length, 38);
  assert.equal(G.DND_EQUIPMENT.masteries.length, 8);
});

test('ids são únicos em cada catálogo', () => {
  for (const [name, list] of Object.entries({ classes: G.DND_CLASSES, species: G.DND_SPECIES, backgrounds: G.DND_BACKGROUNDS, feats: G.DND_FEATS, spells: G.DND_SPELLS, weapons: G.DND_EQUIPMENT.weapons, armor: G.DND_EQUIPMENT.armor })) {
    assert.ok(uniq(list.map((x) => x.id)), 'ids repetidos em ' + name);
  }
});

test('toda classe tem dados estruturados e características nos níveis 1..20', () => {
  for (const c of G.DND_CLASSES) {
    const cc = G.DND_CLASS_CORE[c.id];
    assert.ok(cc, 'sem class-core: ' + c.id);
    assert.ok(c.features.some((f) => f.level === 1), c.id + ' sem característica de nível 1');
    assert.ok(c.features.every((f) => f.level >= 1 && f.level <= 20 && f.text.length), c.id + ' característica inválida');
    for (const [k, arr] of Object.entries(cc.progression)) assert.equal(arr.length, 20, `${c.id}.${k}`);
    for (const s of cc.skills.from === 'any' ? [] : cc.skills.from) assert.ok(G.DND_CORE.SKILLS.some((x) => x.id === s), 'perícia desconhecida ' + s);
    for (const s of c.subclasses) assert.ok(s.features.length >= 3, `${c.id}/${s.id} com poucas características`);
  }
});

test('talento de cada antecedente existe no catálogo de talentos', () => {
  for (const b of G.DND_BACKGROUNDS) {
    const id = G.DND_CHARACTER.featIdFromName(b.feat);
    assert.ok(id, 'talento não encontrado: ' + b.feat);
    assert.equal(G.DND_FEATS.find((f) => f.id === id).category, 'origem');
    assert.equal(b.abilities.length, 3);
    assert.equal(b.skills.length, 2);
    for (const s of b.skills) assert.ok(G.DND_CORE.SKILLS.some((x) => x.name === s), 'perícia ' + s);
  }
});

test('magias têm campos obrigatórios e classes válidas', () => {
  const lists = new Set(Object.values(G.DND_CLASS_CORE).filter((c) => c.spellcasting).map((c) => c.spellcasting.list));
  for (const s of G.DND_SPELLS) {
    assert.ok(s.level >= 0 && s.level <= 9, s.name);
    assert.ok(s.castingTime && s.range && s.components && s.duration, 'campos ausentes: ' + s.name);
    assert.ok(s.text.length, 'sem texto: ' + s.name);
    for (const c of s.classes) assert.ok(lists.has(c), `classe ${c} em ${s.name}`);
  }
  for (const l of lists) assert.ok(G.DND_SPELLS.filter((s) => s.classes.includes(l) && s.level === 1).length >= 8, 'lista pequena: ' + l);
});

test('armaduras iniciais das classes existem no catálogo', () => {
  for (const cc of Object.values(G.DND_CLASS_CORE)) {
    for (const ids of Object.values(cc.startingArmor || {})) for (const id of ids) assert.ok(G.DND_EQUIPMENT.armor.some((a) => a.id === id), id);
  }
});

test('glossário contém as condições', () => {
  const conds = G.DND_RULES.glossary.filter((g) => g.tag === 'Condição').map((g) => g.term);
  for (const n of ['Amedrontado', 'Atordoado', 'Caído', 'Cego', 'Exaustão', 'Imobilizado', 'Incapacitado', 'Invisível', 'Paralisado', 'Petrificado', 'Surdo']) assert.ok(conds.includes(n), n);
});

test('Regras: sem itens repetidos na lista do Compêndio', () => {
  for (const ch of window.DND_RULES.chapters) {
    const secs = ch.sections.filter((s) => s.title);
    assert.equal(new Set(secs.map((s) => s.id)).size, secs.length, ch.id + ': id repetido');
    const label = secs.map((s) => s.title + '|' + (s.context || ''));
    assert.equal(new Set(label).size, label.length, ch.id + ': título repetido sem tópico');
    assert.ok(!secs.some((s, i) => i && secs[i - 1].title === s.title), ch.id + ': título repetido em seguida');
  }
});

test('Regras: tabelas do livro inteiras e no lugar do texto quebrado', () => {
  const all = window.DND_RULES.chapters.flatMap((ch) => ch.sections.flatMap((s) => (s.tables || []).map((t) => ({ ch, s, t }))));
  const get = (title) => all.find((x) => x.t.title === title);
  for (const [title, rows] of [['Ações', 12], ['Modificadores de Atributo', 16], ['Perícias', 18], ['Bugigangas', 100], ['Evolução do Personagem', 20], ['Conjurador Multiclasse: Espaços de Magia por Círculo de Magia', 20], ['Escolas de Magia', 8], ['Planos Externos', 17]]) {
    assert.ok(get(title), 'falta a tabela ' + title);
    assert.equal(get(title).t.rows.length, rows, title);
  }
  for (const { s, t } of all) {
    for (const r of t.rows) assert.equal(r.length, t.head.length, t.title + ': linha com colunas a mais ou a menos');
    if (t.afterParagraph != null) assert.ok(t.afterParagraph >= 0 && t.afterParagraph < s.paragraphs.length, t.title + ': posição fora da seção');
  }
  const text = window.DND_RULES.chapters.flatMap((ch) => ch.sections.flatMap((s) => s.paragraphs)).join('\n');
  for (const frag of ['Valor 16-17 18-19', 'Dificuldade da Tarefa CD Dificuldade', 'Minúsculo 0,75 por 0,75 m 4 por quadrado', '1d100 Bugigangas 01']) assert.ok(!text.includes(frag), 'sobrou fragmento: ' + frag);
  assert.ok(text.includes('Os heróis Passanel, Molliver, Mercion e Valente'), 'legenda da ilustração sumiu');
});

test('Magias e equipamento: tabelas do livro no lugar do texto achatado', () => {
  const sp = (n) => G.DND_SPELLS.find((s) => s.name === n);
  for (const [name, n, rows] of [['Controlar o Clima', 3, 5], ['Augúrio', 1, 4], ['Reencarnar', 1, 10], ['Teleporte', 1, 6], ['Criação', 1, 5], ['Confusão', 1, 4], ['Palavra Sagrada', 1, 4], ['Rajada Prismática', 1, 8], ['Muralha Prismática', 1, 7], ['Vidência', 2, 3]]) {
    const s = sp(name);
    assert.equal((s.tables || []).length, n, name);
    assert.equal(s.tables[0].rows.length, rows, name);
    for (const t of s.tables) assert.ok(t.afterParagraph >= 0 && t.afterParagraph < s.text.length, name + ': posição');
  }
  assert.ok(!sp('Teleporte').text.includes('—'), 'Teleporte: sobrou célula vazia');
  assert.ok(sp('Controlar o Clima').text.some((p) => p.includes('altere o estágio em um')), 'palavra partida não foi juntada');
  assert.ok(sp('Lentidão').text.some((p) => p.includes('bem-sucedido em uma salvaguarda')), 'bem-sucedido');
  const gear = (n) => G.DND_EQUIPMENT.gear.find((g) => g.name === n);
  for (const [name, rows] of [['Foco Arcano', 5], ['Foco Druídico', 3], ['Munição', 5], ['Símbolo Sagrado', 3]]) assert.equal(gear(name).tables[0].rows.length, rows, name);
  assert.ok(gear('Foco Arcano').text.includes('Um Bruxo canaliza magia através de um Foco Arcano.'), 'legenda da ilustração sumiu');
});

test('Magias de invocação: ficha de criatura inteira na magia certa', () => {
  const sp = (n) => G.DND_SPELLS.find((s) => s.name === n);
  const owners = { 'Animar Objetos': 'Objetos Animados', 'Convocar Celestial': 'Espírito Celestial', 'Convocar Elemental': 'Espírito Elemental', 'Convocar Feérico': 'Espírito Feérico', 'Convocar Montaria': 'Montaria Sobrenatural', 'Inseto Gigante': 'Inseto Gigante', 'Invocar Aberração': 'Espírito Aberrante', 'Invocar Constructo': 'Espírito do Constructo', 'Invocar Dragão': 'Espírito Dracônico', 'Invocar Fera': 'Espírito Bestial', 'Invocar Ínfero': 'Espírito Ínfero', 'Invocar Morto-Vivo': 'Espírito Morto-Vivo' };
  assert.equal(G.DND_SPELLS.filter((s) => s.creature).length, Object.keys(owners).length);
  for (const [name, creature] of Object.entries(owners)) {
    const c = sp(name).creature;
    assert.equal(c && c.name, creature, name);
    assert.deepEqual(c.abilities.map((a) => a[0]), ['For', 'Des', 'Con', 'Int', 'Sab', 'Car'], name);
    assert.ok(c.sections.some((s) => s.title === 'Ações' && s.entries.length), name + ': sem ações');
  }
  // nenhum pedaço de ficha sobrou no texto de magia nenhuma
  for (const s of G.DND_SPELLS) for (const p of s.text) assert.ok(!/^(MOD SG|For \d+ |Int \d+ |Traços$|Ações$|Ações Bônus$|Reações$|CA \d+ )/.test(p), s.name + ': sobrou "' + p.slice(0, 40) + '"');
  // a metade do Espírito Aberrante que estava em Invocar Animais foi para a ficha dele
  assert.ok(sp('Invocar Animais').text[0].startsWith('Você conjura espíritos da natureza'));
  assert.ok(sp('Invocar Aberração').creature.sections.find((s) => s.title === 'Ações').entries.some((e) => e.name.startsWith('Raio Ocular')));
  assert.deepEqual(sp('Invocar Morto-Vivo').creature.abilities[3], ['Int', 4, '–3', '–3']);
  // frase partida pela ficha no meio da coluna volta a ser uma só
  assert.ok(sp('Convocar Feérico').text[1].includes('(nenhuma ação é necessária). Se você não emitir nenhum'));
});

test('Ficha de invocação calculada pelo círculo usado', () => {
  const sp = (n) => G.DND_SPELLS.find((s) => s.name === n);
  const at = (n, c) => G.DND_SUMMON.atCircle(sp(n).creature, c, sp(n));
  const ab = at('Invocar Aberração', 6);
  assert.equal(ab.ca, '17');
  assert.equal(ab.pv, '60');
  const acts = ab.sections.find((s) => s.title === 'Ações').entries;
  assert.ok(acts[0].text.includes('igual a 3'), 'ataques múltiplos');
  assert.ok(acts.find((e) => e.name.startsWith('Garras')).text.includes('1d10 + 9 pontos de dano Cortante'));
  assert.equal(at('Convocar Celestial', 7).ca, '18 ou 20 (apenas Defensor)');
  assert.equal(at('Invocar Ínfero', 8).pv, '80 (apenas Demônio) ou 70 (apenas Diabo) ou 90 (apenas Yugoloth)');
  assert.ok(at('Convocar Montaria', 4).pv.startsWith('45 (a montaria tem um número de Dados de Vida [d10s] igual a 4)'));
  assert.ok(at('Animar Objetos', 7).sections[0].entries[0].text.includes('3d4 + 3 (Médio ou menor), 4d6'));
  // no próprio círculo nada sobra como fórmula; o texto do livro continua na magia
  for (const s of G.DND_SPELLS.filter((x) => x.creature))
    for (let c = s.level; c <= 9; c++) assert.ok(!/círculo da magia|círculo de magia acima|por círculo de magia/.test(JSON.stringify(G.DND_SUMMON.atCircle(s.creature, c, s))), s.name + ' ' + c);
  assert.equal(sp('Invocar Aberração').creature.ca, '11 + o círculo da magia');
});

test('Apêndice B: criaturas no Compêndio', () => {
  const ch = G.DND_RULES.chapters.find((c) => c.id === 'estatisticas-de-criaturas');
  assert.ok(ch, 'falta o Apêndice B');
  const cr = ch.sections.filter((s) => s.creature);
  assert.equal(cr.length, 51);
  const get = (n) => cr.find((s) => s.title === n).creature;
  assert.deepEqual(get('Camelo').abilities, [['For', 15, '+2', '+2'], ['Des', 8, '–1', '–1'], ['Con', 17, '+3', '+5'], ['Int', 2, '–4', '–4'], ['Sab', 11, '+0', '+0'], ['Car', 5, '–3', '–3']]);
  assert.equal(get('Elefante').pv, '76 (8d12 + 24)');
  assert.equal(get('Diabrete').type, 'Ínfero Minúsculo (Diabo), Ordeiro e Mau');
  assert.equal(get('Aranha').sections.find((s) => s.title === 'Ações').entries[0].text.slice(-12), '(1d4) Venenoso.'.slice(-12));
  assert.ok(get('Sprite').sections[0].entries.some((e) => e.text.includes('Mortos-Vivos')));
  for (const s of cr) {
    assert.ok(s.creature.page >= 346 && s.creature.page <= 359, s.title + ': página');
    assert.ok(s.creature.lines.some((l) => l[0] === 'ND'), s.title + ': ND');
    assert.ok(!JSON.stringify(s.creature).includes('APÊNDICE'), s.title + ': cabeçalho no texto');
  }
  assert.equal(ch.sections[0].paragraphs.length, 2);
});

test('Ficha de invocação com os números do conjurador', () => {
  const sp = (n) => G.DND_SPELLS.find((s) => s.name === n);
  const k = { attack: 7, dc: 15, pb: 3, mod: 4 };
  for (const s of G.DND_SPELLS.filter((x) => x.creature)) {
    const t = JSON.stringify(G.DND_SUMMON.forCaster(G.DND_SUMMON.atCircle(s.creature, s.level, s), k));
    assert.ok(!/modificador de ataque mágico|evitar sua magia|CD para evitar magia|seu Bônus de Proficiência|modificador de atributo de conjuração/.test(t), s.name);
  }
  const ab = G.DND_SUMMON.forCaster(sp('Invocar Aberração').creature, k);
  assert.ok(ab.sections.find((s) => s.title === 'Ações').entries[1].text.startsWith('Jogada de Ataque Corpo a Corpo: +7 para acertar'));
  assert.ok(ab.sections.find((s) => s.title === 'Traços').entries[0].text.includes('Salvaguarda de Sabedoria: CD 15,'));
  assert.equal(ab.lines.find((l) => l[0] === 'ND')[1], 'Nenhum (XP 0; BP +3)');
  assert.ok(G.DND_SUMMON.forCaster(sp('Animar Objetos').creature, k).sections[0].entries[0].text.includes('2d6 + 7 (Grande)'));
});

test('Ilustrações de criaturas do livro', () => {
  const fs = require('fs');
  const path = require('path');
  const figs = [...G.DND_SPELLS.filter((s) => s.figure).map((s) => s.figure), ...G.DND_RULES.chapters.flatMap((c) => c.sections).filter((s) => s.creature && s.creature.figure).map((s) => s.creature.figure)];
  assert.equal(figs.length, 25);
  for (const f of figs) for (const i of f.images) for (const file of [i.src, i.mask]) assert.ok(fs.existsSync(path.join(__dirname, '..', file)), file);
  const sp = (n) => G.DND_SPELLS.find((s) => s.name === n);
  // legendas trocadas de lugar pelo PDF voltaram para a magia certa, embaixo da imagem
  assert.ok(sp('Convocar Familiar').figure.caption.startsWith('Espíritos invocados por Convocar Familiar'));
  assert.ok(sp('Convocar Feérico').figure.caption.includes('Espírito Feérico enfurecido'));
  assert.ok(!sp('Convocar Elemental').text.some((p) => p.includes('Convocar Familiar assumem')));
  assert.equal(sp('Invocar Dragão').figure.caption, 'Espírito Dracônico (Frio)');
  assert.ok(!sp('Invocar Constructo').text.includes('Espírito Dracônico (Frio)'));
});

test('Ilustrações das classes do livro', () => {
  const fs = require('fs');
  const path = require('path');
  const C = G.DND_CLASSES;
  const subs = C.flatMap((c) => c.subclasses);
  for (const x of [...C, ...subs]) assert.ok(x.figure, x.name);
  const figs = [G.DND_CLASSES_FIGURE, ...C.map((c) => c.figure), ...subs.map((s) => s.figure), ...[...C, ...subs].flatMap((x) => x.scenes || [])];
  assert.equal(figs.length, 78);
  assert.equal(new Set(figs.map((f) => f.images[0].src)).size, 78);
  for (const f of figs) {
    assert.ok(f.caption || f.alt);
    for (const i of f.images) for (const file of [i.src, i.mask]) assert.ok(fs.existsSync(path.join(__dirname, '..', file)), file);
  }
  for (const s of subs) assert.equal(s.figure.caption, s.name);
  // rótulos e legendas impressos junto das artes não ficam mais no meio das regras
  const rules = JSON.stringify(C, (k, v) => (k === 'figure' || k === 'scenes' ? undefined : v));
  for (const s of subs) assert.ok(!rules.includes('Subclasse ' + s.name), s.name);
  assert.ok(!/uiva para a lua|Feiticeira Delina|Yolande impressiona|entre um aliado e o ataque/.test(rules));
  assert.ok(C.find((c) => c.id === 'druida').features.some((f) => f.text.join(' ').includes('magias que tenham um componente Material')));
});

test('Tabelas das classes e subclasses', () => {
  const C = G.DND_CLASSES;
  const all = C.flatMap((c) => [...c.features, ...c.subclasses.flatMap((s) => s.features)]);
  const tables = all.flatMap((f) => (f.tables || []).map((t) => ({ f, t })));
  assert.equal(tables.length, 34);
  for (const { f, t } of tables) {
    assert.ok(t.afterParagraph >= 0 && t.afterParagraph < f.text.length, t.title);
    for (const r of t.rows) assert.equal(r.length, t.head.length, t.title);
    assert.ok(!f.text.join(' ').includes(t.title + ' ' + t.head[0]), t.title);
  }
  const tb = (n) => tables.find((x) => x.t.title === n).t;
  // magias citadas nas tabelas de subclasse: nível certo e uma linha por nível
  assert.deepEqual(tb('Magias do Ínfero').rows[3], ['9', 'Missão, Praga de Insetos']);
  assert.deepEqual(tb('Magias do Andarilho Feérico').rows.map((r) => r[0]), ['3', '5', '9', '13', '17']);
  assert.deepEqual(tb('Formas de Feras').rows[2], ['8', '8', '1', 'Sim']);
  const surge = tb('Surto de Magia Selvagem').rows;
  assert.equal(surge.length, 25);
  surge.forEach((r, i) => assert.equal(r[0], [i * 4 + 1, i * 4 + 4].map((n) => String(n % 100).padStart(2, '0')).join('-')));
  // as duas subclasses conjuradoras de um terço usam a mesma progressão
  assert.deepEqual(tb('Conjuração de Cavaleiro Místico').rows, tb('Conjuração de Trapaceiro Arcano').rows);
  assert.ok(!/Amagia|ma- Magias Espaço|Conjuração, Recuperação Arcana Acadêmico/.test(JSON.stringify(C)));
});

test('Feras do Senhor das Feras: fichas e números do guardião', () => {
  const sub = G.DND_CLASSES.find((c) => c.id === 'guardiao').subclasses.find((s) => s.id === 'senhor-das-feras');
  const [comp, , , share] = sub.features;
  assert.deepEqual(comp.creatures.map((x) => x.name), ['Fera da Terra', 'Fera do Céu', 'Fera do Mar']);
  assert.ok(comp.text[comp.text.length - 1].endsWith('a antiga desaparece quando a nova surge.'));
  assert.equal(share.text.length, 1);
  assert.ok(share.text[0].endsWith('a até 9 metros de você.'));
  const k = { attack: 6, dc: 14, pb: 3, mod: 3, level: 7 };
  const [terra, ceu, mar] = comp.creatures.map((x) => G.DND_SUMMON.forCompanion(x, k));
  assert.equal(terra.ca, '16');
  assert.equal(terra.pv, '40 (Dados de Vida: 7d8)');
  assert.equal(ceu.pv, '39 (Dados de Vida: 7d6)');
  const hit = (x) => x.sections.find((s) => s.title === 'Ações').entries[0].text;
  assert.ok(hit(terra).includes('+6 para acertar') && hit(terra).includes('1d8 + 5 pontos de dano'));
  assert.ok(hit(ceu).includes('1d4 + 6 pontos de dano Cortante'));
  assert.ok(hit(mar).includes('(CD 14 para escapar)'));
  assert.ok(!/seu modificador|seu nível|evitar sua magia|é igual ao seu/.test(JSON.stringify([terra, ceu, mar])));
});

test('diferenças 5.0 → 5.5 da página inicial: links existem e os números batem com os catálogos', () => {
  require('../scripts/content/diferencas.js');
  const E = G.DND_EQUIPMENT;
  const has = (list, id) => list.some((x) => x.id === id);
  const ok = {
    regras: (a, b) => (a === 'glossario' ? has(G.DND_RULES.glossary, b) : has(G.DND_RULES.chapters.find((c) => c.id === a).sections, b)),
    condicoes: (a) => G.DND_RULES.glossary.some((g) => g.id === a && g.tag === 'Condição'),
    talentos: (a) => !a || has(G.DND_FEATS, a),
    magias: (a) => has(G.DND_SPELLS, a),
    equipamento: (a, b) => (!b && ['armas', 'armaduras', 'propriedades', 'ferramentas', 'aventura'].includes(a)) || (a === 'propriedades' && has(E.masteries, b)) || (a === 'aventura' && has(E.gear, b)),
    classes: (a) => !a,
    especies: (a) => !a,
    antecedentes: (a) => !a,
  };
  const items = G.DND_DIFFERENCES.flatMap((g) => g.items);
  assert.ok(uniq(items.map((x) => x.title)));
  for (const x of items) {
    const [tab, a, b] = x.to.split('/');
    assert.ok(ok[tab](a, b), 'link quebrado: ' + x.to);
    assert.ok(x.before && x.now && x.link, x.title);
  }
  const text = (f) => f.benefits.map((b) => b.text).join(' ');
  assert.ok(G.DND_FEATS.filter((f) => f.category === 'geral').every((f) => /em 1\b/.test(text(f))), 'todo talento Geral aumenta atributo');
  assert.ok(G.DND_FEATS.filter((f) => f.category === 'dadiva-epica').every((f) => /em 1\b/.test(text(f)) && /30/.test(text(f))), 'toda Dádiva Épica aumenta até 30');
  assert.deepEqual(G.DND_CLASSES.filter((c) => c.features.some((f) => f.level === 1 && f.name === 'Maestria em Arma')).map((c) => c.id), ['barbaro', 'guardiao', 'guerreiro', 'ladino', 'paladino']);
  // aba Mudanças: as 12 classes, cada característica citada existe no nível dito e cada subclasse 5.5 existe uma vez só
  const K = G.DND_DIFFERENCES_CLASSES;
  assert.deepEqual(K.map((k) => k.id), G.DND_CLASSES.map((c) => c.id));
  for (const k of K) {
    const cls = G.DND_CLASSES.find((c) => c.id === k.id);
    for (const x of k.changes) assert.ok(cls.features.some((f) => f.level === x.level && f.name === x.name), k.id + ': ' + x.level + ' ' + x.name);
    const now = k.subclasses.filter((s) => s.to).map((s) => s.to).sort();
    assert.deepEqual(now, cls.subclasses.map((s) => s.name).sort(), k.id + ': subclasses');
    assert.ok(k.subclasses.every((s) => s.from || s.to), k.id);
  }
  assert.ok(uniq(G.DND_DIFFERENCES.map((g) => g.id)));
  // espécies: as 10 do livro de 2024 aparecem uma vez e cada traço citado existe
  const S = G.DND_DIFFERENCES_SPECIES;
  assert.deepEqual(S.filter((x) => x.to).map((x) => x.to).sort(), G.DND_SPECIES.filter((x) => !x.homebrew).map((x) => x.id).sort());
  for (const x of S.filter((y) => y.to)) for (const ch of x.changes) if (ch.trait) assert.ok(G.DND_SPECIES.find((y) => y.id === x.to).traits.some((t) => t.title === ch.name), x.to + ': ' + ch.name);
  // condições: as 15 de 2024 cobertas uma vez (mudadas + iguais)
  const CD = G.DND_DIFFERENCES_CONDITIONS;
  const cids = [...CD.list.map((x) => x.to), ...CD.same.map((n) => G.DND_RULES.glossary.find((g) => g.term === n).id)].sort();
  assert.deepEqual(cids, G.DND_RULES.glossary.filter((g) => g.tag === 'Condição').map((g) => g.id).sort());
  // equipamento: cada arma e armadura de 2024 citada existe; as 13 armaduras cobertas
  const Q = G.DND_DIFFERENCES_EQUIPMENT;
  for (const n of [...Q.weapons.map((x) => x.to).filter(Boolean), ...Q.newWeapons]) assert.ok(G.DND_EQUIPMENT.weapons.some((w) => w.name === n), 'arma 5.5: ' + n);
  assert.deepEqual(Q.armor.map((x) => x.to).sort(), G.DND_EQUIPMENT.armor.map((a) => a.name).sort());
  // talentos: os 42 do 5.0, cada nome de 2024 citado existe e não se repete
  const FL = G.DND_DIFFERENCES_FEATS.list;
  assert.equal(FL.length, 42);
  assert.ok(uniq(FL.map((x) => x.from)));
  const fto = FL.map((x) => x.to).filter(Boolean);
  assert.ok(uniq(fto));
  for (const n of fto) assert.ok(G.DND_FEATS.some((f) => f.name === n), 'talento 5.5: ' + n);
  // magias: as 361 do 5.0 contadas uma vez; cada nome 5.5 citado existe e não se repete
  const D = G.DND_DIFFERENCES_SPELLS;
  assert.equal(D.same + D.renamed.length + D.removed.length, D.total5);
  const cited = [...D.renamed.map((x) => x[1]), ...D.added];
  assert.ok(uniq(cited));
  for (const n of cited) assert.ok(G.DND_SPELLS.some((s) => s.name === n), 'magia 5.5: ' + n);
  assert.equal(D.same + cited.length, G.DND_SPELLS.length);
  // antecedentes: os 16 de 2024 aparecem e os nomes do 5.0 não se repetem
  const BL = G.DND_DIFFERENCES_BACKGROUNDS.list;
  assert.deepEqual([...new Set(BL.map((x) => x.to))].sort(), G.DND_BACKGROUNDS.map((x) => x.id).sort());
  assert.ok(uniq(BL.filter((x) => x.from).map((x) => x.from)));
  assert.ok(BL.every((x) => !x.from || x.skills.length === 2));
  assert.ok(G.DND_SPECIES_CORE.elfo.choices.find((c) => c.id === 'linhagem').options.map((o) => o.label).join() === 'Alto Elfo,Drow,Elfo Silvestre');
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeChar } = require('./helpers.cjs');
const G = globalThis;
const CH = G.DND_CHARACTER;
const INV = G.DND_INVENTORY;
const DICE = G.DND_DICE;
const AUTO = G.DND_SPELL_AUTO;

test('equipamento inicial do Guerreiro (A) + Soldado vira itens, moedas e armadura vestida', () => {
  const c = makeChar({ classId: 'guerreiro', backgroundId: 'soldado', equipmentChoice: { class: 'A', background: 'A' } });
  const { items, coins } = INV.startingEquipment(c);
  assert.equal(coins, 18);
  const by = (n) => items.find((i) => i.name === n);
  assert.equal(by('Azagaia').qty, 8);
  assert.equal(by('Flechas').qty, 20);
  assert.equal(by('Cota de Malha').equipped, true);
  assert.equal(by('Espada Grande').ref, 'arma:espada-grande');
  assert.equal(by('Roupas de Viagem').ref, 'equip:roupas-viagem');
  c.items = items;
  const d = CH.derive(c);
  assert.equal(d.ac.value, 16); // cota de malha, sem Destreza
  assert.ok(INV.ammoFor(c, G.DND_EQUIPMENT.weapons.find((w) => w.id === 'arco-curto')).qty === 20);
});

test('opção B dá só ouro; armadura desequipada some da CA', () => {
  const c = makeChar({ classId: 'guerreiro', backgroundId: 'soldado', equipmentChoice: { class: 'C', background: 'B' } });
  const se = INV.startingEquipment(c);
  assert.equal(se.items.length, 0);
  assert.equal(se.coins, 205);
  const c2 = makeChar({ classId: 'clerigo', backgroundId: 'acolito', baseScores: { for: 10, des: 14, con: 12, int: 8, sab: 15, car: 8 } });
  c2.items = INV.startingEquipment(c2).items;
  assert.equal(CH.derive(c2).ac.value, 17); // cota parcial 13 + 2 Des + escudo
  c2.items.find((i) => i.kind === 'escudo').equipped = false;
  assert.equal(CH.derive(c2).ac.value, 15);
});

test('abrir kit separa os itens', () => {
  const kit = INV.makeItem('equip:kit-de-aventureiro');
  const contents = INV.kitContents(kit);
  const names = contents.map((i) => i.qty + ' ' + i.name);
  assert.ok(names.includes('10 Tocha'));
  assert.ok(names.includes('10 Rações'));
  assert.ok(contents.every((i) => i.ref));
});

test('carga: Força × 7,5 kg', () => {
  const c = makeChar({ classId: 'guerreiro', backgroundId: 'soldado' });
  c.items = INV.startingEquipment(c).items;
  const d = CH.derive(c);
  assert.equal(d.load.capacity, d.scores.for * 7.5);
  assert.ok(d.load.weight > 50);
});

test('dados: expressões, crítico e vantagem', () => {
  for (let i = 0; i < 200; i++) {
    const r = DICE.roll('2d6+3');
    assert.ok(r.total >= 5 && r.total <= 15);
    const crit = DICE.roll('1d8+2', { crit: true });
    assert.equal(crit.parts[0].rolls.length, 2);
    const gwf = DICE.roll('2d6', { min: 3 });
    assert.ok(gwf.total >= 6);
    const t = DICE.d20(5, 'vantagem');
    assert.equal(t.faces.length, 2);
    assert.equal(t.kept, Math.max(...t.faces));
    assert.equal(t.total, t.kept + 5);
  }
  assert.equal(DICE.combine(true, true), 'normal');
  assert.equal(DICE.scaleDice('1d10', 3), '3d10');
});

test('PV rolados ao subir de nível substituem a média', () => {
  const c = makeChar({ classId: 'guerreiro', level: 3 });
  const avg = CH.derive(c).hpMax; // 10+1 + 2×(6+1)
  c.hpRolls = { 2: 10, 3: 1 };
  assert.equal(CH.derive(c).hpMax, avg + (10 - 6) + (1 - 6));
});

test('recursos de classe e recuperação', () => {
  const g = CH.derive(makeChar({ classId: 'guerreiro', subclassId: 'mestre-da-batalha', level: 9 }));
  const ids = g.resources.map((r) => r.id);
  assert.deepEqual(ids, ['recuperar-folego', 'surto-de-acao', 'indomavel', 'superioridade']);
  assert.equal(g.resources.find((r) => r.id === 'superioridade').max, 5);
  const b = CH.derive(makeChar({ classId: 'barbaro', level: 5 }));
  assert.equal(b.resources[0].max, 3);
  const bard = CH.derive(makeChar({ classId: 'bardo', level: 5, baseScores: { for: 8, des: 14, con: 12, int: 10, sab: 10, car: 16 } }));
  assert.equal(bard.resources[0].max, 3);
  assert.equal(bard.resources[0].short, 'all');
});

test('automação de magias: ataque, salvaguarda, cura e aprimoramentos', () => {
  const S = (id) => G.DND_SPELLS.find((s) => s.id === id);
  const fire = AUTO.analyze(S('raio-de-fogo'));
  assert.equal(fire.attack, 'distancia');
  assert.equal(AUTO.effectExpr(S('raio-de-fogo'), fire, 11, 0, 3), '3d10');
  const ball = AUTO.analyze(S('bola-de-fogo'));
  assert.equal(ball.save, 'des');
  assert.equal(AUTO.effectExpr(S('bola-de-fogo'), ball, 5, 5, 3), '8d6+2d6');
  const cure = AUTO.analyze(S('curar-ferimentos'));
  assert.equal(AUTO.effectExpr(S('curar-ferimentos'), cure, 1, 1, 3), '2d8+3');
});

test('validação pede Especialização do Ladino', () => {
  const c = makeChar({ classId: 'ladino', level: 1 });
  assert.ok(CH.validate(c).some((i) => /Especialização/.test(i.msg)));
});

test('consumíveis e detalhes do catálogo de itens', () => {
  const pot = INV.makeItem('equip:pocao-de-cura');
  assert.equal(INV.consumable(pot).heal, '2d4+2');
  assert.equal(INV.consumable(INV.makeItem('equip:acido')).save, 'des');
  assert.equal(INV.consumable(INV.makeItem('equip:kit-de-curandeiro')).charges, 10);
  assert.equal(INV.consumable(INV.makeItem('arma:adaga')), null);
  const groups = new Set(INV.catalog().map((x) => x.group));
  for (const g of ['Armas', 'Armaduras', 'Escudos', 'Consumíveis', 'Equipamento de Aventura', 'Ferramentas']) assert.ok(groups.has(g), g);
  assert.deepEqual(INV.details('armadura:cota-de-malha').lines, ['CA 16', 'Força 13', 'Desvantagem em Furtividade']);
});

test('habilidades e magias de outras fontes sobrevivem à normalização', () => {
  const c = CH.normalize({ classId: 'monge', customFeatures: [{ uid: 'a', name: 'Bênção', max: 2, used: 1, recharge: 'longo' }], extraSpells: [{ uid: 'b', id: 'curar-ferimentos', ability: 'sab', mode: 'usos', max: 1, used: 0 }] });
  assert.equal(c.customFeatures[0].name, 'Bênção');
  assert.equal(c.extraSpells[0].id, 'curar-ferimentos');
  const old = CH.normalize({ classId: 'monge' });
  assert.deepEqual(old.customFeatures, []);
  assert.deepEqual(old.extraSpells, []);
});

test('itens guardados ficam fora da carga', () => {
  const c = CH.normalize({ classId: 'guerreiro', baseScores: { for: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 } });
  c.items = [INV.makeItem('armadura:cota-de-malha'), INV.makeItem('arma:adaga')];
  const full = INV.load(c, 10, 'Médio').weight;
  c.items[0].carried = false;
  assert.ok(INV.load(c, 10, 'Médio').weight < full - 20);
});

test('ataques próprios, magias próprias e edições sobrevivem à normalização', () => {
  const c = CH.normalize({ classId: 'monge', customAttacks: [{ uid: 'a', name: 'Mordida', die: '1d6' }], customSpells: [{ id: 'propria-x', name: 'Raio', level: 1, text: ['Causa 2d6 de dano Elétrico.'] }], spellEdits: { 'bola-de-fogo': { castingTime: 'Ação Bônus' } } });
  assert.equal(c.customAttacks[0].name, 'Mordida');
  assert.equal(c.customSpells[0].id, 'propria-x');
  assert.equal(c.spellEdits['bola-de-fogo'].castingTime, 'Ação Bônus');
  assert.deepEqual(CH.normalize({}).spellEdits, {});
});

test('leitura automática de magia editada não usa o cache do original', () => {
  const AUTO = window.DND_SPELL_AUTO;
  const s = window.DND_SPELLS.find((x) => x.id === 'bola-de-fogo');
  assert.ok(/8d6/.test(AUTO.analyze(s).damage));
  const ed = { ...s, _edited: true, text: ['Cada criatura faz uma salvaguarda de Destreza, sofrendo 10d6 de dano Ígneo se falhar ou metade se for bem-sucedida.'] };
  assert.ok(/10d6/.test(AUTO.analyze(ed).damage));
  assert.ok(/8d6/.test(AUTO.analyze(s).damage));
});

test('imagem do personagem: só data URL de imagem é aceita', () => {
  const ok = 'data:image/webp;base64,UklGRhIAAABXRUJQVlA4';
  assert.equal(CH.normalize({ portrait: ok }).portrait, ok);
  assert.equal(CH.normalize({ portrait: 'javascript:alert(1)' }).portrait, '');
  assert.equal(CH.normalize({ portrait: 'https://exemplo.com/a.png' }).portrait, '');
  assert.equal(CH.normalize({}).portrait, '');
});

test('proficiências aprendidas na ficha entram no cálculo', () => {
  const base = { classId: 'mago', backgroundId: 'sabio', level: 5, baseScores: { for: 10, des: 14, con: 12, int: 16, sab: 12, car: 8 } };
  const before = CH.derive(base);
  assert.ok(!before.armorTraining.includes('leve'));
  const c = { ...base, extraProfs: { armor: ['leve'], weapons: ['arma:arco-longo'], tools: ['Kit de Herbalismo'], languages: ['Élfico'], skills: ['atletismo'], expertise: ['atletismo'], saves: ['sab'], lixo: ['x'] } };
  const d = CH.derive(c);
  assert.ok(d.armorTraining.includes('leve'));
  assert.ok(CH.weaponProficient(d.weaponTraining, window.DND_EQUIPMENT.weapons.find((w) => w.id === 'arco-longo')));
  assert.ok(d.toolProfs.includes('Kit de Herbalismo'));
  const atl = d.skills.find((s) => s.id === 'atletismo');
  assert.ok(atl.prof && atl.expertise);
  assert.equal(atl.value, d.mods.for + 2 * d.pb);
  assert.ok(d.saves.find((s) => s.id === 'sab').prof);
  assert.deepEqual(Object.keys(CH.normalize(c).extraProfs).sort(), ['armor', 'expertise', 'languages', 'saves', 'skills', 'tools', 'weapons']);
});

test('talentos de Origem no Aumento de Atributo e repetíveis contados', () => {
  // Livro: "ou outro talento à sua escolha para o qual atenda os pré-requisitos"; Origem não tem pré-requisito
  const base = { classId: 'guerreiro', backgroundId: 'soldado', level: 4, baseScores: { for: 15, des: 13, con: 14, int: 10, sab: 12, car: 8 } };
  const before = CH.derive(base).hpMax;
  const tough = CH.normalize({ ...base, levelChoices: { 4: { featId: 'vigoroso' } } });
  assert.ok(CH.allFeatIds(tough).includes('vigoroso'));
  assert.equal(CH.derive(tough).hpMax, before + 8);
  const vig = window.DND_FEATS.find((f) => f.id === 'vigoroso');
  assert.ok(CH.featPrereq(vig, CH.normalize(base), 4).ok);
  // Habilidoso duas vezes (antecedente + nível 4) = 6 perícias extras
  const bgHab = window.DND_BACKGROUNDS.find((b) => /Habilidoso/.test(b.feat));
  const twice = CH.normalize({ ...base, backgroundId: bgHab.id, levelChoices: { 4: { featId: 'habilidoso' } } });
  assert.equal(CH.extraSkillCount(twice), 6);
  assert.equal(CH.featPicks(twice).filter((f) => f === 'habilidoso').length, 2);
});

test('nível 20: Corpo e Mente / Campeão Primitivo e Dádiva do Ataque Irresistível', () => {
  // Livro: Corpo e Mente "Destreza e Sabedoria aumentam em 4, até no máximo 25"
  const asi = (o) => ({ featId: 'aumento-no-valor-de-atributo', asi: o });
  const monk = (level) => CH.normalize({ classId: 'monge', level, backgroundId: 'soldado', baseScores: { for: 10, des: 15, con: 13, int: 8, sab: 15, car: 10 },
    levelChoices: { 4: asi({ des: 2 }), 8: asi({ des: 1, sab: 1 }), 12: asi({ sab: 2 }), 16: asi({ sab: 1, des: 1 }), 19: { featId: 'dadiva-do-ataque-irresistivel', asi: { des: 1 } } } });
  const d19 = CH.derive(monk(19));
  assert.equal(d19.scores.des, 20);
  assert.equal(d19.scores.sab, 19);
  const d20 = CH.derive(monk(20));
  assert.equal(d20.scores.des, 24);
  assert.equal(d20.scores.sab, 23);
  assert.equal(d20.ac.value, 10 + 7 + 6);
  assert.deepEqual(d20.devastating, { ability: 'des', bonus: 24 });
  // teto 25 do Corpo e Mente
  const high = CH.normalize({ ...monk(20), baseScores: { for: 10, des: 20, con: 13, int: 8, sab: 22, car: 10 } });
  assert.equal(CH.derive(high).scores.des, 25); // 20 + Dádiva = 21, +4 parado em 25
  // Bárbaro: Força e Constituição
  const barb = CH.derive(CH.normalize({ classId: 'barbaro', level: 20, backgroundId: 'soldado', baseScores: { for: 16, des: 12, con: 15, int: 8, sab: 10, car: 10 } }));
  assert.equal(barb.scores.for, 20);
  assert.equal(barb.scores.con, 19);
});

test('talentos aplicados sozinhos na ficha (pedido de 21/12: "talentos automáticos na ficha")', () => {
  const base = { classId: 'guerreiro', backgroundId: 'soldado', speciesId: 'humano', level: 4, baseScores: { for: 15, des: 14, con: 14, int: 10, sab: 12, car: 8 } };
  const d0 = CH.derive(CH.normalize(base));
  const at = (featId, over) => CH.derive(CH.normalize({ ...base, ...over, levelChoices: { 4: { featId } } }));
  // Velocista: "Seu Deslocamento aumenta em 3 metros"
  assert.equal(at('velocista').speed, d0.speed + 3);
  // Atleta: Deslocamento de Escalada igual ao Deslocamento
  assert.equal(at('atleta').climbSpeed, d0.speed);
  assert.equal(d0.climbSpeed, 0);
  // Sorrateiro: Visão às Cegas de 3 metros
  assert.equal(at('sorrateiro').blindsight, 3);
  // Treinamento com Armas Marciais e Especialista em Armaduras Pesadas
  const mago = { classId: 'mago', backgroundId: 'sabio', level: 4 };
  assert.ok(!CH.derive(CH.normalize({ ...base, ...mago })).weaponTraining.includes('marcial'));
  assert.ok(at('treinamento-com-armas-marciais', mago).weaponTraining.includes('marcial'));
  // Mestre em Armaduras Médias: Destreza 16 soma +3 na armadura Média (Peitoral 14 + 3)
  const med = { classId: 'guerreiro', armorId: 'couraca-peitoral', baseScores: { for: 15, des: 16, con: 14, int: 10, sab: 12, car: 8 } };
  const peitoral = window.DND_EQUIPMENT.armor.find((a) => a.id === 'couraca-peitoral');
  assert.equal(CH.derive(CH.normalize({ ...base, ...med })).ac.value, peitoral.ac + 2);
  assert.equal(at('mestre-em-armaduras-medias', med).ac.value, peitoral.ac + 3);
  // Valentão de Taverna (talento de Origem do Humano): armas improvisadas e o texto do que já está na ficha
  const v = CH.derive(CH.normalize({ ...base, originFeats: [null, 'valentao-de-taverna'] }));
  assert.ok(v.featIds.includes('valentao-de-taverna'));
  assert.ok(v.weaponTraining.includes('improvisadas'));
  assert.match(v.featAuto['valentao-de-taverna'], /1d4 \+ Força/);
});

test('Dano Garantido: o 1 no dado rola de novo', () => {
  const orig = globalThis.crypto.getRandomValues;
  const seq = [0, 3]; // 1 e depois 4 num d4
  globalThis.crypto.getRandomValues = (arr) => ((arr[0] = seq.length ? seq.shift() : 1), arr);
  try {
    const r = DICE.roll('1d4+2', { reroll1: true });
    assert.deepEqual(r.parts[0].rolls, [1]);
    assert.deepEqual(r.parts[0].counted, [4]);
    assert.equal(r.total, 6);
  } finally {
    globalThis.crypto.getRandomValues = orig;
  }
});

test('magias sempre preparadas da subclasse (tabelas do livro)', () => {
  const lin = makeChar({ classId: 'clerigo', subclassId: 'dominio-da-luz', level: 5 });
  const ids = CH.derive(lin).subclassSpells.spells.map((x) => x.id);
  // tabela do Domínio da Luz: nível 3 e 5; "Mãos Ardentes" do livro é a magia Mãos Flamejantes
  assert.deepEqual(ids, ['fogo-das-fadas', 'maos-flamejantes', 'raio-ardente', 'ver-o-invisivel', 'bola-de-fogo', 'luz-do-dia']);
  assert.equal(CH.derive({ ...lin, level: 3 }).subclassSpells.spells.length, 4);
  // Círculo da Terra: depende do terreno escolhido no Descanso Longo
  const terra = makeChar({ classId: 'druida', subclassId: 'circulo-da-terra', level: 3 });
  // Idioma Druídico: Falar com Animais sempre preparada, com ou sem terreno
  assert.deepEqual(CH.derive(terra).subclassSpells.spells.map((x) => x.id), ['falar-com-animais']);
  terra.state.landTerrain = 'Polar';
  assert.deepEqual(CH.derive(terra).subclassSpells.spells.map((x) => x.id), ['falar-com-animais', 'nevoa-obscurecente', 'paralisar-pessoa', 'raio-de-gelo']);
  // Destruição do Paladino (nível 2) e Montaria Fiel (nível 5)
  const pal = (level) => CH.derive(makeChar({ classId: 'paladino', subclassId: level >= 3 ? 'juramento-da-devocao' : null, level })).subclassSpells.spells.map((x) => x.id);
  assert.deepEqual(pal(1), []);
  assert.ok(pal(2).includes('destruicao-divina') && !pal(2).includes('convocar-montaria'));
  assert.ok(pal(5).includes('convocar-montaria'));
  // subclasse sem tabela de magias
  assert.equal(CH.derive(makeChar({ classId: 'guerreiro', subclassId: 'campeao', level: 3 })).subclassSpells.spells.length, 0);
});

test('Forma Selvagem: formas do Apêndice B pela tabela Formas de Feras e pelo Círculo da Lua', () => {
  const druid = (subclassId, level) => CH.derive(makeChar({ classId: 'druida', subclassId, level })).wildShape;
  assert.equal(CH.derive(makeChar({ classId: 'druida', level: 1 })).wildShape, null);
  const t2 = druid(null, 2);
  // livro: "quatro formas Animais [...] Nível de Desafio máximo de 1/4 e que não possuem um Deslocamento de Voo"
  assert.equal(t2.known, 4);
  assert.equal(t2.maxCR, 0.25);
  assert.equal(t2.tempHp, 2);
  assert.ok(t2.beasts.some((b) => b.name === 'Lobo'));
  assert.ok(!t2.beasts.some((b) => /Voo/.test(b.speed)));
  assert.ok(t2.beasts.every((b) => /^Fera/.test(b.type)));
  // Círculo da Lua: ND = nível ÷ 3, PV temporários = 3 × nível
  const lua = druid('circulo-da-lua', 3);
  assert.equal(lua.maxCR, 1);
  assert.equal(lua.tempHp, 9);
  assert.ok(lua.beasts.some((b) => b.name === 'Urso Negro'));
  // a partir do nível 8: formas com voo
  assert.ok(druid('circulo-da-terra', 8).beasts.some((b) => /Voo/.test(b.speed)));
  assert.equal(CH.creatureCR({ lines: [['ND', '1/4 (XP 50; BP +2)']] }), 0.25);
});

test('escolhas dentro dos talentos e Iniciado em Magia repetível', () => {
  const msgs = (c) => CH.validate(c).map((i) => i.msg).join(' | ');
  // Sábio dá Iniciado em Magia (Mago); no nível 4 o mesmo talento de novo, com outra lista; no 8, Mente Aguçada
  const c = makeChar({ classId: 'guerreiro', subclassId: 'campeao', backgroundId: 'sabio', level: 8, levelChoices: { 4: { featId: 'iniciado-em-magia' }, 8: { featId: 'mente-agucada', asi: { int: 1 } } } });
  const inst = CH.featInstances(c).filter((x) => x.id === 'iniciado-em-magia');
  assert.deepEqual(inst.map((x) => x.key), ['iniciado-em-magia', 'iniciado-em-magia#2']);
  assert.equal(CH.initiateList(c, inst[0]), 'Mago'); // lista fixa do antecedente
  assert.match(msgs(c), /Iniciado em Magia \(2ª vez\): escolha a lista/);
  assert.match(msgs(c), /Mente Aguçada: escolha a perícia/);
  c.featChoices['iniciado-em-magia#2'] = { list: 'Mago', cantrips: [], spell: [] };
  assert.match(msgs(c), /lista diferente/);
  c.featChoices['iniciado-em-magia#2'] = { list: 'Druida', cantrips: ['orientacao', 'bordao-mistico'], spell: ['bom-fruto'] };
  assert.doesNotMatch(msgs(c), /2ª vez/);
  // Mente Aguçada: Arcanismo (já proficiente pelo Sábio) vira Especialização; Natureza vira proficiência
  c.featChoices['mente-agucada'] = { skill: 'arcanismo' };
  const arc = CH.derive(c).skills.find((s) => s.id === 'arcanismo');
  assert.ok(arc.prof && arc.expertise);
  c.featChoices['mente-agucada'] = { skill: 'natureza' };
  const nat = CH.derive(c).skills.find((s) => s.id === 'natureza');
  assert.ok(nat.prof && !nat.expertise);
  // Especialista em Perícia: proficiência numa perícia e Especialização em outra
  const e = makeChar({ classId: 'guerreiro', subclassId: 'campeao', backgroundId: 'soldado', level: 4, levelChoices: { 4: { featId: 'especialista-em-pericia', asi: { for: 1 } } } });
  assert.match(msgs(e), /Especialista em Perícia: escolha a perícia e a Especialização/);
  e.featChoices['especialista-em-pericia'] = { skill: 'furtividade', expertise: 'atletismo' };
  const sk = (id) => CH.derive(e).skills.find((s) => s.id === id);
  assert.ok(sk('furtividade').prof && !sk('furtividade').expertise);
  assert.ok(sk('atletismo').expertise);
  // Adepto Elemental duas vezes: tipos diferentes
  const a = makeChar({ classId: 'mago', subclassId: 'evocador', backgroundId: 'sabio', level: 8, levelChoices: { 4: { featId: 'adepto-elemental', asi: { int: 1 } }, 8: { featId: 'adepto-elemental', asi: { int: 1 } } } });
  a.featChoices = { ...a.featChoices, 'adepto-elemental': { damage: 'Ígneo' }, 'adepto-elemental#2': { damage: 'Ígneo' } };
  assert.match(msgs(a), /tipo de dano diferente/);
  a.featChoices['adepto-elemental#2'] = { damage: 'Gélido' };
  assert.doesNotMatch(msgs(a), /Adepto/);
});

test('Grandark: item homebrew que desperta com o nível do personagem', () => {
  const mk = (level) => {
    const c = makeChar({ classId: 'bruxo', subclassId: 'patrono-grande-antigo', speciesId: 'asmodiano', backgroundId: 'andarilho', level });
    c.items = [INV.makeItem('arma:espada-grande', { name: 'Grandark', equipped: true, artifact: 'grandark' })];
    return CH.derive(c);
  };
  const d3 = mk(3);
  const a3 = d3.artifacts[0];
  assert.equal(a3.stage.name, 'Andarilho');
  assert.equal(a3.bonus, 0);
  assert.equal(a3.next.level, 5);
  assert.equal(d3.blindsight, 3);
  assert.deepEqual(a3.stances.map((s) => s.id), ['espada', 'defensiva']);
  assert.ok(a3.powers.some((p) => p.id === 'talho') && a3.powers.some((p) => p.id === 'armadura'));
  assert.ok(a3.locked.some((p) => p.id === 'orquidea'));
  const en = d3.resources.find((r) => r.id === 'grandark-energia');
  assert.equal(en.max, d3.pb);
  assert.equal(a3.powers.find((p) => p.id === 'talho').roll(3).expr, '2d8');
  const d11 = mk(11);
  assert.equal(d11.artifacts[0].stage.name, 'Evanescente');
  assert.equal(d11.artifacts[0].bonus, 2);
  assert.equal(d11.blindsight, 9);
  assert.equal(d11.artifacts[0].powers.find((p) => p.id === 'talho').roll(11).expr, '4d8');
  assert.equal(mk(20).artifacts[0].stage.name, 'Avançado');
  // sem o item marcado, nada aparece
  const c = makeChar({ classId: 'bruxo', backgroundId: 'andarilho', level: 3 });
  c.items = [INV.makeItem('arma:espada-grande')];
  assert.equal(CH.derive(c).artifacts.length, 0);
  assert.ok(!CH.derive(c).resources.some((r) => r.id === 'grandark-energia'));
});

test('Ceifadora de Almas do Dio: outro item que desperta, sem posturas', () => {
  const mk = (level) => {
    const c = makeChar({ classId: 'paladino', subclassId: 'juramento-da-gloria', speciesId: 'asmodiano', backgroundId: 'nobre', level });
    c.items = [INV.makeItem('arma:glaive', { name: 'Ceifadora de Almas', equipped: true, artifact: 'ceifadora' })];
    return CH.derive(c);
  };
  const a3 = mk(3).artifacts[0];
  assert.equal(a3.stage.name, 'Estígio');
  assert.equal(a3.stances.length, 0);
  assert.equal(a3.blindsight, 0);
  assert.ok(a3.powers.some((p) => p.id === 'estrela-da-morte') && a3.powers.some((p) => p.id === 'mao-rasgadora'));
  assert.equal(a3.powers.find((p) => p.id === 'estrela-da-morte').roll(3).expr, '2d10');
  assert.ok(mk(3).resources.some((r) => r.id === 'ceifadora-energia'));
  const a17 = mk(17).artifacts[0];
  assert.equal(a17.stage.name, 'Portador do Crepúsculo');
  assert.equal(a17.bonus, 3);
  assert.equal(a17.locked.length, 0);
  // fichas de exemplo: Dio com a Ceifadora empunhada e sem escudo (arma de Duas Mãos)
  require('../scripts/content/exemplos.js');
  const dio = G.DND_EXAMPLES.find((x) => x.id === 'gc-dio');
  assert.ok(dio.items.some((i) => i.artifact === 'ceifadora' && i.equipped));
  assert.ok(!dio.items.some((i) => i.kind === 'escudo' && i.equipped));
});

test('armas que despertam dos outros exemplos: cada ficha tem a sua, e o foco soma na CD de magia', () => {
  require('../scripts/content/exemplos.js');
  const H = G.DND_HOMEBREW;
  // cada ficha de exemplo tem exatamente uma arma que desperta, empunhada e sintonizada
  for (const c of G.DND_EXAMPLES) {
    const arts = c.items.filter((i) => i.artifact);
    assert.equal(arts.length, 1, c.id);
    assert.ok(arts[0].equipped && c.attuned.includes(arts[0].name), c.id);
    assert.ok(H.items[arts[0].artifact], c.id);
  }
  assert.equal(G.DND_EXAMPLES.find((x) => x.id === 'gc-sieghart').items.find((i) => i.artifact).name, 'Soluna');
  // Soluna: estágios pelas classes do Sieghart, dano que cresce com o nível
  const s5 = H.artifact('soluna', 5);
  assert.equal(s5.stage.name, 'Senhor da Guerra');
  assert.equal(s5.bonus, 1);
  assert.equal(s5.powers.find((p) => p.id === 'investida').roll(5).expr, '3d10');
  assert.equal(H.artifact('soluna', 17).powers.find((p) => p.id === 'investida').roll(17).expr, '5d10');
  // Soluna: fases Sol e Lua desde o nível 1, Eclipse e os golpes Fases de Luna e Corona Solar no 17
  assert.deepEqual(H.artifact('soluna', 3).stances.map((x) => x.id), ['sol', 'lua']);
  const s17 = H.artifact('soluna', 17);
  assert.deepEqual(s17.stances.map((x) => x.id), ['sol', 'lua', 'eclipse']);
  assert.equal(s17.powers.find((p) => p.id === 'fases-de-luna').roll(17, 6).expr, '4d10');
  assert.equal(s17.powers.find((p) => p.id === 'sol-a-pino').roll(17, 6).save, 'Constituição');
  assert.equal(s17.powers.find((p) => p.id === 'sol-e-luna').roll(17, 6, { mods: { for: 5 } }).expr, '4d6+5');
  // Despertar no nível 5 (1 uso, 3 cargas, +1d6); Soberano das Lâminas no 17, só Desperto; Sol Radiante e Luna Necrótico
  const desp = s5.powers.find((p) => p.id === 'despertar');
  assert.deepEqual([desp.once, desp.charge, desp.awaken, desp.roll(5).expr, desp.roll(17).expr], ['soluna-despertar', 3, '1d6', '4d8', '8d8']);
  assert.ok(!s5.powers.some((p) => p.id === 'soberano'));
  const sob = H.artifact('soluna', 17).powers.find((p) => p.id === 'soberano');
  assert.deepEqual([sob.awake, sob.blades, sob.cost, sob.roll(17).expr], [true, true, 3, '10d8']);
  assert.ok(!H.artifact('soluna', 3).powers.some((p) => p.id === 'despertar'));
  assert.equal(s5.powers.find((p) => p.id === 'lamina-flamejante').roll(5).type, 'Radiante');
  assert.equal(s5.powers.find((p) => p.id === 'sol-e-luna').roll(5, 3, { mods: { for: 3 } }).type, 'Necrótico');
  // foco (Cajado Violeta da Arme): o bônus do estágio soma na CD e no ataque de magia
  const mk = (level) => {
    const c = makeChar({ classId: 'mago', subclassId: 'evocador', level });
    c.items = [INV.makeItem('arma:cajado', { name: 'Cajado Violeta', equipped: true, artifact: 'cajado-violeta' })];
    return CH.derive(c);
  };
  const plain = CH.derive(makeChar({ classId: 'mago', subclassId: 'evocador', level: 5 }));
  assert.equal(mk(5).spellcasting.saveDC, plain.spellcasting.saveDC + 1);
  assert.equal(mk(5).spellcasting.attack, plain.spellcasting.attack + 1);
  assert.equal(mk(3).spellcasting.itemBonus, undefined);
  // CD dos golpes pelo atributo da arma; reação "dano evitado" usa o BP
  assert.deepEqual(H.items['cajado-violeta'].dcAbilities, ['int']);
  assert.equal(H.items['vajra'].powers.find((p) => p.id === 'cauda-do-dragao').roll(5, 3).expr, '1d10+3');
  assert.ok(H.items['maverick'].proficient);
});

test('ganhos de classe com escolha: Estilo de Luta Adicional do Campeão e outras escolhas de subclasse', () => {
  // Campeão nível 7: pede outro talento de Estilo de Luta, que entra nos talentos e na CA (Defensivo)
  const c = makeChar({ classId: 'guerreiro', subclassId: 'campeao', level: 7 });
  c.classChoices = { 'estilo-de-luta': 'arquearia' };
  assert.ok(CH.validate(c).some((i) => i.msg === 'Escolha: Estilo de Luta Adicional.'));
  c.classChoices['estilo-de-luta-adicional'] = 'defensivo';
  assert.ok(!CH.validate(c).some((i) => /Estilo de Luta/.test(i.msg)));
  assert.ok(CH.allFeatIds(c).includes('arquearia') && CH.allFeatIds(c).includes('defensivo'));
  assert.ok(CH.featInstances(c).some((f) => f.id === 'defensivo' && f.from === 'Estilo de Luta Adicional'));
  // no nível 6 a escolha ainda não existe
  assert.ok(!CH.classChoiceList({ ...c, level: 6 }).some((ch) => ch.id === 'estilo-de-luta-adicional'));
  // escolha de outra subclasse não vale
  assert.ok(!CH.allFeatIds({ ...c, subclassId: 'mestre-da-batalha' }).includes('defensivo'));
  // Conhecimento Primordial: perícia extra
  const b = makeChar({ classId: 'barbaro', subclassId: 'trilha-do-berserker', level: 3 });
  b.classChoices = { 'conhecimento-primordial': ['natureza'] };
  assert.ok(CH.derive(b).skills.find((s) => s.id === 'natureza').prof);
  // Aspecto dos Selvagens (Pantera): escalada; Coruja: Visão no Escuro
  const w = makeChar({ classId: 'barbaro', subclassId: 'trilha-do-coracao-selvagem', level: 6 });
  w.classChoices = { 'aspecto-dos-selvagens': 'pantera' };
  assert.equal(CH.derive(w).climbSpeed, CH.derive(w).speed);
  w.classChoices['aspecto-dos-selvagens'] = 'coruja';
  assert.ok(CH.derive(w).darkvision >= 18);
  // Golpes Abençoados: Golpe Divino vira botão de acerto; Conjuração Poderosa marca os truques
  const k = makeChar({ classId: 'clerigo', subclassId: 'dominio-da-vida', level: 7 });
  k.classChoices = { 'ordem-divina': 'protetor', 'golpes-abencoados': 'golpe-divino' };
  assert.equal(CH.derive(k).classStrikes[0].name, 'Golpe Divino');
  k.classChoices['golpes-abencoados'] = 'conjuracao-poderosa';
  assert.ok(CH.derive(k).potentCantrips);
  // Gíria do Ladrão: idioma fixo + escolhido; Estudioso da Guerra: ferramenta
  const l = makeChar({ classId: 'ladino', subclassId: 'ladrao', level: 3 });
  l.classChoices = { 'giria-do-ladrao': ['Infernal'] };
  assert.deepEqual(CH.derive(l).classLanguages, ['Gíria de Ladrão', 'Infernal']);
  const m = makeChar({ classId: 'guerreiro', subclassId: 'mestre-da-batalha', level: 3 });
  m.classChoices = { 'estudioso-da-guerra-ferramenta': 'Ferramentas de Ferreiro' };
  assert.ok(CH.derive(m).toolProfs.includes('Ferramentas de Ferreiro'));
});

test('escolhas de magia de característica: Arcana Mística, Descobertas Mágicas, Maestria e Assinatura', () => {
  const w = makeChar({ classId: 'bruxo', subclassId: 'patrono-infero', level: 13 });
  const ids = CH.classChoiceList(w).filter((ch) => ch.spells).map((ch) => ch.id);
  assert.deepEqual(ids, ['arcana-mistica-6', 'arcana-mistica-7']);
  assert.ok(CH.validate(w).some((i) => i.msg === 'Escolha: Arcana Mística: 6º círculo.'));
  const six = G.DND_SPELLS.find((s) => s.level === 6 && s.classes.includes('Bruxo'));
  w.classChoices['arcana-mistica-6'] = [six.id];
  assert.ok(!CH.validate(w).some((i) => /6º círculo/.test(i.msg)));
  assert.deepEqual(CH.derive(w).classSpells, [{ id: six.id, src: 'Arcana Mística', free: 'longo', key: 'arcana-mistica-6:' + six.id }]);
  // Descobertas Mágicas só com Colégio do Conhecimento, a partir do nível 6
  const b = makeChar({ classId: 'bardo', subclassId: 'colegio-do-conhecimento', level: 6 });
  assert.ok(CH.classChoiceList(b).some((ch) => ch.id === 'descobertas-magicas'));
  assert.ok(!CH.classChoiceList({ ...b, subclassId: 'colegio-da-danca' }).some((ch) => ch.id === 'descobertas-magicas'));
  // Mago 20: Maestria (1º e 2º) e Assinatura (2 de 3º)
  const m = makeChar({ classId: 'mago', subclassId: 'evocador', level: 20 });
  const sp = CH.classChoiceList(m).filter((ch) => ch.spells);
  assert.deepEqual(sp.map((ch) => ch.id), ['maestria-de-magias-1', 'maestria-de-magias-2', 'assinatura-magica']);
  assert.equal(sp[2].spells.count, 2);
});

test('quadro de Resistências e Imunidades: espécie, Fúria, escolha e condicionais', () => {
  const b = makeChar({ classId: 'barbaro', subclassId: 'trilha-do-berserker', level: 6, speciesId: 'draconato', speciesChoices: { heranca: 'vermelho' } });
  let df = CH.derive(b).defenses;
  assert.deepEqual(df.resist, ['Ígneo']);
  assert.deepEqual(df.immune, []);
  b.state.raging = true;
  df = CH.derive(b).defenses;
  assert.deepEqual(df.resist, ['Ígneo', 'Contundente', 'Cortante', 'Perfurante']);
  assert.deepEqual(df.immune, ['Amedrontado', 'Enfeitiçado']);
  // Resistência Ínfera: escolha guardada em state.defensePick; Tiferino Infernal soma Ígneo
  const w = makeChar({ classId: 'bruxo', subclassId: 'patrono-infero', level: 10, speciesId: 'tiferino', speciesChoices: { tamanho: 'medio', legado: 'infernal' } });
  assert.deepEqual(CH.derive(w).defenses.resist, ['Ígneo']);
  w.state.defensePick = { 'resistencia-infera': ['Psíquico'] };
  assert.deepEqual(CH.derive(w).defenses.resist, ['Ígneo', 'Psíquico']);
  assert.equal(CH.derive({ ...w, level: 9 }).defenses.list.some((x) => x.id === 'resistencia-infera'), false);
  // condicional: Filho da Tempestade só conta com "Ativa" marcado
  const m = makeChar({ classId: 'druida', subclassId: 'circulo-do-mar', level: 10 });
  assert.deepEqual(CH.derive(m).defenses.resist, []);
  m.state.defenseOn = { 'filho-da-tempestade': true };
  assert.deepEqual(CH.derive(m).defenses.resist, ['Elétrico', 'Gélido', 'Trovejante']);
  // Proteção Natural segue o terreno
  const t = makeChar({ classId: 'druida', subclassId: 'circulo-da-terra', level: 10 });
  t.state.landTerrain = 'Polar';
  assert.deepEqual(CH.derive(t).defenses.resist, ['Gélido']);
  assert.deepEqual(CH.derive(t).defenses.immune, ['Envenenado']);
});

test('armas de Lin, Holy e Azin seguem a arte: leque, martelo e braçadeiras', () => {
  const H = G.DND_HOMEBREW;
  const [leque, vemb, mart] = ['cetro-aurora', 'bastao-raposa', 'luz-de-serdin'].map((id) => H.items[id]);
  assert.deepEqual([leque.name, leque.base, leque.focus], ['Leque da Aurora', 'arma:adaga', true]);
  assert.deepEqual([vemb.name, vemb.base, vemb.unarmed], ['Vembrassa da Raposa', 'arma:clava', 'bonus']);
  assert.deepEqual([mart.name, mart.base], ['Martelo de Roose', 'arma:martelo-de-guerra']);
  assert.equal(H.items['vajra'].unarmed, 'hit');
  // nenhum resto das armas antigas nos textos
  for (const it of [leque, vemb, mart]) assert.doesNotMatch(JSON.stringify(it), /cetro\b(?!-)|bastão|\bespada\b/i);
  assert.equal(H.artifact('bastao-raposa', 5).bonus, 1);
});

test('Despertar Momentâneo: no nível 3 a arma conta como nível 5 só durante o clímax', () => {
  const CH = require('../scripts/rules/character.js');
  const c = makeChar({ level: 3 });
  c.items.push({ uid: 'v', name: 'Vajra', qty: 1, artifact: 'vajra' });
  let a = CH.derive(c).artifacts[0];
  assert.equal(a.climax, false);
  assert.ok(!a.powers.some((p) => p.id === 'despertar'));
  c.state.climax = { id: 'vajra', used: {} };
  const d = CH.derive(c);
  a = d.artifacts[0];
  assert.equal(a.climax, true);
  assert.equal(a.bonus, 1);
  assert.ok(['despertar', 'cauda-do-dragao'].every((id) => a.powers.some((p) => p.id === id)));
  assert.equal(a.powers.find((p) => p.id === 'despertar').roll(3, d.pb, d).expr, '4d8');
});

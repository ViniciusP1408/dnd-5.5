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

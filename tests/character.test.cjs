'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeChar } = require('./helpers.cjs');
const G = globalThis;
const CH = G.DND_CHARACTER;
const CORE = G.DND_CORE;

test('modificadores e bônus de proficiência', () => {
  assert.equal(CORE.modifier(10), 0);
  assert.equal(CORE.modifier(8), -1);
  assert.equal(CORE.modifier(15), 2);
  assert.equal(CORE.modifier(20), 5);
  assert.deepEqual([1, 4, 5, 8, 9, 12, 13, 16, 17, 20].map(CORE.proficiencyBonus), [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
});

test('compra de pontos: 27 pontos', () => {
  assert.equal(CORE.pointBuyCost({ for: 15, des: 15, con: 15, int: 8, sab: 8, car: 8 }), 27);
  assert.equal(CORE.pointBuyCost({ for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 }), 0);
  assert.equal(CORE.pointBuyCost({ for: 16, des: 8, con: 8, int: 8, sab: 8, car: 8 }), Infinity);
});

test('guerreiro anão nível 1: PV, CA com cota de malha e salvaguardas', () => {
  const c = makeChar({ classId: 'guerreiro', speciesId: 'anao', backgroundId: 'soldado', backgroundBonus: { for: 2, con: 1 }, armorId: 'cota-de-malha', shield: false });
  const d = CH.derive(c);
  assert.equal(d.scores.for, 17);
  assert.equal(d.scores.con, 14);
  // d10 + Con(+2) + Tenacidade Anã (+1)
  assert.equal(d.hpMax, 13);
  assert.equal(d.ac.value, 16);
  assert.ok(d.saves.find((s) => s.id === 'for').prof);
  assert.equal(d.saves.find((s) => s.id === 'for').value, 3 + 2);
  // Soldado: Atletismo, Intimidação
  assert.ok(d.skills.find((s) => s.id === 'atletismo').prof);
  assert.equal(d.feats[0].id, 'atacante-selvagem');
});

test('PV em níveis maiores usam a média fixa', () => {
  const c = makeChar({ classId: 'mago', level: 5, baseScores: { for: 8, des: 14, con: 14, int: 15, sab: 12, car: 10 } });
  // 6+2 no 1º, depois 4 níveis × (4+2)
  assert.equal(CH.derive(c).hpMax, 8 + 4 * 6);
});

test('Vigoroso soma 2 PV por nível', () => {
  const c = makeChar({ classId: 'guerreiro', level: 3, backgroundId: 'fazendeiro' });
  const base = CH.derive(makeChar({ classId: 'guerreiro', level: 3 })).hpMax;
  assert.equal(CH.derive(c).hpMax, base + 6);
});

test('defesa sem armadura do monge e do bárbaro', () => {
  const monk = CH.derive(makeChar({ classId: 'monge', baseScores: { for: 10, des: 16, con: 12, int: 8, sab: 14, car: 8 } }));
  assert.equal(monk.ac.value, 10 + 3 + 2);
  const barb = CH.derive(makeChar({ classId: 'barbaro', baseScores: { for: 15, des: 14, con: 16, int: 8, sab: 10, car: 8 }, shield: true }));
  assert.equal(barb.ac.value, 10 + 2 + 3 + 2);
});

test('armadura média limita Destreza a +2', () => {
  const d = CH.derive(makeChar({ classId: 'clerigo', armorId: 'cota-de-malha-parcial', shield: true, baseScores: { for: 10, des: 18, con: 12, int: 8, sab: 15, car: 8 } }));
  assert.equal(d.ac.value, 13 + 2 + 2);
});

test('conjuração: CD, espaços e magias preparadas', () => {
  const d = CH.derive(makeChar({ classId: 'mago', level: 5, baseScores: { for: 8, des: 14, con: 13, int: 16, sab: 12, car: 10 } }));
  assert.equal(d.spellcasting.saveDC, 8 + 3 + 3);
  assert.deepEqual(d.spellcasting.slots, [4, 3, 2]);
  assert.equal(d.spellcasting.prepared, 9);
  assert.equal(d.spellcasting.cantrips, 4);
  const w = CH.derive(makeChar({ classId: 'bruxo', level: 11 }));
  assert.deepEqual(w.spellcasting.pact, { count: 3, level: 5 });
  const p = CH.derive(makeChar({ classId: 'paladino', level: 9 }));
  assert.deepEqual(p.spellcasting.slots, [4, 3, 2]);
  assert.equal(p.spellcasting.cantrips, 0);
});

test('Ordem Divina Taumaturgo concede truque extra', () => {
  const d = CH.derive(makeChar({ classId: 'clerigo', classChoices: { 'ordem-divina': 'taumaturgo' } }));
  assert.equal(d.spellcasting.cantrips, 4);
});

test('elfo silvestre corre 10,5 m e drow enxerga 36 m', () => {
  assert.equal(CH.derive(makeChar({ speciesId: 'elfo', speciesChoices: { linhagem: 'elfo-silvestre' } })).speed, 10.5);
  assert.equal(CH.derive(makeChar({ speciesId: 'elfo', speciesChoices: { linhagem: 'drow' } })).darkvision, 36);
});

test('características incluem subclasse a partir do nível 3', () => {
  const c = makeChar({ classId: 'guerreiro', level: 3, subclassId: 'campeao' });
  const f = CH.features(c);
  assert.ok(f.some((x) => x.source === 'Campeão'));
  assert.ok(f.every((x) => x.level <= 3));
});

test('validação aponta pendências e aceita personagem completo', () => {
  assert.ok(CH.validate(CH.blank()).length > 3);
  const ok = makeChar({
    name: 'Brakka',
    classId: 'guerreiro',
    classChoices: { 'estilo-de-luta': 'defensivo' },
    backgroundId: 'soldado',
    speciesId: 'anao',
    languages: ['Anão', 'Orc'],
    backgroundBonus: { for: 2, con: 1 },
    classSkills: ['acrobacia', 'percepcao'],
  });
  assert.deepEqual(CH.validate(ok).map((i) => i.msg), ['Escolha 3 armas para Maestria em Arma.']);
  ok.weaponMasteries = ['espada-longa', 'machado-grande', 'arco-longo'];
  assert.deepEqual(CH.validate(ok), []);
});

test('aumentos por nível: +2, talento com +1 e limite 20', () => {
  const c = makeChar({ classId: 'guerreiro', level: 8, backgroundId: 'soldado', speciesId: 'anao', backgroundBonus: { for: 2, con: 1 } });
  c.baseScores = { for: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 };
  assert.deepEqual(CH.levelSlots(c).map((s) => s.level), [4, 6, 8]);
  c.levelChoices = {
    4: { featId: 'aumento-no-valor-de-atributo', asi: { for: 2 } },
    6: { featId: 'resistente', asi: { con: 1 } },
    8: { featId: 'aumento-no-valor-de-atributo', asi: { for: 1, des: 1 } },
  };
  const d = CH.derive(c);
  assert.equal(d.scores.for, 20); // 17 + 2 + 1
  assert.equal(d.scores.con, 15);
  assert.equal(d.scores.des, 15);
  assert.ok(d.feats.some((f) => f.id === 'resistente'));
  c.levelChoices[8].asi = { for: 2 };
  assert.equal(CH.derive(c).scores.for, 20);
  assert.deepEqual(CH.featAsiOptions(G.DND_FEATS.find((f) => f.id === 'agressor')).abilities, ['for', 'des']);
});

test('pré-requisitos de talento', () => {
  const feats = G.DND_FEATS;
  const c = makeChar({ classId: 'mago', level: 4, backgroundId: 'sabio', speciesId: 'elfo' });
  c.baseScores = { for: 8, des: 14, con: 13, int: 15, sab: 12, car: 10 };
  assert.equal(CH.featPrereq(feats.find((f) => f.id === 'mestre-em-armas-grandes'), c).ok, false);
  assert.equal(CH.featPrereq(feats.find((f) => f.id === 'conjurador-belico'), c).ok, true);
  assert.equal(CH.featPrereq(feats.find((f) => f.id === 'especialista-em-armaduras-pesadas'), c).ok, false);
  assert.equal(CH.featPrereq(feats.find((f) => f.id === 'dadiva-do-destino'), c).ok, false);
});

test('opções de classe: invocações, metamagia, manobras, maestrias', () => {
  const bruxo = CH.classOptions(makeChar({ classId: 'bruxo', level: 5 }));
  assert.equal(bruxo.invocations.count, 5);
  assert.equal(bruxo.invocations.items.length, 28);
  assert.equal(CH.classOptions(makeChar({ classId: 'feiticeiro', level: 10 })).metamagic.count, 4);
  assert.equal(CH.classOptions(makeChar({ classId: 'feiticeiro', level: 1 })).metamagic, null);
  const bm = CH.classOptions(makeChar({ classId: 'guerreiro', subclassId: 'mestre-da-batalha', level: 7 })).maneuvers;
  assert.equal(bm.count, 5);
  assert.equal(bm.items.length, 20);
  const barb = CH.classOptions(makeChar({ classId: 'barbaro', level: 1 })).masteries;
  assert.equal(barb.count, 2);
  assert.ok(barb.items.every((w) => w.range === 'corpo'));
  const ladino = CH.classOptions(makeChar({ classId: 'ladino', level: 1 })).masteries;
  assert.ok(ladino.items.some((w) => w.id === 'rapieira'));
  assert.ok(!ladino.items.some((w) => w.id === 'espada-grande'));
});

test('conjuradores de subclasse e grimório', () => {
  const ek = CH.derive(makeChar({ classId: 'guerreiro', subclassId: 'cavaleiro-mistico', level: 7 }));
  assert.equal(ek.spellcasting.list, 'Mago');
  assert.deepEqual(ek.spellcasting.slots, [4, 2]);
  assert.equal(ek.spellcasting.prepared, 5);
  assert.equal(ek.spellcasting.cantrips, 2);
  assert.equal(CH.derive(makeChar({ classId: 'guerreiro', subclassId: 'campeao', level: 7 })).spellcasting, null);
  const at = CH.derive(makeChar({ classId: 'ladino', subclassId: 'trapaceiro-arcano', level: 3 }));
  assert.equal(at.spellcasting.cantrips, 3);
  assert.deepEqual(at.spellcasting.fixedCantrips, ['maos-magicas']);
  const mago = CH.derive(makeChar({ classId: 'mago', level: 5 }));
  assert.equal(mago.spellcasting.spellbook, 14);
});

test('normalize preenche campos ausentes de arquivos antigos', () => {
  const c = CH.normalize({ id: 'x', name: 'Velho', level: 99 });
  assert.equal(c.level, 20);
  assert.ok(Array.isArray(c.spells));
  assert.equal(c.state.deathSaves.ok, 0);
});

// espécie homebrew Asmodiano (20/12): scripts/content/homebrew.js
test('Asmodiano (homebrew): visão no escuro, perícia extra e contadores na ficha', () => {
  const CH = globalThis.DND_CHARACTER;
  const sp = globalThis.DND_SPECIES.find((s) => s.id === 'asmodiano');
  assert.ok(sp && sp.homebrew);
  const c1 = makeChar({ classId: 'guerreiro', level: 1, speciesId: 'asmodiano', backgroundId: 'soldado' });
  const d1 = CH.derive(c1);
  assert.equal(d1.darkvision, 18);
  assert.equal(CH.extraSkillCount(c1), 1);
  assert.deepEqual(d1.resources.filter((r) => r.id.startsWith('asmodiano')).map((r) => [r.id, r.max]), [['asmodiano-pa', 2]]);
  const d5 = CH.derive(makeChar({ classId: 'guerreiro', level: 5, speciesId: 'asmodiano', backgroundId: 'soldado' }));
  assert.deepEqual(d5.resources.filter((r) => r.id.startsWith('asmodiano')).map((r) => [r.id, r.max]), [['asmodiano-pa', 3], ['asmodiano-forma', 1]]);
});

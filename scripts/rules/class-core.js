/* Dados estruturados das 12 classes (Livro do Jogador 2024, Cap. 3).
   Textos completos das características ficam em scripts/catalogs/classes.js. */
(function (root) {
  'use strict';

  const r = (pairs) => {
    // pairs: [[nívelInicial, valor], ...] → array de 20 posições
    const out = [];
    for (let lv = 1; lv <= 20; lv++) {
      let v = null;
      for (const [from, val] of pairs) if (lv >= from) v = val;
      out.push(v);
    }
    return out;
  };
  const PREP_FULL = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
  const PREP_HALF = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];
  const ASI = [4, 8, 12, 16];
  // Cavaleiro Místico e Trapaceiro Arcano (tabelas idênticas no livro)
  const PREP_THIRD = [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13];
  const third = (cantrips) => ({ type: 'third', ability: 'int', list: 'Mago', cantrips, prepared: PREP_THIRD });

  const CLASS_CORE = {
    barbaro: {
      hitDie: 12,
      primary: ['for'],
      saves: ['for', 'con'],
      skills: { choose: 2, from: ['lidar-com-animais', 'atletismo', 'intimidacao', 'natureza', 'percepcao', 'sobrevivencia'] },
      armor: ['leve', 'media', 'escudo'],
      weapons: ['simples', 'marcial'],
      tools: [],
      unarmored: ['des', 'con'],
      masteryMeleeOnly: true,
      asi: ASI,
      startingArmor: { A: [] },
      progression: {
        'Fúrias': r([[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]]),
        'Dano da Fúria': r([[1, '+2'], [9, '+3'], [16, '+4']]),
        'Maestria em Arma': r([[1, 2], [4, 3], [10, 4]]),
      },
      masteries: r([[1, 2], [4, 3], [10, 4]]),
    },
    bardo: {
      hitDie: 8,
      primary: ['car'],
      saves: ['des', 'car'],
      skills: { choose: 3, from: 'any' },
      armor: ['leve'],
      weapons: ['simples'],
      tools: ['3 Instrumentos Musicais à sua escolha'],
      asi: ASI,
      startingArmor: { A: ['armadura-de-couro'] },
      spellcasting: { type: 'full', ability: 'car', list: 'Bardo', cantrips: r([[1, 2], [4, 3], [10, 4]]), prepared: PREP_FULL },
      progression: {
        'Dado de Inspiração': r([[1, 'd6'], [5, 'd8'], [10, 'd10'], [15, 'd12']]),
        Truques: r([[1, 2], [4, 3], [10, 4]]),
        'Magias Preparadas': PREP_FULL,
      },
    },
    bruxo: {
      hitDie: 8,
      primary: ['car'],
      saves: ['sab', 'car'],
      skills: { choose: 2, from: ['arcanismo', 'enganacao', 'historia', 'intimidacao', 'investigacao', 'natureza', 'religiao'] },
      armor: ['leve'],
      weapons: ['simples'],
      tools: [],
      asi: ASI,
      startingArmor: { A: ['armadura-de-couro'] },
      invocations: [1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10],
      spellcasting: {
        type: 'pact',
        ability: 'car',
        list: 'Bruxo',
        cantrips: r([[1, 2], [4, 3], [10, 4]]),
        prepared: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
      },
      progression: {
        'Invocações Místicas': [1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10],
        Truques: r([[1, 2], [4, 3], [10, 4]]),
        'Magias Preparadas': [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
        'Espaços de Magia': r([[1, 1], [2, 2], [11, 3], [17, 4]]),
        'Círculo dos Espaços': r([[1, 1], [3, 2], [5, 3], [7, 4], [9, 5]]),
      },
    },
    clerigo: {
      hitDie: 8,
      primary: ['sab'],
      saves: ['sab', 'car'],
      skills: { choose: 2, from: ['historia', 'intuicao', 'medicina', 'persuasao', 'religiao'] },
      armor: ['leve', 'media', 'escudo'],
      weapons: ['simples'],
      tools: [],
      asi: ASI,
      startingArmor: { A: ['cota-de-malha-parcial', 'escudo'] },
      spellcasting: { type: 'full', ability: 'sab', list: 'Clérigo', cantrips: r([[1, 3], [4, 4], [10, 5]]), prepared: PREP_FULL },
      choices: [
        {
          id: 'ordem-divina',
          level: 1,
          label: 'Ordem Divina',
          options: [
            { id: 'protetor', label: 'Protetor', hint: 'Treinamento com armas Marciais e armaduras Pesadas.', effects: { armor: ['pesada'], weapons: ['marcial'] } },
            { id: 'taumaturgo', label: 'Taumaturgo', hint: '+1 truque; bônus em Arcanismo e Religião igual ao mod. de Sabedoria (mín. +1).', effects: { cantrips: 1 } },
          ],
        },
      ],
      progression: {
        'Canalizar Divindade': r([[2, 2], [6, 3], [18, 4]]),
        Truques: r([[1, 3], [4, 4], [10, 5]]),
        'Magias Preparadas': PREP_FULL,
      },
    },
    druida: {
      hitDie: 8,
      primary: ['sab'],
      saves: ['int', 'sab'],
      skills: { choose: 2, from: ['arcanismo', 'lidar-com-animais', 'intuicao', 'medicina', 'natureza', 'percepcao', 'religiao', 'sobrevivencia'] },
      armor: ['leve', 'escudo'],
      weapons: ['simples'],
      tools: ['Kit de Herbalismo'],
      asi: ASI,
      startingArmor: { A: ['armadura-de-couro', 'escudo'] },
      spellcasting: { type: 'full', ability: 'sab', list: 'Druida', cantrips: r([[1, 2], [4, 3], [10, 4]]), prepared: PREP_FULL },
      choices: [
        {
          id: 'ordem-primal',
          level: 1,
          label: 'Ordem Primal',
          options: [
            { id: 'magico', label: 'Mágico', hint: '+1 truque; bônus em Arcanismo e Natureza igual ao mod. de Sabedoria (mín. +1).', effects: { cantrips: 1 } },
            { id: 'guardiao', label: 'Guardião', hint: 'Treinamento com armas Marciais e armaduras Médias.', effects: { armor: ['media'], weapons: ['marcial'] } },
          ],
        },
      ],
      progression: {
        'Forma Selvagem': r([[2, 2], [6, 3], [17, 4]]),
        Truques: r([[1, 2], [4, 3], [10, 4]]),
        'Magias Preparadas': PREP_FULL,
      },
    },
    feiticeiro: {
      hitDie: 6,
      primary: ['car'],
      saves: ['con', 'car'],
      skills: { choose: 2, from: ['arcanismo', 'enganacao', 'intuicao', 'intimidacao', 'persuasao', 'religiao'] },
      armor: [],
      weapons: ['simples'],
      tools: [],
      asi: ASI,
      startingArmor: { A: [] },
      spellcasting: {
        type: 'full',
        ability: 'car',
        list: 'Feiticeiro',
        cantrips: r([[1, 4], [4, 5], [10, 6]]),
        prepared: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
      },
      metamagic: r([[2, 2], [10, 4], [17, 6]]),
      progression: {
        'Pontos de Feitiçaria': r([[1, null], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [11, 11], [12, 12], [13, 13], [14, 14], [15, 15], [16, 16], [17, 17], [18, 18], [19, 19], [20, 20]]),
        Truques: r([[1, 4], [4, 5], [10, 6]]),
        'Magias Preparadas': [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22],
      },
    },
    guardiao: {
      hitDie: 10,
      primary: ['des', 'sab'],
      saves: ['for', 'des'],
      skills: { choose: 3, from: ['lidar-com-animais', 'atletismo', 'intuicao', 'investigacao', 'natureza', 'percepcao', 'furtividade', 'sobrevivencia'] },
      armor: ['leve', 'media', 'escudo'],
      weapons: ['simples', 'marcial'],
      tools: [],
      asi: ASI,
      startingArmor: { A: ['armadura-de-couro-batido'] },
      spellcasting: { type: 'half', ability: 'sab', list: 'Guardião', cantrips: null, prepared: PREP_HALF },
      choices: [{ id: 'estilo-de-luta', level: 2, label: 'Estilo de Luta', feat: 'estilo-de-luta' }],
      progression: {
        'Inimigo Favorito': r([[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]]),
        'Magias Preparadas': PREP_HALF,
      },
      masteries: r([[1, 2]]),
    },
    guerreiro: {
      hitDie: 10,
      primary: ['for', 'des'],
      primaryOr: true,
      saves: ['for', 'con'],
      skills: { choose: 2, from: ['acrobacia', 'lidar-com-animais', 'atletismo', 'historia', 'intuicao', 'intimidacao', 'persuasao', 'percepcao', 'sobrevivencia'] },
      armor: ['leve', 'media', 'pesada', 'escudo'],
      weapons: ['simples', 'marcial'],
      tools: [],
      asi: [4, 6, 8, 12, 14, 16],
      startingArmor: { A: ['cota-de-malha'], B: ['armadura-de-couro-batido'] },
      choices: [{ id: 'estilo-de-luta', level: 1, label: 'Estilo de Luta', feat: 'estilo-de-luta' }],
      subclassSpellcasting: { 'cavaleiro-mistico': third(r([[3, 2], [10, 3]])) },
      maneuvers: {
        'mestre-da-batalha': {
          known: r([[3, 3], [7, 5], [10, 7], [15, 9]]),
          dice: r([[3, 4], [7, 5], [15, 6]]),
          die: r([[3, 'd8'], [10, 'd10'], [18, 'd12']]),
        },
      },
      progression: {
        'Recuperar Fôlego': r([[1, 2], [4, 3], [10, 4]]),
        'Maestria em Arma': r([[1, 3], [4, 4], [10, 5], [16, 6]]),
      },
      masteries: r([[1, 3], [4, 4], [10, 5], [16, 6]]),
    },
    ladino: {
      hitDie: 8,
      primary: ['des'],
      saves: ['des', 'int'],
      skills: { choose: 4, from: ['acrobacia', 'atletismo', 'enganacao', 'intuicao', 'intimidacao', 'investigacao', 'percepcao', 'persuasao', 'prestidigitacao', 'furtividade'] },
      armor: ['leve'],
      weapons: ['simples', 'marcial-acuidade-leve'],
      tools: ['Ferramentas de Ladrão'],
      asi: [4, 8, 10, 12, 16],
      startingArmor: { A: ['armadura-de-couro'] },
      subclassSpellcasting: { 'trapaceiro-arcano': { ...third(r([[3, 3], [10, 4]])), fixedCantrips: ['maos-magicas'] } },
      progression: {
        'Ataque Furtivo': r([[1, '1d6'], [3, '2d6'], [5, '3d6'], [7, '4d6'], [9, '5d6'], [11, '6d6'], [13, '7d6'], [15, '8d6'], [17, '9d6'], [19, '10d6']]),
      },
      masteries: r([[1, 2]]),
    },
    mago: {
      hitDie: 6,
      primary: ['int'],
      saves: ['int', 'sab'],
      skills: { choose: 2, from: ['arcanismo', 'historia', 'intuicao', 'investigacao', 'medicina', 'natureza', 'religiao'] },
      armor: [],
      weapons: ['simples'],
      tools: [],
      asi: ASI,
      startingArmor: { A: [] },
      spellcasting: {
        type: 'full',
        ability: 'int',
        list: 'Mago',
        cantrips: r([[1, 3], [4, 4], [10, 5]]),
        prepared: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25],
        spellbook: Array.from({ length: 20 }, (_, i) => 6 + 2 * i),
      },
      progression: {
        Truques: r([[1, 3], [4, 4], [10, 5]]),
        'Magias Preparadas': [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25],
      },
    },
    monge: {
      hitDie: 8,
      primary: ['des', 'sab'],
      saves: ['for', 'des'],
      skills: { choose: 2, from: ['acrobacia', 'atletismo', 'historia', 'intuicao', 'religiao', 'furtividade'] },
      armor: [],
      weapons: ['simples', 'marcial-leve'],
      tools: ['1 Ferramenta de Artesão ou Instrumento Musical'],
      unarmored: ['des', 'sab'],
      asi: ASI,
      startingArmor: { A: [] },
      progression: {
        'Artes Marciais': r([[1, '1d6'], [5, '1d8'], [11, '1d10'], [17, '1d12']]),
        'Pontos de Foco': r([[1, null], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [11, 11], [12, 12], [13, 13], [14, 14], [15, 15], [16, 16], [17, 17], [18, 18], [19, 19], [20, 20]]),
        'Movimento sem Armadura': r([[1, null], [2, '+3 m'], [6, '+4,5 m'], [10, '+6 m'], [14, '+7,5 m'], [18, '+9 m']]),
      },
    },
    paladino: {
      hitDie: 10,
      primary: ['for', 'car'],
      saves: ['sab', 'car'],
      skills: { choose: 2, from: ['atletismo', 'intuicao', 'intimidacao', 'medicina', 'persuasao', 'religiao'] },
      armor: ['leve', 'media', 'pesada', 'escudo'],
      weapons: ['simples', 'marcial'],
      tools: [],
      asi: ASI,
      startingArmor: { A: ['cota-de-malha', 'escudo'] },
      spellcasting: { type: 'half', ability: 'car', list: 'Paladino', cantrips: null, prepared: PREP_HALF },
      choices: [{ id: 'estilo-de-luta', level: 2, label: 'Estilo de Luta', feat: 'estilo-de-luta' }],
      progression: {
        'Canalizar Divindade': r([[3, 2], [11, 3]]),
        'Magias Preparadas': PREP_HALF,
      },
      masteries: r([[1, 2]]),
    },
  };

  const ARMOR_LABEL = { leve: 'Leves', media: 'Médias', pesada: 'Pesadas', escudo: 'Escudos' };
  const WEAPON_LABEL = {
    simples: 'Armas Simples',
    marcial: 'Armas Marciais',
    'marcial-acuidade-leve': 'Armas Marciais com Acuidade ou Leve',
    'marcial-leve': 'Armas Marciais com Leve',
    improvisadas: 'Armas Improvisadas',
  };

  root.DND_CLASS_CORE = CLASS_CORE;
  root.DND_CLASS_LABELS = { ARMOR_LABEL, WEAPON_LABEL };
  if (typeof module !== 'undefined' && module.exports) module.exports = { CLASS_CORE, ARMOR_LABEL, WEAPON_LABEL };
})(typeof window !== 'undefined' ? window : globalThis);

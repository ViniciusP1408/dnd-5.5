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

  /*
   * Ganhos de classe e de subclasse que pedem uma escolha (22/12): pedido do usuário, "revise os ganhos das classes por
   * exemplo o campeão no nível 7 no estilo de luta adicional não abriu uma aba de escolhas de talentos".
   * Tipos de escolha: feat (talento de uma categoria), options (uma opção), skills (perícias), expertise (Especialização),
   * languages (idiomas), tool (ferramenta). Textos conferidos no Livro do Jogador 2024.
   * subclassChoices[subclasse] entra só com aquela subclasse.
   */
  const ARTISAN_TOOLS = ['Ferramentas de Carpinteiro', 'Ferramentas de Cartógrafo', 'Ferramentas de Coureiro', 'Ferramentas de Entalhador', 'Ferramentas de Ferreiro', 'Ferramentas de Funileiro', 'Ferramentas de Joalheiro', 'Ferramentas de Oleiro', 'Ferramentas de Pedreiro', 'Ferramentas de Sapateiro', 'Ferramentas de Tecelão', 'Ferramentas de Vidreiro', 'Suprimentos de Alquimista', 'Suprimentos de Calígrafo', 'Suprimentos de Cervejeiro', 'Suprimentos de Pintor', 'Utensílios de Cozinheiro'];
  const addChoices = (cls, ...chs) => (CLASS_CORE[cls].choices = [...(CLASS_CORE[cls].choices || []), ...chs]);
  const addSubChoices = (cls, sub, ...chs) => {
    const o = (CLASS_CORE[cls].subclassChoices = CLASS_CORE[cls].subclassChoices || {});
    o[sub] = [...(o[sub] || []), ...chs];
  };
  const POTENT = (ab) => ({ id: 'conjuracao-poderosa', label: 'Conjuração Poderosa', hint: 'Soma o modificador de ' + ab + ' ao dano dos seus truques da classe (aplicado na rolagem).', effects: { potentCantrips: true } });

  // classes
  addChoices('barbaro', { id: 'conhecimento-primordial', level: 3, label: 'Conhecimento Primordial', hint: 'Proficiência em outra perícia da lista de perícias de Bárbaro do nível 1.', skills: { count: 1, from: 'class' } });
  addChoices('clerigo', {
    id: 'golpes-abencoados',
    level: 7,
    label: 'Golpes Abençoados',
    options: [
      { id: 'golpe-divino', label: 'Golpe Divino', hint: 'Uma vez por turno, ao atingir com arma: +1d8 de dano Necrótico ou Radiante (2d8 no nível 14). Botão depois do acerto.', effects: { strike: { name: 'Golpe Divino', type: 'Necrótico ou Radiante', upgrade: 14 } } },
      POTENT('Sabedoria'),
    ],
  });
  addChoices('druida', {
    id: 'furia-elemental',
    level: 7,
    label: 'Fúria Elemental',
    options: [
      { id: 'ataque-primal', label: 'Ataque Primal', hint: 'Uma vez por turno, ao atingir com arma ou ataque de Forma Selvagem: +1d8 Elétrico, Gélido, Ígneo ou Trovejante (2d8 no nível 15). Botão depois do acerto.', effects: { strike: { name: 'Ataque Primal', type: 'Elétrico, Gélido, Ígneo ou Trovejante', upgrade: 15 } } },
      POTENT('Sabedoria'),
    ],
  });
  addChoices('guardiao', { id: 'explorador-habil-idiomas', level: 2, label: 'Explorador Hábil: idiomas', hint: 'Você conhece dois idiomas à sua escolha.', languages: { count: 2 } });
  addChoices('ladino', { id: 'giria-do-ladrao', level: 1, label: 'Gíria do Ladrão: outro idioma', hint: 'Você conhece a Gíria de Ladrão e outro idioma à sua escolha.', languages: { count: 1 }, fixedLanguage: 'Gíria de Ladrão' });
  addChoices('mago', { id: 'academico', level: 2, label: 'Acadêmico', hint: 'Especialização em uma perícia em que você tem proficiência, entre Arcanismo, História, Investigação, Medicina, Natureza e Religião.', expertise: { count: 1, from: ['arcanismo', 'historia', 'investigacao', 'medicina', 'natureza', 'religiao'] } });

  // subclasses
  addSubChoices('barbaro', 'trilha-do-coracao-selvagem', {
    id: 'aspecto-dos-selvagens',
    level: 6,
    label: 'Aspecto dos Selvagens',
    hint: 'Pode trocar ao terminar um Descanso Longo.',
    options: [
      { id: 'coruja', label: 'Coruja', hint: 'Visão no Escuro de 18 m (ou +18 m se já tiver).', effects: { darkvision: 18 } },
      { id: 'pantera', label: 'Pantera', hint: 'Deslocamento de Escalada igual ao seu Deslocamento.', effects: { climb: true } },
      { id: 'salmao', label: 'Salmão', hint: 'Deslocamento de Natação igual ao seu Deslocamento.', effects: { swim: true } },
    ],
  });
  addSubChoices('bardo', 'colegio-do-conhecimento', { id: 'proficiencias-bonus', level: 3, label: 'Proficiências Bônus', hint: 'Proficiência em três perícias à sua escolha.', skills: { count: 3, from: 'any' } });
  addSubChoices('feiticeiro', 'feiticaria-draconica', {
    id: 'afinidade-elemental',
    level: 6,
    label: 'Afinidade Elemental',
    hint: 'Resistência ao tipo escolhido; magias desse tipo somam o modificador de Carisma a uma jogada de dano.',
    options: ['Ácido', 'Elétrico', 'Gélido', 'Ígneo', 'Venenoso'].map((t) => ({ id: t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), label: t, hint: 'Resistência a dano ' + t + '.', effects: { resist: t } })),
  });
  addSubChoices(
    'guardiao',
    'cacador',
    {
      id: 'presa-do-cacador',
      level: 3,
      label: 'Presa do Caçador',
      hint: 'Pode trocar ao terminar um Descanso Curto ou Longo.',
      options: [
        { id: 'assassino-de-colossos', label: 'Assassino de Colossos', hint: '1×/turno, +1d8 ao atingir com arma uma criatura abaixo do máximo de PV. Botão depois do acerto.', effects: { strike: { name: 'Assassino de Colossos', type: '', fixed: true } } },
        { id: 'destruidor-de-hordas', label: 'Destruidor de Hordas', hint: '1×/turno, outro ataque com a mesma arma contra outra criatura a até 1,5 m do alvo original e ao seu alcance.' },
      ],
    },
    {
      id: 'taticas-defensivas',
      level: 7,
      label: 'Táticas Defensivas',
      hint: 'Pode trocar ao terminar um Descanso Curto ou Longo.',
      options: [
        { id: 'defesa-contra-ataques-multiplos', label: 'Defesa Contra Ataques Múltiplos', hint: 'Quem atinge você tem Desvantagem nas outras jogadas de ataque contra você neste turno.' },
        { id: 'escapar-de-hordas', label: 'Escapar de Hordas', hint: 'Ataques de Oportunidade têm Desvantagem contra você.' },
      ],
    },
  );
  // escolhas de magia (22/12: "Pode fazer"). spells: { count, lists | fromBook, level | maxLevel: 'slots', action, src, free }
  // free: 'longo' (1×/Descanso Longo), 'curto' (1×/Descanso Curto ou Longo), 'sempre' (sem espaço, sem limite), ausente = gasta espaço
  addChoices(
    'bruxo',
    ...[[11, 6], [13, 7], [15, 8], [17, 9]].map(([lv, circ]) => ({ id: 'arcana-mistica-' + circ, level: lv, label: 'Arcana Mística: ' + circ + 'º círculo', hint: 'Uma magia de Bruxo de ' + circ + 'º círculo, conjurada uma vez sem espaço de magia; recupera no Descanso Longo.', spells: { count: 1, lists: ['Bruxo'], level: circ, src: 'Arcana Mística', free: 'longo' } })),
  );
  addChoices(
    'mago',
    { id: 'maestria-de-magias-1', level: 18, label: 'Maestria de Magias: 1º círculo', hint: 'Uma magia de 1º círculo do grimório com tempo de conjuração de uma ação: sempre preparada e conjurada no círculo mais baixo sem gastar espaço.', spells: { count: 1, fromBook: true, level: 1, action: true, src: 'Maestria de Magias', free: 'sempre' } },
    { id: 'maestria-de-magias-2', level: 18, label: 'Maestria de Magias: 2º círculo', hint: 'Uma magia de 2º círculo do grimório com tempo de conjuração de uma ação, nas mesmas condições.', spells: { count: 1, fromBook: true, level: 2, action: true, src: 'Maestria de Magias', free: 'sempre' } },
    { id: 'assinatura-magica', level: 20, label: 'Assinatura Mágica', hint: 'Duas magias de 3º círculo do grimório: sempre preparadas, cada uma conjurada uma vez no 3º círculo sem espaço; recupera no Descanso Curto ou Longo.', spells: { count: 2, fromBook: true, level: 3, src: 'Assinatura Mágica', free: 'curto' } },
  );
  addSubChoices('bardo', 'colegio-do-conhecimento', { id: 'descobertas-magicas', level: 6, label: 'Descobertas Mágicas', hint: 'Duas magias das listas de Clérigo, Druida ou Mago (truque ou de um círculo que você pode conjurar); sempre preparadas.', spells: { count: 2, lists: ['Clérigo', 'Druida', 'Mago'], maxLevel: 'slots', src: 'Descobertas Mágicas' } });
  addSubChoices('guerreiro', 'campeao', { id: 'estilo-de-luta-adicional', level: 7, label: 'Estilo de Luta Adicional', feat: 'estilo-de-luta' });
  addSubChoices(
    'guerreiro',
    'mestre-da-batalha',
    { id: 'estudioso-da-guerra', level: 3, label: 'Estudioso da Guerra: perícia', hint: 'Proficiência em uma perícia da lista de perícias de Guerreiro do nível 1.', skills: { count: 1, from: 'class' } },
    { id: 'estudioso-da-guerra-ferramenta', level: 3, label: 'Estudioso da Guerra: ferramenta', hint: 'Proficiência com um tipo de Ferramentas de Artesão.', options: ARTISAN_TOOLS.map((t) => ({ id: t, label: t, effects: { tool: t } })) },
  );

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

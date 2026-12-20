/* Regras básicas do D&D 5.5 (Livro do Jogador 2024) usadas pelo criador e pela ficha. */
(function (root) {
  'use strict';

  const ABILITIES = [
    { id: 'for', name: 'Força', short: 'FOR' },
    { id: 'des', name: 'Destreza', short: 'DES' },
    { id: 'con', name: 'Constituição', short: 'CON' },
    { id: 'int', name: 'Inteligência', short: 'INT' },
    { id: 'sab', name: 'Sabedoria', short: 'SAB' },
    { id: 'car', name: 'Carisma', short: 'CAR' },
  ];

  const SKILLS = [
    { id: 'acrobacia', name: 'Acrobacia', ability: 'des' },
    { id: 'arcanismo', name: 'Arcanismo', ability: 'int' },
    { id: 'atletismo', name: 'Atletismo', ability: 'for' },
    { id: 'atuacao', name: 'Atuação', ability: 'car' },
    { id: 'enganacao', name: 'Enganação', ability: 'car' },
    { id: 'furtividade', name: 'Furtividade', ability: 'des' },
    { id: 'historia', name: 'História', ability: 'int' },
    { id: 'intimidacao', name: 'Intimidação', ability: 'car' },
    { id: 'intuicao', name: 'Intuição', ability: 'sab' },
    { id: 'investigacao', name: 'Investigação', ability: 'int' },
    { id: 'lidar-com-animais', name: 'Lidar com Animais', ability: 'sab' },
    { id: 'medicina', name: 'Medicina', ability: 'sab' },
    { id: 'natureza', name: 'Natureza', ability: 'int' },
    { id: 'percepcao', name: 'Percepção', ability: 'sab' },
    { id: 'persuasao', name: 'Persuasão', ability: 'car' },
    { id: 'prestidigitacao', name: 'Prestidigitação', ability: 'des' },
    { id: 'religiao', name: 'Religião', ability: 'int' },
    { id: 'sobrevivencia', name: 'Sobrevivência', ability: 'sab' },
  ];

  const LANGUAGES = {
    common: ['Língua de Sinais Comum', 'Dracônico', 'Anão', 'Élfico', 'Gigante', 'Gnômico', 'Goblin', 'Pequenino', 'Orc'],
    rare: ['Abissal', 'Celestial', 'Dialeto Obscuro', 'Druídico', 'Gíria de Ladrão', 'Infernal', 'Primordial', 'Silvestre', 'Subcomum'],
  };

  const ALIGNMENTS = [
    { id: 'LB', name: 'Leal e Bom' },
    { id: 'NB', name: 'Neutro e Bom' },
    { id: 'CB', name: 'Caótico e Bom' },
    { id: 'LN', name: 'Leal e Neutro' },
    { id: 'N', name: 'Neutro' },
    { id: 'CN', name: 'Caótico e Neutro' },
    { id: 'LM', name: 'Leal e Mau' },
    { id: 'NM', name: 'Neutro e Mau' },
    { id: 'CM', name: 'Caótico e Mau' },
  ];

  const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
  const POINT_BUY = { budget: 27, min: 8, max: 15, cost: { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 } };

  // Espaços de magia por nível de personagem (conjurador pleno), círculos 1–9.
  const FULL_SLOTS = [
    [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
    [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
  ];
  // Meio-conjurador (Paladino, Guardião), círculos 1–5.
  const HALF_SLOTS = [
    [2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
    [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2],
  ];
  // Conjurador de subclasse (Cavaleiro Místico, Trapaceiro Arcano), círculos 1–4; nada antes do nível 3.
  const THIRD_SLOTS = [
    [], [], [2], [3], [3], [3], [4, 2], [4, 2], [4, 2], [4, 3],
    [4, 3], [4, 3], [4, 3, 2], [4, 3, 2], [4, 3, 2], [4, 3, 3], [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1],
  ];
  // Magia de Pacto (Bruxo): [quantidade, círculo]
  const PACT_SLOTS = [
    [1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3], [2, 4], [2, 4], [2, 5], [2, 5],
    [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [3, 5], [4, 5], [4, 5], [4, 5], [4, 5],
  ];

  const XP_BY_LEVEL = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];

  function modifier(score) {
    return Math.floor((Number(score) - 10) / 2);
  }
  function proficiencyBonus(level) {
    return 2 + Math.floor((Math.max(1, Math.min(20, level)) - 1) / 4);
  }
  function formatMod(n) {
    return (n >= 0 ? '+' : '') + n;
  }
  function pointBuyCost(scores) {
    let total = 0;
    for (const a of ABILITIES) {
      const v = scores[a.id];
      if (!(v in POINT_BUY.cost)) return Infinity;
      total += POINT_BUY.cost[v];
    }
    return total;
  }

  const api = { ABILITIES, SKILLS, LANGUAGES, ALIGNMENTS, STANDARD_ARRAY, POINT_BUY, FULL_SLOTS, HALF_SLOTS, THIRD_SLOTS, PACT_SLOTS, XP_BY_LEVEL, modifier, proficiencyBonus, formatMod, pointBuyCost };
  root.DND_CORE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

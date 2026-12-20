/* Escolhas estruturadas das espécies (Livro do Jogador 2024, Cap. 4). */
(function (root) {
  'use strict';

  const SIZE_CHOICE = { id: 'tamanho', label: 'Tamanho', options: [{ id: 'medio', label: 'Médio' }, { id: 'pequeno', label: 'Pequeno' }] };

  const SPECIES_CORE = {
    aasimar: { speed: 9, darkvision: 18, sizes: ['medio', 'pequeno'], choices: [SIZE_CHOICE], cantrips: ['Luz'] },
    anao: { speed: 9, darkvision: 36, sizes: ['medio'], hpPerLevel: 1 },
    draconato: {
      speed: 9,
      darkvision: 18,
      sizes: ['medio'],
      choices: [
        {
          id: 'heranca',
          label: 'Herança Dracônica',
          table: ['Dragão', 'Tipo de Dano'],
          options: [
            { id: 'azul', label: 'Azul', cols: ['Elétrico'] },
            { id: 'branco', label: 'Branco', cols: ['Gélido'] },
            { id: 'bronze', label: 'Bronze', cols: ['Elétrico'] },
            { id: 'cobre', label: 'Cobre', cols: ['Ácido'] },
            { id: 'latao', label: 'Latão', cols: ['Ígneo'] },
            { id: 'negro', label: 'Negro', cols: ['Ácido'] },
            { id: 'ouro', label: 'Ouro', cols: ['Ígneo'] },
            { id: 'prata', label: 'Prata', cols: ['Gélido'] },
            { id: 'verde', label: 'Verde', cols: ['Venenoso'] },
            { id: 'vermelho', label: 'Vermelho', cols: ['Ígneo'] },
          ],
        },
      ],
    },
    elfo: {
      speed: 9,
      darkvision: 18,
      sizes: ['medio'],
      choices: [
        {
          id: 'linhagem',
          label: 'Linhagem Élfica',
          table: ['Linhagem', 'Nível 1', 'Nível 3', 'Nível 5'],
          options: [
            { id: 'alto-elfo', label: 'Alto Elfo', cols: ['Você conhece o truque Prestidigitação Arcana. Ao completar um Descanso Longo, pode trocá-lo por outro truque da lista de Mago.', 'Detectar Magia', 'Passo Nebuloso'], cantrips: ['Prestidigitação Arcana'] },
            { id: 'drow', label: 'Drow', cols: ['Visão no Escuro aumenta para 36 metros. Você conhece o truque Luzes Dançantes.', 'Fogo das Fadas', 'Escuridão'], cantrips: ['Luzes Dançantes'], darkvision: 36 },
            { id: 'elfo-silvestre', label: 'Elfo Silvestre', cols: ['Deslocamento aumenta para 10,5 metros. Você conhece o truque Arte Druídica.', 'Passos Largos', 'Passos Sem Rastro'], cantrips: ['Arte Druídica'], speed: 10.5 },
          ],
        },
        {
          id: 'sentidos',
          label: 'Sentidos Aguçados (perícia)',
          options: [
            { id: 'intuicao', label: 'Intuição', skill: 'intuicao' },
            { id: 'percepcao', label: 'Percepção', skill: 'percepcao' },
            { id: 'sobrevivencia', label: 'Sobrevivência', skill: 'sobrevivencia' },
          ],
        },
      ],
    },
    gnomo: {
      speed: 9,
      darkvision: 18,
      sizes: ['pequeno'],
      choices: [
        {
          id: 'linhagem',
          label: 'Linhagem Gnômica',
          options: [
            { id: 'gnomo-das-rochas', label: 'Gnomo das Rochas', hint: 'Truques Prestidigitação Arcana e Reparar; fabrica dispositivos mecânicos minúsculos.', cantrips: ['Prestidigitação Arcana', 'Reparar'] },
            { id: 'gnomo-do-bosque', label: 'Gnomo do Bosque', hint: 'Truque Ilusão Menor; Falar com Animais sempre preparada.', cantrips: ['Ilusão Menor'] },
          ],
        },
      ],
    },
    golias: {
      speed: 10.5,
      darkvision: 0,
      sizes: ['medio'],
      choices: [
        {
          id: 'ancestralidade',
          label: 'Ancestralidade Gigante',
          options: [
            { id: 'gelo', label: 'Arrepio do Gelo (Gigante do Gelo)' },
            { id: 'fogo', label: 'Queimadura de Fogo (Gigante de Fogo)' },
            { id: 'pedra', label: 'Resistência da Pedra (Gigante da Pedra)' },
            { id: 'nuvens', label: 'Salto da Nuvem (Gigante das Nuvens)' },
            { id: 'colina', label: 'Tombo da Colina (Gigante da Colina)' },
            { id: 'tempestade', label: 'Trovão da Tempestade (Gigante da Tempestade)' },
          ],
        },
      ],
    },
    humano: {
      speed: 9,
      darkvision: 0,
      sizes: ['medio', 'pequeno'],
      choices: [SIZE_CHOICE],
      extraSkill: 1, // Hábil
      extraOriginFeat: true, // Versátil
    },
    orc: { speed: 9, darkvision: 36, sizes: ['medio'] },
    pequenino: { speed: 9, darkvision: 0, sizes: ['pequeno'] },
    tiferino: {
      speed: 9,
      darkvision: 18,
      sizes: ['medio', 'pequeno'],
      cantrips: ['Taumaturgia'],
      choices: [
        SIZE_CHOICE,
        {
          id: 'legado',
          label: 'Legado Ínfero',
          table: ['Legado', 'Nível 1', 'Nível 3', 'Nível 5'],
          options: [
            { id: 'abissal', label: 'Abissal', cols: ['Resistência a dano Venenoso. Você conhece o truque Rajada de Veneno.', 'Raio Nauseante', 'Paralisar Pessoa'], cantrips: ['Rajada de Veneno'] },
            { id: 'ctonico', label: 'Ctônico', cols: ['Resistência a dano Necrótico. Você conhece o truque Toque Necrótico.', 'Vitalidade Vazia', 'Raio do Enfraquecimento'], cantrips: ['Toque Necrótico'] },
            { id: 'infernal', label: 'Infernal', cols: ['Resistência a dano Ígneo. Você conhece o truque Raio de Fogo.', 'Repreensão Diabólica', 'Escuridão'], cantrips: ['Raio de Fogo'] },
          ],
        },
      ],
    },
  };

  root.DND_SPECIES_CORE = SPECIES_CORE;
  if (typeof module !== 'undefined' && module.exports) module.exports = SPECIES_CORE;
})(typeof window !== 'undefined' ? window : globalThis);

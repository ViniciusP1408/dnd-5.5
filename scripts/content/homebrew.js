/*
 * Conteúdo homebrew (regra da casa), fora do Livro do Jogador. Não mexe nos catálogos extraídos do livro:
 * acrescenta itens marcados com `homebrew: true` às listas já carregadas.
 * Carregar depois de scripts/catalogs/species.js e scripts/rules/species-core.js.
 *
 * Asmodiano (20/12): pedido do usuário, "pesquise sobre os asmodianos e crie uma espécie homebrew para eles".
 * Inspirado nos asmodianos de Grand Chase (demônios da dimensão de Elyos, como Dio e Zero), com regras
 * no molde das espécies do Livro do Jogador 2024 (comparável ao Aasimar e ao Tiferino).
 */
(function (root) {
  'use strict';

  const SOURCE = 'Homebrew (regra da casa) · inspirado em Grand Chase';

  const ASMODIANO = {
    id: 'asmodiano',
    name: 'Asmodiano',
    homebrew: true,
    source: SOURCE,
    creatureType: 'Humanoide',
    size: 'Médio (cerca de 1,50-2,10 metros de altura)',
    speed: '9 metros',
    // arte de Grand Chase posta pelo usuário em images/exemplos/ (Dio13, Zero8), montada por tools/ilustracao-asmodiano.ps1
    figure: {
      caption: 'Dio e Zero, asmodianos de Grand Chase (arte: KOG)',
      images: [{ src: 'images/especies/asmodiano-1.jpg', mask: 'images/especies/asmodiano-1-mascara.png', width: 449, height: 560 }],
    },
    lore: [
      'Asmodianos são os habitantes de Elyos, uma dimensão de energias arcanas separada do mundo dos vivos e da terra dos mortos. Dizem que, no princípio, os deuses que destroem mundos velhos foram mandados para lá, e os asmodianos descendem deles. Vivem milhares de anos, dividem-se em famílias e tribos que disputam o poder (umas moderadas, outras agressivas) e só alcançam o mundo dos mortais por portais dimensionais, selados desde a Primeira Guerra Mágica.',
      'Um asmodiano costuma ter orelhas pontudas, olhos que brilham no escuro e pele pálida ou de tons incomuns; alguns têm chifres, asas ou garras que só aparecem quando liberam a forma demoníaca. A moral deles não segue os valores humanos: o que parece arrogância ou crueldade muitas vezes é só o costume de Elyos. Em vez de magia que se esgota, eles acumulam energia demoníaca que volta com o tempo, em golpes rápidos e passos pelas sombras.',
    ],
    traits: [
      { title: 'Visão no Escuro', text: 'Você tem Visão no Escuro com um alcance de 18 metros.' },
      { title: 'Resistência de Elyos', text: 'Você tem Resistência a dano Necrótico.' },
      { title: 'Vida Milenar', text: 'Séculos de lembranças deixaram uma marca: você ganha proficiência em uma perícia à sua escolha.' },
      {
        title: 'Pontos de Ação',
        text: 'Você tem um número de Pontos de Ação igual ao seu Bônus de Proficiência e recupera todos ao terminar um Descanso Longo. Você pode gastar 1 Ponto de Ação em uma das opções abaixo.',
      },
      { title: 'Golpe de Elyos', text: 'Quando você atinge uma criatura com uma jogada de ataque, ela sofre 1d6 de dano Necrótico extra. Uma vez por turno.' },
      { title: 'Passo Sombrio', text: 'Como uma Ação Bônus, você se teletransporta até 9 metros para um espaço desocupado que você possa ver.' },
      {
        title: 'Forma Demoníaca',
        text: 'No nível 3 de personagem, você pode liberar sua forma demoníaca como uma Ação Bônus. A transformação dura 1 minuto ou até você encerrá-la (nenhuma ação é necessária). Até ela terminar, asas de sombra brotam em suas costas e você tem Deslocamento de Voo igual ao seu Deslocamento; e, uma vez em cada um dos seus turnos, ao causar dano a um alvo com um ataque ou uma magia, você pode causar dano Necrótico extra igual ao seu Bônus de Proficiência. Depois de se transformar, você não pode fazê-lo de novo até terminar um Descanso Longo.',
      },
    ],
  };

  const CORE = {
    speed: 9,
    darkvision: 18,
    sizes: ['medio'],
    extraSkill: 1, // Vida Milenar
    // contadores na ficha (mesmo formato dos recursos de classe; Descanso Longo recupera tudo)
    resources: (c, pb) => [
      { id: 'asmodiano-pa', label: 'Pontos de Ação (Asmodiano)', max: pb, short: 0, note: 'Golpe de Elyos (+1d6 Necrótico) ou Passo Sombrio (Ação Bônus, 9 m)' },
      c.level >= 3 ? { id: 'asmodiano-forma', label: 'Forma Demoníaca', max: 1, short: 0 } : null,
    ],
  };

  if (Array.isArray(root.DND_SPECIES) && !root.DND_SPECIES.some((s) => s.id === ASMODIANO.id)) root.DND_SPECIES.push(ASMODIANO);
  if (root.DND_SPECIES_CORE && !root.DND_SPECIES_CORE[ASMODIANO.id]) root.DND_SPECIES_CORE[ASMODIANO.id] = CORE;
  root.DND_HOMEBREW = { species: [ASMODIANO.id], SOURCE };
})(typeof window !== 'undefined' ? window : globalThis);

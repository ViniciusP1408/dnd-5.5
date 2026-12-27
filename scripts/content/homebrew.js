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

  /*
   * Grandark (21/12): pedido do usuário, "a grandark ser um item mágico que melhora com o tempo, como se liberasse o
   * potencial com o nível do personagem ... a transformação da grandark que envolvia ele em uma armadura, espinhos ao
   * estocar ela no chão". Os quatro estágios seguem as quatro classes do Zero no Grand Chase Classic (Andarilho,
   * Buscador, Evanescente, Avançado): posturas, Perda (roubo de vida), Talho Sangrento e Orquídea (espinhos do chão),
   * Contra-ataque, Domínio da Grandark, Esmagamento com as Duas Mãos, Domínio Zero e Território Zero.
   * Dados por nível de personagem: dice(L) devolve a expressão de dano daquele nível.
   */
  const byLevel = (L, steps) => steps.reduce((v, [lv, x]) => (L >= lv ? x : v), steps[0][1]);
  const GRANDARK = {
    id: 'grandark',
    name: 'Grandark',
    homebrew: true,
    source: SOURCE,
    base: 'arma:espada-grande',
    type: 'Arma (Espada Grande), artefato sapiente, requer Sintonização',
    lore: [
      'Grandark é uma espada demoníaca forjada pelo mago Oz há milênios, com um núcleo vivo cravado na lâmina. Ela pensa, fala e tem vontade própria: escolhe quem a empunha, e só um corpo refeito com essência demoníaca, como o de Zero, aguenta o peso dela por muito tempo. Sua obsessão é destruir Eclipse, a espada rival.',
      'O poder de Grandark não se mostra de uma vez. Ela desperta aos poucos, conforme quem a empunha prova seu valor: primeiro posturas e golpes que drenam a vida do inimigo, depois espinhos que brotam do chão quando a lâmina é cravada nele e, por fim, uma armadura negra de placas e espinhos que envolve o portador por inteiro.',
    ],
    dcText: 'CD 8 + seu Bônus de Proficiência + seu modificador de Força ou de Carisma (o maior)',
    // estágios: o bônus mágico de ataque e dano sobe com o nível do personagem
    stages: [
      { id: 'andarilho', name: 'Andarilho', level: 1, bonus: 0, text: 'Adormecida. Grandark fala e protege, mas guarda quase todo o poder.' },
      { id: 'buscador', name: 'Buscador', level: 5, bonus: 1, text: 'Grandark reconhece o portador: +1 nas jogadas de ataque e de dano.' },
      { id: 'evanescente', name: 'Evanescente', level: 11, bonus: 2, text: 'O domínio da espada se espalha pelo corpo: +2 nas jogadas de ataque e de dano.' },
      { id: 'avancado', name: 'Avançado', level: 17, bonus: 3, text: 'Portador e espada lutam como um só: +3 nas jogadas de ataque e de dano.' },
    ],
    energy: { id: 'grandark-energia', label: 'Energia da Grandark', note: 'Perda, Talho Sangrento, Armadura e os golpes que despertam com o nível' },
    stances: [
      { id: 'espada', name: 'Postura da Espada', level: 1, ac: 0, dmg: 0, text: 'Grandark na vertical, pronta para os golpes: seus Ataques de Oportunidade com ela têm Vantagem.' },
      { id: 'defensiva', name: 'Postura Defensiva', level: 1, ac: 2, dmg: 0, speed: -3, text: '+2 na CA; seu Deslocamento diminui 3 metros.' },
      { id: 'ofensiva', name: 'Postura Ofensiva', level: 5, ac: -2, dmg: 2, text: '+2 no dano dos ataques com Grandark; −2 na CA.' },
    ],
    powers: [
      { id: 'grande-escuridao', level: 17, title: 'Grande Escuridão', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, text: 'Você libera o poder selado de Grandark, e a escuridão explode em área. Cada criatura à sua escolha em uma Emanação de 9 metros originada de você faz uma salvaguarda de Constituição e sofre 10d8 de dano Necrótico na falha, ou metade no sucesso.',
        roll: () => ({ expr: '10d8', type: 'Necrótico', save: 'Constituição', half: true }) },
      { id: 'despertar', level: 5, title: 'Despertar de Grandark', when: 'Ação de Magia', once: 'grandark-despertar', charge: 3, awaken: '1d6', awakeType: 'Necrótico', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e a espada toma o braço e rasga o caminho com trevas: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Constituição e sofre 4d8 de dano Necrótico na falha, ou metade no sucesso. O dano passa para 6d8 no nível 11 e 8d8 no nível 17. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Necrótico extra.',
        roll: (L) => ({ expr: byLevel(L, [[1, '4d8'], [11, '6d8'], [17, '8d8']]), type: 'Necrótico', save: 'Constituição', half: true }) },
      {
        id: 'sapiente', level: 1, title: 'Espada Sapiente',
        text: 'Grandark tem Inteligência 14, Sabedoria 12 e Carisma 18, fala Comum e Abissal e conversa por telepatia com quem está sintonizado com ela. Ela enxerga por você: enquanto estiver sintonizado, você tem Visão às Cegas de 3 metros (9 metros a partir do nível 11). Grandark é vaidosa e mandona; quando você age contra a vontade dela, o Mestre pode pedir um teste de Carisma (CD 12) e, na falha, ela se recusa a liberar Energia até o fim do seu próximo turno.',
      },
      {
        id: 'energia', level: 1, title: 'Energia da Grandark',
        text: 'Grandark guarda um número de Energias igual ao seu Bônus de Proficiência e recupera todas quando você termina um Descanso Longo. As salvaguardas contra os golpes dela usam ' + 'CD 8 + seu Bônus de Proficiência + seu modificador de Força ou de Carisma (o maior)' + '.',
      },
      {
        id: 'posturas', level: 1, title: 'Posturas',
        text: 'Como uma Ação Bônus, você assume uma postura ou sai dela. A postura dura até você trocar, ficar Incapacitado ou cair a 0 Pontos de Vida. Enquanto está em uma postura, você tem Vantagem em salvaguardas para evitar ou encerrar as condições Paralisado e Petrificado. Postura da Espada: seus Ataques de Oportunidade com Grandark têm Vantagem. Postura Defensiva: +2 na CA, e seu Deslocamento diminui 3 metros. Postura Ofensiva (a partir do nível 5): +2 no dano dos ataques com Grandark, e −2 na CA.',
      },
      {
        id: 'perda', level: 1, title: 'Perda', cost: 1, when: 'ao atingir',
        text: 'Quando você atinge uma criatura com Grandark, pode gastar 1 Energia: o alvo sofre 1d8 de dano Necrótico extra, e você recupera Pontos de Vida iguais a esse dano extra. O dano passa para 2d8 no nível 11.',
        roll: (L) => ({ expr: byLevel(L, [[1, '1d8'], [11, '2d8']]), type: 'Necrótico', heal: 'all' }),
        onHit: true,
      },
      {
        id: 'talho', level: 3, title: 'Talho Sangrento', cost: 1, when: 'Ação de Magia',
        text: 'Você crava Grandark no chão e uma fileira de espinhos irrompe em uma Linha de 9 metros de comprimento e 1,5 metro de largura a partir de você, terminando em um espinho gigante. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 2d8 de dano Perfurante na falha, ou metade no sucesso. O dano passa para 3d8 no nível 5, 4d8 no nível 11 e 5d8 no nível 17.',
        roll: (L) => ({ expr: byLevel(L, [[1, '2d8'], [5, '3d8'], [11, '4d8'], [17, '5d8']]), type: 'Perfurante', save: 'Destreza', half: true }),
      },
      {
        id: 'armadura', level: 3, title: 'Armadura de Grandark', cost: 1, when: 'Ação Bônus', armor: true,
        text: 'Grandark se desfaz em placas negras que envolvem o seu corpo como uma armadura cheia de espinhos e volta à sua mão como lâmina. A armadura dura 1 minuto, até você encerrá-la (nenhuma ação é necessária) ou até ficar Incapacitado. Enquanto isso, você tem +2 na CA e, quando uma criatura a até 1,5 metro de você o atinge com um ataque corpo a corpo, ela sofre 1d6 de dano Perfurante dos espinhos (2d6 a partir do nível 11).',
        roll: (L) => ({ expr: byLevel(L, [[1, '1d6'], [11, '2d6']]), type: 'Perfurante', label: 'Espinhos da armadura' }),
      },
      {
        id: 'contra', level: 5, title: 'Contra-ataque', when: 'Reação, na Postura Defensiva',
        text: 'Quando um ataque à distância (uma flecha, uma bola de fogo que exige jogada de ataque) o atinge enquanto você está na Postura Defensiva, Grandark brilha em verde e desvia o golpe: o dano diminui 1d10 + seu Bônus de Proficiência.',
        roll: (L, pb) => ({ expr: '1d10+' + pb, type: '', label: 'Contra-ataque (dano evitado)', kind: 'livre' }),
      },
      {
        id: 'orquidea', level: 5, title: 'Orquídea', cost: 1, when: 'Ação Bônus',
        text: 'Espinhos brotam do chão sob uma criatura que você possa ver a até 9 metros. Ela faz uma salvaguarda de Força: na falha, sofre 2d8 de dano Perfurante e fica na condição Contido até o fim do seu próximo turno; no sucesso, sofre metade do dano e não fica Contida. Você recupera Pontos de Vida iguais à metade do dano causado. O dano passa para 3d8 no nível 11 e 4d8 no nível 17.',
        roll: (L) => ({ expr: byLevel(L, [[1, '2d8'], [11, '3d8'], [17, '4d8']]), type: 'Perfurante', save: 'Força', half: true, heal: 'half' }),
      },
      {
        id: 'dominio', level: 11, title: 'Domínio da Grandark',
        text: 'A Armadura de Grandark fica negra por completo e domina o seu corpo. Enquanto ela durar, seu Deslocamento aumenta 3 metros e, quando você usa a ação Atacar, pode fazer um ataque extra com Grandark como Ação Bônus.',
      },
      {
        id: 'esmagar', level: 11, title: 'Esmagamento com as Duas Mãos', cost: 2, when: 'Ação de Magia',
        text: 'Você ergue Grandark com as duas mãos e a bate no chão, soltando uma onda de energia em um Cone de 9 metros. Cada criatura no Cone faz uma salvaguarda de Destreza: na falha, sofre 6d8 de dano Cortante e é empurrada 3 metros para longe de você; no sucesso, sofre metade do dano. O dano passa para 8d8 no nível 17.',
        roll: (L) => ({ expr: byLevel(L, [[1, '6d8'], [17, '8d8']]), type: 'Cortante', save: 'Destreza', half: true }),
      },
      {
        id: 'dominio-zero', level: 17, title: 'Domínio Zero', cost: 3, when: 'Ação de Magia',
        text: 'Espinhos da Grandark irrompem do chão em uma Emanação de 6 metros originada de você. Cada criatura à sua escolha na área faz uma salvaguarda de Destreza: na falha, sofre 8d8 de dano Perfurante e fica na condição Contido até o fim do seu próximo turno; no sucesso, sofre metade do dano.',
        roll: () => ({ expr: '8d8', type: 'Perfurante', save: 'Destreza', half: true }),
      },
      {
        id: 'territorio-zero', level: 17, title: 'Território Zero', cost: 3, when: 'Ação de Magia',
        text: 'Grandark assume a forma de garra e golpeia até cinco criaturas que você possa ver a até 18 metros. Cada uma faz uma salvaguarda de Constituição: sofre 5d10 de dano Necrótico na falha, ou metade no sucesso. Você recupera Pontos de Vida iguais à metade do dano total causado.',
        roll: () => ({ expr: '5d10', type: 'Necrótico', save: 'Constituição', half: true, heal: 'half' }),
      },
    ],
    blindsight: (L) => (L >= 11 ? 9 : 3),
  };

  /*
   * Ceifadora de Almas (21/12): pedido do usuário, "faça o mesmo com o Dio e a foice dele". Os quatro estágios seguem
   * as classes do Dio no Grand Chase Classic (Stygian, Drakar, Leviathan, Dusk Bringer): a foice Soul Reaver, a
   * Death Scythe, a Death Star (foice arremessada como bumerangue), a Rake Hand (garra demoníaca que puxa), Evil Shock,
   * Life Keep, Kill Zone, Cool Spiral, Black Space e Innocent Fear. Sem posturas nem armadura.
   */
  const CEIFADORA = {
    id: 'ceifadora',
    name: 'Ceifadora de Almas',
    homebrew: true,
    source: SOURCE,
    base: 'arma:glaive',
    type: 'Arma (Glaive, em forma de foice), artefato de linhagem, requer Sintonização',
    lore: [
      'A Ceifadora de Almas (Soul Reaver) é a foice da família Burning Canyon, uma das linhagens nobres de Elyos. Ela só desperta nas mãos de quem tem o sangue da família, e Dio a carrega desde que ficou preso no mundo dos humanos, com quase todos os poderes selados.',
      'Cada alma que a lâmina ceifa devolve um pouco da força da linhagem. Conforme o portador cresce, a foice passa a voar como um bumerangue, abre portais de onde sai uma garra demoníaca que arrasta os inimigos e, no fim, envolve o campo de batalha em escuridão.',
    ],
    stages: [
      { id: 'estigio', name: 'Estígio', level: 1, bonus: 0, text: 'Selada. A foice corta e ceifa almas, mas o poder da linhagem ainda dorme.' },
      { id: 'drakar', name: 'Drakar', level: 5, bonus: 1, text: 'A linhagem acorda: +1 nas jogadas de ataque e de dano.' },
      { id: 'leviata', name: 'Leviatã', level: 11, bonus: 2, text: 'A escuridão de Elyos obedece ao portador: +2 nas jogadas de ataque e de dano.' },
      { id: 'portador', name: 'Portador do Crepúsculo', level: 17, bonus: 3, text: 'O príncipe das trevas de volta ao seu poder: +3 nas jogadas de ataque e de dano.' },
    ],
    energy: { id: 'ceifadora-energia', label: 'Energia da Ceifadora', note: 'Foice da Morte, Estrela da Morte, Mão Rasgadora e os golpes que despertam com o nível' },
    stances: [],
    powers: [
      { id: 'julgamento', level: 17, title: 'Julgamento Antecipado', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, text: 'Você é lançado ao ar, flutua até um ponto a até 18 metros e pousa com um golpe poderoso. Cada criatura à sua escolha a até 6 metros do pouso faz uma salvaguarda de Destreza e sofre 10d8 de dano Necrótico na falha, ou metade no sucesso, e fica Caída se falhar.',
        roll: () => ({ expr: '10d8', type: 'Necrótico', save: 'Destreza', half: true }) },
      { id: 'despertar', level: 5, title: 'Despertar da Linhagem', when: 'Ação de Magia', once: 'ceifadora-despertar', charge: 3, awaken: '1d6', awakeType: 'Necrótico', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e a escuridão de Elyos acompanha a foice: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Constituição e sofre 4d8 de dano Necrótico na falha, ou metade no sucesso. O dano passa para 6d8 no nível 11 e 8d8 no nível 17. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Necrótico extra.',
        roll: (L) => ({ expr: byLevel(L, [[1, '4d8'], [11, '6d8'], [17, '8d8']]), type: 'Necrótico', save: 'Constituição', half: true }) },
      {
        id: 'linhagem', level: 1, title: 'Lâmina da Linhagem',
        text: 'A Ceifadora de Almas é uma Glaive mágica em forma de foice. Só quem tem sangue nobre de Elyos (ou quem a família Burning Canyon aceitar) consegue se sintonizar com ela. Ceifar: uma vez por turno, quando você reduz uma criatura hostil a 0 Pontos de Vida com a Ceifadora, você recupera 1 Energia.',
      },
      {
        id: 'energia', level: 1, title: 'Energia da Ceifadora',
        text: 'A Ceifadora guarda um número de Energias igual ao seu Bônus de Proficiência e recupera todas quando você termina um Descanso Longo. As salvaguardas contra os golpes dela usam CD 8 + seu Bônus de Proficiência + seu modificador de Força ou de Carisma (o maior).',
      },
      {
        id: 'foice-da-morte', level: 1, title: 'Foice da Morte', cost: 1, when: 'ao atingir', onHit: true,
        text: 'Quando você atinge uma criatura com a Ceifadora, pode gastar 1 Energia: o alvo sofre 1d8 de dano Necrótico extra, e você pode se mover até 3 metros em direção a ele sem provocar Ataques de Oportunidade. O dano passa para 2d8 no nível 11.',
        roll: (L) => ({ expr: byLevel(L, [[1, '1d8'], [11, '2d8']]), type: 'Necrótico' }),
      },
      {
        id: 'estrela-da-morte', level: 3, title: 'Estrela da Morte', cost: 1, when: 'Ação de Magia',
        text: 'Você arremessa a Ceifadora como um bumerangue: ela gira em uma Linha de 9 metros de comprimento e 1,5 metro de largura a partir de você e volta para a sua mão. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 2d10 de dano Cortante na falha, ou metade no sucesso. O dano passa para 3d10 no nível 5, 4d10 no nível 11 e 5d10 no nível 17.',
        roll: (L) => ({ expr: byLevel(L, [[1, '2d10'], [5, '3d10'], [11, '4d10'], [17, '5d10']]), type: 'Cortante', save: 'Destreza', half: true }),
      },
      {
        id: 'mao-rasgadora', level: 3, title: 'Mão Rasgadora', cost: 1, when: 'Ação Bônus',
        text: 'Uma garra demoníaca sai de um portal e agarra uma criatura que você possa ver a até 9 metros. Ela faz uma salvaguarda de Força: na falha, sofre 2d6 de dano Cortante e é puxada até 6 metros em linha reta na sua direção; no sucesso, sofre metade do dano e não é puxada. O dano passa para 3d6 no nível 11 e 4d6 no nível 17.',
        roll: (L) => ({ expr: byLevel(L, [[1, '2d6'], [11, '3d6'], [17, '4d6']]), type: 'Cortante', save: 'Força', half: true }),
      },
      {
        id: 'choque-maligno', level: 5, title: 'Choque Maligno', cost: 1, when: 'Ação Bônus',
        text: 'Você cria um orbe demoníaco em um espaço desocupado que possa ver a até 18 metros. Ele dura 1 minuto; como uma Ação Bônus, você o detona: cada criatura em uma Emanação de 3 metros originada do orbe faz uma salvaguarda de Destreza e sofre 3d6 de dano Necrótico na falha, ou metade no sucesso. O dano passa para 4d6 no nível 11 e 5d6 no nível 17.',
        roll: (L) => ({ expr: byLevel(L, [[1, '3d6'], [11, '4d6'], [17, '5d6']]), type: 'Necrótico', save: 'Destreza', half: true, label: 'Choque Maligno (detonar)' }),
      },
      {
        id: 'guardar-a-vida', level: 5, title: 'Guardar a Vida', cost: 2, when: 'sem ação',
        text: 'Você guarda metade da sua vida em outra dimensão. Quando um dano reduziria você a 0 Pontos de Vida sem matá-lo na hora, você pode gastar 2 Energia para ficar com 1 Ponto de Vida.',
      },
      {
        id: 'zona-da-morte', level: 11, title: 'Zona da Morte', cost: 2, when: 'Ação de Magia',
        text: 'Você finca um totem demoníaco em um ponto a até 18 metros. Ele dura 1 minuto (Concentração). Cada criatura à sua escolha que começar o turno em uma Emanação de 4,5 metros originada do totem faz uma salvaguarda de Constituição: sofre 3d8 de dano Necrótico e é puxada 3 metros em direção ao totem na falha; no sucesso, sofre metade do dano.',
        roll: () => ({ expr: '3d8', type: 'Necrótico', save: 'Constituição', half: true }),
      },
      {
        id: 'espiral-fria', level: 11, title: 'Espiral Fria', cost: 1, when: 'Ação Bônus',
        text: 'Você se teletransporta até 9 metros para um espaço desocupado a até 1,5 metro de uma criatura que possa ver, e a próxima jogada de ataque que fizer contra ela neste turno tem Vantagem.',
      },
      {
        id: 'espaco-negro', level: 17, title: 'Espaço Negro', cost: 3, when: 'Ação de Magia',
        text: 'Você flutua e puxa a escuridão: cada criatura à sua escolha em uma Emanação de 9 metros originada de você é puxada até 4,5 metros na sua direção e, em seguida, faz uma salvaguarda de Constituição contra a explosão: sofre 8d8 de dano Necrótico na falha, ou metade no sucesso.',
        roll: () => ({ expr: '8d8', type: 'Necrótico', save: 'Constituição', half: true }),
      },
      {
        id: 'medo-inocente', level: 17, title: 'Medo Inocente', cost: 3, when: 'Ação de Magia',
        text: 'Uma aura de pavor sai de você em uma Emanação de 9 metros. Cada criatura à sua escolha na área faz uma salvaguarda de Sabedoria: na falha, sofre 6d10 de dano Psíquico e fica na condição Amedrontado até o fim do seu próximo turno; no sucesso, sofre metade do dano.',
        roll: () => ({ expr: '6d10', type: 'Psíquico', save: 'Sabedoria', half: true }),
      },
    ],
  };

  /*
   * Armas que despertam dos outros personagens de exemplo (21/12): pedido do usuário, "faça agora armas homebrew para
   * os outros personagens, como a Soluna do Sieghart". Os estágios seguem as quatro classes de cada personagem no
   * Grand Chase Classic e os golpes vêm das habilidades delas (blog de fãs de 2011). Lin, Azin, Holy e Edel: classes
   * não encontradas; estágios e nomes inventados a partir das fichas. Molde: weapon(spec).
   */
  const AB_NAME = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };
  const joinE = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(', ') + ' e ' + xs[xs.length - 1] : xs[0] || '');
  const S4 = (a, b, c, d) => [[1, a], [5, b], [11, c], [17, d]];
  function weapon(o) {
    const dcAb = o.dc || ['for', 'car'];
    const dcText =
      'CD 8 + seu Bônus de Proficiência + seu modificador de ' +
      (dcAb.length > 1 ? dcAb.slice(0, -1).map((k) => AB_NAME[k]).join(', ') + ' ou de ' + AB_NAME[dcAb[dcAb.length - 1]] + ' (o maior)' : AB_NAME[dcAb[0]]);
    const extra = o.focus ? ' nas jogadas de ataque e de dano com ela, nas jogadas de ataque de magia e na CD das suas magias' : ' nas jogadas de ataque e de dano';
    return {
      id: o.id,
      name: o.name,
      homebrew: true,
      source: SOURCE,
      base: o.base,
      type: o.type,
      owner: o.owner,
      lore: o.lore,
      dcAbilities: dcAb,
      focus: !!o.focus,
      proficient: !!o.proficient,
      unarmed: o.unarmed || null, // 'hit': golpes "ao atingir" também no Ataque Desarmado; 'bonus': e o bônus do estágio também
      stages: o.stages.map(([name, text], i) => ({
        id: name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, '-'),
        name,
        level: [1, 5, 11, 17][i],
        bonus: i,
        text: i ? (text ? text + ' ' : '') + '+' + i + extra + '.' : text,
      })),
      energy: { id: o.id + '-energia', label: 'Energia ' + (o.of || 'da ' + o.name), note: 'os golpes ' + (o.of || 'da ' + o.name) },
      stances: o.stances || [],
      stanceLabel: o.stanceLabel,
      powers: [
        { id: 'energia', level: 1, title: 'Energia ' + (o.of || 'da ' + o.name), text: 'A arma guarda um número de Energias igual ao seu Bônus de Proficiência e recupera todas quando você termina um Descanso Longo. As salvaguardas contra os golpes dela usam ' + dcText + '.' },
        ...o.powers.map((p) => {
          const steps = p.dice ? (typeof p.dice === 'string' ? [[1, p.dice]] : p.dice) : null;
          const grow = steps && steps.length > 1 ? ' ' + (p.kind === 'cura' ? 'A cura' : 'O dano') + ' passa para ' + joinE(steps.slice(1).map(([lv, e]) => e.replace(/\+(BP|FOR|DES|CON|INT|SAB|CAR)$/, '') + ' no nível ' + lv)) + '.' : '';
          const out = { id: p.id, level: p.level || 1, title: p.title, when: p.when, cost: p.cost, onHit: !!p.onHit, text: p.text + grow };
          // once: 1 uso por Descanso Longo · charge: Energias já gastas para carregar
          // awaken: liga o estado Desperto (dado extra no dano da arma) · awake: só vale enquanto Desperto
          if (p.once) Object.assign(out, { once: o.id + '-' + p.id, charge: p.charge || 0 });
          if (p.awaken) Object.assign(out, { awaken: p.awaken, awakeType: p.awakeType });
          if (p.awake) out.awake = true;
          if (p.blades) out.blades = true; // abre o contador das espadas do Highlander
          // fichas: BP = Bônus de Proficiência; SAB, FOR... = modificador do atributo (roll recebe a ficha derivada como 3º argumento)
          const fill = (e, pb, d) => e.replace('BP', pb).replace(/\b(FOR|DES|CON|INT|SAB|CAR)\b/g, (k) => (d && d.mods ? d.mods[k.toLowerCase()] : 0)).replace(/\+-/g, '-').replace(/\+0$/, '');
          if (steps) out.roll = (L, pb, d) => ({ expr: fill(byLevel(L, steps), pb, d), type: p.type || '', save: p.save, half: p.half !== false && !!p.save, heal: p.heal, kind: p.kind, label: p.label });
          return out;
        }),
      ],
    };
  }

  const SOLUNA = weapon({
    id: 'soluna', name: 'Soluna', owner: 'gc-sieghart', base: 'arma:espada-grande', dc: ['for', 'con'],
    type: 'Arma (Espada Grande que se divide em Sol e Luna), artefato, requer Sintonização',
    lore: [
      'Soluna é a espada de duas mãos dada aos Cavaleiros Primordiais, que dizem rivalizar com o poder dos deuses. Quando o portador quer, ela se separa em duas lâminas: Sol, que queima, e Luna, que corta em silêncio.',
      'Sieghart, o imortal que luta há séculos, só voltou a erguê-la depois de passar pela arena, pela guerra e pelos duelos. Cada estágio da Soluna acompanha uma dessas vidas.',
    ],
    stages: [['Gladiador', 'Adormecida. A Soluna ainda parece só uma espada grande muito bem feita.'], ['Senhor da Guerra', 'Inquieta. O fio esquenta de um lado e esfria do outro, como se duas lâminas brigassem dentro de uma.'], ['Duelista', 'Dividida. Sol e Luna já se separam por um instante, uma deixando um risco de luz e a outra um risco de sombra.'], ['Cavaleiro Primordial', 'Sol e Luna acordam por inteiro.']],
    // 22/12: "lembrando a dualidade da arma que empunha o poder do sol e da lua e suas muitas fases"
    stanceLabel: 'Fase',
    stances: [
      { id: 'sol', name: 'Fase do Sol', level: 1, ac: 0, dmg: 1, text: 'Sol à frente, a lâmina queima: +1 no dano dos ataques com a Soluna.' },
      { id: 'lua', name: 'Fase da Lua', level: 1, ac: 1, dmg: 0, text: 'Luna à frente, a lâmina corta em silêncio e apara os golpes: +1 na CA.' },
      { id: 'eclipse', name: 'Eclipse', level: 17, ac: 1, dmg: 2, text: 'Sol e Luna se cobrem uma à outra: +2 no dano dos ataques com a Soluna e +1 na CA.' },
    ],
    powers: [
      { id: 'fases', title: 'Fases da Soluna', text: 'A Soluna tem duas metades e muitas fases. Como uma Ação Bônus, você escolhe a fase da arma, que dura até você trocar ou terminar um Descanso Longo: na Fase do Sol, +1 no dano dos ataques com a Soluna; na Fase da Lua, +1 na CA. No estágio Cavaleiro Primordial (nível 17) aparece o Eclipse, as duas juntas: +2 no dano e +1 na CA.' },
      { id: 'highlander', title: 'Fúria do Imortal', text: 'Enquanto você estiver com metade dos Pontos de Vida ou menos, seus ataques com a Soluna causam +2 de dano. Isso não gasta Energia.' },
      { id: 'lamina-flamejante', title: 'Lâmina Flamejante', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d8'], [11, '2d8']], type: 'Radiante', text: 'Quando você atinge uma criatura com a Soluna, pode gastar 1 Energia para que Sol arda: o alvo sofre 1d8 de dano Radiante extra.' },
      { id: 'investida', level: 3, title: 'Investida do Highlander', cost: 1, when: 'Ação de Magia', dice: S4('2d10', '3d10', '4d10', '5d10'), type: 'Cortante', save: 'Destreza', text: 'Você avança até 9 metros em linha reta sem provocar Ataques de Oportunidade, cortando tudo pelo caminho. Cada criatura a até 1,5 metro da linha faz uma salvaguarda de Destreza: sofre 2d10 de dano Cortante na falha, ou metade no sucesso.' },
      { id: 'sol-e-luna', level: 5, title: 'Sol e Luna', cost: 1, when: 'Ação Bônus', dice: [[1, '2d6+FOR'], [11, '3d6+FOR'], [17, '4d6+FOR']], type: 'Necrótico', label: 'Luna (ataque extra)', text: 'Você separa a Soluna e golpeia com Luna: faz um ataque extra com a Soluna como parte dessa Ação Bônus. Se acertar, em vez do dano normal, o alvo sofre 2d6 de dano Necrótico + seu modificador de Força.' },
      { id: 'despertar', level: 5, title: 'Despertar do Highlander', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Radiante', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Radiante e Necrótico (metade de cada)', save: 'Destreza', text: 'Só carrega depois que você gastou 3 Energia da Soluna desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros em linha reta sem provocar Ataques de Oportunidade, e Sol e Luna explodem em volta do caminho: cada criatura à sua escolha a até 3 metros dele faz uma salvaguarda de Destreza e sofre 4d8 de dano (metade Radiante, metade Necrótico) na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a Soluna causam 1d6 de dano Radiante extra.' },
      { id: 'soberano', level: 17, title: 'Soberano das Lâminas', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, blades: true, dice: '10d8', type: 'Radiante e Necrótico (metade de cada)', save: 'Destreza', text: 'Só pode ser usado enquanto você estiver Desperto. Você invoca as espadas do Highlander, que cortam em cruz a partir de você: quatro braços de 9 metros de comprimento e 3 metros de largura. Cada criatura à sua escolha na cruz faz uma salvaguarda de Destreza e sofre 10d8 de dano (metade Radiante, metade Necrótico) na falha, ou metade no sucesso. Depois, você maneja as espadas ocultas do Highlander durante os seus próximos 3 turnos: ganha 1 espada no começo de cada turno, 1 no primeiro acerto com a Soluna no turno e 1 extra se esse acerto for crítico. Ao juntar 3 espadas, elas são liberadas sozinhas, sem gastar ação, e perseguem em sequência inimigos a até 9 metros de você: cada espada causa 1d6 de dano (metade Radiante, metade Necrótico) sem jogada de ataque. No máximo 24 espadas por uso.' },
      { id: 'quebra-alma', level: 11, title: 'Quebra-Alma', cost: 2, when: 'Ação de Magia', dice: [[1, '6d10'], [17, '8d10']], type: 'Cortante', save: 'Constituição', text: 'Você junta Sol e Luna num golpe só contra uma criatura a até 1,5 metro. Ela faz uma salvaguarda de Constituição: sofre 6d10 de dano Cortante e fica Atordoada até o início do seu próximo turno na falha; no sucesso, sofre metade do dano.' },
      { id: 'fases-de-luna', level: 17, title: 'Fases de Luna', cost: 2, when: 'Ação Bônus', dice: '4d10', type: 'Necrótico', label: 'Fases de Luna (4 cópias)', text: 'Quatro cópias de Luna, uma para cada fase da lua (Nova, Crescente, Cheia e Minguante), surgem no ar e perseguem as criaturas que você escolher entre as que possa ver a até 36 metros. Elas contornam obstáculos, ignoram Meia Cobertura e Três Quartos de Cobertura e atingem automaticamente: cada cópia causa 1d10 de dano Necrótico (4d10 se todas forem no mesmo alvo).' },
      { id: 'sol-a-pino', level: 17, title: 'Corona Solar', cost: 3, when: 'Ação de Magia', dice: '10d8', type: 'Radiante', save: 'Constituição', text: 'Você ergue Sol acima da cabeça, ela brilha como o meio-dia e desce num corte de luz que abre uma Linha de 18 metros de comprimento e 3 metros de largura. Cada criatura na Linha faz uma salvaguarda de Constituição: na falha, sofre 10d8 de dano Radiante e fica Cega até o fim do seu próximo turno; no sucesso, sofre metade do dano. Mortos-vivos e Ínferos têm Desvantagem nessa salvaguarda.' },
      { id: 'primordial', level: 17, title: 'Avatar Primordial', cost: 3, when: 'Ação Bônus', text: 'Por 1 minuto, você tem Resistência a dano Contundente, Cortante e Perfurante, seu Deslocamento aumenta 3 metros e, quando cai a 0 Pontos de Vida, pode gastar a Reação para ficar com 1 Ponto de Vida (uma vez durante o efeito).' },
    ],
  });

  const SSANGGEOM = weapon({
    id: 'ssanggeom', name: 'Ssanggeom', owner: 'gc-elesis', base: 'arma:espada-grande', dc: ['for', 'con'],
    type: 'Arma (Espada Grande que se abre em duas lâminas), artefato, requer Sintonização',
    lore: [
      'Ssanggeom quer dizer "espadas gêmeas". É a arma da Cavaleira Vermelha de Kanavan: uma espada grande de lâmina flamejante que, nas mãos de uma Salvadora, se abre em duas.',
      'Elesis a recebeu ainda como cavaleira e foi aprendendo a usá-la como lança, como espada gigante e, por fim, como duas lâminas que giram em chamas.',
    ],
    stages: [['Cavaleira', 'Adormecida. A lâmina esquenta quando Elesis se irrita, e só.'], ['Lanceira', 'Acesa. Pequenas chamas correm pela lâmina, e a estocada alcança mais longe do que o aço.'], ['Mestre da Espada', 'Ardente. Uma fenda de fogo aparece no meio da lâmina, como se ela quisesse se abrir em duas.'], ['Salvadora', 'A espada se abre nas duas lâminas gêmeas.']],
    powers: [
      { id: 'coracao', title: 'Coração Vermelho', text: 'Enquanto estiver em Fúria (ou, se não for Bárbara, enquanto estiver com metade dos Pontos de Vida ou menos), você tem Resistência a dano Ígneo.' },
      { id: 'onda-sonica', title: 'Onda Sônica', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d8'], [11, '2d8']], type: 'Ígneo', text: 'Quando você atinge uma criatura com a Ssanggeom, pode gastar 1 Energia: uma coluna de fogo sobe do golpe e o alvo sofre 1d8 de dano Ígneo extra.' },
      { id: 'golpe-do-dragao', level: 3, title: 'Golpe do Dragão', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Ígneo', save: 'Destreza', text: 'Você estoca para a frente e uma lança de fogo atravessa uma Linha de 9 metros de comprimento e 1,5 metro de largura. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 2d8 de dano Ígneo na falha, ou metade no sucesso.' },
      { id: 'quebra-chao', level: 5, title: 'Quebra-Chão', cost: 1, when: 'Ação de Magia', dice: [[1, '3d8'], [11, '4d8'], [17, '5d8']], type: 'Contundente', save: 'Força', text: 'Você bate a espada no chão. Cada criatura em uma Emanação de 3 metros originada de você faz uma salvaguarda de Força: na falha, sofre 3d8 de dano Contundente e fica Caída; no sucesso, sofre metade do dano.' },
      { id: 'feixe', level: 11, title: 'Feixe de Lâmina', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Energético', save: 'Destreza', text: 'Você gira e solta duas ondas de lâmina, uma para a frente e outra para trás, cada uma em uma Linha de 9 metros. Cada criatura nas Linhas faz uma salvaguarda de Destreza: sofre 6d8 de dano Energético na falha, ou metade no sucesso.' },
      { id: 'circulo', level: 17, title: 'Círculo do Destino', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Ígneo', save: 'Destreza', text: 'As duas lâminas giram num vendaval de fogo: você se move até 9 metros e cada criatura que fique a até 4,5 metros de você durante o movimento faz uma salvaguarda de Destreza, sofrendo 8d8 de dano Ígneo na falha, ou metade no sucesso.' },
      { id: 'despertar', level: 5, title: 'Despertar da Salvadora', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Ígneo', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Ígneo', save: 'Destreza', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e as duas lâminas se abrem e varrem o caminho em chamas: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Destreza e sofre 4d8 de dano Ígneo na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Ígneo extra.' },
      { id: 'genocidio', level: 17, title: 'Turbilhão do Genocídio', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Ígneo', save: 'Destreza', text: 'Você gira como um redemoinho e se move até o seu Deslocamento sem provocar Ataques de Oportunidade. Cada criatura à sua escolha que ficar a até 3 metros de você durante o giro faz uma salvaguarda de Destreza e sofre 10d8 de dano Ígneo no golpe final na falha, ou metade no sucesso.' },
    ],
  });

  const ARCO_ERYUELL = weapon({
    // id antigo mantido: é a chave do item nas fichas salvas (nome trocado em 21/12 a pedido do usuário)
    id: 'arco-eryuell', name: 'Gakkung', of: 'do Gakkung', owner: 'gc-lire', base: 'arma:arco-longo', dc: ['des', 'sab'],
    type: 'Arma (Arco Longo), artefato élfico, requer Sintonização',
    lore: [
      'Gakkung é o arco de Lire, verde e dourado, com lâminas nas pontas. No jogo, a arma dela muda a cada classe; aqui é um único arco da Ilha de Eryuell, que se transforma com a arqueira.',
      'Feito de madeira da árvore mais velha da ilha, ele vira besta nas mãos de uma caçadora, ganha corda de luz nas de uma patrulheira e dispara flechas de pura energia quando chega ao estágio Nova.',
    ],
    stages: [['Arqueira', 'Adormecido. Um arco élfico leve e preciso.'], ['Besteira', 'Atento. A madeira se dobra sozinha e ganha a firmeza de uma besta nas mãos de quem sabe esperar.'], ['Patrulheira Arcana', 'Luminoso. Uma corda de luz substitui a antiga, e o arco zumbe baixo quando o inimigo se aproxima.'], ['Nova', 'As flechas viram energia pura.']],
    powers: [
      { id: 'olhos', title: 'Olhos de Eryuell', text: 'Seus ataques com o arco ignoram Meia Cobertura, e atacar a longo alcance com ele não impõe Desvantagem.' },
      { id: 'tiro-carregado', title: 'Tiro Carregado', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d8'], [11, '2d8']], type: 'Energético', text: 'Quando você atinge uma criatura com o arco, pode gastar 1 Energia: a flecha estoura em luz e o alvo sofre 1d8 de dano Energético extra.' },
      { id: 'tempestade', level: 3, title: 'Tempestade de Flechas', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Perfurante', save: 'Destreza', text: 'Você atira para o alto e uma espiral de flechas cai numa Esfera de 3 metros de raio centrada num ponto a até 45 metros. Cada criatura na área faz uma salvaguarda de Destreza: sofre 2d8 de dano Perfurante na falha, ou metade no sucesso.' },
      { id: 'leque', level: 5, title: 'Tiro em Leque', cost: 1, when: 'Ação de Magia', dice: [[1, '3d6'], [11, '4d6'], [17, '5d6']], type: 'Perfurante', save: 'Destreza', text: 'Você solta várias flechas de uma vez num Cone de 9 metros. Cada criatura no Cone faz uma salvaguarda de Destreza: sofre 3d6 de dano Perfurante na falha, ou metade no sucesso.' },
      { id: 'chakra', level: 11, title: 'Chakra', cost: 2, when: 'Ação Bônus', text: 'Você salta no ar: até o fim do turno tem Deslocamento de Voo de 9 metros, e suas jogadas de ataque com o arco têm Vantagem.' },
      { id: 'explosao', level: 17, title: 'Disparo Nova', cost: 3, when: 'Ação de Magia', dice: '8d10', type: 'Energético', save: 'Destreza', text: 'Uma flecha de energia pura cruza uma Linha de 36 metros de comprimento e 1,5 metro de largura. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 8d10 de dano Energético na falha, ou metade no sucesso.' },
      { id: 'despertar', level: 5, title: 'Despertar do Vento', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Energético', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Energético', save: 'Destreza', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e uma rajada de flechas de luz e vento acompanha cada passo: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Destreza e sofre 4d8 de dano Energético na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Energético extra.' },
      { id: 'ressonancia', level: 17, title: 'Ressonância do Vazio', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Energético', save: 'Constituição', text: 'Sua flecha abre um orbe escuro em um ponto a até 36 metros, que pulsa em ondas de choque e explode. Cada criatura a até 6 metros do ponto faz uma salvaguarda de Constituição: na falha, sofre 10d8 de dano Energético e fica com −2 na CA até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
    ],
  });

  const CAJADO_VIOLETA = weapon({
    id: 'cajado-violeta', name: 'Cajado Violeta', of: 'do Cajado Violeta', owner: 'gc-arme', base: 'arma:cajado', dc: ['int'], focus: true,
    type: 'Arma (Cajado) e foco arcano, artefato, requer Sintonização',
    lore: [
      'Nome criado para a mesa: no jogo, Arme troca de arma a cada classe (cajado, caldeirão de alquimia, lâmpada dos espíritos e cajado de guerra). Aqui é um único cajado da Guilda Violeta de magos, que guarda tudo isso.',
      'Maior do que a dona, ele acumula a mana que Arme recupera meditando e vira caldeirão, lâmpada ou cajado de guerra conforme o feitiço pede.',
    ],
    stages: [['Maga', 'Adormecido. Um cajado de aprendiz, só que teimoso.'], ['Alquimista de Combate', 'Borbulhante. Cheira a poção recém-fervida e solta fumaça roxa quando Arme se empolga.'], ['Bruxa dos Espíritos', 'Assombrado. Uma luz de lâmpada acende na ponta, e vozes pequenas cochicham lá dentro.'], ['Maga de Batalha', 'O cajado de guerra desperto.']],
    powers: [
      { id: 'maldicao-de-pedra', title: 'Maldição de Pedra', cost: 1, when: 'Ação de Magia', text: 'Uma criatura que você possa ver a até 18 metros faz uma salvaguarda de Constituição. Na falha, começa a virar pedra: fica na condição Contido até o fim do seu próximo turno.' },
      { id: 'raio', level: 3, title: 'Raio', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Elétrico', save: 'Destreza', text: 'Um raio cruza uma Linha de 18 metros de comprimento e 1,5 metro de largura a partir do cajado. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 2d8 de dano Elétrico na falha, ou metade no sucesso.' },
      { id: 'nuvem', level: 5, title: 'Nuvem Assassina', cost: 1, when: 'Ação de Magia', dice: [[1, '3d6'], [11, '4d6'], [17, '5d6']], type: 'Venenoso', save: 'Constituição', text: 'Você joga uma poção do caldeirão e uma nuvem tóxica enche uma Esfera de 3 metros de raio num ponto a até 18 metros. Cada criatura na área faz uma salvaguarda de Constituição: na falha, sofre 3d6 de dano Venenoso e seu Deslocamento diminui 3 metros até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
      { id: 'nevasca', level: 11, title: 'Nevasca', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Gélido', save: 'Constituição', text: 'O espírito do gelo sai da lâmpada e congela um Cilindro de 6 metros de raio e 6 metros de altura num ponto a até 36 metros. Cada criatura na área faz uma salvaguarda de Constituição: na falha, sofre 6d8 de dano Gélido e fica com Deslocamento 0 até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
      { id: 'impacto-profundo', level: 17, title: 'Impacto Profundo', cost: 3, when: 'Ação de Magia', dice: '10d8', type: 'Ígneo e Contundente (metade de cada)', save: 'Destreza', text: 'Meteoros caem numa Esfera de 6 metros de raio num ponto a até 45 metros. Cada criatura na área faz uma salvaguarda de Destreza: sofre 10d8 de dano (metade Ígneo, metade Contundente) na falha, ou metade no sucesso.' },
      { id: 'despertar', level: 5, title: 'Despertar Violeta', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Energético', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Energético', save: 'Destreza', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e o cajado explode em orbes violetas pelo caminho: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Destreza e sofre 4d8 de dano Energético na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Energético extra.' },
      { id: 'fim-absoluto', level: 17, title: 'Fim Absoluto', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '6d8', type: 'Ígneo', save: 'Destreza', text: 'Você marca um ponto a até 36 metros e uma chuva de meteoros cai ali: cada criatura a até 6 metros da marca faz uma salvaguarda de Destreza e sofre 6d8 de dano Ígneo na falha, ou metade no sucesso. No fim do seu próximo turno, o meteoro gigante cai na marca.' },
      { id: 'meteoro-final', level: 17, title: 'Meteoro Final', when: 'fim do seu próximo turno', awake: true, dice: '6d8', type: 'Ígneo', save: 'Destreza', text: 'O golpe final do Fim Absoluto. Como uma Ação Bônus, você pode antes mover a marca até 9 metros. Cada criatura a até 6 metros dela faz uma salvaguarda de Destreza e sofre 6d8 de dano Ígneo na falha, ou metade no sucesso.' },
    ],
  });

  const NODACHI = weapon({
    id: 'nodachi', name: 'Nodachi', owner: 'gc-lass', base: 'arma:cimitarra', dc: ['des', 'int'],
    type: 'Arma (Cimitarra, lâmina curva guardada na bainha), artefato, requer Sintonização',
    lore: [
      'A Nodachi é a lâmina longa que Lass carrega na bainha como Atacante (Striker). Aqui ela começa curta e leve, como as lâminas de ladrão, e cresce com ele; nas regras, continua uma Cimitarra (Acuidade, Leve).',
      'Ela guarda a sombra de quem a empunha: com ela, Lass some, reaparece atrás do alvo e corta antes que o inimigo perceba.',
    ],
    stages: [['Ladrão', 'Adormecida. Uma lâmina curta e muito afiada.'], ['Assassino', 'Silenciosa. A lâmina já não faz som ao sair da bainha, e ninguém sabe quando foi sacada.'], ['Assassino das Sombras', 'Sombria. Ela cresceu um palmo, e a sombra dela se move um pouco antes da mão de Lass.'], ['Atacante', 'A lâmina longa sai da bainha.']],
    powers: [
      { id: 'furia-fatal', title: 'Fúria Fatal', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d8'], [11, '2d8']], type: 'Cortante', text: 'Quando você atinge uma criatura com a Nodachi, pode gastar 1 Energia: o alvo sofre 1d8 de dano Cortante extra. Isso pode ser somado ao Ataque Furtivo.' },
      { id: 'corrente', level: 3, title: 'Corrente Mortal', cost: 1, when: 'Ação Bônus', dice: [[1, '2d6'], [11, '3d6'], [17, '4d6']], type: 'Cortante', save: 'Força', text: 'Você lança a corrente do braço numa criatura a até 9 metros. Ela faz uma salvaguarda de Força: na falha, sofre 2d6 de dano Cortante e é puxada até 4,5 metros na sua direção; no sucesso, sofre metade do dano.' },
      { id: 'invisibilidade', level: 5, title: 'Sumir', cost: 1, when: 'Ação Bônus', text: 'Você fica na condição Invisível até o início do seu próximo turno, ou até fazer uma jogada de ataque, causar dano ou conjurar uma magia.' },
      { id: 'lamina-ilimitada', level: 11, title: 'Lâmina Ilimitada', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Cortante', save: 'Destreza', text: 'Você se teletransporta para trás de até três criaturas que possa ver a até 9 metros, uma depois da outra, e termina num espaço desocupado ao lado da última. Cada uma faz uma salvaguarda de Destreza: sofre 6d8 de dano Cortante na falha, ou metade no sucesso.' },
      { id: 'cortador', level: 17, title: 'Cortador da Fúria', cost: 3, when: 'Ação de Magia', dice: '10d6', type: 'Cortante', save: 'Destreza', text: 'Você saca a Nodachi e cruza 18 metros num instante, em linha reta, sem provocar Ataques de Oportunidade. Cada criatura a até 1,5 metro da linha faz uma salvaguarda de Destreza: sofre 10d6 de dano Cortante na falha, ou metade no sucesso.' },
      { id: 'despertar', level: 5, title: 'Despertar das Sombras', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Necrótico', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Necrótico', save: 'Destreza', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e a Nodachi abre cortes de sombra pelo caminho: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Destreza e sofre 4d8 de dano Necrótico na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Necrótico extra.' },
      { id: 'chama-eterna', level: 17, title: 'Chama Eterna', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Ígneo', save: 'Destreza', text: 'Você aceita os poderes que carrega dentro de si e, no fim, eles explodem em chamas azuis. Cada criatura à sua escolha em uma Emanação de 9 metros originada de você faz uma salvaguarda de Destreza e sofre 10d8 de dano Ígneo na falha, ou metade no sucesso.' },
    ],
  });

  const LAMINAS_TEMPESTADE = weapon({
    id: 'laminas-tempestade', name: 'Lâminas da Tempestade', of: 'das Lâminas da Tempestade', owner: 'gc-ryan', base: 'arma:lanca', dc: ['sab'], focus: true,
    type: 'Arma (Lança, duas lâminas que se juntam numa lança) e foco druídico, artefato, requer Sintonização',
    lore: [
      'As Lâminas da Tempestade (Storm Blades) são as duas lâminas que Ryan junta numa lança só, a Lança da Tempestade. Aqui elas começam como o machado de lenhador do druida e mudam com ele.',
      'Feitas com a força da floresta, servem de foco para as magias de druida e chamam o vento, o trovão e, no fim, a tempestade inteira.',
    ],
    stages: [['Druida', 'Adormecidas. Parecem um machado de lenhador.'], ['Sentinela', 'Atentas. O vento passa por elas assobiando e avisa quando alguém pisa na floresta.'], ['Viken', 'Carregadas. Estalam como galho seco, soltam faíscas azuis e cheiram a chuva.'], ['Conquistador', 'As duas lâminas viram a Lança da Tempestade.']],
    powers: [
      { id: 'coracao-de-ryan', title: 'Coração de Ryan', cost: 1, when: 'Ação Bônus', kind: 'cura', dice: S4('1d8+SAB', '2d8+SAB', '3d8+SAB', '4d8+SAB'), label: 'Coração de Ryan (cura)', text: 'Uma luz verde sai das lâminas: uma criatura que você possa ver a até 9 metros recupera 1d8 Pontos de Vida + seu modificador de Sabedoria.' },
      { id: 'quebra-magica', title: 'Quebra Mágica', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d8'], [11, '2d8']], type: 'Trovejante', text: 'Quando você atinge uma criatura com as lâminas, pode gastar 1 Energia: o alvo sofre 1d8 de dano Trovejante extra e, se for Grande ou menor, é empurrado 3 metros.' },
      { id: 'impacto-de-alma', level: 3, title: 'Impacto de Alma', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Trovejante', save: 'Constituição', text: 'Você crava as lâminas no chão e solta uma onda de choque. Cada criatura em uma Emanação de 3 metros originada de você faz uma salvaguarda de Constituição: na falha, sofre 2d8 de dano Trovejante e é empurrada 3 metros; no sucesso, sofre metade do dano.' },
      { id: 'frenesi', level: 5, title: 'Frenesi da Natureza', cost: 1, when: 'Ação Bônus', text: 'Você assume a Forma Selvagem sem gastar um uso dela. Se não tiver Forma Selvagem, ganha PV temporários iguais ao seu nível.' },
      { id: 'asa-de-corvo', level: 11, title: 'Asa de Corvo', cost: 2, when: 'Ação Bônus', text: 'Asas de corvo brotam das suas costas por 1 minuto: você tem Deslocamento de Voo igual ao seu Deslocamento.' },
      { id: 'lanca-xenocida', level: 17, title: 'Lança da Tempestade', cost: 3, when: 'Ação de Magia', dice: '8d10', type: 'Elétrico', save: 'Destreza', text: 'Você arremessa a Lança da Tempestade, que vira um raio numa Linha de 30 metros de comprimento e 1,5 metro de largura e volta para a sua mão. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 8d10 de dano Elétrico na falha, ou metade no sucesso.' },
      { id: 'despertar', level: 5, title: 'Despertar da Tempestade', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Trovejante', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Trovejante', save: 'Constituição', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e um vendaval com trovões segue as lâminas: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Constituição e sofre 4d8 de dano Trovejante na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Trovejante extra.' },
      { id: 'ira-da-natureza', level: 17, title: 'Ira da Natureza', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Trovejante', save: 'Constituição', text: 'Você ruge e a natureza responde como um desastre. Cada criatura à sua escolha em uma Emanação de 9 metros originada de você faz uma salvaguarda de Constituição e sofre 10d8 de dano Trovejante na falha, ou metade no sucesso.' },
    ],
  });

  const TYRFING = weapon({
    id: 'tyrfing', name: 'Tyrfing', owner: 'gc-ronan', base: 'arma:espada-longa', dc: ['for', 'int'],
    type: 'Arma (Espada Longa), artefato amaldiçoado, requer Sintonização',
    lore: [
      'Tyrfing é a lâmina amaldiçoada do Cavaleiro do Abismo: corta qualquer coisa, mas bebe a vida de quem a empunha. Ronan a carrega desde cavaleiro rúnico, com as runas segurando a maldição.',
      'Conforme Ronan cresce, ela vira glaive de cavaleiro dragão, espada e escudo da Égide e, por fim, mostra a lâmina do abismo.',
    ],
    stages: [['Cavaleiro Arcano', 'Adormecida. As runas seguram a maldição.'], ['Cavaleiro Dragão', 'Faminta. As runas brilham vermelhas e a lâmina se alonga como a garra de um dragão.'], ['Cavaleiro da Égide', 'Contida. Um escudo de runas se forma ao lado dela, segurando a sede que só aumenta.'], ['Cavaleiro do Abismo', 'A maldição desperta junto com o poder.']],
    powers: [
      { id: 'espiral-runica', title: 'Espiral Rúnica', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d8'], [11, '2d8']], type: 'Energético', text: 'Quando você atinge uma criatura com a Tyrfing, pode gastar 1 Energia: as runas giram e o alvo sofre 1d8 de dano Energético extra.' },
      { id: 'bencao', title: 'Bênção Sagrada', cost: 1, when: 'Ação Bônus', text: 'Até três criaturas que você possa ver a até 9 metros (você incluído) somam 1d4 às jogadas de ataque por 1 minuto.' },
      { id: 'espada-infinita', level: 3, title: 'Espada Infinita', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Energético', save: 'Destreza', text: 'Espadas de luz saem da Tyrfing numa Linha de 9 metros de comprimento e 1,5 metro de largura. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 2d8 de dano Energético na falha, ou metade no sucesso.' },
      { id: 'egide', level: 5, title: 'Égide', cost: 1, when: 'Reação', text: 'Quando uma jogada de ataque atinge você, você soma +5 à CA contra esse ataque, o que pode fazê-lo errar.' },
      { id: 'maldicao', level: 11, title: 'Maldição da Tyrfing', cost: 2, when: 'Ação Bônus', dice: [[1, '2d6'], [17, '3d6']], type: 'Necrótico', label: 'Tyrfing (dano extra)', text: 'Por 1 minuto, seus ataques com a Tyrfing causam 2d6 de dano Necrótico extra, mas você perde 1d6 Pontos de Vida no início de cada um dos seus turnos.' },
      { id: 'ferrao-tornado', level: 17, title: 'Ferrão Tornado', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Cortante', save: 'Destreza', text: 'Você gira a Tyrfing e abre um tornado de sombras numa Emanação de 4,5 metros originada de você. Cada criatura na área faz uma salvaguarda de Destreza: na falha, sofre 8d8 de dano Cortante e é puxada para um espaço a até 1,5 metro de você; no sucesso, sofre metade do dano.' },
      { id: 'despertar', level: 5, title: 'Despertar Rúnico', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Energético', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Energético', save: 'Destreza', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e as runas da Tyrfing se soltam e explodem em volta: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Destreza e sofre 4d8 de dano Energético na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Energético extra.' },
      { id: 'determinacao', level: 17, title: 'Determinação Desesperada', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Energético', save: 'Destreza', text: 'Um círculo mágico se abre sobre um ponto a até 36 metros, várias espadas mágicas surgem dentro dele e todas se focam em um único ponto, explodindo. Cada criatura a até 9 metros do centro faz uma salvaguarda de Destreza e sofre 10d8 de dano Energético na falha, ou metade no sucesso.' },
    ],
  });

  const CHAKRANI = weapon({
    id: 'chakrani', name: 'Chakrani', of: 'do Chakrani', owner: 'gc-amy', base: 'arma:adaga', dc: ['car'], focus: true,
    type: 'Arma (Adaga, anel giratório de arremesso) e foco musical, artefato, requer Sintonização',
    lore: [
      'O Chakrani é o anel giratório que Amy usa como dançarina. Aqui ele acompanha a carreira dela: vira violino de musa, microfone de sereia e, por fim, a bolsa cheia de truques da estrela.',
      'Nas regras é uma Adaga (Acuidade, Arremesso, Leve) e serve de foco para as magias de bardo. Quanto mais o público vibra, mais ele brilha.',
    ],
    stages: [['Dançarina', 'Adormecido. Um anel de dança bonito, que volta para a mão.'], ['Musa', 'Afinado. Cada giro solta uma nota, como um violino que só Amy sabe tocar.'], ['Sereia', 'Encantado. O anel canta junto com a voz de Amy, e quem escuta esquece de desviar os olhos.'], ['Estrela', 'O palco inteiro é dela.']],
    powers: [
      { id: 'febre-da-danca', title: 'Febre da Dança', cost: 1, when: 'Ação Bônus', text: 'Até três aliados que possam ouvir você a até 9 metros somam 1d4 ao dano das jogadas de ataque por 1 minuto.' },
      { id: 'soco-timido', title: 'Soco Tímido', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d6'], [11, '2d6']], type: 'Psíquico', text: 'Quando você atinge uma criatura com o Chakrani, pode gastar 1 Energia: o alvo sofre 1d6 de dano Psíquico extra e tem Desvantagem no próximo teste de Sabedoria antes do fim do seu próximo turno.' },
      { id: 'pop-rocks', level: 3, title: 'Pop Rocks!', cost: 1, when: 'Ação de Magia', dice: S4('2d10', '3d10', '4d10', '5d10'), type: 'Trovejante', save: 'Destreza', text: 'Uma bola de energia estoura sobre uma criatura que você possa ver a até 18 metros. Ela faz uma salvaguarda de Destreza: sofre 2d10 de dano Trovejante na falha, ou metade no sucesso.' },
      { id: 'centro-do-palco', level: 5, title: 'Centro do Palco', cost: 1, when: 'Ação de Magia', kind: 'cura', dice: [[1, '2d8'], [11, '3d8'], [17, '4d8']], label: 'Centro do Palco (cura)', text: 'Pilares de luz sobem à sua volta: cada aliado em uma Emanação de 3 metros originada de você recupera 2d8 Pontos de Vida.' },
      { id: 'fim-de-show', level: 11, title: 'Fim de Show', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Trovejante', save: 'Constituição', text: 'Instrumentos aparecem do nada e terminam com um piano de cauda caindo num Cone de 9 metros. Cada criatura no Cone faz uma salvaguarda de Constituição: na falha, sofre 6d8 de dano Trovejante e fica Caída; no sucesso, sofre metade do dano.' },
      { id: 'brilho-da-estrela', level: 17, title: 'Brilho da Estrela', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Psíquico', save: 'Sabedoria', text: 'Todos os olhos vão para você. Cada criatura à sua escolha em uma Emanação de 9 metros originada de você faz uma salvaguarda de Sabedoria: na falha, sofre 8d8 de dano Psíquico e fica Enfeitiçada por você até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
      { id: 'despertar', level: 5, title: 'Despertar do Palco', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Psíquico', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Psíquico', save: 'Sabedoria', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e uma onda de música e luz segue a dança: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Sabedoria e sofre 4d8 de dano Psíquico na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Psíquico extra.' },
      { id: 'pandora', level: 17, title: 'Transbordar de Ligra', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Psíquico', save: 'Sabedoria', text: 'Você arremessa Pandora em um ponto a até 18 metros e ela explode, continuando a ferir quem está na área. Cada criatura a até 6 metros do ponto faz uma salvaguarda de Sabedoria: na falha, sofre 10d8 de dano Psíquico, fica Cega e tem −2 na CA e nas jogadas de ataque até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
    ],
  });

  const VAJRA = weapon({
    id: 'vajra', name: 'Vajra', of: 'do Vajra', owner: 'gc-jin', base: 'arma:cajado', dc: ['des', 'sab'], unarmed: 'hit',
    type: 'Arma (Cajado, bastão de monge), artefato, requer Sintonização',
    lore: [
      'O Vajra é a arma do Rama, o último estágio do lutador Jin; antes dele vieram as soqueiras, as tonfas e o bastão Chamma do Asura. Aqui é um único bastão que guarda todos esses estilos.',
      'Ele se alimenta do fogo que Jin acumula lutando: quanto mais a barra de chamas enche, mais forte o bastão bate.',
    ],
    stages: [['Lutador', 'Adormecido. Um bastão de treino que queima nas mãos de Jin.'], ['Shisa', 'Aquecido. Anéis de brasa correm pelo bastão a cada golpe, como o rugido de um leão guardião.'], ['Asura', 'Furioso. O bastão deixa rastros de fogo no ar e parece ter mais de um braço segurando.'], ['Rama', 'O Vajra desperto.']],
    powers: [
      { id: 'punho-flamejante', title: 'Punho Flamejante', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d6'], [11, '2d6']], type: 'Ígneo', text: 'Quando você atinge uma criatura com o Vajra ou com um Ataque Desarmado, pode gastar 1 Energia: o alvo sofre 1d6 de dano Ígneo extra.' },
      { id: 'gancho-do-dragao', title: 'Gancho do Dragão', cost: 1, when: 'Ação Bônus', dice: [[1, '1d10'], [11, '2d10']], type: 'Ígneo', save: 'Força', half: false, text: 'Você sobe com um gancho de fogo contra uma criatura a até 1,5 metro. Ela faz uma salvaguarda de Força: na falha, sofre 1d10 de dano Ígneo e fica Caída.' },
      { id: 'mil-infernos', level: 3, title: 'Punho dos Dez Mil Infernos', cost: 1, when: 'Ação de Magia', dice: S4('2d10', '3d10', '4d10', '5d10'), type: 'Contundente', save: 'Destreza', text: 'Uma chuva de socos e golpes de bastão contra uma criatura a até 1,5 metro. Ela faz uma salvaguarda de Destreza: sofre 2d10 de dano Contundente na falha, ou metade no sucesso.' },
      { id: 'cauda-do-dragao', level: 5, title: 'Cauda do Dragão', cost: 1, when: 'Reação', dice: [[1, '1d10+BP']], kind: 'livre', label: 'Cauda do Dragão (dano evitado)', text: 'Quando um ataque corpo a corpo atinge você, você gira o bastão e desvia: o dano diminui 1d10 + seu Bônus de Proficiência.' },
      { id: 'cortador-asura', level: 11, title: 'Cortador Asura', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Ígneo', save: 'Destreza', text: 'Você arremessa o bastão em chamas, que corta uma Linha de 9 metros e volta para a sua mão. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 6d8 de dano Ígneo na falha, ou metade no sucesso.' },
      { id: 'macaco-branco', level: 17, title: 'Nirvana', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Contundente', save: 'Força', text: 'Você gira o Vajra e abre um redemoinho numa Emanação de 6 metros originada de você. Cada criatura na área é puxada até 4,5 metros na sua direção e faz uma salvaguarda de Força: sofre 8d8 de dano Contundente na falha, ou metade no sucesso.' },
      { id: 'despertar', level: 5, title: 'Despertar Flamejante', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Ígneo', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Ígneo', save: 'Destreza', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e o corpo vira um rastro de fogo: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Destreza e sofre 4d8 de dano Ígneo na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Ígneo extra.' },
      { id: 'punhos-ceu-terra', level: 17, title: 'Verdadeiros Punhos do Céu e da Terra', cost: 3, when: 'Ação Bônus, só Desperto', awake: true, dice: '8d8', type: 'Ígneo', save: 'Destreza', label: 'Explosão final', text: 'Você entra no estado de Unidade por 1 minuto: não pode ser empurrado nem derrubado, e seus golpes com o Vajra ou Ataques Desarmados causam 1d6 de dano Ígneo a mais, além do Despertar. Quando o estado acaba, uma explosão sai de você: cada criatura à sua escolha a até 6 metros faz uma salvaguarda de Destreza e sofre 8d8 de dano Ígneo na falha, ou metade no sucesso. O botão rola a explosão final.' },
    ],
  });

  const MAVERICK = weapon({
    id: 'maverick', name: 'Maverick', of: 'do Maverick', owner: 'gc-mari', base: 'arma:pistola', dc: ['int', 'car'], focus: true, proficient: true,
    type: 'Arma (Pistola, canhão mágico) e foco arcano, artefato, requer Sintonização',
    lore: [
      'O Maverick é o canhão em forma de revólver que Mari constrói como Pistoleira. Quem está sintonizado com ele tem proficiência com ele, e ele serve de foco para as magias de feiticeira.',
      'Começa como um grimório de runas e vira canhão, martelo de engenheira e, no fim, aciona KORMET, o robô ajudante. O estágio Mestra das Runas é invenção da mesa: no jogo de 2011, Mari só tinha três classes.',
    ],
    stages: [['Conjuradora de Runas', 'Adormecido. Um grimório que dispara runas.'], ['Pistoleira', 'Engatilhado. As runas se dobram em engrenagens e o grimório vira um revólver que ronrona na mão.'], ['Polaris', 'Calibrado. Um ponto de luz fixo como a estrela do norte mira junto com Mari, e as peças se remontam sozinhas.'], ['Mestra das Runas', 'Completo. Runas e engrenagens giram juntas, e o canhão faz o que Mari imagina antes de ela dizer.']],
    powers: [
      { id: 'buster', title: 'Buster', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d6'], [11, '2d6']], type: 'Energético', text: 'Quando você atinge uma criatura com o Maverick, pode gastar 1 Energia: o alvo sofre 1d6 de dano Energético extra e é empurrado 3 metros.' },
      { id: 'eraser', level: 3, title: 'Eraser', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Radiante', save: 'Destreza', text: 'Um laser cruza uma Linha de 18 metros de comprimento e 1,5 metro de largura. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 2d8 de dano Radiante na falha, ou metade no sucesso.' },
      { id: 'barreira', level: 5, title: 'Barreira de Choque', cost: 1, when: 'Reação', dice: [[1, '1d10+BP']], kind: 'livre', label: 'Barreira de Choque (dano evitado)', text: 'Quando você sofre dano de um ataque, uma barreira de runas aparece: o dano diminui 1d10 + seu Bônus de Proficiência.' },
      { id: 'kormet', level: 5, title: 'KORMET', cost: 1, when: 'Ação de Magia', dice: [[1, '2d6'], [11, '3d6'], [17, '4d6']], type: 'Energético', label: 'KORMET (golpe)', text: 'Você chama KORMET, o robô ajudante, para um espaço a até 9 metros, por 1 minuto. Ele tem CA 15 e Pontos de Vida iguais a cinco vezes o seu nível. Como uma Ação Bônus, você o move até 9 metros e ele golpeia uma criatura a até 1,5 metro: faça uma jogada de ataque de magia; no acerto, 2d6 de dano Energético.' },
      { id: 'raio-do-caos', level: 11, title: 'Raio do Caos', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Energético', save: 'Destreza', text: 'O canhão dispara a carga máxima numa Linha de 30 metros de comprimento e 1,5 metro de largura. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 6d8 de dano Energético na falha, ou metade no sucesso. Depois disso, o Maverick superaquece e não pode ser disparado até o fim do seu próximo turno.' },
      { id: 'extincao', level: 17, title: 'Extinção', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Gélido', save: 'Destreza', text: 'Cristais de gelo caem numa Esfera de 6 metros de raio num ponto a até 36 metros. Cada criatura na área faz uma salvaguarda de Destreza: sofre 8d8 de dano Gélido na falha, ou metade no sucesso.' },
      { id: 'despertar', level: 5, title: 'Despertar da Engrenagem', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Energético', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Energético', save: 'Destreza', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e o Maverick dispara em todas as direções: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Destreza e sofre 4d8 de dano Energético na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Energético extra.' },
      { id: 'alem-do-horizonte', level: 17, title: 'Além do Horizonte', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Energético', save: 'Destreza', text: 'Um ataque em área que reúne a essência de toda a sua pesquisa de magitecnologia, sobre um ponto a até 36 metros. Cada criatura a até 6 metros do ponto faz uma salvaguarda de Destreza e sofre 10d8 de dano Energético na falha, ou metade no sucesso.' },
    ],
  });

  // Lin, Holy e Azin (21/12: "Trocar as três"): a arma segue a arte posta pelo usuário (leque, martelo, braçadeiras).
  // Os ids antigos (cetro-aurora, luz-de-serdin, bastao-raposa) ficam: são a chave do item nas fichas salvas e da imagem.
  const LEQUE_AURORA = weapon({
    id: 'cetro-aurora', name: 'Leque da Aurora', of: 'do Leque da Aurora', owner: 'gc-lin', base: 'arma:adaga', dc: ['sab'], focus: true,
    type: 'Arma (leque de guerra, usa as regras de Adaga) e símbolo sagrado, artefato, requer Sintonização',
    lore: [
      'O leque é a arma de Lin no Grand Chase; o nome e os golpes daqui foram criados para a mesa. As varetas têm ponta de lâmina: ele corta de perto e, arremessado, gira no ar.',
      'Aberto, guarda a luz do amanhecer e serve de símbolo sagrado para as magias de clériga. Um aceno cura os aliados; outro levanta um vento claro que queima quem vive nas sombras.',
    ],
    stages: [['Sacerdotisa', 'Adormecido. Um leque de cerimônia que nunca se suja.'], ['Dançarina da Luz', 'Cintilante. Cada giro deixa um rastro dourado que demora a se apagar.'], ['Arauta da Aurora', 'Radiante. O desenho do leque mostra um sol nascendo, e ele sobe um pouco a cada dia.'], ['Voz da Deusa', 'A aurora inteira cabe em um aceno.']],
    powers: [
      { id: 'toque-de-luz', title: 'Corte de Luz', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d6'], [11, '2d6']], type: 'Radiante', text: 'Quando você atinge uma criatura com o leque, de perto ou arremessado, pode gastar 1 Energia: a borda se acende e o alvo sofre 1d6 de dano Radiante extra.' },
      { id: 'luz-que-cura', title: 'Brisa que Cura', cost: 1, when: 'Ação Bônus', kind: 'cura', dice: S4('1d8+SAB', '2d8+SAB', '3d8+SAB', '4d8+SAB'), label: 'Brisa que Cura', text: 'Você abana o leque e uma brisa morna alcança uma criatura que você possa ver a até 18 metros: ela recupera 1d8 Pontos de Vida + seu modificador de Sabedoria.' },
      { id: 'raio-de-aurora', level: 3, title: 'Vento da Aurora', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Radiante', save: 'Destreza', text: 'Um vento de luz sai do leque num Cone de 4,5 metros. Cada criatura no Cone faz uma salvaguarda de Destreza: sofre 2d8 de dano Radiante na falha, ou metade no sucesso.' },
      { id: 'veu', level: 5, title: 'Véu do Leque', cost: 1, when: 'Reação', dice: [[1, '1d10+BP']], kind: 'livre', label: 'Véu do Leque (dano evitado)', text: 'Quando uma criatura que você possa ver a até 9 metros sofre dano, o desenho do leque se abre na frente dela como um véu de luz: o dano diminui 1d10 + seu Bônus de Proficiência.' },
      { id: 'santuario', level: 11, title: 'Dança do Amanhecer', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Radiante', save: 'Constituição', text: 'Você gira com o leque aberto e a luz se espalha numa Emanação de 4,5 metros originada de você. Cada inimigo na área faz uma salvaguarda de Constituição e sofre 6d8 de dano Radiante na falha, ou metade no sucesso; cada aliado na área recupera Pontos de Vida iguais ao seu nível.' },
      { id: 'aurora', level: 17, title: 'Aurora', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Radiante', save: 'Constituição', text: 'O leque se fecha com um estalo e, por um instante, é dia. Cada criatura à sua escolha em uma Emanação de 9 metros originada de você faz uma salvaguarda de Constituição: na falha, sofre 8d8 de dano Radiante e fica Cega até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
      { id: 'despertar', level: 5, title: 'Despertar da Aurora', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Radiante', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Radiante', save: 'Constituição', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e o leque abre um arco de luz: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Constituição e sofre 4d8 de dano Radiante na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Radiante extra.' },
      { id: 'choque-poderes', level: 17, title: 'Choque de Poderes', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Radiante e Necrótico (metade de cada)', save: 'Constituição', text: 'Você cria um orbe de luz e um de trevas, um de cada lado de um ponto a até 18 metros, e os lança um contra o outro. Cada criatura a até 6 metros do ponto faz uma salvaguarda de Constituição e sofre 10d8 de dano (metade Radiante, metade Necrótico) na falha, ou metade no sucesso.' },
    ],
  });

  const VEMBRASSA = weapon({
    id: 'bastao-raposa', name: 'Vembrassa da Raposa', owner: 'gc-azin', base: 'arma:clava', dc: ['des', 'sab'], unarmed: 'bonus',
    type: 'Arma (par de braçadeiras, usa as regras de Clava), artefato, requer Sintonização',
    lore: [
      'A Vembrassa é o par de braçadeiras de combate de Azin no Grand Chase; os golpes daqui foram criados para a mesa. Vestidas, elas deixam as mãos livres: socos e chutes são a própria arma.',
      'Nas joias azuis mora o espírito de uma raposa de nove caudas, que ganha caudas conforme Azin cresce. Fogo-fátuo, ilusões e passos pelas sombras combinam com o Monge Combatente das Sombras.',
    ],
    stages: [['Raposa Jovem', 'Adormecida. Uma cauda só. Os poderes também valem com o seu Ataque Desarmado.'], ['Raposa de Três Caudas', 'Curiosa. As joias azuis piscam como olhos, e três caudas de luz aparecem nos golpes mais rápidos. O bônus também vale para o seu Ataque Desarmado.'], ['Raposa de Seis Caudas', 'Arisca. Fogo-fátuo escapa das joias sozinho, e seis caudas acompanham cada chute. O bônus também vale para o seu Ataque Desarmado.'], ['Raposa de Nove Caudas', 'As nove caudas acordam. O bônus também vale para o seu Ataque Desarmado.']],
    powers: [
      { id: 'mordida', title: 'Mordida da Raposa', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d6'], [11, '2d6']], type: 'Psíquico', text: 'Quando você atinge uma criatura com a Vembrassa ou com um Ataque Desarmado, pode gastar 1 Energia: presas de luz azul se fecham no alvo, que sofre 1d6 de dano Psíquico extra.' },
      { id: 'fogo-fatuo', title: 'Fogo-Fátuo', cost: 1, when: 'Ação Bônus', dice: S4('1d10', '2d10', '3d10', '4d10'), type: 'Ígneo', save: 'Destreza', text: 'Você soca o ar e uma chama azul voa das joias até uma criatura que você possa ver a até 18 metros. Ela faz uma salvaguarda de Destreza: sofre 1d10 de dano Ígneo na falha, ou metade no sucesso.' },
      { id: 'ilusao', level: 3, title: 'Ilusão da Raposa', cost: 1, when: 'Ação Bônus', text: 'Cópias suas confundem os inimigos: até o início do seu próximo turno, as jogadas de ataque contra você têm Desvantagem.' },
      { id: 'passo-das-caudas', level: 5, title: 'Passo das Caudas', cost: 1, when: 'Ação Bônus', text: 'Você se teletransporta até 9 metros para um espaço na Penumbra ou na Escuridão que possa ver, e a próxima jogada de ataque que fizer neste turno tem Vantagem.' },
      { id: 'tempestade-raposa', level: 11, title: 'Punhos de Fogo-Fátuo', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Ígneo', save: 'Destreza', text: 'Uma sequência de socos em todas as direções solta chamas azuis numa Emanação de 4,5 metros originada de você. Cada criatura à sua escolha na área faz uma salvaguarda de Destreza: sofre 6d8 de dano Ígneo na falha, ou metade no sucesso.' },
      { id: 'nove-caudas', level: 17, title: 'Nove Caudas', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Psíquico', save: 'Sabedoria', text: 'A raposa de nove caudas aparece atrás de você. Cada criatura à sua escolha em uma Emanação de 9 metros originada de você faz uma salvaguarda de Sabedoria: na falha, sofre 8d8 de dano Psíquico e fica Amedrontada até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
      { id: 'despertar', level: 5, title: 'Despertar da Raposa', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Psíquico', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Psíquico', save: 'Sabedoria', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e o espírito da raposa corre junto e morde quem está perto: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Sabedoria e sofre 4d8 de dano Psíquico na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Psíquico extra.' },
      { id: 'dragao-agua', level: 17, title: 'Investida do Dragão de Água', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Contundente', save: 'Força', text: 'Uma nuvem de tempestade derruba um dragão de água e você se transforma nele: move-se até 18 metros em qualquer direção, podendo mudar de rumo, sem provocar Ataques de Oportunidade, e no fim o dragão inteiro explode. Cada criatura à sua escolha a até 1,5 metro do trajeto faz uma salvaguarda de Força: na falha, sofre 10d8 de dano Contundente e fica Caída; no sucesso, sofre metade do dano.' },
    ],
  });

  const MARTELO_ROOSE = weapon({
    id: 'luz-de-serdin', name: 'Martelo de Roose', of: 'do Martelo de Roose', owner: 'gc-holy', base: 'arma:martelo-de-guerra', dc: ['for', 'car'],
    type: 'Arma (Martelo de Guerra), artefato sagrado, requer Sintonização',
    lore: [
      'No Grand Chase, Holy luta com um martelo maior do que ela, primeiro como Cavaleira Sagrada e depois como Santa. Este foi abençoado no Reino Sagrado de Roose, terra da Ordem da Luz; o nome foi criado para a mesa.',
      'Leve nas mãos dela e pesado para todo o resto, ele deixa um braço livre para o escudo. Os golpes seguem os do jogo: Golpe Poderoso, Martelo Demolidor, Justiça, Esmagamento Sagrado e Libertação.',
    ],
    stages: [['Escudeira', 'Adormecido. Um martelo de treino abençoado.'], ['Cavaleira Sagrada', 'Consagrado. Os símbolos de Roose acendem na cabeça do martelo quando alguém precisa de ajuda.'], ['Paladina', 'Vigilante. Ele fica mais pesado na presença do mal e nenhum grama mais pesado para Holy.'], ['Santa', 'O martelo vira ouro quando ela o ergue.']],
    powers: [
      { id: 'golpe-de-luz', title: 'Golpe Poderoso', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d6'], [11, '2d6']], type: 'Radiante', text: 'Quando você atinge uma criatura com o martelo, pode gastar 1 Energia: você gira o corpo junto com o golpe e o alvo sofre 1d6 de dano Radiante extra.' },
      { id: 'escudo-protetor', title: 'Escudo Protetor', cost: 1, when: 'Reação', dice: [[1, '1d10+BP']], kind: 'livre', label: 'Escudo Protetor (dano evitado)', text: 'Quando uma criatura a até 1,5 metro de você sofre dano de um ataque, você se põe na frente com o escudo: o dano diminui 1d10 + seu Bônus de Proficiência.' },
      { id: 'onda-sagrada', level: 3, title: 'Martelo Demolidor', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Radiante', save: 'Constituição', text: 'Uma sequência de marteladas termina com uma pancada no chão, e a luz racha o solo num Cone de 4,5 metros. Cada criatura no Cone faz uma salvaguarda de Constituição: sofre 2d8 de dano Radiante na falha, ou metade no sucesso.' },
      { id: 'aura-de-serdin', level: 5, title: 'Justiça', cost: 1, when: 'Ação Bônus', text: 'Você ergue o martelo e, por 1 minuto, você e os aliados a até 3 metros de você têm +1 na CA.' },
      { id: 'julgamento', level: 11, title: 'Esmagamento Sagrado', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Radiante', save: 'Força', text: 'O martelo cresce até ficar do tamanho de uma casa e desce: a terra treme numa Esfera de 4,5 metros de raio centrada num ponto a até 9 metros. Cada criatura na área faz uma salvaguarda de Força: na falha, sofre 6d8 de dano Radiante e fica Caída; no sucesso, sofre metade do dano.' },
      { id: 'milagre', level: 17, title: 'Libertação', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Radiante', save: 'Constituição', text: 'Você joga o martelo para o alto; ele vira ouro e cai soltando ondas de luz numa Emanação de 9 metros originada de você. Cada inimigo na área faz uma salvaguarda de Constituição e sofre 8d8 de dano Radiante na falha, ou metade no sucesso. Cada aliado na área recupera Pontos de Vida iguais ao seu nível e termina uma das condições Amedrontado, Cego, Envenenado ou Surdo.' },
      { id: 'despertar', level: 5, title: 'Despertar Sagrado', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Radiante', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Radiante', save: 'Constituição', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e o martelo arrasta uma onda de luz: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Constituição e sofre 4d8 de dano Radiante na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Radiante extra.' },
      { id: 'revelacao-divina', level: 17, title: 'Revelação Divina', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Radiante', save: 'Constituição', once: true, text: 'Você libera energia divina em uma Emanação de 9 metros. Cada criatura à sua escolha na área faz uma salvaguarda de Constituição e sofre 10d8 de dano Radiante na falha, ou metade no sucesso. Você e cada aliado na área recuperam 4d8 + seu modificador de Sabedoria Pontos de Vida e não sofrem dano até o início do seu próximo turno. Só pode ser usada uma vez por Descanso Longo.' },
    ],
  });

  const GEADA = weapon({
    id: 'geada', name: 'Geada', owner: 'gc-edel', base: 'arma:rapieira', dc: ['for', 'des'],
    type: 'Arma (Rapieira, florete de oficial), artefato, requer Sintonização',
    lore: [
      'Item criado para a mesa a partir da ficha de Edel, capitã de Serdin com florete e pistola. Os estágios usam as patentes que aparecem numa lista de classes do jogo (Capitã, Major, Coronel).',
      'O florete Geada esfria o ar a cada estocada; nas mãos de uma coronel, congela o campo de batalha.',
    ],
    stages: [['Tenente', 'Adormecido. Um florete de oficial, frio ao toque.'], ['Capitã', 'Gelado. Uma camada de geada cobre a guarda, e o hálito de quem está perto vira névoa.'], ['Major', 'Cortante. Cristais de gelo saltam a cada estocada e o chão estala sob os pés de Edel.'], ['Coronel', 'O inverno obedece à coronel.']],
    powers: [
      { id: 'estocada-fria', title: 'Estocada Fria', cost: 1, when: 'ao atingir', onHit: true, dice: [[1, '1d6'], [11, '2d6']], type: 'Gélido', text: 'Quando você atinge uma criatura com o florete, pode gastar 1 Energia: o alvo sofre 1d6 de dano Gélido extra e seu Deslocamento diminui 3 metros até o início do seu próximo turno.' },
      { id: 'tiro-de-cobertura', title: 'Tiro de Cobertura', cost: 1, when: 'Ação Bônus', dice: S4('2d6', '3d6', '4d6', '5d6'), type: 'Perfurante', save: 'Destreza', text: 'Você saca a pistola e dispara contra uma criatura a até 18 metros sem gastar munição. Ela faz uma salvaguarda de Destreza: sofre 2d6 de dano Perfurante na falha, ou metade no sucesso.' },
      { id: 'lamina-de-gelo', level: 3, title: 'Lâmina de Gelo', cost: 1, when: 'Ação de Magia', dice: S4('2d8', '3d8', '4d8', '5d8'), type: 'Gélido', save: 'Destreza', text: 'Uma estocada solta uma lâmina de gelo numa Linha de 9 metros de comprimento e 1,5 metro de largura. Cada criatura na Linha faz uma salvaguarda de Destreza: sofre 2d8 de dano Gélido na falha, ou metade no sucesso.' },
      { id: 'ordem', level: 5, title: 'Ordem da Capitã', cost: 1, when: 'Ação Bônus', text: 'Um aliado que possa ouvir você a até 9 metros pode usar a Reação dele para fazer um ataque com arma.' },
      { id: 'nevasca-de-serdin', level: 11, title: 'Nevasca de Serdin', cost: 2, when: 'Ação de Magia', dice: [[1, '6d8'], [17, '8d8']], type: 'Gélido', save: 'Constituição', text: 'Um vento gelado sai do florete num Cone de 9 metros. Cada criatura no Cone faz uma salvaguarda de Constituição: na falha, sofre 6d8 de dano Gélido e fica com Deslocamento 0 até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
      { id: 'inverno', level: 17, title: 'Inverno da Coronel', cost: 3, when: 'Ação de Magia', dice: '8d8', type: 'Gélido', save: 'Constituição', text: 'O chão congela numa Emanação de 9 metros originada de você. Cada criatura à sua escolha na área faz uma salvaguarda de Constituição: na falha, sofre 8d8 de dano Gélido e fica na condição Contido até o fim do seu próximo turno; no sucesso, sofre metade do dano.' },
      { id: 'despertar', level: 5, title: 'Despertar do Inverno', when: 'Ação de Magia', once: true, charge: 3, awaken: '1d6', awakeType: 'Gélido', dice: [[1, '4d8'], [11, '6d8'], [17, '8d8']], type: 'Gélido', save: 'Constituição', text: 'Só carrega depois que você gastou 3 Energia da arma desde o último Descanso Longo, e pode ser usado uma vez por Descanso Longo. Você avança até 9 metros sem provocar Ataques de Oportunidade e o gelo se espalha a cada passo: cada criatura à sua escolha a até 3 metros do caminho faz uma salvaguarda de Constituição e sofre 4d8 de dano Gélido na falha, ou metade no sucesso. Depois você fica Desperto por 1 minuto: os ataques com a arma causam 1d6 de dano Gélido extra.' },
      { id: 'conviccao', level: 17, title: 'Convicção Inabalável', cost: 3, when: 'Ação de Magia, só Desperto', awake: true, dice: '10d8', type: 'Gélido', save: 'Constituição', text: 'Você se move depressa pelo espaço, estilhaça o gelo que a prendia e desabrocha como uma flor: a condição Agarrado ou Contido em você termina e você se teleporta até 18 metros para um lugar que possa ver. Cada criatura à sua escolha a até 6 metros de onde chega faz uma salvaguarda de Constituição e sofre 10d8 de dano Gélido na falha, ou metade no sucesso.' },
    ],
  });

  const OUTRAS_ARMAS = [SOLUNA, SSANGGEOM, ARCO_ERYUELL, CAJADO_VIOLETA, NODACHI, LAMINAS_TEMPESTADE, TYRFING, CHAKRANI, VAJRA, MAVERICK, LEQUE_AURORA, VEMBRASSA, MARTELO_ROOSE, GEADA];

  /** Estado de um artefato para o nível do personagem: estágio, próximo estágio, poderes liberados e bloqueados. */
  function artifact(id, level) {
    const def = ITEMS[id];
    if (!def) return null;
    const L = Number(level) || 1;
    const stage = def.stages.filter((s) => L >= s.level).pop() || def.stages[0];
    const next = def.stages.find((s) => s.level > L) || null;
    return {
      def,
      stage,
      next,
      bonus: stage.bonus,
      powers: def.powers.filter((p) => L >= p.level),
      locked: def.powers.filter((p) => L < p.level),
      stances: def.stances.filter((s) => L >= s.level),
      blindsight: def.blindsight ? def.blindsight(L) : 0,
    };
  }
  const ITEMS = { grandark: GRANDARK, ceifadora: CEIFADORA };
  for (const w of OUTRAS_ARMAS) ITEMS[w.id] = w;
  // imagem de cada arma (22/12: "coloque imagens das armas do grand chase"): o usuário põe o arquivo em images/armas/<id>.webp, .png ou .jpg
  for (const it of Object.values(ITEMS)) it.image = 'images/armas/' + it.id;
  // golpes em ordem de nível (o Despertar, nível 5, fica junto dos outros de nível 5)
  for (const it of Object.values(ITEMS)) it.powers.sort((x, y) => (x.level || 1) - (y.level || 1));

  if (Array.isArray(root.DND_SPECIES) && !root.DND_SPECIES.some((s) => s.id === ASMODIANO.id)) root.DND_SPECIES.push(ASMODIANO);
  if (root.DND_SPECIES_CORE && !root.DND_SPECIES_CORE[ASMODIANO.id]) root.DND_SPECIES_CORE[ASMODIANO.id] = CORE;
  /*
   * Personagens que a mesa ainda não encontrou na trama (27/12: "a amy vai ficar indisponível por enquanto").
   * Some a ficha de exemplo, o herói e a arma; nada é apagado. Para liberar, tirar o id daqui.
   */
  const INDISPONIVEIS = ['gc-amy'];
  const disponivel = (fichaId) => !INDISPONIVEIS.includes(fichaId);
  /** Itens que podem aparecer em listas e buscas (as regras continuam usando `items`). */
  const itensVisiveis = () => Object.values(ITEMS).filter((it) => disponivel(it.owner));
  /*
   * O nome de quem está indisponível vira ??? nos textos da ficha (história, vínculos...). Só na tela: a marca
   * invisível (U+2060) em volta do ??? deixa devolver o nome certo quando a pessoa edita o campo.
   */
  const NOMES = { 'gc-amy': 'Amy' };
  const MARCA = '\u2060';
  const mascaras = () => INDISPONIVEIS.filter((id) => NOMES[id]).map((id) => [NOMES[id], MARCA.repeat(Object.keys(NOMES).indexOf(id) + 1) + '???' + MARCA]);
  const esconderNomes = (texto) => mascaras().reduce((t, [nome, m]) => t.replace(new RegExp('\\b' + nome + '\\b', 'g'), m), String(texto == null ? '' : texto));
  const devolverNomes = (texto) => mascaras().reduceRight((t, [nome, m]) => t.split(m).join(nome), String(texto)).split(MARCA).join('');
  root.DND_HOMEBREW = { species: [ASMODIANO.id], items: ITEMS, artifact, SOURCE, INDISPONIVEIS, disponivel, itensVisiveis, esconderNomes, devolverNomes };
})(typeof window !== 'undefined' ? window : globalThis);

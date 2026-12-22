'use strict';
/*
 * Gera scripts/content/exemplos.js: fichas de exemplo (nível 3) dos 12 Escolhidos da profecia de Grand Chase
 * ("Os Doze Discípulos"), para quem abre o site ver como a ficha funciona.
 * Pedido (20/12): "pesquise sobre os 12 escolhidos do grand chase e crie fichas de personagens com eles, de nível 3
 * e vamos manter estáticos no site por enquanto".
 * Cada ficha passa pelo DND_CHARACTER.validate: se faltar alguma escolha, o script para sem gravar.
 * Uso: node tools/exemplos-grand-chase.cjs
 */
const fs = require('fs');
const path = require('path');
const { ROOT } = require('../tests/helpers.cjs');
const W = globalThis;
const CH = W.DND_CHARACTER;
const INV = W.DND_INVENTORY;

const STD = (o) => o; // atributos do Conjunto Padrão (15, 14, 13, 12, 10, 8)
const SPECS = [
  {
    id: 'gc-sieghart', name: 'Sieghart', n: 1, titulo: 'Aquele que carrega o Corpo Imortal',
    classId: 'guerreiro', subclassId: 'campeao', speciesId: 'humano', backgroundId: 'soldado',
    baseScores: STD({ for: 15, con: 14, des: 13, sab: 12, car: 10, int: 8 }), backgroundBonus: { for: 2, con: 1 },
    classSkills: ['percepcao', 'intuicao'], extraSkills: ['acrobacia'], extraFeat: 'vigoroso',
    classChoices: { 'estilo-de-luta': 'combate-com-armas-grandes' }, weaponMasteries: ['espada-grande', 'mangual', 'azagaia'],
    languages: ['Gigante', 'Orc'], alignment: 'CN',
    details: {
      appearance: 'Cabelo preto espetado, sorriso de quem já viu tudo e uma espada grande que parece leve demais nas mãos dele.',
      personality: 'Preguiçoso e debochado fora da luta; dentro dela, o mais perigoso da sala.',
      ideals: 'Liberdade: viveu séculos demais para obedecer a regras que não fazem sentido.',
      bonds: 'Protege Elesis, a herdeira da família Sieghart, mesmo que ela não queira.',
      flaws: 'Arrogante: acha que nada pode derrubá-lo.',
      backstory: 'O "gênio da espada" de Canaban, herói lendário de quase seis séculos atrás. Ganhou um corpo que não morre e acordou num mundo que já o tratava como lenda. Hoje acompanha a Grand Chase, meio por tédio, meio por dever.',
    },
  },
  {
    id: 'gc-mari', name: 'Mari', n: 2, titulo: 'A sobrevivente do Reino Perdido',
    classId: 'feiticeiro', subclassId: 'feiticaria-mecanica', speciesId: 'humano', backgroundId: 'artesao',
    baseScores: STD({ car: 15, con: 14, des: 13, int: 12, sab: 10, for: 8 }), backgroundBonus: { des: 2, int: 1 },
    classSkills: ['arcanismo', 'intuicao'], extraSkills: ['historia'], extraFeat: 'alerta',
    metamagic: ['magia-sutil', 'magia-transmutada'],
    cantrips: ['luz', 'maos-magicas', 'toque-chocante', 'raio-de-gelo'],
    spells: ['escudo-arcano', 'misseis-magicos', 'detectar-magia', 'compreender-idiomas', 'raio-ardente', 'despedacar'],
    languages: ['Anão', 'Gnômico'], alignment: 'LN',
    // munição do Maverick, a pistola-canhão que desperta (21/12)
    extraItems: [{ name: 'Balas de Arma de Fogo', kind: 'municao', qty: 20, weight: 0.02 }],
    details: {
      appearance: 'Olhos de cores diferentes, expressão quase sempre neutra e um livro debaixo do braço.',
      personality: 'Fria e analítica; trata tudo como objeto de pesquisa.',
      ideals: 'Conhecimento: entender o mundo é a única forma de recuperar o que perdeu.',
      bonds: 'Procura as memórias de Calnat, o reino de tecnologia e magia que sumiu numa explosão.',
      flaws: 'Esquece que as pessoas não são experimentos.',
      backstory: 'Encontrada sem memória a caminho do Altar da Destruição, Mari mistura tecnologia e magia como só o povo de Calnat sabia. Tudo indica que é a última sobrevivente do reino. Foi ela quem achou a profecia dos 12 Escolhidos na Bíblia da Revelação.',
    },
  },
  {
    id: 'gc-lass', name: 'Lass', n: 3, titulo: 'O mestiço do Mundo da Morte',
    classId: 'ladino', subclassId: 'assassino', speciesId: 'tiferino', speciesChoices: { tamanho: 'medio', legado: 'ctonico' }, backgroundId: 'criminoso',
    baseScores: STD({ des: 15, con: 14, sab: 13, int: 12, for: 10, car: 8 }), backgroundBonus: { des: 2, con: 1 },
    classSkills: ['acrobacia', 'percepcao', 'investigacao', 'intuicao'], expertise: ['furtividade', 'percepcao'],
    classChoices: { 'giria-do-ladrao': ['Infernal'] },
    weaponMasteries: ['espada-curta', 'adaga'],
    languages: ['Abissal', 'Élfico'], alignment: 'CN',
    details: {
      appearance: 'Cabelo branco, olhar distante e duas lâminas curtas sempre à mão.',
      personality: 'Calado e retraído; só fala quando é absolutamente necessário.',
      ideals: 'Redenção: punir quem usa inocentes para o mal.',
      bonds: 'A Grand Chase, que o libertou do controle de Cazeaje.',
      flaws: 'Carrega trevas dentro de si e tem medo de ser dominado de novo.',
      backstory: 'Por anos o corpo de Lass foi usado por Cazeaje, a Rainha das Trevas. Libertado pela Grand Chase, juntou-se ao grupo para se redimir do que foi obrigado a fazer. Metade humano, metade de algo vindo do Mundo da Morte.',
    },
  },
  {
    id: 'gc-ronan', name: 'Ronan Erudon', n: 4, titulo: 'O guardião dos reis das Terras do Leste',
    classId: 'guerreiro', subclassId: 'cavaleiro-mistico', speciesId: 'humano', backgroundId: 'nobre',
    baseScores: STD({ for: 15, con: 14, int: 13, des: 12, sab: 10, car: 8 }), backgroundBonus: { for: 2, int: 1 },
    classSkills: ['atletismo', 'intuicao'], extraSkills: ['arcanismo', 'percepcao', 'acrobacia', 'religiao'], extraFeat: 'sortudo',
    classChoices: { 'estilo-de-luta': 'defensivo' }, weaponMasteries: ['espada-grande', 'espada-longa', 'azagaia'],
    cantrips: ['toque-chocante', 'protecao-contra-laminas'], spells: ['escudo-arcano', 'onda-trovejante', 'protecao-contra-o-bem-e-o-mal'],
    languages: ['Élfico', 'Dracônico'], alignment: 'LB',
    details: {
      appearance: 'Jovem de postura impecável, armadura bem cuidada e uma espada com runas.',
      personality: 'Gentil, justo e avesso a conflitos; busca sempre a harmonia.',
      ideals: 'Dever: proteger o reino e quem não pode se defender.',
      bonds: 'A rainha de Canaban, que ele não conseguiu proteger.',
      flaws: 'Não se perdoa pelo que fez quando Cazeaje tentou controlá-lo.',
      backstory: 'Descendente dos Erudon, a lendária família de espadachins-arcanos de Canaban, Ronan era guarda real até o ataque traiçoeiro de Cazeaje. Resistiu ao controle da Rainha das Trevas e jurou derrotá-la.',
    },
  },
  {
    id: 'gc-arme', name: 'Arme Glenstid', n: 5, titulo: 'O grande prodígio espiritual das Terras do Oeste',
    classId: 'mago', subclassId: 'evocador', speciesId: 'humano', backgroundId: 'sabio',
    baseScores: STD({ int: 15, con: 14, des: 13, sab: 12, car: 10, for: 8 }), backgroundBonus: { int: 2, con: 1 },
    classSkills: ['investigacao', 'natureza'], extraSkills: ['percepcao'], extraFeat: 'alerta',
    classChoices: { academico: ['arcanismo'] },
    featChoices: { 'iniciado-em-magia': { list: 'Mago', cantrips: ['luz', 'mensagem'], spell: ['sono'] } },
    cantrips: ['raio-de-fogo', 'maos-magicas', 'prestidigitacao-arcana'],
    spellbook: ['maos-flamejantes', 'misseis-magicos', 'escudo-arcano', 'armadura-arcana', 'detectar-magia', 'onda-trovejante', 'identificar', 'raio-ardente', 'esfera-flamejante', 'passo-nebuloso'],
    spells: ['maos-flamejantes', 'misseis-magicos', 'escudo-arcano', 'armadura-arcana', 'raio-ardente', 'esfera-flamejante'],
    languages: ['Dracônico', 'Élfico'], alignment: 'NB',
    details: {
      appearance: 'Baixinha, cabelo roxo e um cajado maior do que ela.',
      personality: 'Alegre, curiosa e um pouco ingênua; adora estudar magia.',
      ideals: 'Magia é para o bem: ninguém deve abusar desse poder.',
      bonds: 'Serre, a arquimaga da Academia de Magia Violeta, que a criou como neta.',
      flaws: 'Às vezes o poder escapa do controle, principalmente com fogo.',
      backstory: 'Abandonada na porta da Academia de Magia Violeta de Serdin por pais que tinham medo do poder dela, Arme foi criada pela arquimaga Serre. Hoje é a principal maga da Grand Chase.',
    },
  },
  {
    id: 'gc-elesis', name: 'Elesis Sieghart', n: 6, titulo: 'A herdeira com coração de fogo das Terras do Leste',
    classId: 'barbaro', subclassId: 'trilha-do-berserker', speciesId: 'humano', backgroundId: 'guarda',
    baseScores: STD({ for: 15, con: 14, des: 13, sab: 12, car: 10, int: 8 }), backgroundBonus: { for: 2, sab: 1 },
    classSkills: ['intimidacao', 'sobrevivencia'], extraSkills: ['persuasao'], extraFeat: 'atacante-selvagem',
    classChoices: { 'conhecimento-primordial': ['lidar-com-animais'] },
    weaponMasteries: ['espada-grande', 'machadinha'],
    languages: ['Gigante', 'Anão'], alignment: 'CB',
    details: {
      appearance: 'Cabelo vermelho preso, olhar determinado e uma espada grande nas costas.',
      personality: 'Esquentada e teimosa; faz questão de parecer sempre forte.',
      ideals: 'Liderança: quem lidera vai na frente.',
      bonds: 'O pai, Elscud, que partiu atrás de Cazeaje e nunca voltou.',
      flaws: 'Perde a paciência fácil, principalmente com Sieghart.',
      backstory: 'Primeira mulher herdeira da família Sieghart e líder dos Cavaleiros Vermelhos e da Grand Chase. Treinou com o pai desde pequena e entrou na Grand Chase escondendo quem era, na esperança de encontrá-lo.',
    },
  },
  {
    id: 'gc-jin', name: 'Jin', n: 7, titulo: 'O último cavaleiro da Ilha Argenta',
    classId: 'monge', subclassId: 'combatente-dos-elementos', speciesId: 'humano', backgroundId: 'soldado',
    baseScores: STD({ des: 15, sab: 14, con: 13, for: 12, car: 10, int: 8 }), backgroundBonus: { des: 2, con: 1 },
    classSkills: ['acrobacia', 'intuicao'], extraSkills: ['percepcao'], extraFeat: 'valentao-de-taverna',
    languages: ['Anão', 'Pequenino'], alignment: 'CB',
    details: {
      appearance: 'Cabelo vermelho espetado, faixa na testa e punhos que pegam fogo quando ele se empolga.',
      personality: 'Animado como uma criança; vê a vida como uma aventura.',
      ideals: 'Honra: restaurar o nome dos Cavaleiros de Prata.',
      bonds: 'Amy, por quem tem uma paixão nada secreta.',
      flaws: 'Impulsivo: entra na luta antes de pensar.',
      backstory: 'O "Leão Vermelho" treinou artes marciais para entrar na Ordem dos Cavaleiros de Prata. Quando um mal terrível corrompeu a Terra de Prata, foi o único sobrevivente. Jurou restaurar a honra da ordem e se uniu à Grand Chase.',
    },
  },
  {
    id: 'gc-lin', name: 'Lin', n: 8, titulo: 'A reencarnação da Deusa Esquecida',
    classId: 'clerigo', subclassId: 'dominio-da-luz', speciesId: 'aasimar', speciesChoices: { tamanho: 'medio' }, backgroundId: 'acolito',
    baseScores: STD({ sab: 15, con: 14, des: 13, car: 12, int: 10, for: 8 }), backgroundBonus: { sab: 2, car: 1 },
    classSkills: ['medicina', 'persuasao'], classChoices: { 'ordem-divina': 'taumaturgo' },
    featChoices: { 'iniciado-em-magia': { list: 'Clérigo', cantrips: ['orientacao', 'resistencia'], spell: ['santuario'] } },
    cantrips: ['chama-sagrada', 'palavra-de-radiancia', 'taumaturgia', 'acudir-os-moribundos'],
    spells: ['bencao', 'curar-ferimentos', 'palavra-curativa', 'escudo-da-fe', 'auxilio', 'arma-espiritual'],
    languages: ['Celestial', 'Élfico'], alignment: 'NB',
    details: {
      appearance: 'Cabelo branco preso, com enfeites dourados, olhos azuis, vestes de sacerdotisa e uma luz suave que parece segui-la.',
      personality: 'Doce, corajosa e serena, mesmo sabendo o peso que carrega.',
      ideals: 'Equilíbrio: manter selado o mal que a deusa prendeu.',
      bonds: 'A Vila de Gaon, que cuidou dela desde que nasceu.',
      flaws: 'Se ela morrer enquanto as trevas cobrem Ernas, o selo se rompe; às vezes isso a paralisa.',
      backstory: 'Agnécia, a deusa esquecida, selou uma criatura antiga dentro do próprio corpo e lançou uma magia de renascimento eterno. Lin é a reencarnação dela e carrega o selo. Na ficha ela usa a espécie Aasimar para representar essa herança divina (na história do jogo, é humana).',
    },
  },
  {
    id: 'gc-azin', name: 'Azin', n: 9, titulo: 'Aquele que carrega o Coração Vulpino',
    classId: 'monge', subclassId: 'combatente-das-sombras', speciesId: 'humano', backgroundId: 'andarilho',
    baseScores: STD({ des: 15, sab: 14, con: 13, for: 12, int: 10, car: 8 }), backgroundBonus: { des: 2, sab: 1 },
    classSkills: ['acrobacia', 'atletismo'], extraSkills: ['percepcao'], extraFeat: 'alerta',
    languages: ['Élfico', 'Gigante'], alignment: 'CN',
    details: {
      appearance: 'Cabelo arroxeado, sorriso de canto e movimentos rápidos como os de uma raposa.',
      personality: 'Brincalhão por fora, rancoroso por dentro.',
      ideals: 'Força: ficar mais forte que qualquer um, principalmente que Jin.',
      bonds: 'O mestre Tairin, cujo nome ele adotou depois que morreu.',
      flaws: 'Guarda mágoa dos humanos que o fizeram sofrer.',
      backstory: 'A "Raposa Azul" cuidou do mestre de artes marciais Tairin, ferido, e aprendeu tudo com ele. Quando Tairin morreu, Azin decidiu procurar o antigo aluno do mestre, Jin, para provar que é mais forte.',
    },
  },
  {
    id: 'gc-holy', name: 'Holy', n: 10, titulo: 'A guerreira sagrada da Terra Abençoada',
    classId: 'paladino', subclassId: 'juramento-da-devocao', speciesId: 'humano', backgroundId: 'acolito',
    baseScores: STD({ for: 15, car: 14, con: 13, sab: 12, des: 10, int: 8 }), backgroundBonus: { car: 2, sab: 1 },
    classSkills: ['atletismo', 'persuasao'], extraSkills: ['medicina'], extraFeat: 'curandeiro',
    classChoices: { 'estilo-de-luta': 'defensivo' }, weaponMasteries: ['martelo-de-guerra', 'azagaia'],
    featChoices: { 'iniciado-em-magia': { list: 'Clérigo', cantrips: ['orientacao', 'chama-sagrada'], spell: ['santuario'] } },
    spells: ['bencao', 'comando', 'curar-ferimentos', 'heroismo'], // Escudo da Fé vem sempre preparada pelo Juramento da Devoção
    languages: ['Celestial', 'Anão'], alignment: 'LB',
    details: {
      appearance: 'Pequena, armadura branca e dourada, um escudo quase do tamanho dela e um martelo maior ainda.',
      personality: 'Pura, apaixonada pela justiça e um pouco infantil.',
      ideals: 'Devoção: a luz protege quem está ao lado dela.',
      bonds: 'A Ordem da Luz do Reino Sagrado de Roose.',
      flaws: 'Em combate, só enxerga a justiça e esquece o resto.',
      backstory: 'Cavaleira da Ordem da Luz enviada pelo Papa Constantino para fechar os portais demoníacos em Vermécia. Separada do grupo durante a guerra, foi encontrada e resgatada pela Grand Chase.',
    },
  },
  {
    id: 'gc-edel', name: 'Edel Frost', n: 11, titulo: 'A viajante em busca de sua Metade Perdida',
    classId: 'guerreiro', subclassId: 'mestre-da-batalha', speciesId: 'humano', backgroundId: 'soldado',
    baseScores: STD({ des: 15, con: 14, for: 13, int: 12, sab: 10, car: 8 }), backgroundBonus: { des: 2, con: 1 },
    classSkills: ['percepcao', 'historia'], extraSkills: ['persuasao'], extraFeat: 'alerta',
    classChoices: { 'estilo-de-luta': 'duelismo', 'estudioso-da-guerra': ['persuasao'], 'estudioso-da-guerra-ferramenta': 'Ferramentas de Cartógrafo' }, weaponMasteries: ['rapieira', 'pistola', 'azagaia'],
    maneuvers: ['golpe-do-comandante', 'ataque-preciso', 'aparar'],
    extraItems: ['arma:rapieira', 'arma:pistola', { name: 'Balas de Arma de Fogo', kind: 'municao', qty: 20, weight: 0.02 }],
    languages: ['Élfico', 'Dracônico'], alignment: 'LN',
    details: {
      appearance: 'Uniforme de capitã de Serdin, florete na cintura e uma pistola de pederneira no coldre.',
      personality: 'Disciplinada, calma e paciente; parece fria, mas tem bom coração.',
      ideals: 'Família: quebrar a maldição que caiu sobre os Frost.',
      bonds: 'O irmão gêmeo, Adel, doente, em nome de quem ela entrou no exército.',
      flaws: 'Esconde o que sente até doer.',
      backstory: 'A família Frost é uma das poucas que ainda usam espadas no reino mágico de Serdin. Edel entrou no exército no lugar do irmão doente e chegou a capitã. Quando uma maldição caiu sobre a família, partiu atrás da luz vermelha que apareceu naquele dia.',
    },
  },
  {
    id: 'gc-amy', name: 'Amy Plie', n: 12, titulo: 'Aquela cuja voz espalha a Profecia Divina',
    classId: 'bardo', subclassId: 'colegio-da-danca', speciesId: 'humano', backgroundId: 'artista',
    baseScores: STD({ car: 15, des: 14, con: 13, sab: 12, int: 10, for: 8 }), backgroundBonus: { car: 2, des: 1 },
    classSkills: ['persuasao', 'enganacao', 'intuicao'], extraSkills: ['percepcao'], extraFeat: 'sortudo',
    expertise: ['atuacao', 'persuasao'],
    cantrips: ['zombaria-perversa', 'luzes-dancantes'],
    spells: ['palavra-curativa', 'sussurros-dissonantes', 'heroismo', 'fogo-das-fadas', 'auxilio', 'cativar'],
    languages: ['Élfico', 'Pequenino'], alignment: 'CB',
    details: {
      appearance: 'Cabelo rosa, roupa de palco e um sorriso que nunca sai do rosto.',
      personality: 'Alegre, carinhosa e um pouco mimada; adora ser o centro das atenções.',
      ideals: 'Fama: levar alegria (e a própria voz) a todos os cantos de Ernas.',
      bonds: 'As sacerdotisas da Ordem Prateada, que a criaram.',
      flaws: 'Sabe o verdadeiro sentido da profecia e não consegue contar a ninguém.',
      backstory: 'Criada pelas sacerdotisas da Ordem Prateada na Terra de Prata, Amy sempre sonhou com o estrelato e virou uma superstar. É a única que sabe que a profecia dos 12 Escolhidos foi escrita ao contrário.',
    },
  },
  // Dio e Zero (20/12): "inclui +2 personagens o Dio e o Zero"; asmodianos, fora da profecia dos 12 (que são humanos)
  {
    id: 'gc-dio', name: 'Dio', titulo: 'O príncipe das trevas',
    nota: 'Asmodiano da família Burning Canyon, de Elyos. Não está entre os 12 Escolhidos da profecia (que são humanos), mas luta ao lado da Grand Chase. A foice Ceifadora de Almas (Soul Reaver) é um item homebrew que desperta com o nível, seguindo as classes do Dio no Grand Chase Classic (Estígio, Drakar, Leviatã, Portador do Crepúsculo). Espécie Asmodiano: homebrew (regra da casa) do site.',
    classId: 'paladino', subclassId: 'juramento-da-gloria', speciesId: 'asmodiano', speciesChoices: {}, backgroundId: 'nobre',
    baseScores: STD({ for: 15, car: 14, con: 13, sab: 12, des: 10, int: 8 }), backgroundBonus: { for: 2, car: 1 },
    classSkills: ['intimidacao', 'atletismo'], extraSkills: ['percepcao', 'arcanismo', 'enganacao', 'furtividade'],
    classChoices: { 'estilo-de-luta': 'combate-com-armas-grandes' }, weaponMasteries: ['glaive', 'azagaia'],
    // Ceifadora de Almas (21/12): "faça o mesmo com o Dio e a foice dele"; regras em scripts/content/homebrew.js
    extraItems: [{ ref: 'arma:glaive', name: 'Ceifadora de Almas', notes: 'Foice da família Burning Canyon que desperta com o nível.', artifact: 'ceifadora' }],
    attuned: ['Ceifadora de Almas', '', ''],
    spells: ['destruicao-colerica', 'comando', 'favor-divino', 'escudo-da-fe'],
    languages: ['Abissal', 'Infernal'], alignment: 'LN',
    details: {
      appearance: 'Cabelo vinho espetado, orelhas pontudas, chifres pequenos e a Ceifadora de Almas, uma foice enorme que ele arremessa como bumerangue (a Estrela da Morte), e uma garra demoníaca que sai de portais para agarrar os inimigos.',
      personality: 'Arrogante, orgulhoso e de poucas palavras; parece rude porque mede tudo pelos costumes de Elyos.',
      ideals: 'Equilíbrio: os portais entre os mundos devem continuar fechados para que não haja outra guerra.',
      bonds: 'Alfred, seu mordomo fiel, e (sem admitir) os companheiros da Grand Chase.',
      flaws: 'Despreza quem considera fraco, e Ley sabe exatamente como tirá-lo do sério.',
      backstory: 'Na Primeira Guerra Mágica, a família Burning Canyon era contra o ataque das tribos demoníacas ao reino de Calnat. Dio foi mandado a Ernas para observar a batalha, mas os portais foram selados logo depois: ficou preso no mundo dos humanos e com os poderes selados. Desde então, por conta própria, vigia os portais dimensionais para que nunca mais se abram. É o rival declarado de Veigas, líder das famílias agressivas.',
    },
  },
  {
    id: 'gc-zero', name: 'Zero Zephyrum', titulo: 'O escolhido pela Grandark',
    nota: 'Asmodiano artificial, criado por Oz para empunhar a espada sapiente Grandark. Não está entre os 12 Escolhidos da profecia (por não ser humano). Guerreiro Mestre da Batalha: as manobras lembram as técnicas dele no jogo (Encontrão, Ataque de Varredura, Contra-ataque). Grandark é um item homebrew que desperta com o nível, seguindo as classes do Zero no Grand Chase Classic (Andarilho, Buscador, Evanescente, Avançado). Espécie Asmodiano: homebrew (regra da casa) do site.',
    // Guerreiro (21/12): "vamos também trocar a classe do Zero para guerreiro"
    classId: 'guerreiro', subclassId: 'mestre-da-batalha', speciesId: 'asmodiano', speciesChoices: {}, backgroundId: 'andarilho',
    baseScores: STD({ for: 15, con: 14, des: 13, sab: 12, car: 10, int: 8 }), backgroundBonus: { sab: 2, des: 1 },
    classSkills: ['intimidacao', 'historia'], extraSkills: ['percepcao'],
    classChoices: { 'estilo-de-luta': 'combate-com-armas-grandes', 'estudioso-da-guerra': ['atletismo'], 'estudioso-da-guerra-ferramenta': 'Ferramentas de Ferreiro' }, weaponMasteries: ['espada-grande', 'cimitarra', 'espada-curta'],
    maneuvers: ['encontrao', 'ataque-de-varredura', 'contra-ataque'],
    equipmentChoice: { class: 'B', background: 'A' },
    // Grandark (21/12): "a grandark ser um item mágico que melhora com o tempo"; regras em scripts/content/homebrew.js
    extraItems: [{ ref: 'arma:espada-grande', name: 'Grandark', notes: 'Espada sapiente que desperta com o nível.', artifact: 'grandark' }],
    attuned: ['Grandark', '', ''],
    languages: ['Abissal', 'Élfico'], alignment: 'N',
    details: {
      appearance: 'Cabelo verde-claro preso, orelhas pontudas, uma venda sobre os olhos e uma espada enorme que ele arrasta pelo chão.',
      personality: 'Calado e reservado; quase nunca diz o que sente. Gosta de lugares tranquilos.',
      ideals: 'Provar o próprio valor: lutar não é o que ele quer, mas acha que é o único jeito.',
      bonds: 'Grandark, a espada que fala com ele o tempo todo e tem muito mais personalidade que ele.',
      flaws: 'Faz o que a Grandark quer, e ela só pensa em destruir Eclipse, a espada rival empunhada por Duel.',
      backstory: 'O corpo de Zero era de um herói antigo, já morto, que Oz refez com essências demoníacas como um asmodiano artificial, só para que alguém pudesse empunhar a Grandark. Perdeu a visão no instante em que foi criado. Vaga pelo mundo arrastando a espada e, por algum motivo, conhece golpes que são marca da família Sieghart.',
    },
  },
  // Lire e Ryan (20/12): "faça as fichas do Ryan e da Lire"; elfos, fora da profecia dos 12 (que são humanos)
  {
    id: 'gc-lire', name: 'Lire Eryuell', titulo: 'A enviada dos Elfos de Eryuell',
    nota: 'Elfa da Ilha de Eryuell, uma das primeiras da Grand Chase. Não está entre os 12 Escolhidos da profecia (por não ser humana).',
    classId: 'guardiao', subclassId: 'cacador', speciesId: 'elfo', speciesChoices: { linhagem: 'elfo-silvestre', sentidos: 'percepcao' }, backgroundId: 'fazendeiro',
    baseScores: STD({ des: 15, sab: 14, con: 13, for: 12, int: 10, car: 8 }), backgroundBonus: { sab: 2, con: 1 },
    classSkills: ['furtividade', 'sobrevivencia', 'intuicao'], expertise: ['percepcao'],
    classChoices: { 'estilo-de-luta': 'arquearia', 'explorador-habil-idiomas': ['Halfling', 'Primordial'], 'presa-do-cacador': 'assassino-de-colossos' }, weaponMasteries: ['arco-longo', 'espada-curta'],
    spells: ['saraivada-de-espinhos', 'curar-ferimentos', 'bom-fruto', 'passos-largos'],
    languages: ['Élfico', 'Silvestre'], alignment: 'NB',
    details: {
      appearance: 'Elfa de cabelo loiro preso, orelhas compridas, roupa verde de caçadora e um arco longo nas costas.',
      personality: 'Alegre, calma e prática; é quem separa as brigas da Arme com a Elesis.',
      ideals: 'Liberdade: a natureza e as pessoas merecem viver em paz.',
      bonds: 'A Ilha de Eryuell e o irmão mais velho, Ladmir, que não queria que ela partisse.',
      flaws: 'Morre de medo de insetos e é perfeccionista demais nas tarefas de casa.',
      backstory: 'Os elfos de Eryuell viviam isolados, longe das guerras de Vermécia. Quando o mal de Cazeaje ameaçou chegar até as florestas, os anciões enviaram a jovem Lire para se juntar à recém-formada Grand Chase e investigar o avanço das trevas, mesmo contra a vontade do irmão. Nas horas vagas, cuida das hortas e coleciona sementes.',
    },
  },
  {
    id: 'gc-ryan', name: 'Ryan Woodguard', titulo: 'O defensor das Florestas',
    nota: 'Elfo da Floresta Élfica de Vermécia, druida que vira lobo (Forma Selvagem do Círculo da Lua). Não está entre os 12 Escolhidos da profecia (por não ser humano).',
    classId: 'druida', subclassId: 'circulo-da-lua', speciesId: 'elfo', speciesChoices: { linhagem: 'elfo-silvestre', sentidos: 'percepcao' }, backgroundId: 'guia',
    baseScores: STD({ sab: 15, con: 14, des: 13, for: 12, int: 10, car: 8 }), backgroundBonus: { sab: 2, con: 1 },
    classSkills: ['lidar-com-animais', 'natureza'], classChoices: { 'ordem-primal': 'guardiao' },
    featChoices: { 'iniciado-em-magia': { list: 'Druida', cantrips: ['orientacao', 'bordao-mistico'], spell: ['bom-fruto'] } },
    cantrips: ['chicote-de-espinhos', 'arte-druidica'],
    spells: ['palavra-curativa', 'emaranhar', 'nevoa-obscurecente', 'amizade-animal', 'pele-casca', 'passo-sem-rastro'], // Curar Ferimentos (Círculo da Lua) e Falar com Animais (Idioma Druídico) vêm sempre preparadas
    languages: ['Élfico', 'Silvestre'], alignment: 'NB',
    details: {
      appearance: 'Elfo de cabelo laranja espetado, faixa verde na testa, roupa de folhas e um machado de lâmina dupla.',
      personality: 'Gentil e prestativo; adora conversar com animais e cochilar na floresta.',
      ideals: 'Proteger a natureza e tudo o que vive nela.',
      bonds: 'O druida Satyr, que o adotou e o treinou na Ordem dos Druidas, e a irmã Lian.',
      flaws: 'Não confia em cidades cheias de máquinas e perde a calma com quem destrói a floresta.',
      backstory: 'Órfão, Ryan cresceu sozinho entre os animais até ser adotado pelo druida Satyr. Quando os monstros de Cazeaje destruíram lugares sagrados da Ordem dos Druidas, ele foi salvo por Elesis, Lire e Arme e se juntou à Grand Chase. A Mãe Natureza lhe deu o poder de se transformar num lobo para punir os inimigos da floresta.',
    },
  },
];

const out = [];
let bad = 0;
for (const s of SPECS) {
  const issues0 = [];
  const c = CH.normalize(Object.assign(CH.blank(), {
    id: s.id,
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-20T00:00:00.000Z',
    name: s.name,
    player: 'Exemplo · Grand Chase',
    level: 3,
    classId: s.classId,
    subclassId: s.subclassId,
    classChoices: s.classChoices || {},
    backgroundId: s.backgroundId,
    speciesId: s.speciesId,
    speciesChoices: s.speciesChoices || { tamanho: 'medio' },
    equipmentChoice: s.equipmentChoice || { class: 'A', background: 'A' },
    abilityMethod: 'padrao',
    baseScores: s.baseScores,
    backgroundBonus: s.backgroundBonus,
    classSkills: s.classSkills,
    extraSkills: s.extraSkills || [],
    expertise: s.expertise || [],
    languages: s.languages,
    featChoices: s.featChoices || {},
    weaponMasteries: s.weaponMasteries || [],
    metamagic: s.metamagic || [],
    maneuvers: s.maneuvers || [],
    invocations: s.invocations || [],
    cantrips: s.cantrips || [],
    spells: s.spells || [],
    spellbook: s.spellbook || [],
    alignment: s.alignment,
    details: Object.assign({}, s.details, { notes: (s.n ? `Nº ${s.n} dos 12 Escolhidos da profecia: "${s.titulo}".` : `"${s.titulo}". ${s.nota}`) + ' Ficha de exemplo do site: pode mexer à vontade; em Personagens, "Restaurar fichas de exemplo" volta ao original.' }),
  }));
  const bg = W.DND_BACKGROUNDS.find((b) => b.id === s.backgroundId);
  c.originFeats = [CH.featIdFromName(bg.feat), s.extraFeat || null];
  // equipamento inicial já convertido em itens (como a ficha faz na primeira abertura), com ids fixos
  const se = INV.startingEquipment(c);
  c.items = se.items;
  for (const ref of s.extraItems || []) c.items.push(typeof ref === 'string' ? INV.makeItem(ref, { equipped: true, source: 'Exemplo' }) : (({ ref: r, ...over }) => INV.makeItem(r || null, Object.assign({ source: 'Exemplo', equipped: !!r }, over)))(ref));
  if (s.extraItems) {
    const keep = s.extraItems.map((r) => (typeof r === 'string' ? r : r.ref)).filter(Boolean);
    for (const it of c.items) if (it.kind === 'arma' && it.source !== 'Exemplo' && keep.length) it.equipped = false;
    // arma extra de Duas Mãos (Ceifadora do Dio): o escudo vai para a mochila
    const twoHanded = keep.some((r) => { const w = INV.lookup(r); return w && w.kind === 'arma' && (w.data.properties || []).some((x) => /^Duas Mãos/.test(x)); });
    if (twoHanded) for (const it of c.items) if (it.kind === 'escudo') it.equipped = false;
  }
  // arma que desperta do personagem (21/12: "faça agora armas homebrew para os outros personagens, como a Soluna do
  // Sieghart"): a arma do mesmo tipo vira o item homebrew (owner = id da ficha) e fica empunhada e sintonizada
  const hb = Object.values((W.DND_HOMEBREW && W.DND_HOMEBREW.items) || {}).find((x) => x.owner === s.id);
  if (hb && !c.items.some((it) => it.artifact)) {
    let it = c.items.find((x) => x.ref === hb.base && x.equipped) || c.items.find((x) => x.ref === hb.base);
    if (!it) c.items.push((it = INV.makeItem(hb.base, { equipped: true, source: 'Exemplo' })));
    Object.assign(it, { name: hb.name, artifact: hb.id, equipped: true, notes: 'Arma que desperta com o nível (homebrew, veja o Compêndio).' });
    const w = INV.lookup(hb.base);
    if (w && (w.data.properties || []).some((x) => /^Duas Mãos/.test(x))) for (const x of c.items) if (x.kind === 'escudo') x.equipped = false;
    s.attuned = s.attuned || [hb.name, '', ''];
  }
  // 21/12: "remova os itens que não são as armas especiais de cada personagem" (só armas comuns; armadura,
  // escudo, mochila e focos ficam)
  if (c.items.some((it) => it.artifact)) c.items = c.items.filter((it) => it.kind !== 'arma' || it.artifact);
  c.items.forEach((it, i) => (it.uid = s.id + '-' + i));
  c.coins.po = se.coins;
  c.itemsInit = true;
  if (s.attuned) c.attuned = s.attuned.slice();
  // retrato: images/exemplos/<id>.jpg (feito por tools/exemplos-retratos.ps1), embutido como data URL
  const pic = path.join(ROOT, 'images/exemplos', s.id + '.jpg');
  if (fs.existsSync(pic)) c.portrait = 'data:image/jpeg;base64,' + fs.readFileSync(pic).toString('base64');
  else console.log('   (sem retrato: ' + path.relative(ROOT, pic) + ')');
  if (c.portrait && c.portrait.length > 340000) issues0.push('retrato grande demais');
  const issues = issues0.concat(CH.validate(c).map((i) => i.msg));
  // nomes de magia que não existem no catálogo
  const ids = new Set(W.DND_SPELLS.map((x) => x.id));
  for (const k of ['cantrips', 'spells', 'spellbook']) for (const id of c[k]) if (!ids.has(id)) issues.push('magia inexistente: ' + id);
  const fc = c.featChoices['iniciado-em-magia'];
  if (fc) for (const id of [...fc.cantrips, ...fc.spell]) if (!ids.has(id)) issues.push('magia inexistente (Iniciado): ' + id);
  if (c.items.some((it) => !it.name)) issues.push('item sem nome');
  const d = CH.derive(c);
  console.log(`${issues.length ? '✗' : '✓'} ${s.name.padEnd(16)} ${d.cls.name} (${d.subclass.name}) · ${d.species.name} · ${d.background.name} · PV ${d.hpMax} · CA ${d.ac.value}${issues.length ? '\n   ' + issues.join('\n   ') : ''}`);
  if (issues.length) bad++;
  out.push(c);
}
if (bad) {
  console.error(`\n${bad} ficha(s) com pendências: nada foi gravado.`);
  process.exit(1);
}
// revisão de cada ficha: muda quando a ficha muda, e o navegador troca a cópia salva sozinho (store.js, seedExamples)
// pedido (21/12): "por favor não atualizar esperando um restaurar ficha, a mudança tem que ser feita sem isso"
const crypto = require('crypto');
for (const c of out) c.exampleRev = crypto.createHash('sha1').update(JSON.stringify(c)).digest('hex').slice(0, 12);
const file = path.join(ROOT, 'scripts/content/exemplos.js');
fs.writeFileSync(
  file,
  `/* Gerado por tools/exemplos-grand-chase.cjs — não editar à mão.
 * Fichas de exemplo (nível 3): os 12 Escolhidos da profecia de Grand Chase ("Os Doze Discípulos"), mais Dio, Zero, Lire e Ryan. */
(function (root) {
  'use strict';
  root.DND_EXAMPLES = ${JSON.stringify(out, null, 1)};
  if (root.DND_STORE) root.DND_STORE.seedExamples(root.DND_EXAMPLES);
})(typeof window !== 'undefined' ? window : globalThis);
`
);
console.log('\nGravado:', path.relative(ROOT, file), `(${out.length} fichas)`);

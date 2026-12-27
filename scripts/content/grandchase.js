/*
 * Conteúdo da seção Grand Chase (27/12): pedido do usuário, "criar toda uma sessão separada do site só pra conteúdo do
 * grand chase, pra podermos personalizar visualmente, design, vfx, espécies, classes etc" e "elementos na ficha de
 * jogador envolvendo a classe, o personagem, a espécie e sub-classe".
 * Só dados: heróis (cor, motivo, movimento das partículas), selos e lugares. Resumos em palavras próprias, a partir do
 * Cofre Grand Chase. Sem segredos da aventura da mesa: os jogadores também abrem esta seção.
 * Os estágios (Lutador, Shisa...) e golpes vêm das armas em homebrew.js; nada é repetido aqui.
 */
(function (root) {
  'use strict';
  const IMG = 'images/grandchase/';
  const ARTE = 'images/exemplos/Awakening_';

  // mov: como o motivo do herói se mexe (scripts/ui/gc-vfx.js). cor/cor2/luz: tinta principal, segunda e clara.
  const HEROIS = [
    { id: 'elesis', nome: 'Elesis', arma: 'ssanggeom', arte: 'Elesis', cor: '#e5263d', cor2: '#ffb03a', luz: '#ffb3a8', mov: 'risca', lema: 'Lâmina do Amanhecer', povo: 'Humana', lugar: 'Canaban', papel: 'Vanguarda', resumo: 'Herdeira dos Sieghart e cavaleira de Canaban, treinada na espada pelo pai desde pequena. Lidera carregando o peso nas costas e treina até a cabeça clarear.' },
    { id: 'lire', nome: 'Lire', arma: 'arco-eryuell', arte: 'Lire', cor: '#17b8a6', cor2: '#7bdc5a', luz: '#b8fff0', mov: 'voa', lema: 'Asas Radiantes', povo: 'Elfa', lugar: 'Eryuell', papel: 'Atiradora', resumo: 'Representante dos elfos de Eryuell. Mediadora do grupo, tem muita paciência, que às vezes acaba. Gosta de jardinagem e de espíritos.' },
    { id: 'arme', nome: 'Arme', arma: 'cajado-violeta', arte: 'Arme', cor: '#a04bff', cor2: '#ffd257', luz: '#e4c8ff', mov: 'orbita', lema: 'Exploradora do Desconhecido', povo: 'Humana', lugar: 'Serdin', papel: 'Magia', resumo: 'Criada pelos Magos Violeta porque nasceu com magia demais para controlar. Curiosa e espontânea, trata o perigo como assunto de pesquisa.' },
    { id: 'lass', nome: 'Lass', arma: 'nodachi', arte: 'Lass', cor: '#2f7dff', cor2: '#7a5cff', luz: '#bfe4ff', mov: 'sobe', lema: 'Chama Azul', povo: 'Meio-humano, meio-haros', lugar: 'Submundo', papel: 'Furtivo', resumo: 'Calado e fechado, evita as pessoas, mas é leal até o fim a quem confia. Luta para compensar o que seu corpo já fez sob o controle de outra vontade.' },
    { id: 'ryan', nome: 'Ryan', arma: 'laminas-tempestade', arte: 'Ryan', cor: '#3fae3a', cor2: '#ff9a2e', luz: '#d8ffb0', mov: 'cai', lema: 'Fúria da Natureza', povo: 'Elfo', lugar: 'Floresta Élfica', papel: 'Transformação', resumo: 'Druida que defendeu a floresta sozinho até encontrar a Grand Chase. Alegre, cabeça-quente, conversa com animais e cochila no mato.' },
    { id: 'ronan', nome: 'Ronan', arma: 'tyrfing', arte: 'Ronan', cor: '#14a6b8', cor2: '#3b6bff', luz: '#c4fff4', mov: 'orbita', lema: 'Determinação Desesperada', povo: 'Humano', lugar: 'Canaban', papel: 'Cavaleiro mágico', resumo: 'Primogênito dos Erudon e capitão da Guarda Real. Correto e conciliador, gosta de cozinhar e não se perdoa por ter falhado com a rainha.' },
    { id: 'amy', nome: 'Amy', arma: 'chakrani', arte: 'Amy', cor: '#ff4fa0', cor2: '#ffd257', luz: '#ffd0e6', mov: 'sobe', lema: 'Do Outro Lado do Palco', povo: 'Humana', lugar: 'Terra de Prata', papel: 'Apoio', resumo: 'Dançarina, oráculo e ídolo dos Cavaleiros de Prata. Encantadora e competitiva, é capaz de sorrir enquanto passa a perna num companheiro.' },
    { id: 'jin', nome: 'Jin', arma: 'vajra', arte: 'Jin', cor: '#ff6a1a', cor2: '#ffc23a', luz: '#ffe0a8', mov: 'sobe', lema: 'Espírito de Luta Ardente', povo: 'Humano', lugar: 'Terra de Prata', papel: 'Lutador', resumo: 'Aprendiz dos Cavaleiros de Prata em busca do ápice das artes marciais. Vê a vida como aventura e nunca desiste.' },
    { id: 'sieghart', nome: 'Sieghart', arma: 'soluna', arte: 'Sieghart', cor: '#9a55f5', cor2: '#ffcf4d', luz: '#ffe9a8', mov: 'orbita', lema: 'Lâmina do Destino', povo: 'Humano renascido como Highlander', lugar: 'Canaban', papel: 'Guerreiro imortal', resumo: 'Gladiador lendário com cerca de seiscentos anos. Gênio, arrogante e preguiçoso, chama os outros de pirralhos e só fica sério na hora da luta.' },
    { id: 'mari', nome: 'Mari', arma: 'maverick', arte: 'Mari', cor: '#2b8cff', cor2: '#d9a441', luz: '#bfeaff', mov: 'flutua', seloPovo: 0, lema: 'Sobrevivente do Reino Antigo', povo: 'Celestial', lugar: 'Calnat', papel: 'Magitech', resumo: 'Prodígio da engenharia mágica que dormiu séculos numa cápsula. Fala pouco, dispara quando gosta do assunto e adora explosões.' },
    { id: 'dio', nome: 'Dio', arma: 'ceifadora', arte: 'Dio', cor: '#a12fd8', cor2: '#38c6e0', luz: '#e6bcff', mov: 'flutua', lema: 'Sinal da Morte', povo: 'Asmodiano', lugar: 'Elyos', papel: 'Ceifador', resumo: 'Líder do clã Burning Canyon, da facção moderada. Orgulhoso, despreza a destruição sem propósito e quem não obedece.' },
    { id: 'zero', nome: 'Zero', arma: 'grandark', arte: 'Zero', cor: '#7ed321', cor2: '#12a05c', luz: '#e2ffb0', mov: 'sobe', seloPovo: 11, lema: 'Força para Romper', povo: 'Ser reanimado', lugar: 'Elyos', papel: 'Portador da Grandark', resumo: 'Criado pelo mago Oz para empunhar a espada Grandark. Quieto e sem jeito para mostrar o que sente, luta para provar quem é.' },
    { id: 'lin', nome: 'Lin', arma: 'cetro-aurora', arte: 'Rin', cor: '#22b5a8', cor2: '#ff9a4a', luz: '#fff2cf', mov: 'cai', lema: 'Rajada de Brilho', povo: 'Humana', lugar: 'Vilarejo de Gaon', papel: 'Luz e vento', resumo: 'Cresceu protegida num vilarejo isolado e herdou um dom da deusa Agnécia. Pura e alegre, gosta de rezar, ajudar e brincar com o vento.' },
    { id: 'azin', nome: 'Azin', arma: 'bastao-raposa', arte: 'Asin', cor: '#4a8dff', cor2: '#ff8fc4', luz: '#d9e6ff', mov: 'orbita', lema: 'Mestre das Artes Fluidas', povo: 'Humano', lugar: 'Canaban', papel: 'Artes fluidas', resumo: 'A Raposa Azul de Canaban usa o nome do mestre que o treinou. Gentil por fora, calculista por dentro, jurou ser mais forte que qualquer um.' },
    { id: 'holy', nome: 'Holy', arma: 'luz-de-serdin', arte: 'Lime', cor: '#3f9bff', cor2: '#ffd257', luz: '#fff3c4', mov: 'cintila', lema: 'Punição Divina', povo: 'Humana', lugar: 'Reino Sagrado', papel: 'Defensora', resumo: 'Cavaleira Sagrada enviada para fechar portais. Empolgada e obcecada por justiça: em modo heroína, não escuta ninguém.' },
    { id: 'edel', nome: 'Edel', arma: 'geada', arte: 'Edel', cor: '#58b7ee', cor2: '#d93850', luz: '#e4f7ff', mov: 'cai', lema: 'Fé Inabalável', povo: 'Humana', lugar: 'Serdin', papel: 'Esgrima e pistola', resumo: 'Herdeira dos Frost, espadachins que perderam prestígio num reino de magia. Parece fria para sobreviver ao exército; gosta de flores e da família.' },
  ];
  for (const h of HEROIS) {
    h.ficha = 'gc-' + h.id;
    h.arteSrc = ARTE + h.arte + '.webp';
    h.rosto = 'images/exemplos/gc-' + h.id + '.jpg';
    h.explosao = IMG + 'explosao-' + h.id + '.webp';
    h.particulas = IMG + 'particulas-' + h.id + '.webp';
    h.circulo = IMG + 'circulo-' + h.id + '.webp';
  }
  const heroi = (id) => HEROIS.find((h) => h.id === id) || null;
  /** Herói que a mesa já pode ver (lista em homebrew.js); os outros viram um lugar trancado na seleção. */
  const disponivel = (h) => !!h && (!root.DND_HOMEBREW || root.DND_HOMEBREW.disponivel(h.ficha));

  /*
   * Selos: folhas de 4 x 3 medalhas. `fx` é o herói de quem a classe ou espécie empresta a explosão e o motivo
   * (não há uma folha por classe; a cor do selo combina com a dele).
   */
  const CLASSES = ['barbaro', 'bardo', 'bruxo', 'clerigo', 'druida', 'feiticeiro', 'guardiao', 'guerreiro', 'ladino', 'mago', 'monge', 'paladino'];
  const FX_CLASSE = { barbaro: 'elesis', bardo: 'amy', bruxo: 'zero', clerigo: 'lin', druida: 'ryan', feiticeiro: 'arme', guardiao: 'lire', guerreiro: 'ronan', ladino: 'lass', mago: 'mari', monge: 'azin', paladino: 'holy' };
  const ESPECIES = ['aasimar', 'anao', 'draconato', 'elfo', 'gnomo', 'golias', 'humano', 'orc', 'pequenino', 'tiferino', 'asmodiano', 'reanimado'];
  const FX_ESPECIE = { aasimar: 'lin', anao: 'mari', draconato: 'jin', elfo: 'lire', gnomo: 'mari', golias: 'edel', humano: 'holy', orc: 'zero', pequenino: 'ryan', tiferino: 'jin', asmodiano: 'dio', reanimado: 'zero' };
  const SUBCLASSES = [
    'trilha-da-arvore-do-mundo', 'trilha-do-berserker', 'trilha-do-coracao-selvagem', 'trilha-do-fanatico',
    'colegio-da-bravura', 'colegio-da-danca', 'colegio-do-conhecimento', 'colegio-do-glamour',
    'patrono-arquifada', 'patrono-celestial', 'patrono-grande-antigo', 'patrono-infero',
    'dominio-da-guerra', 'dominio-da-luz', 'dominio-da-trapaca', 'dominio-da-vida',
    'circulo-da-lua', 'circulo-da-terra', 'circulo-das-estrelas', 'circulo-do-mar',
    'feiticaria-aberrante', 'feiticaria-draconica', 'feiticaria-mecanica', 'feiticaria-selvagem',
    'andarilho-feerico', 'cacador', 'senhor-das-feras', 'vigilante-das-sombras',
    'campeao', 'cavaleiro-mistico', 'combatente-psiquico', 'mestre-da-batalha',
    'adaga-espiritual', 'assassino', 'ladrao', 'trapaceiro-arcano',
    'abjurador', 'adivinhador', 'evocador', 'ilusionista',
    'combatente-da-mao-espalmada', 'combatente-da-misericordia', 'combatente-das-sombras', 'combatente-dos-elementos',
    'juramento-da-devocao', 'juramento-da-gloria', 'juramento-de-vinganca', 'juramento-dos-ancioes',
  ];
  /** Onde está o selo: { src, col, lin } na folha de 4 x 3, ou null. tipo: 'classe' | 'subclasse' | 'especie'. */
  function selo(tipo, id) {
    const lista = tipo === 'classe' ? CLASSES : tipo === 'especie' ? ESPECIES : SUBCLASSES;
    const i = lista.indexOf(id);
    if (i < 0) return null;
    const src = IMG + (tipo === 'classe' ? 'selos-classes' : tipo === 'especie' ? 'selos-especies' : 'selos-subclasses-' + (Math.floor(i / 12) + 1)) + '.webp';
    return { src, col: i % 4, lin: Math.floor((i % 12) / 4) };
  }
  /** O mesmo selo em CSS (fundo de um quadrado). */
  function seloCss(tipo, id) {
    const s = selo(tipo, id);
    return s ? 'background-image:url(' + s.src + ');background-size:400% 300%;background-position:' + ((s.col / 3) * 100).toFixed(3) + '% ' + s.lin * 50 + '%' : '';
  }

  const LUGARES = [
    { id: 'kanavan', nome: 'Canaban', tipo: 'Reino das espadas', texto: 'Reino da esgrima, governado por uma rainha. É a casa da Guarda Real, dos Cavaleiros Rubros e das famílias Sieghart e Erudon.', herois: ['elesis', 'ronan', 'sieghart', 'azin'] },
    { id: 'serdin', nome: 'Serdin', tipo: 'Reino da magia', texto: 'Fundado por uma arquimaga que sobreviveu a Calnat. Seus pilares são os Magos Violeta e os Cavaleiros de Serdin. Foi aqui que nasceu a Grand Chase.', herois: ['arme', 'edel'] },
    { id: 'eryuell', nome: 'Eryuell', tipo: 'Ilha dos elfos', texto: 'Refúgio de elfos que preferiram viver longe dos humanos. Quando a guerra se espalhou, deixaram a neutralidade e enviaram a Tropa Élfica.', herois: ['lire', 'ryan'] },
    { id: 'terra-de-prata', nome: 'Terra de Prata', tipo: 'Ilha à deriva', texto: 'Pedaço de Xênia que se soltou e flutua sozinho. Era o lar dos Cavaleiros de Prata.', herois: ['jin', 'amy'] },
    { id: 'kounat', nome: 'Calnat', tipo: 'Reino perdido', texto: 'Primeira grande civilização, que uniu magia e engenharia na Magitech. A Grande Explosão a apagou do mapa.', herois: ['mari'] },
    { id: 'elyos', nome: 'Elyos', tipo: 'Mundo Demoníaco', texto: 'Dimensão dos asmodianos. Os moderados só aceitam destruir o que já está morrendo; os radicais querem destruir tudo.', herois: ['dio', 'zero'] },
    { id: 'submundo', nome: 'Submundo', tipo: 'Reino dos mortos', texto: 'Administrado pelos haros, que conduzem as almas até a reencarnação. Quem foge vira presa de caçadores de recompensa.', herois: ['lass'] },
    { id: 'xenia', nome: 'Xênia', tipo: 'Arquipélago flutuante', texto: 'Continente celeste de ilhas suspensas e templos antigos, governado por seis deuses.', herois: ['amy'] },
    { id: 'archimedia', nome: 'Archimedia', tipo: 'Região de Ellia', texto: 'Terra de uma cratera imensa, onde anões e elfos vivem em guerra desde a queda de Calnat.', herois: [] },
  ];
  for (const l of LUGARES) l.img = IMG + 'lugar-' + l.id + '.webp';

  /**
   * De quem é o visual da ficha: ficha de exemplo (gc-*), ou qualquer personagem com uma arma da seção no inventário.
   * null = personagem comum.
   */
  function heroiDaFicha(c) {
    if (!c) return null;
    const ex = HEROIS.find((h) => h.ficha === c.id);
    if (ex) return ex;
    const it = (c.items || []).find((x) => x && x.artifact && HEROIS.some((h) => h.arma === x.artifact));
    return it ? HEROIS.find((h) => h.arma === it.artifact) : null;
  }

  root.DND_GC = { HEROIS, heroi, disponivel, heroiDaFicha, CLASSES, ESPECIES, SUBCLASSES, FX_CLASSE, FX_ESPECIE, LUGARES, selo, seloCss, FUNDO: IMG + 'fundo.webp' };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DND_GC;
})(typeof window !== 'undefined' ? window : globalThis);

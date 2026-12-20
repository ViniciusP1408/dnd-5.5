/*
 * Diferenças entre o 5.0 (Livro do Jogador de 2014) e o 5.5 (2024). Pedidos de 20/12/2026: primeiro uma seção na página
 * inicial; depois "deveria virar mais uma aba do compendio e ter além do que ja foi listado a diferença das classes";
 * depois "coloque também as diferenças das espécies na aba" (e a página inicial ficou só com o cartão da aba);
 * depois "coloque também as diferenças dos antecedentes na aba"; depois "coloque também as diferenças das magias na aba";
 * depois "coloque também as diferenças dos talentos na aba"; depois "coloque também as diferenças dos equipamentos na aba";
 * depois "coloque também as diferenças das condições na aba".
 * Escrito à mão a partir do texto dos dois livros e do guia de transição; `to` é a rota do compêndio com a regra atual.
 * Nas classes, `name`/`level` são características do catálogo e `to` das subclasses é o nome no catálogo (os testes
 * conferem); `from` é o nome no livro 5.0 (tradução Biblioteca Élfica).
 */
(function (root) {
  'use strict';

  root.DND_DIFFERENCES = [
    {
      id: 'criacao-e-evolucao',
      group: 'Criação e evolução',
      items: [
        { title: 'Talentos dão atributo', before: 'Talentos eram regra opcional, e só alguns davam +1 em atributo (Atleta, Ator, Resiliente…).', now: 'Fazem parte da regra. Todo talento Geral, além do benefício, aumenta um atributo em 1 (até 20).', to: 'talentos/sentinela', link: 'Exemplo: Sentinela' },
        { title: 'Talento no nível 1', before: 'O antecedente dava uma característica de interpretação, como Abrigo dos Fiéis.', now: 'Todo antecedente dá um Talento de Origem, como Alerta, Sortudo ou Vigoroso.', to: 'antecedentes', link: 'Antecedentes' },
        { title: 'Atributos vêm do antecedente', before: 'A raça dava o aumento: Anão, +2 em Constituição; Elfo, +2 em Destreza.', now: 'O antecedente lista três atributos: +2 em um e +1 em outro, ou +1 nos três.', to: 'regras/criacao-de-personagens/passo-2-determine-a-origem', link: 'Determine a origem' },
        { title: 'Raça virou espécie', before: 'Nove raças, com Meio-Elfo e Meio-Orc.', now: 'Dez espécies, sem aumento de atributo. Entram Aasimar, Golias e Orc; saem Meio-Elfo e Meio-Orc.', to: 'especies', link: 'Espécies' },
        { title: 'Subclasse no nível 3', before: 'Dependia da classe: nível 1 (Clérigo, Bruxo, Feiticeiro), 2 (Druida, Mago) ou 3.', now: 'Todas as classes escolhem a subclasse no nível 3.', to: 'classes', link: 'Classes' },
        { title: 'Dádiva Épica no nível 19', before: 'O nível 19 dava mais um aumento de atributo comum, até 20.', now: 'Dá um talento de Dádiva Épica, que também aumenta um atributo em 1, até 30.', to: 'talentos/dadiva-da-proeza-em-combate', link: 'Dádivas Épicas' },
        { title: 'Ordem dos passos', before: '1. raça, 2. classe, 3. valores de habilidade, 4. descrição (com antecedente e alinhamento), 5. equipamento.', now: '1. classe, 2. origem (antecedente, espécie e idiomas), 3. valores de atributo, 4. alinhamento, 5. detalhes.', to: 'regras/criacao-de-personagens/criando-seu-personagem', link: 'Criando seu personagem' },
        { title: 'Idiomas', before: 'Vinham da raça (Comum e o idioma dela) e de alguns antecedentes.', now: 'Todo personagem sabe Comum e mais dois idiomas da tabela Idiomas Comuns.', to: 'regras/criacao-de-personagens/escolha-idiomas', link: 'Escolha idiomas' },
        { title: 'Equipamento inicial', before: 'Itens da classe e do antecedente, ou ouro rolado pela classe (ex.: Guerreiro, 5d4 × 10 po).', now: 'Classe e antecedente oferecem opção A (itens) ou B (ouro fixo); você ganha também uma bugiganga.', to: 'regras/criacao-de-personagens/escolhendo-o-equipamento-inicial', link: 'Equipamento inicial' },
        { title: 'Começar acima do nível 1', before: 'O livro só mandava anotar as características de classe dos níveis acima de 1 e os pontos de experiência.', now: 'Você começa com o XP mínimo do nível; uma tabela orienta o equipamento extra, e o livro recomenda o nível 3 para grupos experientes.', to: 'regras/criacao-de-personagens/comecando-em-niveis-mais-altos', link: 'Começando em níveis mais altos' },
        { title: 'Raças e antecedentes de livros antigos', before: 'Vinham com seus próprios aumentos de atributo e características.', now: 'Ignore os aumentos da espécie antiga; o antecedente antigo dá +2 e +1 (ou +1 em três) e um talento de Origem se não tiver um.', to: 'regras/criacao-de-personagens/antecedentes-e-especies-de-livros-antigos', link: 'Livros antigos' },
        { title: 'Passo a passo do nível', before: 'Texto corrido em "Além do 1º Nível".', now: 'Cinco passos: escolher a classe, ajustar PV e Dados de Vida, anotar as características, ajustar o Bônus de Proficiência e os modificadores de atributo.', to: 'regras/criacao-de-personagens/adquirindo-um-nivel', link: 'Adquirindo um nível' },
        { title: 'PV ao subir de nível', before: 'Dado de Vida + Constituição, ou o valor fixo da classe; o livro não falava em mínimo.', now: 'Igual, mas cada nível dá no mínimo 1 PV; os valores fixos estão numa tabela (Bárbaro 7, Guerreiro 6, Mago 4…).', to: 'regras/criacao-de-personagens/adquirindo-um-nivel', link: 'Adquirindo um nível' },
        { title: 'Depois do nível 20', before: 'O Livro do Jogador parava no nível 20.', now: 'O Mestre pode dar um talento a cada 30.000 XP além de 355.000; Dádivas Épicas combinam bem.', to: 'regras/criacao-de-personagens/adquirindo-um-nivel', link: 'Adquirindo um nível' },
        { title: 'O que não mudou no avanço', before: 'Tabela de XP (300 no nível 2 até 355.000 no 20), Bônus de Proficiência de +2 a +6, PV retroativos ao subir Constituição e quatro estágios de jogo.', now: 'Tudo igual, com os mesmos números.', to: 'regras/criacao-de-personagens/avanco-de-nivel', link: 'Avanço de Nível' },
      ],
    },
    {
      id: 'multiclasse',
      group: 'Multiclasse',
      items: [
        { title: 'Espaços de magia de Paladino e Guardião', before: 'Metade dos níveis de Paladino e Patrulheiro, arredondada para baixo: 1 nível não contava.', now: 'Metade dos níveis de Paladino e Guardião, arredondada para cima: 1 nível já conta como 1 nível de conjurador.', to: 'regras/criacao-de-personagens/conjuracao', link: 'Conjuração' },
        { title: 'Proficiências ao entrar na classe', before: 'Bruxo dava armas simples; Druida, armadura média; Monge, armas simples e espadas curtas; Bárbaro, Guerreiro, Paladino e Patrulheiro listavam armas simples.', now: 'Bruxo só dá armadura Leve; Druida, armadura Leve e Escudos; Monge, só o Dado de Vida; Bárbaro, Guerreiro, Paladino e Guardião dão armas Marciais, sem citar as simples.', to: 'regras/criacao-de-personagens/proficiencias', link: 'Proficiências' },
        { title: 'Ataque Extra e Lâmina Sedenta', before: 'Ataque Extra de classes diferentes não se somava.', now: 'Continua assim, e o livro diz que a invocação Lâmina Sedenta do Bruxo também não dá ataque a mais para quem já tem Ataque Extra.', to: 'regras/criacao-de-personagens/ataque-extra', link: 'Ataque Extra' },
        { title: 'O que não mudou na multiclasse', before: '13 no atributo da classe atual e da nova; XP e bônus de proficiência pelo nível total; PV de nível 1 só na primeira classe.', now: 'Igual. Os pré-requisitos agora falam em "atributo primário", com os mesmos valores.', to: 'regras/criacao-de-personagens/pre-requisitos', link: 'Pré-requisitos' },
      ],
    },
    {
      id: 'testes-e-pericias',
      group: 'Testes e perícias',
      items: [
        { title: 'Nomes dos testes', before: 'Teste de habilidade, teste de resistência e valor de habilidade.', now: 'Teste de atributo, salvaguarda e valor de atributo; a regra de cada um é a mesma.', to: 'regras/glossario/teste-de-atributo', link: 'Teste de Atributo' },
        { title: 'Teste de D20', before: 'Testes, resistências e ataques eram explicados em lugares diferentes.', now: 'Os três são Testes de D20, com os mesmos passos; Vantagem, Desvantagem, Inspiração Heroica e Exaustão valem para todos.', to: 'regras/jogando-o-jogo/testes-de-d20', link: 'Testes de D20' },
        { title: 'Testes resistidos e em grupo', before: 'Teste resistido (quem tirar mais vence) e teste em grupo (passa se metade passar) eram regras do livro.', now: 'Não aparecem no Livro do Jogador de 2024; agarrar e empurrar, que eram resistidos, viraram salvaguarda.', to: 'regras/glossario/ataque-desarmado', link: 'Ataque Desarmado' },
        { title: 'Testes passivos', before: 'Qualquer teste podia ser passivo: 10 + modificadores, +5 com Vantagem, −5 com Desvantagem.', now: 'Só a Percepção Passiva tem regra, com a mesma conta.', to: 'regras/glossario/percepcao-passiva', link: 'Percepção Passiva' },
        { title: 'Ferramenta com perícia', before: 'A proficiência na ferramenta somava o bônus no teste com ela.', now: 'Se você também tem proficiência na perícia usada no teste, ganha Vantagem.', to: 'regras/jogando-o-jogo/proficiencias-em-equipamentos', link: 'Proficiências em Equipamentos' },
        { title: 'Especialização', before: 'Característica do Bardo e do Ladino, sem regra geral.', now: 'Regra do glossário: dobra o Bônus de Proficiência, só em perícia em que você já é proficiente, e não se repete na mesma perícia.', to: 'regras/glossario/especializacao', link: 'Especialização' },
      ],
    },
    {
      id: 'combate',
      group: 'Combate',
      items: [
        { title: 'Maestria em Arma', before: 'As armas tinham só dano e propriedades, como Leve e Pesada.', now: 'Cada arma tem um efeito extra, como Derrubar ou Empurrar. Bárbaro, Guardião, Guerreiro, Ladino e Paladino usam desde o nível 1.', to: 'equipamento/propriedades/afligir', link: 'Propriedades de Maestria' },
        { title: 'Agarrar e empurrar', before: 'Disputa de Atletismo contra Atletismo ou Acrobacia.', now: 'São opções do Ataque Desarmado. O alvo faz salvaguarda de Força ou Destreza contra CD 8 + Força + proficiência.', to: 'regras/glossario/ataque-desarmado', link: 'Ataque Desarmado' },
        { title: 'Surpresa', before: 'Quem era surpreendido não se movia nem agia no primeiro turno.', now: 'Quem é surpreendido tem Desvantagem na Iniciativa, mas age normalmente.', to: 'regras/glossario/surpresa', link: 'Surpresa' },
        { title: 'Poção de Cura', before: 'Beber ou administrar custava uma ação.', now: 'Custa uma Ação Bônus.', to: 'equipamento/aventura/pocao-de-cura', link: 'Poção de Cura' },
        { title: 'Exaustão', before: 'Cada um dos seis níveis tinha um efeito diferente.', now: 'Cada nível tira 2 dos Testes de D20 e 1,5 m do Deslocamento. No nível 6 ainda é morte.', to: 'condicoes/exaustao', link: 'Exaustão' },
        { title: 'Ações novas e renomeadas', before: 'Dez ações: Ajudar, Atacar, Conjurar uma Magia, Desengajar, Disparada, Esconder, Esquivar, Preparar, Procurar e Usar um Objeto.', now: 'Doze: entram Analisar e Influenciar. Disparada virou Correr, e Conjurar uma Magia virou Usar Magia, que também ativa itens mágicos.', to: 'regras/glossario/influenciar', link: 'Influenciar' },
        { title: 'Esconder', before: 'Teste de Furtividade contra a Percepção de quem procura; o Mestre decidia quando dava para se esconder.', now: 'Teste de Furtividade CD 15, Totalmente Obscurecido ou atrás de Cobertura de Três Quartos e fora da vista dos inimigos. No sucesso você fica Invisível, e o total vira a CD para achá-lo.', to: 'regras/glossario/esconder', link: 'Esconder' },
        { title: 'Ajudar', before: 'O aliado tinha Vantagem no próximo teste da tarefa em que você ajudava.', now: 'Você escolhe uma perícia ou ferramenta em que tem proficiência; o aliado tem Vantagem no próximo teste com ela. Ajudar no ataque continua igual.', to: 'regras/glossario/ajudar', link: 'Ajudar' },
        { title: 'Duas armas', before: 'Regra de combate: ataque extra com Ação Bônus usando outra arma leve.', now: 'A regra está na propriedade Leve. Com a maestria Ágil, o ataque extra entra na ação Atacar e a Ação Bônus fica livre.', to: 'equipamento/propriedades/agil', link: 'Ágil' },
        { title: 'Ataque de Oportunidade', before: 'Provocado quando a criatura saía do seu alcance com o próprio movimento.', now: 'Provocado quando ela sai do seu alcance com a Ação, Ação Bônus, Reação ou o Deslocamento dela; vale arma corpo a corpo ou Ataque Desarmado.', to: 'regras/glossario/ataques-de-oportunidade', link: 'Ataque de Oportunidade' },
        { title: 'Queda na água', before: '1d6 de dano por 3 metros, até 20d6.', now: 'Igual, mas quem cai em água pode usar a Reação num teste CD 15 de Atletismo ou Acrobacia para sofrer metade do dano.', to: 'regras/glossario/queda', link: 'Queda' },
      ],
    },
    {
      id: 'dano-e-cura',
      group: 'Dano e cura',
      items: [
        { title: 'Sangrando', before: 'Não havia nome para estar ferido.', now: 'Com metade ou menos dos PV, a criatura está Sangrando; não tem efeito sozinho, mas outras regras usam.', to: 'regras/glossario/sangrando', link: 'Sangrando' },
        { title: 'Nocautear', before: 'Ao reduzir a 0 PV com ataque corpo a corpo, o alvo caía inconsciente e estável.', now: 'O alvo fica com 1 PV e Inconsciente e começa um Descanso Curto; acorda no fim dele, se for curado ou com primeiros socorros (Medicina CD 10).', to: 'regras/jogando-o-jogo/nocauteando-uma-criatura', link: 'Nocauteando uma criatura' },
        { title: 'Estabilizar', before: 'Sua ação para dar primeiros socorros, com Sabedoria (Medicina) CD 10.', now: 'É a ação Ajudar, com o mesmo teste. O resto é igual: a criatura estável recupera 1 PV depois de 1d4 horas.', to: 'regras/jogando-o-jogo/estabilizando-um-personagem', link: 'Estabilizando um personagem' },
        { title: 'Nomes dos tipos de dano', before: 'Concussão, Energia, Fogo, Frio e Veneno.', now: 'Contundente, Energético, Ígneo, Gélido e Venenoso; os outros sete continuam com o nome.', to: 'regras/jogando-o-jogo/tipos-de-dano', link: 'Tipos de Dano' },
        { title: 'O que não mudou em dano e cura', before: 'Crítico dobra os dados; dano contra vários alvos é jogado uma vez; Resistência divide e Vulnerabilidade dobra, nessa ordem; dano maciço mata; três sucessos ou falhas nas salvaguardas contra morte; PV temporários não somam.', now: 'Tudo igual, só com os nomes novos (salvaguarda contra morte) e mais exemplos.', to: 'regras/jogando-o-jogo/dano-e-cura', link: 'Dano e Cura' },
      ],
    },
    {
      id: 'movimento',
      group: 'Movimento',
      items: [
        { title: 'Passar por outras criaturas', before: 'Passava por criatura não hostil; por hostil, só se fosse 2 tamanhos maior ou menor. Espaço de qualquer criatura era terreno difícil.', now: 'Passa por aliado, criatura Incapacitada, Minúscula ou 2 tamanhos diferente. O espaço é Terreno Difícil, a menos que a criatura seja Minúscula ou aliada.', to: 'regras/jogando-o-jogo/movendo-se-entre-outras-criaturas', link: 'Movendo-se entre outras criaturas' },
        { title: 'Terminar no espaço de outro', before: 'Você só não podia terminar o movimento lá por vontade própria.', now: 'Se terminar o turno no espaço de outra criatura, fica Caído, a menos que seja Minúsculo ou maior que ela.', to: 'regras/jogando-o-jogo/movendo-se-entre-outras-criaturas', link: 'Movendo-se entre outras criaturas' },
        { title: 'Espaço apertado', before: 'Espremer-se custava 1,5 m a mais por 1,5 m, com Desvantagem em ataques e testes de Destreza, e ataques contra você com Vantagem.', now: 'Uma abertura feita para um tamanho menor que o seu é só Terreno Difícil; a lista também traz líquido entre canela e cintura e inclinação de 20 graus.', to: 'regras/glossario/terreno-dificil', link: 'Terreno Difícil' },
        { title: 'Quando quem voa cai', before: 'Caía se fosse derrubado, ficasse com deslocamento 0 ou fosse impedido de se mover.', now: 'Cai se ficar Caído ou Incapacitado, ou se o Deslocamento de Voo cair a 0, a menos que possa pairar.', to: 'regras/glossario/voar', link: 'Voar' },
        { title: 'Teleporte', before: 'Só aparecia numa linha do Ataque de Oportunidade: ser teletransportado não o provocava.', now: 'Verbete próprio: não gasta movimento, nunca provoca Ataque de Oportunidade e leva o que você veste e carrega, mas não quem você toca.', to: 'regras/glossario/teleporte', link: 'Teleporte' },
        { title: 'Nomes dos tamanhos', before: 'Miúdo, Pequeno, Médio, Grande, Enorme e Imenso.', now: 'Minúsculo, Pequeno, Médio, Grande, Enorme e Colossal, com o mesmo espaço.', to: 'regras/jogando-o-jogo/tamanho-da-criatura', link: 'Tamanho da Criatura' },
      ],
    },
    {
      id: 'exploracao',
      group: 'Exploração',
      items: [
        { title: 'Ritmo de viagem', before: 'Rápido dava −5 na Percepção passiva; Lento permitia usar Furtividade.', now: 'Rápido dá Desvantagem em Percepção, Sobrevivência e Furtividade; Normal, Desvantagem em Furtividade; Lento, Vantagem em Percepção e Sobrevivência.', to: 'regras/jogando-o-jogo/ritmo-de-viagem', link: 'Ritmo de Viagem' },
        { title: 'Asfixia', before: 'Depois do fôlego, aguentava rodadas iguais ao modificador de Constituição e caía a 0 PV.', now: 'Ganha 1 nível de Exaustão no fim de cada turno sem ar; ao voltar a respirar, perde esses níveis.', to: 'regras/glossario/asfixia', link: 'Asfixia' },
        { title: 'Comida', before: '0,5 kg por dia; aguentava 3 + Constituição dias sem comer, depois 1 nível de Exaustão por dia.', now: 'Quantidade pelo tamanho. Com menos da metade, salvaguarda de Constituição CD 10 ou 1 nível de Exaustão; 5 dias sem comer dão Exaustão automática.', to: 'regras/glossario/desnutricao', link: 'Desnutrição' },
        { title: 'Água', before: '3 litros por dia (6 no calor); com metade, salvaguarda CD 15 ou Exaustão (2 níveis se já tivesse).', now: 'Quantidade pelo tamanho; beber menos do que o necessário dá 1 nível de Exaustão no fim do dia, sem salvaguarda.', to: 'regras/glossario/desidratacao', link: 'Desidratação' },
        { title: 'Visão e luz com nome novo', before: 'Área levemente ou densamente obscurecida; penumbra.', now: 'Parcialmente Obscurecido e Totalmente Obscurecido; Meia-luz e Luz Plena. A regra é a mesma.', to: 'regras/glossario/totalmente-obscurecido', link: 'Totalmente Obscurecido' },
        { title: 'Atividades entre aventuras', before: 'Seção própria: construir itens, exercer uma profissão, pesquisar, treinar e despesas de estilo de vida.', now: 'Saíram do Livro do Jogador; a fabricação de itens ficou no capítulo de equipamento, ligada às ferramentas.', to: 'equipamento/ferramentas', link: 'Ferramentas' },
      ],
    },
    {
      id: 'interacao-social',
      group: 'Interação social',
      items: [
        { title: 'Ação Influenciar', before: 'Não havia ação própria: o Mestre pedia um teste de Carisma quando quisesse que os dados decidissem.', now: 'Ação Influenciar. O Mestre diz se a criatura está Voluntária (faz sem teste), Involuntária (não faz) ou Hesitante (aí você testa).', to: 'regras/glossario/influenciar', link: 'Influenciar' },
        { title: 'CD e nova tentativa', before: 'CD a critério do Mestre.', now: 'CD 15 ou o valor de Inteligência da criatura, o que for maior. Se falhar, espera 24 horas para tentar de novo do mesmo jeito.', to: 'regras/glossario/influenciar', link: 'Influenciar' },
        { title: 'Atitude conta no dado', before: 'Amigável, indiferente ou hostil só indicavam se o PdM tendia a ajudar ou atrapalhar.', now: 'Amigável dá Vantagem e Hostil dá Desvantagem no teste para influenciar; Indiferente é a atitude padrão.', to: 'regras/glossario/atitude', link: 'Atitude' },
        { title: 'Perícia pela abordagem', before: 'O livro só lembrava de usar suas melhores perícias, como Enganação ou Persuasão.', now: 'Tabela Testes de Influência: Atuação para entreter, Enganação, Intimidação, Persuasão e Lidar com Animais para Feras e Monstruosidades.', to: 'regras/glossario/influenciar', link: 'Influenciar' },
        { title: 'O que usar para convencer', before: 'Traços, ideais, vínculos e defeitos do PdM, descobertos na conversa.', now: 'Os objetivos, medos e simpatias do PNJ; as tabelas de personalidade saíram dos antecedentes.', to: 'regras/jogando-o-jogo/interpretacao', link: 'Interpretação' },
      ],
    },
    {
      id: 'magia-e-descanso',
      group: 'Magia e descanso',
      items: [
        { title: 'Um espaço de magia por turno', before: 'Ao conjurar com Ação Bônus, a outra magia do turno só podia ser um truque de 1 ação.', now: 'Só um espaço de magia pode ser gasto por turno, seja qual for a ação.', to: 'regras/conjurando-magias/uma-magia-com-espaco-de-magia-por-turno', link: 'Uma magia por turno' },
        { title: 'Todos preparam magias', before: 'Bardo, Bruxo, Feiticeiro e Patrulheiro tinham magias conhecidas.', now: 'Toda classe conjuradora prepara um número fixo de magias. Muda só quando e quantas pode trocar.', to: 'regras/conjurando-magias/preparando-magias', link: 'Preparando magias' },
        { title: 'Destruição do Paladino', before: 'Golpe Divino gastava espaço de magia ao acertar, sem custar ação.', now: 'Virou a magia Destruição Divina, que custa uma Ação Bônus e tem um uso grátis por Descanso Longo.', to: 'magias/destruicao-divina', link: 'Destruição Divina' },
        { title: 'Descanso Longo', before: 'Recuperava metade do total de Dados de Vida.', now: 'Recupera todos os Dados de Vida gastos.', to: 'regras/glossario/descanso-longo', link: 'Descanso Longo' },
        { title: 'Inspiração Heroica', before: 'A inspiração dava Vantagem em uma jogada.', now: 'Permite jogar de novo qualquer dado logo depois de rolar, ficando com o novo resultado.', to: 'regras/glossario/inspiracao-heroica', link: 'Inspiração Heroica' },
        { title: 'Descanso Longo interrompido', before: 'Só 1 hora de atividade extenuante (caminhar, lutar, conjurar) obrigava a recomeçar; um descanso longo a cada 24 horas.', now: 'É interrompido por Iniciativa, magia que não seja truque, qualquer dano ou 1 hora de esforço. Se já tinha descansado 1 hora, ganha um Descanso Curto; recomeçar custa 1 hora a mais por interrupção. Entre dois Descansos Longos, 16 horas.', to: 'regras/glossario/descanso-longo', link: 'Descanso Longo' },
        { title: 'O que o Descanso Longo devolve', before: 'Todos os PV e metade dos Dados de Vida; a Exaustão caía 1 nível se houvesse comida e água.', now: 'Também devolve PV máximos e atributos reduzidos e tira 1 nível de Exaustão, sem falar em comida.', to: 'regras/glossario/descanso-longo', link: 'Descanso Longo' },
        { title: 'Descanso Curto', before: 'Pelo menos 1 hora; um Dado de Vida podia curar 0.', now: '1 hora, exige pelo menos 1 PV e é interrompido por Iniciativa, magia que não seja truque ou dano. Cada Dado de Vida cura no mínimo 1.', to: 'regras/glossario/descanso-curto', link: 'Descanso Curto' },
        { title: 'Concentração', before: 'Salvaguarda de Constituição com CD 10 ou metade do dano, o que for maior.', now: 'A mesma conta, mas a CD máxima é 30.', to: 'regras/glossario/concentracao', link: 'Concentração' },
        { title: 'Rituais', before: 'Só quem tinha uma característica de classe para isso (Bardo, Clérigo, Druida, Mago…).', now: 'Qualquer conjurador pode fazer como ritual uma magia preparada que tenha o marcador Ritual.', to: 'regras/glossario/ritual', link: 'Ritual' },
        { title: 'Áreas de efeito', before: 'Cinco formas: cone, cubo, cilindro, esfera e linha.', now: 'Seis: entra a Emanação, que sai de uma criatura ou objeto e se move junto com ele.', to: 'regras/glossario/emanacao', link: 'Emanação' },
        { title: 'Ação Bônus com gatilho', before: 'Magias de Ação Bônus eram conjuradas a qualquer momento do seu turno; só as de Reação tinham gatilho.', now: 'Algumas magias de Ação Bônus também têm gatilho, como as Destruições do Paladino, conjuradas logo depois de acertar.', to: 'regras/conjurando-magias/gatilhos-de-reacoes-e-acoes-bonus', link: 'Gatilhos' },
        { title: 'Bolsa e foco nas mãos', before: 'Uma mão livre para pegar os componentes, que podia ser a mesma dos gestos; bolsa ou foco substituíam materiais sem custo.', now: 'A Bolsa de Componentes exige mão livre, e o Foco de Conjuração precisa estar na mão, a menos que a descrição dele diga o contrário.', to: 'regras/conjurando-magias/material-m', link: 'Material (M)' },
        { title: 'Identificar magia em andamento', before: 'O Livro do Jogador não tinha regra para isso.', now: 'Ação Analisar e teste de Inteligência (Arcanismo) CD 15 para reconhecer uma magia ativa pelos efeitos.', to: 'regras/conjurando-magias/combinando-efeitos-magicos', link: 'Identificando uma magia' },
      ],
    },
  ];
  root.DND_DIFFERENCES_CLASSES = [
    {"id":"barbaro","changes":[{"level":1,"name":"Maestria em Arma","now":"Novo: usa a propriedade de maestria de algumas armas."},{"level":3,"name":"Conhecimento Primordial","now":"Novo: uma perícia a mais e, em Fúria, alguns testes de perícia podem usar Força."},{"level":7,"name":"Bote Instintivo","now":"Novo: ao entrar em Fúria, pode se mover metade do Deslocamento."},{"level":9,"name":"Golpe Brutal","before":"Crítico Brutal: dados extras de dano no acerto crítico.","now":"Troca a Vantagem do Ataque Imprudente por dano extra e um efeito no alvo."}],"subclasses":[{"from":"Caminho do Furioso","to":"Trilha do Berserker"},{"from":"Caminho do Guerreiro Totêmico","note":"Sem equivalente direto; o mais próximo é a Trilha do Coração Selvagem."},{"to":"Trilha do Coração Selvagem"},{"to":"Trilha da Árvore do Mundo"},{"to":"Trilha do Fanático"}]},
    {"id":"bardo","changes":[{"level":1,"name":"Conjuração","before":"Magias conhecidas.","now":"Prepara magias; troca uma a cada nível de Bardo."},{"level":2,"name":"Especialista","before":"Aptidão vinha no nível 3.","now":"Vem no nível 2."},{"level":7,"name":"Contra-Encantamento","before":"Canção de Proteção, no nível 6, custava uma ação.","now":"Vem no nível 7 e usa uma Reação para jogar de novo a salvaguarda contra Amedrontado ou Enfeitiçado."},{"level":20,"name":"Palavras de Criação","before":"Inspiração Superior no nível 20.","now":"Novo no nível 20; Inspiração Superior passou para o 18."}],"subclasses":[{"from":"Colégio do Conhecimento","to":"Colégio do Conhecimento"},{"from":"Colégio da Bravura","to":"Colégio da Bravura"},{"to":"Colégio da Dança"},{"to":"Colégio do Glamour"}]},
    {"id":"bruxo","changes":[{"level":1,"name":"Invocações Místicas","before":"Vinham no nível 2; a Dádiva do Pacto vinha no 3.","now":"Vêm no nível 1, e as dádivas viraram invocações (Pacto da Lâmina, da Corrente e do Tomo)."},{"level":2,"name":"Astúcia Mágica","now":"Novo: recupera espaços de Magia de Pacto com 1 minuto de meditação."},{"level":9,"name":"Contatar Patrono","now":"Novo: conjura Contato Extraplanar sem espaço para falar direto com o patrono."},{"level":1,"name":"Magia de Pacto","before":"Magias conhecidas.","now":"Prepara magias; troca uma a cada nível de Bruxo."}],"subclasses":[{"from":"A Arquifada","to":"Patrono Arquifada"},{"from":"O Corruptor","to":"Patrono Ínfero"},{"from":"O Grande Antigo","to":"Patrono Grande Antigo"},{"from":"Patrono Transcendental","note":"Fora do livro de 2024."},{"to":"Patrono Celestial"}]},
    {"id":"clerigo","changes":[{"level":1,"name":"Ordem Divina","now":"Novo: escolha entre Protetor (armas Marciais e armadura Pesada) e Taumaturgo (truque extra e bônus em Arcanismo e Religião)."},{"level":2,"name":"Canalizar Divindade","now":"Ganha Centelha Divina, que cura ou causa dano, além de Expulsar Mortos-Vivos."},{"level":5,"name":"Fulminar Mortos-Vivos","before":"Destruir Mortos-Vivos: destruía mortos-vivos de ND baixo.","now":"Causa dano Radiante aos mortos-vivos que falham contra Expulsar."},{"level":7,"name":"Golpes Abençoados","before":"O domínio dava Golpe Divino ou Conjuração Poderosa no nível 8.","now":"Vem da classe no nível 7."}],"subclasses":[{"from":"Domínio da Guerra","to":"Domínio da Guerra"},{"from":"Domínio da Luz","to":"Domínio da Luz"},{"from":"Domínio da Vida","to":"Domínio da Vida"},{"from":"Domínio da Enganação","to":"Domínio da Trapaça"},{"from":"Domínio do Conhecimento","note":"Fora do livro de 2024."},{"from":"Domínio da Natureza","note":"Fora do livro de 2024."},{"from":"Domínio da Tempestade","note":"Fora do livro de 2024."}]},
    {"id":"druida","changes":[{"level":1,"name":"Ordem Primal","now":"Novo: escolha entre Protetor (armas Marciais e armadura Média) e Xamã (truque extra e bônus em Arcanismo e Natureza)."},{"level":2,"name":"Forma Selvagem","before":"Custava uma ação.","now":"Custa uma Ação Bônus, com uma lista de formas conhecidas e PV temporários."},{"level":2,"name":"Companheiro Selvagem","now":"Novo: conjura Convocar Familiar gastando um uso de Forma Selvagem."},{"level":5,"name":"Ressurgimento Selvagem","now":"Novo: troca espaço de magia por uso de Forma Selvagem e vice-versa."}],"subclasses":[{"from":"Círculo da Terra","to":"Círculo da Terra"},{"from":"Círculo da Lua","to":"Círculo da Lua"},{"to":"Círculo das Estrelas"},{"to":"Círculo do Mar"}]},
    {"id":"feiticeiro","changes":[{"level":1,"name":"Feitiçaria Inata","now":"Novo: por 1 minuto, +1 na CD das magias e Vantagem nos ataques mágicos."},{"level":1,"name":"Conjuração","before":"Magias conhecidas.","now":"Prepara magias; troca uma a cada nível de Feiticeiro."},{"level":5,"name":"Restauração Feiticeira","now":"Novo: recupera pontos de feitiçaria num Descanso Curto."},{"level":20,"name":"Apoteose Arcana","now":"Uma opção de Metamagia por turno sem gastar pontos durante a Feitiçaria Inata."}],"subclasses":[{"from":"Linhagem Dracônica","to":"Feitiçaria Dracônica"},{"from":"Magia Selvagem","to":"Feitiçaria Selvagem"},{"to":"Feitiçaria Aberrante"},{"to":"Feitiçaria Mecânica"}]},
    {"id":"guardiao","changes":[{"level":1,"name":"Inimigo Favorito","before":"Patrulheiro: +2 de dano e vantagem em testes contra um tipo de criatura.","now":"A magia Marca do Predador fica sempre preparada e pode ser conjurada sem espaço algumas vezes por Descanso Longo."},{"level":1,"name":"Conjuração","before":"Começava no nível 2, com magias conhecidas.","now":"Começa no nível 1 e prepara magias."},{"level":2,"name":"Explorador Hábil","before":"Explorador Natural.","now":"Especialização em uma perícia e dois idiomas."},{"level":1,"name":"Maestria em Arma","now":"Novo: usa a propriedade de maestria de algumas armas."}],"subclasses":[{"from":"Conclave do Caçador","to":"Caçador"},{"from":"Conclave da Besta","to":"Senhor das Feras"},{"from":"Conclave do Rastreador Subterrâneo","to":"Vigilante das Sombras"},{"to":"Andarilho Feérico"}]},
    {"id":"guerreiro","changes":[{"level":1,"name":"Estilo de Luta","before":"Estilos eram parte da classe.","now":"Viraram talentos de Estilo de Luta."},{"level":2,"name":"Mente Tática","now":"Novo: gasta um uso de Recuperar Fôlego para somar 1d10 a um teste de atributo que falhou."},{"level":1,"name":"Recuperar Fôlego","before":"Retomar o Fôlego, um uso por descanso.","now":"Mais usos conforme o nível."},{"level":9,"name":"Mestre Tático","now":"Novo: troca a maestria da arma por Empurrar, Drenar ou Lentidão naquele ataque."},{"level":13,"name":"Ataques Estudados","now":"Novo: depois de errar, tem Vantagem no próximo ataque contra o mesmo alvo."}],"subclasses":[{"from":"Campeão","to":"Campeão"},{"from":"Mestre de Batalha","to":"Mestre da Batalha"},{"from":"Cavaleiro Arcano","to":"Cavaleiro Místico"},{"to":"Combatente Psíquico"}]},
    {"id":"ladino","changes":[{"level":1,"name":"Maestria em Arma","now":"Novo: usa a propriedade de maestria de algumas armas."},{"level":3,"name":"Mira Firme","now":"Novo: com uma Ação Bônus, tem Vantagem no próximo ataque se não se moveu no turno."},{"level":5,"name":"Golpe Astuto","now":"Novo: troca dados do Ataque Furtivo por efeitos, como Envenenar, Tropeço ou Retirada."},{"level":14,"name":"Golpes Sujos","now":"Novo: mais efeitos para o Golpe Astuto."}],"subclasses":[{"from":"Ladrão","to":"Ladrão"},{"from":"Assassino","to":"Assassino"},{"from":"Trapaceiro Arcano","to":"Trapaceiro Arcano"},{"to":"Adaga Espiritual"}]},
    {"id":"mago","changes":[{"level":2,"name":"Acadêmico","now":"Novo: Especialização em uma perícia de conhecimento."},{"level":5,"name":"Memorizar Magia","now":"Novo: troca uma magia preparada num Descanso Curto."},{"level":3,"name":"Subclasse de Mago","before":"Tradição Arcana no nível 2, uma para cada uma das oito escolas.","now":"Subclasse no nível 3; quatro no livro."}],"subclasses":[{"from":"Escola de Abjuração","to":"Abjurador"},{"from":"Escola de Adivinhação","to":"Adivinhador"},{"from":"Escola de Evocação","to":"Evocador"},{"from":"Escola de Ilusão","to":"Ilusionista"},{"from":"Escola de Conjuração","note":"Fora do livro de 2024."},{"from":"Escola de Encantamento","note":"Fora do livro de 2024."},{"from":"Escola de Necromancia","note":"Fora do livro de 2024."},{"from":"Escola de Transmutação","note":"Fora do livro de 2024."}]},
    {"id":"monge","changes":[{"level":2,"name":"Foco do Monge","before":"Chi e pontos de chi.","now":"Foco do Monge e Pontos de Foco (Defesa Paciente, Passo do Vento, Torrente de Golpes)."},{"level":2,"name":"Metabolismo Incomum","now":"Novo: ao jogar Iniciativa, recupera os Pontos de Foco e alguns PV, uma vez por Descanso Longo."},{"level":3,"name":"Defletir Ataques","before":"Defletir Projéteis: só ataques à distância.","now":"Vale também para ataques corpo a corpo."},{"level":13,"name":"Defletir Energia","now":"Novo: Defletir Ataques vale contra qualquer tipo de dano."}],"subclasses":[{"from":"Caminho da Mão Aberta","to":"Combatente da Mão Espalmada"},{"from":"Caminho da Sombra","to":"Combatente das Sombras"},{"from":"Caminho dos Quatro Elementos","to":"Combatente dos Elementos"},{"to":"Combatente da Misericórdia"}]},
    {"id":"paladino","changes":[{"level":1,"name":"Mãos Consagradas","before":"Cura pelas Mãos, com uma ação.","now":"Com uma Ação Bônus."},{"level":2,"name":"Destruição do Paladino","before":"Golpe Divino: gastava espaço ao acertar, sem custar ação.","now":"A magia Destruição Divina, com Ação Bônus e um uso grátis por Descanso Longo."},{"level":1,"name":"Conjuração","before":"Começava no nível 2.","now":"Começa no nível 1."},{"level":9,"name":"Repudiar Inimigos","now":"Novo: uso de Canalizar Divindade para subjugar inimigos com temor."},{"level":11,"name":"Golpes Radiantes","before":"Destruição Divina Aprimorada.","now":"Nome novo; o efeito é parecido (1d8 Radiante a mais)."}],"subclasses":[{"from":"Juramento de Devoção","to":"Juramento da Devoção"},{"from":"Juramento dos Anciões","to":"Juramento dos Anciões"},{"from":"Juramento de Vingança","to":"Juramento de Vingança"},{"to":"Juramento da Glória"}]},
  ];
  // espécies: `to` é o id da espécie 5.5; `trait: true` quando `name` é um traço do catálogo
  root.DND_DIFFERENCES_SPECIES = [
    {"to":"aasimar","changes":[{"name":"Resistência Celestial","trait":true,"now":"Resistência a dano Necrótico e Radiante."},{"name":"Mãos Curativas","trait":true,"now":"Cura d4s iguais ao Bônus de Proficiência, uma vez por Descanso Longo."},{"name":"Revelação Celestial","trait":true,"now":"No nível 3: Asas Celestiais, Manto Necrótico ou Transfiguração Radiante."}]},
    {"from":"Anão (da Colina e da Montanha)","to":"anao","changes":[{"name":"Deslocamento","before":"7,5 m.","now":"9 m."},{"name":"Visão no Escuro","trait":true,"before":"18 m.","now":"36 m."},{"name":"Tenacidade Anã","trait":true,"before":"Só do Anão da Colina.","now":"Todo anão: +1 PV máximo por nível."},{"name":"Conhecimento de Pedras","trait":true,"before":"Especialização em Rochas: bônus em História sobre trabalhos em pedra.","now":"Sismiconsciência de 18 m com uma Ação Bônus, usos iguais ao Bônus de Proficiência."},{"name":"Armas e armaduras","before":"Machados e martelos; o Anão da Montanha também tinha armadura leve e média.","now":"Não dá mais."}]},
    {"from":"Draconato","to":"draconato","changes":[{"name":"Ataque de Sopro","trait":true,"before":"Arma de Sopro: custava uma ação, 2d6, uma vez por descanso.","now":"Substitui um ataque da ação Atacar; 1d10 que sobe até 4d10; usos iguais ao Bônus de Proficiência."},{"name":"Visão no Escuro","trait":true,"before":"Não tinha.","now":"18 m."},{"name":"Voo Dracônico","trait":true,"now":"Novo: no nível 5, asas por 10 minutos."}]},
    {"from":"Elfo (Alto Elfo, da Floresta e Drow)","to":"elfo","changes":[{"name":"Linhagem Élfica","trait":true,"before":"Sub-raças com traços diferentes: o Alto Elfo tinha um truque, e o Drow, magias nos níveis 3 e 5.","now":"Linhagens Alto Elfo, Drow ou Elfo Silvestre, todas com magias nos níveis 1, 3 e 5."},{"name":"Sentidos Aguçados","trait":true,"before":"Proficiência em Percepção.","now":"Intuição, Percepção ou Sobrevivência, à escolha."},{"name":"Transe","trait":true,"before":"Meditava 4 horas em vez de dormir.","now":"Completa um Descanso Longo em 4 horas."}]},
    {"from":"Gnomo (da Floresta e das Rochas)","to":"gnomo","changes":[{"name":"Deslocamento","before":"7,5 m.","now":"9 m."},{"name":"Astúcia de Gnomo","trait":true,"before":"Esperteza Gnômica: Vantagem nessas salvaguardas só contra magia.","now":"Vantagem em todas as salvaguardas de Inteligência, Sabedoria e Carisma."},{"name":"Linhagem Gnômica","trait":true,"before":"Sub-raças da Floresta e das Rochas.","now":"Linhagens do Bosque ou das Rochas, com truques e magias."}]},
    {"to":"golias","changes":[{"name":"Deslocamento","now":"10,5 m."},{"name":"Ancestralidade Gigante","trait":true,"now":"Um poder de gigante (seis opções), usos iguais ao Bônus de Proficiência."},{"name":"Forma Grande","trait":true,"now":"No nível 5, fica Grande por 10 minutos."}]},
    {"from":"Humano (e a variante)","to":"humano","changes":[{"name":"Atributos","before":"+1 em todos; na variante, +1 em dois, uma perícia e um talento.","now":"Nenhum aumento; os atributos vêm do antecedente."},{"name":"Versátil","trait":true,"before":"Talento só na variante, uma regra opcional.","now":"Todo humano ganha um talento de Origem."},{"name":"Eficiente","trait":true,"now":"Novo: Inspiração Heroica a cada Descanso Longo."},{"name":"Tamanho","before":"Médio.","now":"Médio ou Pequeno, à escolha."}]},
    {"from":"Meio-Orc","to":"orc","changes":[{"name":"Vigor Implacável","trait":true,"before":"Resistência Implacável.","now":"Mesmo efeito: fica com 1 PV, uma vez por Descanso Longo."},{"name":"Pico de Adrenalina","trait":true,"now":"Novo: Correr como Ação Bônus e ganhar PV temporários."},{"name":"Visão no Escuro","trait":true,"before":"18 m.","now":"36 m."},{"name":"Perdeu","before":"Ameaçador (Intimidação) e Ataques Selvagens.","now":"Não tem mais."}]},
    {"from":"Halfling (Pés-Leves e Robusto)","to":"pequenino","changes":[{"name":"Nome","before":"Halfling.","now":"Pequenino."},{"name":"Deslocamento","before":"7,5 m.","now":"9 m."},{"name":"Sorte","trait":true,"before":"Sortudo.","now":"Mesmo efeito, com o nome Sorte."},{"name":"Furtividade Natural","trait":true,"before":"Só do Pés-Leves.","now":"Todo pequenino."}]},
    {"from":"Tiefling","to":"tiferino","changes":[{"name":"Nome","before":"Tiefling.","now":"Tiferino."},{"name":"Legado Ínfero","trait":true,"before":"Legado Infernal, com resistência a fogo.","now":"Três legados: Abissal, Ctônico ou Infernal, cada um com resistência e magias próprias."},{"name":"Tamanho","before":"Médio.","now":"Médio ou Pequeno, à escolha."}]},
    {"from":"Meio-Elfo","note":"Fora do livro de 2024. Use Elfo ou Humano, ou a raça antiga pela regra de livros antigos."},
  ];
  // antecedentes: `to` é o id do antecedente 5.5; `like` quando não há um com o mesmo nome e o 5.5 indicado é o mais parecido
  root.DND_DIFFERENCES_BACKGROUNDS = {
    "rules": [
      {
        "title": "Atributos",
        "before": "O antecedente não mexia em atributo; o aumento vinha da raça.",
        "now": "Lista três atributos: +2 em um e +1 em outro, ou +1 nos três."
      },
      {
        "title": "Talento de Origem",
        "before": "Uma característica de interpretação, como Abrigo dos Fiéis ou Patente Militar.",
        "now": "Um Talento de Origem, como Alerta, Sortudo ou Vigoroso."
      },
      {
        "title": "Ferramenta",
        "before": "De nenhuma a duas ferramentas, conforme o antecedente.",
        "now": "Sempre uma ferramenta."
      },
      {
        "title": "Idiomas",
        "before": "Alguns davam idiomas (Acólito e Sábio, dois).",
        "now": "Não dão mais; os idiomas vêm da criação do personagem."
      },
      {
        "title": "Equipamento",
        "before": "Um pacote fixo de itens.",
        "now": "Escolha A (os itens) ou B (50 PO)."
      },
      {
        "title": "Personalidade",
        "before": "Tabelas de traços, ideais, vínculos e defeitos em cada antecedente.",
        "now": "Saíram dos antecedentes."
      }
    ],
    "list": [
      {
        "from": "Acólito",
        "skills": [
          "Intuição",
          "Religião"
        ],
        "to": "acolito"
      },
      {
        "from": "Artesão de Guilda",
        "skills": [
          "Intuição",
          "Persuasão"
        ],
        "to": "artesao"
      },
      {
        "from": "Artista",
        "skills": [
          "Acrobacia",
          "Atuação"
        ],
        "to": "artista"
      },
      {
        "from": "Charlatão",
        "skills": [
          "Enganação",
          "Prestidigitação"
        ],
        "to": "charlatao"
      },
      {
        "from": "Criminoso",
        "skills": [
          "Enganação",
          "Furtividade"
        ],
        "to": "criminoso"
      },
      {
        "from": "Eremita",
        "skills": [
          "Medicina",
          "Religião"
        ],
        "to": "eremita"
      },
      {
        "to": "escriba"
      },
      {
        "from": "Herói do Povo",
        "skills": [
          "Adestrar Animais",
          "Sobrevivência"
        ],
        "to": "fazendeiro",
        "like": true
      },
      {
        "to": "guarda"
      },
      {
        "from": "Forasteiro",
        "skills": [
          "Atletismo",
          "Sobrevivência"
        ],
        "to": "guia",
        "like": true
      },
      {
        "from": "Marinheiro",
        "skills": [
          "Atletismo",
          "Percepção"
        ],
        "to": "marinheiro"
      },
      {
        "from": "Mercador de Guilda (variante do Artesão de Guilda)",
        "skills": [
          "Intuição",
          "Persuasão"
        ],
        "to": "mercador",
        "like": true
      },
      {
        "from": "Nobre",
        "skills": [
          "História",
          "Persuasão"
        ],
        "to": "nobre"
      },
      {
        "from": "Órfão",
        "skills": [
          "Furtividade",
          "Prestidigitação"
        ],
        "to": "andarilho",
        "like": true
      },
      {
        "from": "Sábio",
        "skills": [
          "Arcanismo",
          "História"
        ],
        "to": "sabio"
      },
      {
        "from": "Soldado",
        "skills": [
          "Atletismo",
          "Intimidação"
        ],
        "to": "soldado"
      }
    ]
  };
  // magias: as 361 do livro de 2014 (Biblioteca Élfica) comparadas com o catálogo; `renamed` é [nome 5.0, nome 5.5], ligadas por círculo e efeito
  root.DND_DIFFERENCES_SPELLS = {"total5":361,"same":257,"renamed":[["Estabilizar","Acudir os Moribundos"],
    ["Amizade","Amigos"],
    ["Druidismo","Arte Druídica"],
    ["Espirro Ácido","Bolha Ácida"],
    ["Ataque Certeiro","Golpe Certeiro"],
    ["Globos de Luz","Luzes Dançantes"],
    ["Prestidigitação","Prestidigitação Arcana"],
    ["Rajada Mística","Raio Místico"],
    ["Consertar","Reparar"],
    ["Toque Arrepiante","Toque Necrótico"],
    ["Zombaria Viciosa","Zombaria Perversa"],
    ["Bruxaria","Danação"],
    ["Destruição Lancinante","Destruição Cauterizante"],
    ["Destruição Trovejante","Destruição Estrondosa"],
    ["Detectar o Bem e Mal","Detectar o Bem e o Mal"],
    ["Constrição","Emaranhar"],
    ["Auxílio Divino","Favor Divino"],
    ["Riso Histérico de Tasha","Gargalhada Nefasta de Tasha"],
    ["Área Escorregadia","Graxa"],
    ["Identificação","Identificar"],
    ["Marca do Caçador","Marca do Predador"],
    ["Orbe Cromática","Orbe Cromático"],
    ["Passos Longos","Passos Largos"],
    ["Proteção contra o Bem e Mal","Proteção Contra o Bem e o Mal"],
    ["Purificar Alimentos","Purificar Alimentos e Bebidas"],
    ["Raio Guiador","Raio Guia"],
    ["Raio Adoecente","Raio Nauseante"],
    ["Repreensão Infernal","Repreensão Diabólica"],
    ["Recuo Acelerado","Retirada Acelerada"],
    ["Vitalidade Falsa","Vitalidade Vazia"],
    ["Aprimorar Habilidade","Aprimorar Atributo"],
    ["Ajuda","Auxílio"],
    ["Truque de Corda","Corda Extradimensional"],
    ["Marca da Punição","Destruição Radiante"],
    ["Patas de Aranha","Escalada de Aranha"],
    ["Força Fantasmagórica","Força Espectral"],
    ["Oração Curativa","Oração de Cura"],
    ["Imobilizar Pessoa","Paralisar Pessoa"],
    ["Passos Sem Pegadas","Passo Sem Rastro"],
    ["Pele de Árvore","Pele-Casca"],
    ["Sentido Bestial","Sentido Feral"],
    ["Nublar","Turvar"],
    ["Vínculo Protetor","Vínculo de Proteção"],
    ["Andar na Água","Caminhar Sobre as Águas"],
    ["Velocidade","Celeridade"],
    ["Contramágica","Contramagia"],
    ["Ampliar Plantas","Crescimento de Plantas"],
    ["Criar Alimentos","Criar Comida e Água"],
    ["Falar com os Mortos","Falar com Mortos"],
    ["Flecha Relampejante","Flecha Relâmpago"],
    ["Glifo de Vigilância","Glifo de Proteção"],
    ["Espíritos Guardiões","Guardiões Espirituais"],
    ["Dificultar Detecção","Indetectável"],
    ["Conjurar Animais","Invocar Animais"],
    ["Conjurar Rajada","Invocar Barragem"],
    ["Idiomas","Línguas"],
    ["Névoa Fétida","Nuvem Fétida"],
    ["Pequena Cabana de Leomund","Pequeno Refúgio de Leomund"],
    ["Enviar Mensagem","Remeter"],
    ["Forjar Morte","Simular Morte"],
    ["Controlar a Água","Controlar Água"],
    ["Guardião da Fé","Defensor da Fé"],
    ["Destruição Estonteante","Destruição Atordoante"],
    ["Dominar Besta","Dominar Fera"],
    ["Escudo de Fogo","Escudo Ardente"],
    ["Conjurar Elementais Menores","Invocar Elementais Menores"],
    ["Conjurar Seres da Floresta","Invocar Seres da Floresta"],
    ["Pele de Pedra","Pele-Rocha"],
    ["Metamorfose","Polimorfia"],
    ["Adivinhação","Presságio"],
    ["Tempestade de Gelo","Tempestade Glacial"],
    ["Terreno Alucinógeno","Terreno Alucinatório"],
    ["Vinha Esmagadora","Vinha Agarradora"],
    ["Círculo de Teletransporte","Círculo de Teleporte"],
    ["Praga","Contágio"],
    ["Dissipar o Bem e Mal","Dissipar o Bem e o Mal"],
    ["Conjurar Elemental","Invocar Elemental"],
    ["Conjurar Saraivada","Invocar Saraivada"],
    ["Conhecimento Lendário","Lendas e Histórias"],
    ["Imobilizar Monstro","Paralisar Monstro"],
    ["Caminhar em Árvores","Passo Arbóreo"],
    ["Reencarnação","Reencarnar"],
    ["Telecinésia","Telecinese"],
    ["Aliado Planar","Aliado Extraplanar"],
    ["Carne para Pedra","De Carne para Pedra"],
    ["Conjurar Fada","Invocar Feérico"],
    ["Ataque Visual","Mau Olhado"],
    ["Doença Plena","Moléstia"],
    ["Palavra de Recordação","Palavra de Regresso"],
    ["Portal Arcano","Portais Arcanos"],
    ["Recipiente Arcano","Receptáculo Arcano"],
    ["Teletransporte por Árvores","Transporte via Plantas"],
    ["Bola de Fogo Controlável","Bola de Fogo Adiável"],
    ["Prisão de Energia","Cárcere de Energia"],
    ["Conjurar Celestial","Invocar Celestial"],
    ["Miragem","Miragem Arcana"],
    ["Palavra Divina","Palavra Sagrada"],
    ["Isolamento","Refugiar"],
    ["Teletransporte","Teleporte"],
    ["Viagem Planar","Transição Planar"],
    ["Enfraquecer Intelecto","Suplício"],
    ["Alterar Forma","Metamorfose"],
    ["Metamorfose Verdadeira","Polimorfia Total"]],"removed":[{"name":"Palavra de Poder Curar","note":"Fora do livro de 2024."}],"added":["Badalar Fúnebre","Elementalismo","Explosão Elemental","Fagulha Estelar","Palavra de Radiância","Talho Mental","Trovão","Destruição Divina","Faca de Gelo","Espinho Mental","Invocar Fera","Sopro de Dragão","Vigor Arcano","Convocar Feérico","Invocar Morto-Vivo","Convocar Elemental","Enfeitiçar Monstro","Esfera Vitriólica","Fonte do Luar","Invocar Aberração","Invocar Constructo","Convocar Celestial","Estática Sináptica","Golpe de Arço","Invocar Dragão","Presença Régia de Yolande","Tempestade Radiante de Jallarzi","Caldeirão Borbulhante de Tasha","Invocar Ínfero","Palavra de Poder: Fortificar","Palavra de Poder: Salvar"]};
  // talentos: os 42 do livro de 2014 (Biblioteca Élfica) → nome no catálogo de 2024 (`to` ausente = saiu do livro)
  root.DND_DIFFERENCES_FEATS = {"rules":[{"title":"Parte da regra","before":"Talentos eram uma regra opcional, no lugar do aumento de atributo.","now":"Todo personagem ganha talentos: um de Origem no nível 1 e outros nos níveis de aumento de atributo."},
    {"title":"Quatro categorias","before":"Uma lista só.","now":"Origem (nível 1), Geral (nível 4 em diante), Estilo de Luta e Dádiva Épica (nível 19)."},
    {"title":"Atributo em todo talento Geral","before":"Só alguns davam +1 em atributo.","now":"Todo talento Geral dá +1 em atributo, além do benefício."},
    {"title":"Aumento no Valor de Atributo","before":"Característica de classe.","now":"É um talento Geral; nos níveis de aumento você escolhe ele ou outro talento."},
    {"title":"Estilos de Luta","before":"Opções dentro da característica de classe.","now":"Talentos de Estilo de Luta, que qualquer um com a característica pode escolher."}],"list":[{"from":"Adepto Elemental","to":"Adepto Elemental"},
    {"from":"Adepto Marcial","note":"Fora do livro de 2024; as manobras ficaram com o Mestre da Batalha."},
    {"from":"Alerta","to":"Alerta"},
    {"from":"Ambidestro","to":"Especialista Ambidestro"},
    {"from":"Atacante Bestial","to":"Atacante Selvagem"},
    {"from":"Atirador Aguçado","to":"Mestre-Atirador"},
    {"from":"Atirador de Magia","to":"Atirador Arcano"},
    {"from":"Atleta","to":"Atleta"},
    {"from":"Ator","to":"Ator"},
    {"from":"Combatente Montado","to":"Combatente Montado"},
    {"from":"Conjurador de Guerra","to":"Conjurador Bélico"},
    {"from":"Conjurador de Ritual","to":"Conjurador Ritualista"},
    {"from":"Curandeiro","to":"Curandeiro"},
    {"from":"Duelista Defensivo","to":"Duelista Defensivo"},
    {"from":"Especialista em Besta","to":"Especialista em Besta"},
    {"from":"Especialista em Briga","to":"Valentão de Taverna"},
    {"from":"Explorador de Cavernas","note":"Fora do livro de 2024."},
    {"from":"Imobilizador","to":"Imobilizador"},
    {"from":"Iniciado em Magia","to":"Iniciado em Magia"},
    {"from":"Investida Poderosa","to":"Agressor"},
    {"from":"Líder Inspirador","to":"Líder Inspirador"},
    {"from":"Maestria em Arma de Haste","to":"Mestre em Armas de Haste"},
    {"from":"Maestria em Armadura Média","to":"Mestre em Armaduras Médias"},
    {"from":"Maestria em Armadura Pesada","to":"Mestre em Armaduras Pesadas"},
    {"from":"Matador de Conjuradores","to":"Exterminador de Conjuradores"},
    {"from":"Mente Afiada","to":"Mente Aguçada"},
    {"from":"Mestre de Armas","to":"Mestre das Armas","note":"Dava proficiência com quatro armas; agora dá a maestria de uma arma. A proficiência ficou com Treinamento com Armas Marciais."},
    {"from":"Mestre de Armas Grandes","to":"Mestre em Armas Grandes"},
    {"from":"Mestre de Escudo","to":"Mestre em Escudos"},
    {"from":"Mobilidade","to":"Velocista"},
    {"from":"Observador","to":"Analítico"},
    {"from":"Perito","to":"Habilidoso"},
    {"from":"Poliglota","note":"Fora do livro de 2024."},
    {"from":"Proteção Leve","to":"Especialista em Armaduras Leves"},
    {"from":"Proteção Moderada","to":"Especialista em Armaduras Médias"},
    {"from":"Proteção Pesada","to":"Especialista em Armaduras Pesadas"},
    {"from":"Resiliente","to":"Resiliente"},
    {"from":"Resistente","to":"Resistente"},
    {"from":"Robusto","to":"Vigoroso"},
    {"from":"Sentinela","to":"Sentinela"},
    {"from":"Sorrateiro","to":"Sorrateiro"},
    {"from":"Sortudo","to":"Sortudo"}]};
  // equipamento: tabelas de Armas e Armaduras do livro de 2014 (Biblioteca Élfica) comparadas com o catálogo; `weapons` só tem as que mudaram
  root.DND_DIFFERENCES_EQUIPMENT = {"rules":[{"title":"Maestria em armas","before":"Armas tinham só dano e propriedades.","now":"Toda arma tem uma propriedade de maestria (Afligir, Drenar, Trespassar…), usada por quem tem Maestria em Armas ou o talento Mestre das Armas.","href":"equipamento/propriedades"},
    {"title":"Alcance e Extensão","before":"\"Alcance\" era a arma que ataca a 3 metros; \"distância\" era o alcance de arremesso e munição.","now":"Essa propriedade se chama Extensão; \"Alcance\" passou a ser a distância de arremesso e munição.","href":"equipamento/propriedades"},
    {"title":"Munição com tipo","before":"Munição (distância 24/96).","now":"Munição (Alcance 24/96; Flecha): cada arma diz se usa Flecha, Virote, Bala ou Agulha.","href":"equipamento/armas"},
    {"title":"Armas de fogo no livro","before":"Não estavam nas tabelas do Livro do Jogador.","now":"Mosquete e Pistola são armas Marciais à distância.","href":"equipamento/armas"},
    {"title":"Ferramentas","before":"A proficiência somava o bônus no teste; o livro não dizia o atributo.","now":"Cada ferramenta tem atributo, usos com CD e uma lista de itens que ela fabrica.","href":"equipamento/ferramentas"},
    {"title":"Pacotes viraram kits","before":"Pacotes de equipamento numa lista à parte (de Aventureiro, de Explorador, de Estudioso…).","now":"São itens do Equipamento de Aventura: Kit de Aventureiro, Kit de Explorador de Masmorras, Kit de Erudito…","href":"equipamento/aventura"}],"weapons":[{"from":"Bordão","to":"Cajado"},
    {"from":"Foice Curta","to":"Foice"},
    {"from":"Porrete","to":"Clava"},
    {"from":"Beste Leve","to":"Besta Leve"},
    {"from":"Lança de Montaria","to":"Lança de Montaria","note":"Dano 1d12 → 1d10; passa a ser Pesada e de Duas Mãos (a menos que você esteja montado)."},
    {"from":"Picareta de Guerra","to":"Picareta de Guerra","note":"Ganha Versátil (1d10)."},
    {"from":"Tridente","to":"Tridente","note":"Dano 1d6 → 1d8; Versátil (1d8) → Versátil (1d10)."},
    {"from":"Rede","note":"Saiu da tabela de armas; virou Equipamento de Aventura, arremessada no lugar de um ataque."}],"sameWeapons":29,"newWeapons":["Mosquete","Pistola"],"armor":[{"from":"Acolchoada","to":"Armadura Acolchoada"},
    {"from":"Couro","to":"Armadura de Couro"},
    {"from":"Couro Batido","to":"Armadura de Couro Batido"},
    {"from":"Gibão de Peles","to":"Gibão de Pele"},
    {"from":"Camisão de Malha","to":"Cota de Malha Parcial"},
    {"from":"Brunea","to":"Loriga de Escamas"},
    {"from":"Peitoral","to":"Couraça Peitoral"},
    {"from":"Meia-Armadura","to":"Armadura de Placas Parcial"},
    {"from":"Cota de Anéis","to":"Cota de Anéis"},
    {"from":"Cota de Malha","to":"Cota de Malha"},
    {"from":"Cota de Talas","to":"Armadura de Tala"},
    {"from":"Placas","to":"Armadura de Placas"},
    {"from":"Escudo","to":"Escudo"}]};
  // condições: Apêndice A do livro de 2014 (Biblioteca Élfica) × glossário de 2024; `to` é o id da condição no glossário; `same` só mudaram de redação
  root.DND_DIFFERENCES_CONDITIONS = {"list":[{"from":"Exaustão","to":"exaustao","before":"Seis níveis com efeitos diferentes: desvantagem em testes, metade do deslocamento, desvantagem em ataques e salvaguardas, metade dos PV máximos, deslocamento 0, morte. O descanso longo tirava 1 nível se houvesse comida e água.","now":"Cada nível tira 2 de todo Teste de D20 e 1,5 metro do Deslocamento; no nível 6 você morre. O Descanso Longo tira 1 nível."},
    {"from":"Agarrado","to":"imobilizado","before":"Agarrado: deslocamento 0; terminava se quem agarrou ficasse incapacitado ou fosse afastado.","now":"Imobilizado: deslocamento 0, Desvantagem em ataques contra qualquer alvo que não seja o imobilizador, e ele pode arrastar você (cada metro custa 1 metro a mais)."},
    {"from":"Impedido","to":"contido","before":"Impedido: deslocamento 0, ataques contra têm vantagem e os seus têm desvantagem, desvantagem em salvaguardas de Destreza.","now":"Contido: os mesmos efeitos com o nome novo."},
    {"from":"Incapacitado","to":"incapacitado","before":"Não podia realizar ações ou reações.","now":"Também não pode usar Ação Bônus nem falar, perde a Concentração e tem Desvantagem na Iniciativa."},
    {"from":"Atordoado","to":"atordoado","before":"Incapacitado, não podia se mover e só falava hesitante.","now":"Incapacitado (então não fala); o texto não impede mais de se mover. Falhas em Força e Destreza e ataques com Vantagem continuam."},
    {"from":"Invisível","to":"invisivel","before":"Impossível de ver sem magia; contava como escuridão densa para se esconder; ataques contra com desvantagem e os seus com vantagem.","now":"Vantagem na Iniciativa; efeitos que exigem ver o alvo não o afetam; os ataques com Vantagem e Desvantagem não valem contra quem consegue vê-lo."},
    {"from":"Petrificado","to":"petrificado","before":"Imune a veneno e doenças (os que já tinha ficavam suspensos).","now":"Imunidade à condição Envenenado e Deslocamento 0; o texto não fala mais de doenças."}],"same":["Amedrontado","Caído","Cego","Enfeitiçado","Envenenado","Inconsciente","Paralisado","Surdo"]};
})(typeof window !== 'undefined' ? window : globalThis);

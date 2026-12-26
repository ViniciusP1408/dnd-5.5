/*
 * Cena de Despertar (25/12): pedido do usuário, "faça com o jin mas procure as falas dubladas em pt br para usarmos
 * no site quero o audio da fala". Protótipo: só o Jin (arma Vajra). Segue o modo de efeitos da ficha (DND_VFX):
 * Completo anima, Reduzido mostra o quadro parado, Desligado não mostra nem toca. Como os outros efeitos, não
 * bloqueia cliques; um clique ou tecla encerra a cena. O áudio é um arquivo que o usuário põe em sounds/falas/;
 * sem o arquivo, a cena aparece muda.
 */
(function (root) {
  'use strict';
  const F = 'sounds/falas/';
  // fala = texto da página <Nome>/Falas da wiki para o mesmo arquivo de áudio
  const CENAS = {
    vajra: {
      tema: 'jin',
      arte: 'images/despertar/jin-despertar.png',
      video: 'images/despertar/Jin-Despertar-Video.mp4', // tocado sem som: quem fala é o áudio da fala // arte grande, se o usuário puser; senão, o retrato
      fala: 'O caminho do guerreiro nunca tem fim.',
      audio: F + 'Jin4_Voice_GameEnd_2.ogg',
      golpes: { 'punhos-ceu-terra': { fala: 'Queime energia, eleve ao máximo o meu poder!', audio: F + 'Jin4_Voice_GameStart_2.ogg' } },
    },
    soluna: {
      tema: 'sieg',
      fala: 'Mostre-me seu poder, ao combate!',
      audio: F + 'Sieg3_Voice_GameStart1.ogg',
      arte: 'images/despertar/sieghart-despertar.png',
      video: 'images/despertar/Sieghart-Despertar-Video.mp4',
    },
    ceifadora: {
      tema: 'dio',
      fala: 'O selo foi quebrado.',
      audio: F + 'DIO3_Voice_Devil_Start.ogg',
      arte: 'images/despertar/dio-despertar.png',
      video: 'images/despertar/Dio-Despertar-Video.mp4',
    },
    nodachi: { tema: 'lass', fala: 'Você não pode vencer a escuridão dentro de mim.', audio: F + 'Lass_Você_não_pode_vencer_a_escuridão_dentro_de_mim.ogg' },
    grandark: { tema: 'zero', fala: 'Meu... nome é... Zero!', audio: F + 'Voice_ZERO2_END.ogg' },
    tyrfing: { tema: 'ronan', fala: 'Toda a glória para o Reino de Canaban!', audio: F + 'Voice_ronan_game_start_1.ogg' },
  };

  // desenho de cada personagem, por trás do retrato (SVG fixo, sem dado do usuário)
  const traco = (cls, d) => '<path class="' + cls + '" pathLength="100" d="' + d + '"/>';
  const svg = (viewBox, corpo, ajuste) => '<svg class="desp__arte" viewBox="' + viewBox + '" preserveAspectRatio="' + (ajuste || 'none') + '">' + corpo + '</svg>';
  const SERPENTE = 'M-40 330 C 140 420, 230 120, 420 210 S 640 380, 750 220 S 880 40, 1040 90';
  const FOICE = 'M 120 380 C 80 60, 640 -80, 920 180';
  const ARTE = {
    // Jin: rastro de fogo em serpente
    jin: () => svg('0 0 1000 400', traco('desp__rastro', SERPENTE) + traco('desp__rastro desp__nucleo', SERPENTE)),
    // Sieghart: o corte em cruz do Sol e da Lua
    sieg: () => svg('0 0 1000 400', traco('desp__risco desp__foice', 'M 80 20 L 920 380') + traco('desp__risco desp__foice desp__nucleo', 'M 920 20 L 80 380')),
    // Dio: o arco da foice
    dio: () => svg('0 0 1000 400', traco('desp__risco desp__foice', FOICE) + traco('desp__risco desp__foice desp__nucleo', FOICE)),
    // Lass: cortes cruzados
    lass: () =>
      svg(
        '0 0 1000 400',
        ['M 40 40 L 960 340', 'M 930 20 L 90 380', 'M -20 220 L 1020 150', 'M 200 400 L 780 0']
          .map((d, i) => '<path class="desp__risco desp__corte" style="animation-delay:' + (0.15 + i * 0.22).toFixed(2) + 's" pathLength="100" d="' + d + '"/>')
          .join('')
      ),
    // Zero: espinhos da Grandark saindo do chão
    zero: () =>
      svg(
        '0 0 1000 400',
        [[60, 210], [160, 120], [250, 290], [370, 160], [500, 340], [630, 150], [750, 280], [850, 130], [950, 230]]
          .map(([x, h], i) => '<polygon class="desp__espinho" style="animation-delay:' + (((i * 5) % 9) * 0.07).toFixed(2) + 's" points="' + (x - 45) + ',400 ' + (x + (i % 2 ? 18 : -18)) + ',' + (400 - h) + ' ' + (x + 45) + ',400"/>')
          .join('')
      ),
    // Ronan: círculo de runas e espadas de luz
    ronan: () =>
      svg(
        '-200 -200 400 400',
        '<g class="desp__circulo"><circle r="180"/><circle r="150" stroke-dasharray="6 14"/><circle r="112"/><polygon points="0,-150 130,75 -130,75"/><polygon points="0,150 130,-75 -130,-75"/></g>' +
          [0, 60, 120, 180, 240, 300].map((a) => '<g transform="rotate(' + a + ')"><path class="desp__espada" d="M0 -196 L7 -168 L2 -126 L-2 -126 L-7 -168 Z"/></g>').join(''),
        'xMidYMid meet'
      ),
  };

  let atual = null; // { el, audio, timer }

  const modo = () => (root.DND_VFX ? root.DND_VFX.mode() : 'completo');

  function parar() {
    if (!atual) return;
    clearTimeout(atual.timer);
    clearTimeout(atual.limite);
    if (atual.tela) atual.tela();
    atual.el.remove();
    root.removeEventListener('pointerdown', pular, true);
    root.removeEventListener('keydown', pular, true);
    atual = null;
  }
  // clique ou tecla: some a cena e cala a fala
  function pular() {
    if (atual && atual.audio) atual.audio.pause();
    parar();
  }

  function el(tag, cls, texto) {
    const n = document.createElement(tag);
    n.className = cls;
    if (texto) n.textContent = texto;
    return n;
  }

  /** A cena da arma (Despertar) ou de um golpe dela que tenha fala própria. */
  const achar = (id, golpe) => (CENAS[id] && golpe ? (CENAS[id].golpes || {})[golpe] && { tema: CENAS[id].tema, arte: CENAS[id].arte, video: CENAS[id].video, ...CENAS[id].golpes[golpe] } : CENAS[id]);

  /** Mostra a cena, se houver. `info`: { nome, titulo, imagem, golpe (id do golpe; sem ele, é o Despertar) }. */
  function cena(id, info) {
    const def = achar(id, info.golpe);
    if (!def || modo() === 'desligado') return;
    pular();
    const box = el('div', 'desp desp--' + def.tema);
    box.setAttribute('role', 'status');
    const canvas = modo() === 'completo' && (root.DND_DESPERTAR_CANVAS || {})[def.tema];
    if (canvas) box.classList.add('desp--canvas');
    const fogo = el('div', 'desp__fogo');
    fogo.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < (canvas ? 0 : 28); i++) {
      const b = el('i', 'desp__brasa');
      b.style.left = ((i * 37) % 100) + '%';
      b.style.animationDelay = ((i % 9) * 0.11).toFixed(2) + 's';
      b.style.animationDuration = (1.2 + (i % 5) * 0.22).toFixed(2) + 's';
      fogo.appendChild(b);
    }
    if (!canvas) fogo.insertAdjacentHTML('beforeend', ARTE[def.tema]());
    box.appendChild(fogo);
    const quadro = el('div', 'desp__quadro');
    // vídeo do usuário no lugar da arte parada, só no modo Completo; se falhar, volta para a imagem
    let comVideo = !!def.video && modo() === 'completo';
    const imagem = () => {
      const img = el('img', 'desp__retrato');
      img.src = def.arte || info.imagem;
      if (def.arte) img.classList.add('desp__retrato--arte');
      if (def.arte)
        img.onerror = () => {
          img.onerror = null;
          img.classList.remove('desp__retrato--arte');
          img.src = info.imagem;
        };
      img.alt = '';
      return img;
    };
    if (comVideo) {
      box.classList.add('desp--video');
      const v = el('video', 'desp__retrato desp__retrato--arte desp__retrato--video');
      v.muted = true;
      v.playsInline = true;
      v.autoplay = true;
      v.poster = def.arte;
      v.src = def.video;
      v.onerror = () => v.replaceWith(imagem());
      quadro.appendChild(v);
    } else if (info.imagem) quadro.appendChild(imagem());
    const txt = el('div', 'desp__texto');
    txt.appendChild(el('small', 'desp__nome', info.nome || ''));
    txt.appendChild(el('strong', 'desp__titulo', info.titulo || 'Despertar'));
    txt.appendChild(el('q', 'desp__fala', def.fala));
    quadro.appendChild(txt);
    box.appendChild(quadro);
    document.body.appendChild(box);

    const audio = def.audio && root.Audio ? new root.Audio(def.audio) : null;
    atual = { el: box, audio, tela: canvas ? canvas(box, quadro, { semDragao: comVideo }) : null };
    // fica pelo menos 3,6 s e nunca corta a fala (no máximo 9 s)
    const desde = Date.now();
    const agendar = () => {
      if (!atual || atual.el !== box) return;
      clearTimeout(atual.timer);
      atual.timer = setTimeout(sair, Math.max(400, (comVideo ? 5200 : canvas ? 4300 : 3600) - (Date.now() - desde)));
    };
    const sair = () => {
      if (!atual || atual.el !== box) return;
      box.classList.add('desp--fim');
      atual.timer = setTimeout(parar, 350);
    };
    atual.limite = setTimeout(sair, 9000);
    if (audio) {
      audio.addEventListener('ended', agendar);
      audio.addEventListener('error', agendar);
      const falar = () => atual && atual.el === box && audio.play().catch(agendar); // sem o arquivo ou sem permissão de som, segue muda
      if (comVideo) setTimeout(falar, 600); // a fala entra junto com o golpe
      else falar();
    } else agendar();
    // o clique que ativou o Despertar já passou; os próximos encerram a cena
    root.addEventListener('pointerdown', pular, true);
    root.addEventListener('keydown', pular, true);
  }

  /** Aura da ficha enquanto o personagem está Desperto (id da arma ou vazio). */
  function aura(id) {
    const def = CENAS[id];
    if (def) document.documentElement.dataset.despertar = def.tema;
    else delete document.documentElement.dataset.despertar;
  }

  root.DND_DESPERTAR = { cena, aura, CENAS, tela: () => atual && atual.tela };
})(typeof window !== 'undefined' ? window : globalThis);

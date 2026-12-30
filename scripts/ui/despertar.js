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
  // heróis da seção Grand Chase (27/12): arte recortada do despertar do jogo e cena em gc-vfx.js
  const HEROIS = (root.DND_GC && root.DND_GC.HEROIS) || [];
  const arteDe = (id) => (HEROIS.find((h) => h.id === id) || {}).arteSrc;
  // fala = texto da página <Nome>/Falas da wiki para o mesmo arquivo de áudio
  const CENAS = {
    vajra: {
      tema: 'jin',
      abertura: 1.1, // o círculo se desenha antes do fogo (só no modo Completo)
      arte: 'images/despertar/jin-despertar.webp',
      video: 'images/despertar/Jin-Despertar-Video.mp4', // tocado sem som: quem fala é o áudio da fala // arte grande, se o usuário puser; senão, o retrato
      fala: 'O caminho do guerreiro nunca tem fim.',
      audio: F + 'Jin4_Voice_GameEnd_2.ogg',
      golpes: { 'punhos-ceu-terra': { fala: 'Queime energia, eleve ao máximo o meu poder!', audio: F + 'Jin4_Voice_GameStart_2.ogg' } },
    },
    soluna: {
      tema: 'sieg',
      abertura: 1.5, // segundos a mais no começo: Sol e Lua se unem no eclipse antes de ele aparecer (só no modo Completo)
      fala: 'Mostre-me seu poder, ao combate!',
      audio: F + 'Sieg3_Voice_GameStart1.ogg',
      arte: 'images/despertar/sieghart-despertar.webp',
      video: 'images/despertar/Sieghart-Despertar-Video.mp4',
    },
    ceifadora: {
      tema: 'dio',
      abertura: 1.1, // segundos a mais no começo: o círculo se desenha e o vidro racha antes de estilhaçar (só no modo Completo)
      fala: 'O selo foi quebrado.',
      audio: F + 'DIO3_Voice_Devil_Start.ogg',
      arte: 'images/despertar/dio-despertar.webp',
      video: 'images/despertar/Dio-Despertar-Video.mp4',
    },
    nodachi: { tema: 'lass', abertura: 1.1, arte: arteDe('lass'), recorte: true, fala: 'Você não pode vencer a escuridão dentro de mim.', audio: F + 'Lass_Você_não_pode_vencer_a_escuridão_dentro_de_mim.ogg' },
    grandark: { tema: 'zero', abertura: 1.1, arte: arteDe('zero'), recorte: true, fala: 'Meu... nome é... Zero!', audio: F + 'Voice_ZERO2_END.ogg' },
    tyrfing: { tema: 'ronan', abertura: 1.1, arte: arteDe('ronan'), recorte: true, fala: 'Toda a glória para o Reino de Canaban!', audio: F + 'Voice_ronan_game_start_1.ogg' },
  };

  // os outros dez (27/12, pedido: "vamos colocar as falas dos outros 10 personagens"): [texto, arquivo] de <Nome>/Falas
  const FALAS = {
    elesis: ['Você despertou meu espírito de luta!', 'K_start.ogg'],
    lire: ['Que os Deuses perdoem sua impertinência.', 'Nova_gamestart02.ogg'],
    arme: ['Uma peninha, mas vou te dar uma surra!', 'A4_start.ogg'],
    ryan: ['Vou lhe mostrar a força da natureza!', 'R_start2.ogg'],
    amy: ['Prepare-se para o show!', 'Amy4_Voice_GameStart2.ogg'],
    mari: ['Análise concluída, será um combate fácil.', 'Voice_Mari2_GameStart_01.ogg'],
    lin: ['Você não irá se mover diante do meu poder.', 'Rin1_Voice_GameStart.ogg'],
    azin: ['Agora você entendeu? Tarde demais!', 'Asin2_Voice_GameStart.ogg'],
    holy: ['Prepare-se, a justiça divina cairá sobre você!', 'Lime2_Voice_GameStart.ogg'],
    edel: ['Eu estou no comando!', 'Edel1_Voice_GameStart_01.ogg'],
  };
  for (const h of HEROIS) {
    if (CENAS[h.arma]) continue;
    const [fala, arquivo] = FALAS[h.id] || [];
    CENAS[h.arma] = { tema: h.id, abertura: 1.1, arte: h.arteSrc, recorte: true, lema: h.lema, fala, audio: arquivo && F + arquivo };
  }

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
  const achar = (id, golpe) => (CENAS[id] && golpe ? (CENAS[id].golpes || {})[golpe] && { tema: CENAS[id].tema, arte: CENAS[id].arte, video: CENAS[id].video, abertura: CENAS[id].abertura, ...CENAS[id].golpes[golpe] } : CENAS[id]);

  /** Mostra a cena, se houver. `info`: { nome, titulo, imagem, golpe (id do golpe; sem ele, é o Despertar) }. */
  function cena(id, info) {
    const def = achar(id, info.golpe);
    if (!def || modo() === 'desligado') return;
    pular();
    const box = el('div', 'desp desp--' + def.tema);
    box.setAttribute('role', 'status');
    const canvas = modo() === 'completo' && (root.DND_DESPERTAR_CANVAS || {})[def.tema];
    if (canvas) box.classList.add('desp--canvas');
    if (def.recorte) box.classList.add('desp--recorte');
    const abertura = (canvas && def.abertura) || 0;
    box.style.setProperty('--abertura', abertura + 's');
    const fogo = el('div', 'desp__fogo');
    fogo.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < (canvas ? 0 : 28); i++) {
      const b = el('i', 'desp__brasa');
      b.style.left = ((i * 37) % 100) + '%';
      b.style.animationDelay = ((i % 9) * 0.11).toFixed(2) + 's';
      b.style.animationDuration = (1.2 + (i % 5) * 0.22).toFixed(2) + 's';
      fogo.appendChild(b);
    }
    if (!canvas && ARTE[def.tema]) fogo.insertAdjacentHTML('beforeend', ARTE[def.tema]());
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
      v.autoplay = !abertura;
      if (abertura) setTimeout(() => v.isConnected && v.play().catch(() => {}), abertura * 1000);
      v.poster = def.arte;
      v.src = def.video;
      v.onerror = () => v.replaceWith(imagem());
      quadro.appendChild(v);
    } else if (info.imagem) quadro.appendChild(imagem());
    const txt = el('div', 'desp__texto');
    txt.appendChild(el('small', 'desp__nome', info.nome || ''));
    txt.appendChild(el('strong', 'desp__titulo', info.titulo || 'Despertar'));
    txt.appendChild(def.fala ? el('q', 'desp__fala', def.fala) : el('em', 'desp__fala', def.lema));
    quadro.appendChild(txt);
    box.appendChild(quadro);
    document.body.appendChild(box);

    const audio = def.audio && root.Audio ? new root.Audio(def.audio) : null;
    atual = { el: box, audio, tela: canvas ? canvas(box, quadro, { semDragao: comVideo, abertura }) : null };
    // fica pelo menos 3,6 s e nunca corta a fala (no máximo 9 s)
    const desde = Date.now();
    const agendar = () => {
      if (!atual || atual.el !== box) return;
      clearTimeout(atual.timer);
      atual.timer = setTimeout(sair, Math.max(400, (comVideo ? 5200 : canvas ? 4300 : 3600) + abertura * 1000 - (Date.now() - desde)));
    };
    const sair = () => {
      if (!atual || atual.el !== box) return;
      box.classList.add('desp--fim');
      atual.timer = setTimeout(parar, 350);
    };
    atual.limite = setTimeout(sair, 9000 + abertura * 1000);
    if (audio) {
      audio.addEventListener('ended', agendar);
      audio.addEventListener('error', agendar);
      const falar = () => atual && atual.el === box && audio.play().catch(agendar); // sem o arquivo ou sem permissão de som, segue muda
      if (comVideo || abertura) setTimeout(falar, 600 + abertura * 1000); // a fala entra junto com o golpe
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

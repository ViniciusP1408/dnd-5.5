/*
 * VFX em canvas da cena de Despertar (25/12): pedido do usuário, "voce realmente não tem nada que gere umas imagens
 * e um vfx bem trabalhado ?". Por enquanto só o Jin: carga de energia, impacto com onda de choque e clarão, coluna de
 * fogo e um dragão que se enrola no retrato (passa por trás e pela frente). Tudo desenhado aqui, sem bibliotecas.
 * DND_DESPERTAR_CANVAS[tema](box, quadro) põe as telas na cena e devolve a função que as para.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const CARGA = 0.6; // segundos de carga antes da explosão
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));

  // bolinha de luz pronta, para não criar gradiente a cada partícula
  function luz(cor) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(' + cor + ',1)');
    g.addColorStop(0.35, 'rgba(' + cor + ',0.55)');
    g.addColorStop(1, 'rgba(' + cor + ',0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return c;
  }

  const CORES = {
    jin: { branco: '255,246,214', claro: '255,190,60', fogo: '255,110,20', escuro: '200,30,5', risco: '#ffd27a', linha: '#ffb347', onda1: '#fff1c4', onda2: '#ff7a1a', clarao: '#fff3d6' },
    // Sieghart: Sol (dourado) e Lua (violeta) ao mesmo tempo
    sieg: { branco: '255,246,214', claro: '255,200,70', fogo: '150,60,235', escuro: '70,20,140', risco: '#ffd65c', linha: '#ffd65c', onda1: '#ffd65c', onda2: '#a24bff', clarao: '#fff3d6' },
    dio: { branco: '246,230,255', claro: '190,110,255', fogo: '139,43,226', escuro: '70,8,130', risco: '#e2b6ff', linha: '#b06bff', onda1: '#f0dcff', onda2: '#8b2be2', clarao: '#eeddff' },
  };

  // folhas de quadros desenhados (geradas no Codex): cols x quadros, cada um de w x h, com a base do fogo embaixo
  const FOLHAS = {
    explosao: { src: 'images/despertar/fogo-explosao.webp', cols: 4, n: 16, w: 313, h: 280 },
    // três labaredas, cada uma do nascimento ao fim: alta, tufo de línguas e estalo
    alta: { src: 'images/despertar/fogo-labareda-1.webp', cols: 4, n: 16, w: 313, h: 266 },
    tufo: { src: 'images/despertar/fogo-labareda-2.webp', cols: 4, n: 16, w: 313, h: 266 },
    estalo: { src: 'images/despertar/fogo-labareda-3.webp', cols: 4, n: 16, w: 313, h: 266 },
    parede: { src: 'images/despertar/fogo-parede.webp', cols: 2, n: 8, w: 824, h: 229 },
  };
  // mesmas folhas em outra cor: '' (fogo) e 'violeta' (Lua do Sieghart)
  const prontas = {};
  // a imagem só conta como pronta já decodificada (fora da linha principal), para não engasgar no primeiro desenho
  function carregar(f) {
    const i = new root.Image();
    i.onload = () => root.createImageBitmap(i).then((b) => (f.img = b), () => (f.img = i));
    i.src = f.src;
    return f;
  }
  function folhas(tom) {
    if (!prontas[tom]) {
      prontas[tom] = {};
      for (const k in FOLHAS) prontas[tom][k] = carregar({ ...FOLHAS[k], src: FOLHAS[k].src.replace('fogo-', tom ? 'fogo-' + tom + '-' : 'fogo-') });
    }
    return prontas[tom];
  }
  // Sol, Lua e eclipse do Sieghart: raio do disco e centro, em partes do lado da imagem
  const ASTROS = {
    sol: { src: 'images/despertar/astro-sol.webp', r: 0.219, x: 0.4995, y: 0.493 },
    lua: { src: 'images/despertar/astro-lua.webp', r: 0.231, x: 0.496, y: 0.492 },
    eclipse: { src: 'images/despertar/astro-eclipse.webp', r: 0.26, x: 0.496, y: 0.489 },
  };
  let astrosPedidos = false;
  function astros() {
    if (!astrosPedidos) for (const k in ASTROS) carregar(ASTROS[k]);
    astrosPedidos = true;
    return ASTROS;
  }
  const pronta = (f) => !!f.img;
  // vidro do Dio: a rachadura inteira e 16 cacos soltos
  const VIDRO = {
    trinca: { src: 'images/despertar/vidro-trinca.webp', x: 0.496, y: 0.494 },
    cacos: { src: 'images/despertar/vidro-cacos.webp', cols: 4, n: 16, w: 300 },
  };
  let vidroPedido = false;
  function vidros() {
    if (!vidroPedido) for (const k in VIDRO) carregar(VIDRO[k]);
    vidroPedido = true;
    return VIDRO;
  }
  // erupções: segundo depois do impacto, posição x (0 = retrato, 1 = borda direita), altura em telas, espelhada
  const ERUPCOES = [[0, 0, 1.3, false], [0.22, 0.95, 0.85, true], [0.3, -0.9, 0.7, false], [0.95, 0.5, 0.95, false], [1.5, 0, 1.15, true], [2.0, 0.85, 0.8, false], [2.7, 0.3, 0.9, true], [3.4, 0.9, 0.85, false]];

  function cena(cor, box, quadro, opcoes) {
    opcoes = opcoes || {};
    // [tom do lado esquerdo, tom do lado direito]
    const tons = opcoes.folhas ? opcoes.folhas.map(folhas) : null;
    const lado = (x) => tons[x < W / 2 ? 0 : 1];
    const ceu = opcoes.eclipse ? astros() : null;
    const vidro = opcoes.vidro ? vidros() : null;
    const IMPACTO = CARGA + (opcoes.abertura || 0);
    // círculo mágico do herói, a mesma abertura dos outros Despertares (gc-vfx.js)
    const circulo = opcoes.heroi && root.DND_GCVFX ? root.DND_GCVFX.abertura(opcoes.heroi) : null;
    const aquecer = [...new Set([...(tons || []), ceu || {}, vidro || {}].flatMap((o) => Object.values(o)))];
    const tela = (cls) => {
      const c = document.createElement('canvas');
      c.className = 'desp__tela ' + cls;
      c.setAttribute('aria-hidden', 'true');
      // a de trás fica antes do retrato; a da frente, depois
      box.insertBefore(c, cls === 'desp__tela--atras' ? quadro : null);
      return c;
    };
    const atras = tela('desp__tela--atras');
    const frente = tela('desp__tela--frente');
    const bg = atras.getContext('2d');
    const fg = frente.getContext('2d');
    const BRANCO = luz(cor.branco);
    const OURO = luz(cor.claro);
    const FOGO = luz(cor.fogo);
    const BRASA = luz(cor.escuro);

    let W = 0, H = 0, cx = 0, cy = 0, R = 0, altR = 300, Rc = 300;
    let chamas = null;
    let placa = null;
    function medir() {
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      W = box.clientWidth;
      H = box.clientHeight;
      for (const c of [atras, frente]) {
        c.width = W * dpr;
        c.height = H * dpr;
        c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const alvo = quadro.querySelector('.desp__retrato') || quadro;
      // offset*: posição sem a animação de entrada
      cx = quadro.offsetLeft + alvo.offsetLeft + (alvo.offsetWidth || 240) / 2;
      altR = alvo.offsetHeight || 300;
      cy = quadro.offsetTop + alvo.offsetTop + altR / 2;
      R = Math.max(alvo.offsetWidth || 240, 180);
      Rc = lim(Math.max(R, altR) * 0.62, 170, Math.max(W, H) * 0.42); // raio do círculo mágico
      tracar();
      chamas = null; // a tela mudou: replanta o fogo
      placa = null;
    }

    const parts = [];
    const soltar = (p) => parts.length < 900 && parts.push(p);
    function bola(ctx, img, x, y, r, a) {
      if (r <= 0 || a <= 0) return;
      ctx.globalAlpha = lim(a, 0, 1);
      ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    }

    /*
     * Dragão (25/12, ajuste: "Dragão"): entra por baixo pela frente do retrato, passa por trás, volta por cima e para
     * acima do nome do golpe, onde ruge e cospe fogo. O caminho é uma curva por pontos em volta do retrato; o corpo
     * segue a cabeça pela mesma curva. z > 0 = na frente do retrato.
     */
    let trilha = [];
    let comp = 0;
    function tracar() {
      // [x, y] em larguras de retrato a partir do centro dele, e z
      const P = [[-2.8, 2.1, 1], [-1.3, 1.25, 1], [0.05, 0.8, 1], [0.8, 0.3, -1], [0.05, -0.15, -1], [-0.8, -0.45, 1], [-0.45, -1.0, 1], [0.45, -1.08, 1], [1.2, -0.86, 1]].map(([x, y, z]) => [cx + x * R, cy + y * R, z]);
      // em tela estreita a pose final não sai da tela
      const fim = P[P.length - 1];
      fim[0] = Math.min(fim[0], W - R * 0.55);
      fim[1] = Math.max(fim[1], R * 0.42);
      trilha = [];
      comp = 0;
      for (let k = 0; k < P.length - 1; k++) {
        const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(P.length - 1, k + 2)];
        for (let j = 0; j < 40; j++) {
          const f = j / 40;
          const c = (n) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * f + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * f * f + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * f * f * f);
          const ponto = { x: c(0), y: c(1), z: c(2), d: 0 };
          const ant = trilha[trilha.length - 1];
          if (ant) comp += Math.hypot(ponto.x - ant.x, ponto.y - ant.y);
          ponto.d = comp;
          trilha.push(ponto);
        }
      }
    }
    // ponto da curva a uma distância `d` do começo
    function naCurva(d) {
      let a = 0, b = trilha.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (trilha[m].d < d) a = m;
        else b = m;
      }
      const p = trilha[a], q = trilha[b];
      const f = lim((d - p.d) / (q.d - p.d || 1), 0, 1);
      return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, z: p.z + (q.z - p.z) * f, ang: Math.atan2(q.y - p.y, q.x - p.x) };
    }

    const forma = (ctx, pts, fill, stroke, larg) => {
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = larg || 2.5;
        ctx.stroke();
      }
    };
    const linha = (ctx, pts, cor, larg) => {
      ctx.strokeStyle = cor;
      ctx.lineWidth = larg;
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 4) ctx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
      ctx.stroke();
    };

    // cabeça vista de lado, olhando para +x; `boca` é o quanto está aberta (radianos)
    function cabeca(ctx, p, ang, s, t, boca) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      if (Math.cos(ang) < 0) ctx.scale(1, -1); // não vira de cabeça para baixo
      ctx.scale(s, s);
      ctx.translate(14, 0); // o pescoço entra por trás do crânio
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const onda = (i) => Math.sin(t * 9 + i) * 7;
      const traco = '#3d0700';
      ctx.shadowColor = '#ff7a1a';
      ctx.shadowBlur = 22;
      // juba de fogo em três mechas
      forma(ctx, [-8, -22, -44, -46, -92, -34 + onda(0), -52, -20, -34, -8], '#d92a05', traco, 2);
      forma(ctx, [-16, -6, -60, -14, -104, 8 + onda(2), -58, 6, -28, 8], '#ff6a10', traco, 2);
      forma(ctx, [-12, 10, -44, 26, -80, 46 + onda(4), -40, 30, -14, 26], '#ffab22', traco, 2);
      // galhada do lado de lá
      linha(ctx, [8, -30, -6, -62, -46, -66], '#8f5410', 8);
      linha(ctx, [-8, -54, -10, -72, -2, -80], '#8f5410', 5);
      ctx.shadowBlur = 8;
      // mandíbula, girando na articulação
      ctx.save();
      ctx.translate(-4, 8);
      ctx.rotate(boca);
      forma(ctx, [-6, -2, 26, 6, 66, 4, 82, 2, 80, 12, 62, 22, 30, 22, 2, 26, -12, 8], '#c23408', traco);
      forma(ctx, [4, 14, 34, 16, 66, 12, 40, 20, 8, 20], '#ffb347');
      ctx.fillStyle = '#fff8e6';
      forma(ctx, [62, 6, 66, -4, 70, -10, 72, -2, 74, 4], '#fff8e6', traco, 1.2);
      for (const x of [20, 34, 48]) forma(ctx, [x, 5, x + 3, 0, x + 5, -4, x + 7, 0, x + 9, 5], '#fff8e6');
      // barba
      linha(ctx, [18, 22, 4, 44 + onda(1), -30, 46 + onda(3)], '#ffc342', 5);
      linha(ctx, [32, 22, 26, 38 + onda(2), 4, 52 + onda(5)], '#ffdc7a', 3.5);
      ctx.restore();
      // goela acesa
      if (boca > 0.12) {
        ctx.globalCompositeOperation = 'lighter';
        bola(ctx, OURO, 34, 14 + boca * 18, 14 + boca * 40, 0.9);
        bola(ctx, BRANCO, 16, 12 + boca * 12, 8 + boca * 18, 0.9);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
      }
      // crânio e focinho com a ponta virada para cima
      forma(ctx, [-26, -6, -22, -38, 12, -36, 30, -30, 40, -16, 58, -14, 70, -18, 76, -36, 90, -26, 100, -14, 92, -2, 86, 10, 70, 8, 40, 8, 10, 10, -6, 14, -24, 14, -32, 4, -26, -6], '#ee4d0c', traco, 3);
      forma(ctx, [-16, -18, 4, -32, 28, -26, 12, -18, -16, -18], '#ff8c22');
      forma(ctx, [36, -8, 58, -10, 72, -14, 58, -4, 36, -8], '#ff9d35');
      // presas e dentes de cima
      forma(ctx, [74, 7, 76, 20, 78, 26, 83, 18, 86, 8], '#fff8e6', traco, 1.2);
      for (const x of [28, 42, 56]) forma(ctx, [x, 8, x + 3, 13, x + 5, 18, x + 7, 13, x + 10, 8], '#fff8e6');
      // escamas da face
      ctx.strokeStyle = 'rgba(80,8,0,0.6)';
      ctx.lineWidth = 1.5;
      for (const [x, y] of [[-14, 0], [-4, 4], [-6, -8], [6, -2], [16, 2]]) {
        ctx.beginPath();
        ctx.arc(x, y, 6, -1.2, 1.2);
        ctx.stroke();
      }
      // barbatana da bochecha
      forma(ctx, [-10, 4, -26, 16, -50, 18 + onda(1), -30, 24, -30, 38 + onda(3), -12, 28, 0, 14], '#ffab22', traco, 2);
      // olho aceso com pupila em fenda
      ctx.shadowColor = '#fff2a8';
      ctx.shadowBlur = 20;
      forma(ctx, [12, -16, 24, -30, 40, -17, 26, -10, 12, -16], '#fff6b0', traco, 1.5);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#8a1000';
      ctx.beginPath();
      ctx.ellipse(28, -18, 2.6, 6.5, 0.2, 0, TAU);
      ctx.fill();
      // sobrancelha pesada e narina
      forma(ctx, [2, -22, 20, -46, 48, -20, 28, -28, 2, -22], '#8f1a00', traco, 2);
      ctx.fillStyle = traco;
      ctx.beginPath();
      ctx.ellipse(84, -20, 4.5, 3, -0.5, 0, TAU);
      ctx.fill();
      // galhada da frente
      ctx.shadowColor = '#ffd27a';
      ctx.shadowBlur = 10;
      for (const [cor, extra] of [[traco, 4], ['#ffdf8e', 0]]) {
        linha(ctx, [-4, -26, -30, -58, -76, -54], cor, 9 + extra);
        linha(ctx, [-24, -47, -30, -68, -20, -82], cor, 6 + extra);
        linha(ctx, [-48, -55, -64, -68, -66, -84], cor, 4.5 + extra);
      }
      // bigodes longos
      ctx.shadowBlur = 6;
      linha(ctx, [88, -8, 122, -20 + onda(0), 104, -46, 84, -66, 50, -66 + onda(2)], '#ffd98a', 3.5);
      linha(ctx, [84, 4, 116, 30 + onda(3), 78, 52, 44, 72, -6, 62 + onda(1)], '#ffd98a', 3);
      ctx.restore();
    }

    // pata com três garras, do lado da barriga
    function pata(ctx, p, t, fase) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.ang);
      if (Math.cos(p.ang) < 0) ctx.scale(1, -1);
      ctx.scale(p.r / 24, p.r / 24);
      ctx.lineCap = 'round';
      const b = Math.sin(t * 8 + fase) * 6;
      for (const [cor, extra] of [['#4a0b00', 5], ['#ea4a0b', 0]]) {
        linha(ctx, [0, 8, -4, 26, -22 + b, 38], cor, 16 + extra);
        linha(ctx, [-22 + b, 38, -8 + b, 50, 12 + b, 54], cor, 11 + extra);
      }
      for (const [dx, dy] of [[34, 50], [30, 66], [14, 74]]) forma(ctx, [8 + b, 50, dx - 6 + b, dy - 12, dx + b, dy, dx - 12 + b, dy - 8, 6 + b, 58], '#fff0c2', '#4a0b00', 1.5);
      ctx.restore();
    }

    function dragao(t) {
      const inicio = IMPACTO + 0.05;
      const k = (t - inicio) / 1.9;
      if (k <= 0) return;
      const s = lim(R / 240, 0.55, 1.35);
      const chegou = k >= 1;
      // entra rápido e freia na pose
      const frente0 = comp * (1 - Math.pow(1 - Math.min(1, k), 2.2));
      const N = 110;
      const vao = Math.min(comp * 0.8, R * 4.4) / N;
      const corpo = [];
      for (let i = 0; i < N; i++) {
        const d = frente0 - i * vao;
        if (d <= 0) break;
        const p = naCurva(d);
        // ondulação viva, mais forte na cauda
        const o = Math.sin(i * 0.17 - t * 7) * R * 0.07 * Math.min(1, i / 28);
        p.x += -Math.sin(p.ang) * o;
        p.y += Math.cos(p.ang) * o;
        p.i = i;
        p.r = (i < 8 ? 25 + i : 4 + 30 * Math.pow(1 - (i - 8) / (N - 8), 0.7)) * s;
        corpo.push(p);
      }
      for (const [ctx, naFrente] of [[bg, false], [fg, true]]) {
        const lado = corpo.filter((p) => p.z > 0 === naFrente).reverse(); // da cauda para a cabeça
        if (!lado.length) continue;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalCompositeOperation = 'lighter';
        for (const p of lado) if (p.i % 4 === 0) bola(ctx, FOGO, p.x, p.y, p.r * 2.4, 0.26);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        const costas = (p) => (Math.cos(p.ang) < 0 ? -1 : 1);
        // crina de labaredas nas costas
        for (const p of lado) {
          if (p.i % 5 !== 2) continue;
          const nx = Math.sin(p.ang) * costas(p), ny = -Math.cos(p.ang) * costas(p);
          const tx = Math.cos(p.ang), ty = Math.sin(p.ang);
          const alto = p.r * (2 + 0.45 * Math.sin(t * 13 + p.i));
          ctx.fillStyle = p.i % 10 === 2 ? '#ffd35c' : '#ff8a14';
          ctx.beginPath();
          ctx.moveTo(p.x + nx * p.r * 0.7 + tx * p.r * 0.6, p.y + ny * p.r * 0.7 + ty * p.r * 0.6);
          ctx.quadraticCurveTo(p.x + nx * p.r * 1.5, p.y + ny * p.r * 1.5, p.x + nx * alto - tx * p.r * 1.5, p.y + ny * alto - ty * p.r * 1.5);
          ctx.quadraticCurveTo(p.x + nx * p.r, p.y + ny * p.r, p.x + nx * p.r * 0.6 - tx * p.r * 0.7, p.y + ny * p.r * 0.6 - ty * p.r * 0.7);
          ctx.fill();
        }
        // chama na ponta da cauda
        const cauda = lado[0];
        if (cauda.i > N - 6) {
          ctx.save();
          ctx.translate(cauda.x, cauda.y);
          ctx.rotate(cauda.ang);
          const v = Math.sin(t * 11) * 6 * s;
          ctx.scale(s, s);
          forma(ctx, [10, -6, -20, -30, -66, -26 + v, -30, -8, -84, v, -30, 8, -60, 30 - v, -18, 22, 10, 6], '#ff7a10', '#4a0b00', 2);
          forma(ctx, [6, -3, -18, -12, -40, -10 + v, -16, 0, -44, 6, -14, 10, 6, 3], '#ffd35c');
          ctx.restore();
        }
        for (const p of lado) if (p.i === 62) pata(ctx, p, t, 2);
        // corpo em camadas: contorno, couro, lombo e placas da barriga
        const camada = (cor, larg, desce) => {
          ctx.strokeStyle = cor;
          for (let j = 1; j < lado.length; j++) {
            const a = lado[j - 1], b = lado[j];
            if (a.i - b.i > 1) continue; // o trecho do meio está do outro lado
            const ox = -Math.sin(b.ang) * costas(b) * b.r * desce, oy = Math.cos(b.ang) * costas(b) * b.r * desce;
            ctx.lineWidth = b.r * larg;
            ctx.beginPath();
            ctx.moveTo(a.x + ox, a.y + oy);
            ctx.lineTo(b.x + ox, b.y + oy);
            ctx.stroke();
          }
        };
        camada('#3d0700', 2.25, 0);
        camada('#b32403', 2, 0);
        camada('#ee4d0c', 1.45, 0.08);
        camada('#ffb347', 0.75, 0.55);
        camada('#8f1600', 0.45, -0.6);
        // placas da barriga e escamas
        for (const p of lado) {
          if (p.r < 6) continue;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.ang);
          ctx.scale(1, costas(p));
          if (p.i % 3 === 0) linha(ctx, [0, p.r * 0.28, p.r * 0.22, p.r * 0.6, 0, p.r * 0.95], 'rgba(120,35,0,0.75)', 2);
          if (p.i % 3 === 1)
            for (const [dx, dy] of [[0, -0.5], [-0.35, -0.12]]) {
              ctx.strokeStyle = 'rgba(255,190,90,0.75)';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(dx * p.r, dy * p.r, p.r * 0.28, -1.25, 1.25);
              ctx.stroke();
            }
          ctx.restore();
        }
        for (const p of lado) if (p.i === 14) pata(ctx, p, t, 0);
        ctx.restore();
      }
      for (const p of corpo)
        if (Math.random() < 0.04) soltar({ x: p.x, y: p.y, vx: rnd(-40, 40), vy: rnd(-90, -10), v: 0, d: rnd(0.3, 0.8), r: rnd(6, 16), img: FOGO, frente: p.z > 0 });
      const c = corpo[0];
      if (!c) return;
      // na pose: encara para a direita, ruge e cospe fogo
      const pose = lim((k - 0.75) / 0.35, 0, 1);
      const alvo = 0.12 + Math.sin(t * 6) * 0.04;
      const dif = Math.atan2(Math.sin(alvo - c.ang), Math.cos(alvo - c.ang));
      const ang = c.ang + dif * pose;
      const ruge = chegou ? lim((t - inicio - 1.95) / 0.15, 0, 1) : 0;
      const boca = 0.18 + Math.sin(t * 9) * 0.04 + ruge * 0.42;
      const esc = s * (1.2 + ruge * 0.12 + Math.sin(t * 40) * 0.012 * ruge);
      cabeca(c.z > 0 ? fg : bg, c, ang, esc, t, boca);
      if (ruge > 0.3 && t < inicio + 3.2) {
        const bx = c.x + Math.cos(ang) * 80 * esc - Math.sin(ang) * 22 * esc;
        const by = c.y + Math.sin(ang) * 80 * esc + Math.cos(ang) * 22 * esc;
        for (let i = 0; i < 9; i++) {
          const a = ang + 0.18 + rnd(-0.22, 0.22);
          const v = rnd(R * 1.8, R * 3.6);
          soltar({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, v: 0, d: rnd(0.25, 0.55), r: rnd(12, 34) * s, img: i % 4 ? FOGO : OURO, frente: true, sopro: true });
        }
      }
    }

    function quadroDaFolha(ctx, f, n, x, base, alt, espelha, a) {
      const larg = (alt * f.w) / f.h;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = lim(a, 0, 1);
      ctx.imageSmoothingQuality = 'high';
      ctx.translate(x, base);
      if (espelha) ctx.scale(-1, 1);
      // 2 px para dentro: a borda de um quadro não vaza para o vizinho
      ctx.drawImage(f.img, (n % f.cols) * f.w + 2, Math.floor(n / f.cols) * f.h + 2, f.w - 4, f.h - 4, -larg / 2, -alt, larg, alt);
      ctx.restore();
    }
    // chamas na largura toda; um pedaço sim, outro não é espelhado, para as emendas casarem
    function parede(ctx, n, alt, a, desloca) {
      if (alt < 2) return;
      const { w, h, n: total } = FOLHAS.parede;
      const larg = (alt * w) / h;
      const metades = tons[0] === tons[1] ? [[tons[0], 0, W]] : [[tons[0], 0, W / 2], [tons[1], W / 2, W / 2]];
      for (const [tom, de, quanto] of metades) {
        ctx.save();
        ctx.beginPath();
        if (quanto === W) ctx.rect(0, 0, W, H);
        else {
          // as duas cores se encontram numa borda ondulada, como línguas de fogo que se entrelaçam
          const fora = de ? W : 0;
          ctx.moveTo(fora, H + 4);
          for (let y = H + 4; y >= H - alt - 8; y -= 6) ctx.lineTo(W / 2 + Math.sin(y * 0.11 + n * 0.9) * 16 + Math.sin(y * 0.23 - n * 1.7) * 9, y);
          ctx.lineTo(fora, H - alt - 8);
          ctx.closePath();
        }
        ctx.clip();
        for (let i = 0, x = -larg * desloca; x < W; i++, x += larg - 2) quadroDaFolha(ctx, tom.parede, n % total, x + larg / 2, H + 2, alt, i % 2 === 1, a);
        ctx.restore();
      }
    }
    /*
     * Crepitar (26/12, pedido: "movimento fluido de crepitar"): em vez de uma parede que balança, dezenas de labaredas
     * soltas. Cada uma nasce, dispara, se rompe e some subindo; ao acabar, o lugar dela acende outra, de outro tipo,
     * tamanho e ritmo, então o fogo nunca se repete.
     */
    function acender(c, desde) {
      c.ini = desde;
      c.f = lado(c.casa)[c.tipos[Math.floor(Math.random() * c.tipos.length)]];
      c.alt = rnd(c.min, c.max);
      c.x = c.casa + rnd(-0.5, 0.5) * c.passo;
      c.esp = Math.random() < 0.5;
      c.dura = rnd(0.55, 1.1) * (0.75 + c.max * 0.6); // as grandes vivem um pouco mais
    }
    function plantar() {
      chamas = [];
      const camada = (ctx, passo, min, max, tipos, a) => {
        let i = 0;
        for (let x = passo / 2; x < W + passo / 2; x += passo, i++) {
          const c = { ctx, casa: x, passo, min, max, tipos, a };
          // o fogo se espalha do retrato para os lados
          acender(c, (Math.abs(x - cx) / W) * 0.35 + rnd(0, 0.2) + (i % 3) * 0.24); // três turmas: nunca apagam todas juntas
          chamas.push(c);
        }
      };
      const u = Math.min(H, W * 1.1);
      // em tela estreita o texto fica embaixo do retrato: fogo mais baixo e mais fraco atrás dele
      if (W < 560) camada(bg, u * 0.15, 0.35, 0.55, ['alta', 'tufo'], 0.5);
      else if (ceu) camada(bg, u * 0.15, 0.4, 0.62, ['alta', 'tufo'], 0.8); // mais baixas, para o eclipse aparecer
      else camada(bg, u * 0.13, 0.5, 0.85, ['alta', 'tufo'], 0.85);
      camada(bg, u * 0.1, 0.28, 0.5, ['alta', 'tufo', 'estalo'], 1);
      camada(bg, u * 0.075, 0.16, 0.3, ['tufo', 'estalo', 'estalo'], 1);
      const frente = lim((H - cy - altR / 2) * 1.6, 50, H * 0.17) / u; // na frente, não cobre o retrato nem o texto
      camada(fg, u * 0.07, frente * 0.6, frente, ['tufo', 'estalo'], 1);
    }
    function crepitar(pos, ctx) {
      const u = Math.min(H, W * 1.1);
      for (const c of chamas) {
        if (c.ctx !== ctx) continue;
        if (pos >= c.ini + c.dura) acender(c, pos + rnd(0, 0.09));
        const k = (pos - c.ini) / c.dura;
        if (k < 0) continue;
        // entre um desenho e outro ela continua subindo e esticando
        const alt = u * c.alt * (0.92 + k * 0.22);
        quadroDaFolha(ctx, c.f, 1 + Math.floor(k * (c.f.n - 1)), c.x, H + 6 - u * c.alt * 0.1 * k * k, alt, c.esp, c.a);
      }
    }
    function fogoDesenhado(pos) {
      if (!chamas) plantar();
      const sobe = 1 - Math.pow(1 - lim(pos / 0.45, 0, 1), 3);
      const alto = Math.min(H, W * 1.1);
      for (const [ini, onde, tam, esp] of ERUPCOES) {
        if (ceu && ini > 0.9 && onde < 0.8) continue; // no Sieghart, depois do impacto só os lados estouram
        const n = Math.floor((pos - ini) * 17) + 2; // começa já no clarão
        if (pos < ini || n >= FOLHAS.explosao.n) continue;
        const x = cx + (onde > 0 ? (W - cx) * onde : cx * onde);
        quadroDaFolha(bg, lado(x).explosao, n, x, H + 4, alto * tam, esp, W < 560 ? 0.45 : 1);
      }
      crepitar(pos, bg);
      // leito baixo, só para a base não abrir buracos entre as labaredas
      parede(bg, Math.floor(pos * 15), alto * 0.13 * sobe, 1, 0);
      parede(fg, Math.floor(pos * 15) + 3, alto * 0.055 * sobe, 1, 0.7);
      crepitar(pos, fg);
    }

    /*
     * Abertura do Sieghart (26/12, pedido: "pode começar com um sol e a lua e eles se unem e formam o eclipse"): o Sol
     * vem da esquerda e a Lua da direita, giram um em volta do outro cada vez mais rápido, a Lua cobre o Sol e o
     * eclipse se fecha no impacto. Depois ele vai para trás do retrato e fica até o fim.
     */
    const suave = (v) => v * v * (3 - 2 * v);
    // desenha o astro com o disco centrado em (x, y) e raio `raio`; `fundo` pinta o disco por baixo
    function astro(ctx, a, x, y, raio, giro, alfa, fundo, parte) {
      if (alfa <= 0 || raio <= 0) return;
      const lado = raio / a.r;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = lim(alfa, 0, 1);
      ctx.translate(x, y);
      if (fundo) {
        ctx.fillStyle = fundo;
        ctx.beginPath();
        ctx.arc(0, 0, raio * 0.99, 0, TAU);
        ctx.fill();
      }
      if (parte) {
        // 'disco': só a superfície; 'volta': só o que fica fora dela
        ctx.beginPath();
        ctx.arc(0, 0, raio * (parte === 'disco' ? 1.025 : 1.05), 0, TAU);
        if (parte === 'volta') ctx.rect(-lado, -lado, lado * 2, lado * 2);
        ctx.clip('evenodd');
      }
      ctx.rotate(giro);
      ctx.drawImage(a.img, -a.x * lado, -a.y * lado, lado, lado);
      ctx.restore();
    }
    /*
     * Coroa viva (26/12, pedido: "as labaredas do sol e a energia da lua [...] podem se mover também"): labaredas dos
     * quadros desenhados plantadas na borda do disco. Cada lugar acende uma atrás da outra, com ângulo, tipo, tamanho
     * e ritmo próprios. `deita` inclina as chamas para o lado, como corrente em volta da Lua.
     */
    const sorte = (a, b) => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    function coroa(ctx, tom, x, y, raio, t, alfa, o) {
      if (alfa <= 0) return;
      for (let i = 0; i < o.n; i++) {
        const dura = o.dura * (0.75 + sorte(i, 1) * 0.6);
        const relogio = t / dura + sorte(i, 2);
        const vez = Math.floor(relogio), k = relogio - vez;
        const f = tom[o.tipos[Math.floor(sorte(i, vez + 3) * o.tipos.length)]];
        if (!pronta(f)) continue;
        const ang = ((i + sorte(i, vez + 9) * 0.9) / o.n) * TAU + t * o.gira;
        const alt = raio * (o.min + sorte(i, vez + 17) * (o.max - o.min)) * (0.85 + k * 0.3);
        const vira = o.gira < 0;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.translate(0, -raio * 0.9);
        ctx.rotate(o.deita * (vira ? -1 : 1));
        quadroDaFolha(ctx, f, Math.min(f.n - 1, 1 + Math.floor(k * (f.n - 1))), 0, 0, alt, o.deita ? vira : sorte(i, vez + 23) < 0.5, alfa * lim((1 - k) * 5, 0, 1));
        ctx.restore();
      }
    }
    const raioAbertura = () => Math.min(H * 0.17, W * 0.15);
    const UNIAO = 0.42; // segundos antes do impacto em que a Lua encosta no centro do Sol
    function solELua(t, passo) {
      const mx = W / 2, my = H * 0.47;
      const r = raioAbertura();
      const fim = IMPACTO - UNIAO;
      const k = lim(t / fim, 0, 1);
      const surge = suave(lim(t / 0.4, 0, 1));
      const longe = Math.min(W * 0.36, H * 0.62) * (1 - Math.pow(k, 2.4));
      const ang = Math.PI - TAU * 0.5 * Math.pow(k, 1.7);
      const dx = Math.cos(ang) * longe, dy = -Math.sin(ang) * longe * 0.27; // órbita achatada: não corta em cima
      const u = lim((t - fim) / UNIAO, 0, 1); // o eclipse se fecha
      const pulsa = 1 + Math.sin(t * 9) * 0.012;
      bg.globalCompositeOperation = 'lighter';
      bola(bg, OURO, mx + dx, my + dy, r * 3.2, 0.35 * surge * (1 - u));
      bola(bg, FOGO, mx - dx, my - dy, r * 3.2, 0.5 * surge);
      // rastros de luz dos dois
      if (t > 0.25 && u < 1)
        for (const [sinal, img] of [[1, OURO], [-1, FOGO]])
          for (let i = 0; i < 3; i++) {
            if (Math.random() > passo) continue;
            const a = rnd(0, TAU);
            soltar({ x: mx + sinal * dx + Math.cos(a) * r, y: my + sinal * dy + Math.sin(a) * r, vx: rnd(-50, 50), vy: rnd(-50, 50), v: 0, d: rnd(0.3, 0.7), r: rnd(4, 15), img });
          }
      const aSol = surge * (1 - lim((u - 0.55) / 0.45, 0, 1));
      const aLua = surge * (1 - lim((u - 0.3) / 0.5, 0, 1));
      const rs = r * pulsa * (0.7 + 0.3 * surge), rl = r * 1.02 * (0.7 + 0.3 * surge);
      const sx = mx + dx, sy = my + dy, lx = mx - dx, ly = my - dy;
      // Sol: línguas compridas por trás, fogo miúdo e cheio na borda, e a superfície girando
      coroa(bg, tons[0], sx, sy, rs, t, aSol, { n: 13, dura: 0.75, min: 1.15, max: 1.75, tipos: ['alta', 'tufo'], gira: 0.35, deita: 0 });
      coroa(bg, tons[0], sx, sy, rs, t + 5, aSol, { n: 34, dura: 0.5, min: 0.55, max: 0.95, tipos: ['tufo', 'estalo'], gira: 0.35, deita: 0 });
      astro(bg, ceu.sol, sx, sy, rs, t * 0.9, aSol, '#8a2400', 'disco');
      // Lua: os fios de energia giram em sentidos opostos, com correntes deitadas correndo em volta
      const pulso = Math.sin(t * 7);
      astro(bg, ceu.lua, lx, ly, rl * (1.04 + pulso * 0.05), t * 1.9, aLua * 0.9, null, 'volta');
      astro(bg, ceu.lua, lx, ly, rl * (1.12 - pulso * 0.06), -t * 1.4, aLua * 0.65, null, 'volta');
      coroa(bg, tons[1], lx, ly, rl, t, aLua * 0.9, { n: 12, dura: 0.7, min: 0.75, max: 1.15, tipos: ['alta', 'estalo'], gira: 1.5, deita: 0.95 });
      astro(bg, ceu.lua, lx, ly, rl, -0.25 + t * 0.12, aLua, '#22103f', 'disco');
      if (u > 0) {
        const e = suave(u);
        astro(bg, ceu.eclipse, mx, my, r * (1.02 + e * 0.12), 0, lim(u * 1.4, 0, 1), 'rgba(5, 2, 12, ' + e.toFixed(2) + ')');
        // fagulhas sugadas para o eclipse
        for (let i = 0; i < 5; i++) {
          if (Math.random() > passo) continue;
          const a = rnd(0, TAU), d = rnd(r * 2, r * 4.5);
          soltar({ x: mx + Math.cos(a) * d, y: my + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.8, vy: -Math.sin(a) * d * 2.8, v: 0, d: 0.3, r: rnd(3, 9), img: OURO, risco: true });
        }
      }
      bg.globalCompositeOperation = 'lighter';
      bg.globalAlpha = 1;
    }
    function eclipse(t) {
      const pos = t - IMPACTO;
      const k = 1 - Math.pow(1 - lim(pos / 0.5, 0, 1), 3);
      const r0 = raioAbertura() * 1.14;
      const r1 = Math.min(H * 0.43, W * 0.56);
      const x = W / 2 + (cx - W / 2) * k, y = H * 0.47 + (cy - H * 0.47) * k;
      const r = (r0 + (r1 - r0) * k) * (1 + Math.sin(t * 2.6) * 0.012);
      // duas coroas balançando ao contrário uma da outra: as línguas parecem vivas
      astro(bg, ceu.eclipse, x, y, r * (1.03 + Math.sin(t * 3.4) * 0.02), Math.sin(t * 1.3) * 0.09 + 0.05, 0.5);
      astro(bg, ceu.eclipse, x, y, r, -Math.sin(t * 1.1) * 0.06, 1, '#05020c');
      bg.globalCompositeOperation = 'lighter';
      bg.globalAlpha = 1;
    }

    /*
     * Vidro do Dio (26/12, pedido: "não necessariamente são chamas, podíamos fazer o efeito de vidro quebrar"): a tela
     * vira uma placa roxa, o selo; três pancadas espalham a rachadura, e no impacto a placa se parte nos próprios
     * pedaços, que voam girando para fora. Depois, cacos desenhados flutuam em volta até o fim.
     */
    const PANCADAS = [[0.45, 0.17], [0.88, 0.46], [1.3, 1.15]]; // segundo e alcance da rachadura (1 = canto da tela)
    function montarPlaca() {
      const longe = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const g = c.getContext('2d');
      // o vidro em si: tinta roxa e reflexos na diagonal
      const tinta = g.createLinearGradient(0, 0, W, H);
      tinta.addColorStop(0, 'rgba(92, 40, 168, 0.62)');
      tinta.addColorStop(0.5, 'rgba(38, 10, 84, 0.66)');
      tinta.addColorStop(1, 'rgba(80, 30, 150, 0.62)');
      g.fillStyle = tinta;
      g.fillRect(0, 0, W, H);
      for (const [x, larg, a] of [[0.1, 0.09, 0.16], [0.22, 0.025, 0.2], [0.58, 0.16, 0.1], [0.78, 0.03, 0.18]]) {
        g.fillStyle = 'rgba(226, 200, 255, ' + a + ')';
        g.beginPath();
        g.moveTo(W * x + H * 0.35, 0);
        g.lineTo(W * (x + larg) + H * 0.35, 0);
        g.lineTo(W * (x + larg) - H * 0.35, H);
        g.lineTo(W * x - H * 0.35, H);
        g.fill();
      }
      const lisa = document.createElement('canvas');
      lisa.width = W;
      lisa.height = H;
      lisa.getContext('2d').drawImage(c, 0, 0);
      const im = vidro.trinca.img;
      const esc = Math.max(cx / (im.width * vidro.trinca.x), (W - cx) / (im.width * (1 - vidro.trinca.x)), cy / (im.height * vidro.trinca.y), (H - cy) / (im.height * (1 - vidro.trinca.y)));
      const lugar = [cx - im.width * vidro.trinca.x * esc, cy - im.height * vidro.trinca.y * esc, im.width * esc, im.height * esc];
      g.drawImage(im, ...lugar);
      // pedaços: anéis e raios tortos em volta do centro, com os cantos compartilhados para encaixarem
      const RAIOS = 15;
      const aneis = [0, 0.09, 0.19, 0.32, 0.48, 0.66, 0.86, 1.2];
      const ponto = aneis.map((r, j) => Array.from({ length: RAIOS }, (_, i) => {
        const a = ((i + (j % 2) * 0.35 + rnd(-0.28, 0.28)) / RAIOS) * TAU;
        const d = r * longe * (j === aneis.length - 1 ? 1 : rnd(0.84, 1.16));
        return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
      }));
      const pedacos = [];
      for (let j = 0; j < aneis.length - 1; j++)
        for (let i = 0; i < RAIOS; i++) {
          const n = (i + 1) % RAIOS;
          const [a, b, c2, d] = [ponto[j][i], ponto[j + 1][i], ponto[j + 1][n], ponto[j][n]];
          for (const pts of j === 0 ? [[a, b, c2]] : Math.random() < 0.5 ? [[a, b, c2], [a, c2, d]] : [[a, b, d], [b, c2, d]]) {
            const x0 = Math.max(0, Math.min(...pts.map((p) => p[0]))), x1 = Math.min(W, Math.max(...pts.map((p) => p[0])));
            const y0 = Math.max(0, Math.min(...pts.map((p) => p[1]))), y1 = Math.min(H, Math.max(...pts.map((p) => p[1])));
            if (x1 - x0 < 2 || y1 - y0 < 2) continue; // fora da tela
            const inteiro = pts.every(([a1, b1]) => a1 > -4 && a1 < W + 4 && b1 > -4 && b1 < H + 4);
            const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
            const dx = x - cx, dy = y - cy, dist = Math.hypot(dx, dy) || 1;
            const forca = rnd(0.7, 1.25) * longe * (1.25 - Math.min(0.7, dist / longe));
            pedacos.push({ pts, inteiro, x, y, x0, y0, lx: x1 - x0, ly: y1 - y0, vx: (dx / dist) * forca, vy: (dy / dist) * forca - H * 0.12, giro: rnd(-3.2, 3.2), vira: rnd(2.5, 7) * (Math.random() < 0.5 ? -1 : 1), perto: rnd(0.2, 1.3), atraso: (dist / longe) * 0.1 });
          }
        }
      // cacos desenhados: saltam do centro, freiam e ficam flutuando
      const cacos = [];
      const total = W < 560 ? 34 : 58;
      for (let i = 0; i < total; i++) {
        const frente = i % 5 === 0;
        let x = rnd(-0.02, 1.02) * W, y = rnd(-0.02, 1.02) * H;
        // os da frente só nas beiradas e fora da coluna do retrato: não cobrem o texto, o rosto nem a marca do vídeo
        // e os de trás fora do retrato, onde ninguém os veria
        for (let j = 0; !frente && j < 12 && Math.abs(x - cx) < R * 0.52 && Math.abs(y - cy) < altR * 0.52; j++) [x, y] = [rnd(-0.02, 1.02) * W, rnd(-0.02, 1.02) * H];
        if (frente) y = Math.random() < 0.4 ? rnd(-0.02, 0.1) * H : rnd(0.86, 1) * H;
        const estreita = W < 560;
        if (frente && !estreita) for (let j = 0; j < 20 && Math.abs(x - cx) < R * 0.5 + H * 0.13; j++) x = rnd(-0.02, 1.02) * W;
        if (frente && estreita) y = Math.random() < 0.5 ? rnd(-0.02, 0.08) * H : rnd(0.92, 1) * H;
        const noTexto = !frente && (estreita ? y > cy + altR * 0.5 && y < H * 0.93 : x > cx + R * 0.5 && Math.abs(y - H / 2) < H * 0.16);
        const tam = (noTexto ? 0.45 : 1) * Math.min(W, H) * (frente ? rnd(0.13, 0.24) : Math.pow(Math.random(), 1.5) * 0.17 + 0.05);
        cacos.push({ n: i % 16, x, y, tam, frente, giro: rnd(0, TAU), vg: rnd(-0.5, 0.5), vira: rnd(0, TAU), vv: rnd(0.5, 1.5) * (Math.random() < 0.5 ? -1 : 1), fase: rnd(0, TAU), sobe: frente ? rnd(2, 7) : rnd(6, 22) });
      }
      return { inteira: c, lisa, lugar, longe, pedacos, cacos };
    }
    function vidroRachando(t) {
      if (!placa) placa = montarPlaca();
      const surge = lim(t / 0.16, 0, 1);
      let alcance = 0, abalo = 0;
      for (const [quando, ate] of PANCADAS)
        if (t >= quando) {
          const k = 1 - Math.pow(1 - lim((t - quando) / 0.13, 0, 1), 3);
          alcance += (ate - alcance) * k;
          abalo = Math.max(0, 1 - (t - quando) / 0.22);
        }
      // entre uma pancada e outra a rachadura ainda anda um pouco
      alcance *= 1 + (1 - abalo) * 0.05;
      fg.save();
      fg.globalCompositeOperation = 'source-over';
      if (abalo) fg.translate(rnd(-9, 9) * abalo, rnd(-9, 9) * abalo);
      fg.globalAlpha = surge;
      fg.drawImage(placa.lisa, 0, 0, W, H);
      if (alcance > 0) {
        fg.beginPath();
        // borda irregular: umas trincas correm mais que as outras
        for (let i = 0; i < 40; i++) {
          const d = alcance * placa.longe * (0.78 + ((i * 7) % 11) * 0.04);
          fg.lineTo(cx + Math.cos((i / 40) * TAU) * d, cy + Math.sin((i / 40) * TAU) * d);
        }
        fg.clip();
        fg.drawImage(vidro.trinca.img, ...placa.lugar);
        if (abalo) {
          fg.globalCompositeOperation = 'lighter';
          fg.globalAlpha = abalo;
          fg.drawImage(vidro.trinca.img, ...placa.lugar);
        }
      }
      fg.restore();
      // luz forçando passagem por trás do vidro
      const p = lim(t / IMPACTO, 0, 1);
      fg.globalCompositeOperation = 'lighter';
      bola(fg, FOGO, cx, cy, R * (0.5 + p * 1.5), 0.25 + p * 0.5);
      bola(fg, BRANCO, cx, cy, R * (0.12 + abalo * 0.35 + p * p * 0.55), 0.35 + abalo * 0.6);
    }
    function vidroQuebrado(pos) {
      if (!placa) placa = montarPlaca();
      // a rachadura fica marcada no ar atrás do retrato
      bg.save();
      bg.globalCompositeOperation = 'lighter';
      bg.globalAlpha = 0.28 + 0.6 * Math.exp(-pos * 2.2);
      bg.drawImage(vidro.trinca.img, ...placa.lugar);
      bg.restore();
      const folha = vidro.cacos;
      const abre = 1 - Math.exp(-pos * 4.2);
      for (const c of placa.cacos) {
        const ctx = c.frente ? fg : bg;
        const x = cx + (c.x - cx) * abre + Math.sin(pos * 0.9 + c.fase) * 7;
        const y = cy + (c.y - cy) * abre - pos * c.sobe + Math.cos(pos * 0.7 + c.fase) * 6;
        // gira depressa ao saltar e devagar ao flutuar
        const v = c.vira + c.vv * (pos + abre * 5);
        const largura = Math.cos(v);
        const tam = c.tam * (0.35 + 0.65 * abre);
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = c.frente ? 0.92 : 1;
        ctx.imageSmoothingQuality = 'high';
        ctx.translate(x, y);
        ctx.rotate(c.giro + c.vg * (pos + abre * 5));
        ctx.scale(Math.sign(largura || 1) * Math.max(0.22, Math.abs(largura)), 1);
        const sx = (c.n % folha.cols) * folha.w, sy = Math.floor(c.n / folha.cols) * folha.w;
        ctx.drawImage(folha.img, sx, sy, folha.w, folha.w, -tam / 2, -tam / 2, tam, tam);
        // brilho quando a face passa de frente para a luz
        const luzir = Math.pow(Math.max(0, Math.cos(v * 1 - 0.5)), 14);
        if (luzir > 0.03) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = luzir * 0.9;
          ctx.drawImage(folha.img, sx, sy, folha.w, folha.w, -tam / 2, -tam / 2, tam, tam);
        }
        ctx.restore();
      }
      // os pedaços da placa, por cima de tudo, no primeiro segundo e pouco
      if (pos < 1.1)
        for (const p of placa.pedacos) {
          const v = Math.max(0, pos - p.atraso);
          const some = lim((0.95 - v) / 0.4, 0, 1);
          if (some <= 0) continue;
          const anda = (1 - Math.exp(-v * 2.4)) * 0.62;
          const esc = 1 + p.perto * v * 1.1;
          const vira = Math.cos(p.vira * v);
          fg.save();
          fg.globalCompositeOperation = 'source-over';
          fg.globalAlpha = some;
          fg.translate(p.x + p.vx * anda, p.y + p.vy * anda + H * 0.42 * v * v);
          fg.rotate(p.giro * v);
          fg.scale(esc * Math.sign(vira || 1) * Math.max(0.06, Math.abs(vira)), esc);
          fg.translate(-p.x, -p.y);
          fg.beginPath();
          for (const [x, y] of p.pts) fg.lineTo(x, y);
          fg.closePath();
          if (p.inteiro) {
            fg.strokeStyle = 'rgba(236, 214, 255, 0.9)';
            fg.lineWidth = 1.6 / esc;
            fg.stroke();
          }
          fg.clip();
          fg.drawImage(placa.inteira, p.x0, p.y0, p.lx, p.ly, p.x0, p.y0, p.lx, p.ly);
          fg.restore();
        }
    }

    let id = 0;
    let t0 = null;
    let antes = 0;
    function quadroAnim(agora, fixo) {
      if (t0 === null) t0 = agora;
      const t = fixo != null ? fixo : (agora - t0) / 1000;
      const dt = fixo != null ? 1 / 60 : lim((agora - antes) / 1000, 0, 0.05);
      antes = agora;
      for (const ctx of [bg, fg]) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
      }
      const pos = t - IMPACTO;
      if (pos < 0 && aquecer.length) {
        // desenha cada imagem uma vez, quase invisível, antes do impacto: sem isso a primeira vez engasga no golpe
        const i = aquecer.findIndex(pronta);
        if (i >= 0) {
          bg.globalAlpha = 0.004;
          bg.drawImage(aquecer.splice(i, 1)[0].img, 0, 0, 8, 8);
          bg.globalAlpha = 1;
        }
      }
      const comVidro = vidro && Object.values(vidro).every(pronta);
      if (pos < 0 && comVidro) {
        vidroRachando(t);
        // por cima do vidro: as pancadas racham o círculo junto
        if (circulo) circulo.abrir(fg, t, IMPACTO, cx, cy, Rc, 0.5);
      } else if (pos < 0 && ceu && Object.values(ceu).every(pronta)) {
        // em volta do Sol e da Lua, fechando junto com o eclipse
        if (circulo) circulo.abrir(bg, t, IMPACTO, W / 2, H * 0.47, Math.min(H * 0.35, W * 0.4), 0);
        solELua(t, dt * 60);
      } else if (pos < 0 && circulo) circulo.abrir(fg, t, IMPACTO, cx, cy, Rc);
      else if (pos < 0) {
        // carga: fagulhas correm para o centro e o núcleo cresce
        for (let i = 0; i < 6; i++) {
          const a = rnd(0, TAU), d = rnd(R * 0.9, R * 2.2);
          soltar({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.6, vy: -Math.sin(a) * d * 2.6, v: 0, d: 0.34, r: rnd(3, 9), img: OURO, risco: true });
        }
        const k = t / IMPACTO;
        bola(bg, FOGO, cx, cy, R * 1.1 * k, 0.9);
        bola(bg, BRANCO, cx, cy, R * 0.45 * k, k);
      } else {
        // coluna de fogo e brasas; com as folhas de quadros, as bolinhas de luz viram só um brilho de apoio
        const comFolhas = tons && tons.every((tom) => Object.values(tom).every(pronta));
        const forca = lim(1 - (pos - 2.4) / 0.9, 0, 1);
        for (let i = 0; i < (comVidro ? 0 : comFolhas ? 1 : 9) * forca; i++)
          soltar({ x: cx + rnd(-R * 0.75, R * 0.75), y: H + 10, vx: rnd(-25, 25), vy: rnd(-H * 1.1, -H * 0.45), v: 0, d: rnd(0.5, 1.15), r: rnd(16, 46), img: Math.random() < 0.3 ? BRASA : FOGO, puxa: true });
        for (let i = 0; i < 3 * forca; i++)
          soltar({ x: rnd(0, W), y: H + 5, vx: rnd(-30, 50), vy: rnd(-420, -140), v: 0, d: rnd(1, 2.2), r: rnd(2, 6), img: OURO, frente: true });
        bola(bg, FOGO, cx, cy, R * 1.45 + Math.sin(t * 13) * 8, 0.42 * forca);
        bola(bg, BRASA, W / 2, H, Math.max(W, H) * 0.55, 0.5 * forca);
        // no Sieghart o eclipse cobre o círculo: fica só o eco do impacto
        if (circulo && (!ceu || pos < 1.1)) circulo.depois(bg, pos, cx, cy, ceu ? Math.min(H * 0.43, W * 0.56) * 0.98 : Rc, comVidro ? 0.75 : 0.9);
        if (ceu && pronta(ceu.eclipse)) eclipse(t); // depois dos brilhos, para o disco ficar preto
        if (comFolhas) fogoDesenhado(pos);
        if (comVidro) vidroQuebrado(pos);
        // linhas de impacto
        if (pos < 0.9) {
          bg.strokeStyle = cor.linha;
          for (let i = 0; i < 46; i++) {
            const a = (i / 46) * TAU + (i % 5) * 0.04;
            const ini = R * (0.9 + (i % 7) * 0.08) + pos * R * 2.4;
            bg.globalAlpha = (1 - pos / 0.9) * 0.8;
            bg.lineWidth = 1 + (i % 4);
            bg.beginPath();
            bg.moveTo(cx + Math.cos(a) * ini, cy + Math.sin(a) * ini);
            bg.lineTo(cx + Math.cos(a) * (ini + R * (0.5 + (i % 3) * 0.4)), cy + Math.sin(a) * (ini + R * (0.5 + (i % 3) * 0.4)));
            bg.stroke();
          }
        }
        // duas ondas de choque
        for (const [atraso, tinta] of [[0, cor.onda1], [0.14, cor.onda2]]) {
          const k = (pos - atraso) / 0.6;
          if (k > 0 && k < 1) {
            fg.globalAlpha = 1 - k;
            fg.strokeStyle = tinta;
            fg.lineWidth = 26 * (1 - k) + 2;
            fg.beginPath();
            fg.ellipse(cx, cy, (1 - Math.pow(1 - k, 3)) * Math.max(W, H) * 0.75, (1 - Math.pow(1 - k, 3)) * Math.max(W, H) * 0.6, 0, 0, TAU);
            fg.stroke();
          }
        }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.v += dt;
        if (p.v >= p.d) {
          parts.splice(i, 1);
          continue;
        }
        if (p.puxa) p.vx += (cx - p.x) * dt * 2.2 + rnd(-260, 260) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const k = p.v / p.d;
        const ctx = p.frente ? fg : bg;
        if (p.risco) {
          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = cor.risco;
          ctx.lineWidth = p.r * 0.4;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
          ctx.stroke();
        } else bola(ctx, p.img, p.x, p.y, p.r * (p.sopro ? 0.5 + k * 1.5 : 1 - k * 0.6), (1 - k) * 0.8);
      }
      if (!(opcoes && opcoes.semDragao)) dragao(t);
      // clarão do impacto e tremor do retrato
      if (pos >= 0 && pos < 0.35) {
        fg.globalCompositeOperation = 'source-over';
        fg.globalAlpha = (1 - pos / 0.35) * 0.9;
        fg.fillStyle = cor.clarao;
        fg.fillRect(0, 0, W, H);
      }
      const treme = pos >= 0 && pos < 0.5 ? (1 - pos / 0.5) * 14 : 0;
      quadro.style.translate = treme ? rnd(-treme, treme).toFixed(1) + 'px ' + rnd(-treme, treme).toFixed(1) + 'px' : '';
      if (fixo == null && t < 12) id = root.requestAnimationFrame(quadroAnim);
    }

    medir();
    root.addEventListener('resize', medir);
    id = root.requestAnimationFrame(quadroAnim);
    const parar = () => {
      root.cancelAnimationFrame(id);
      root.removeEventListener('resize', medir);
    };
    // para conferir um instante da cena: simula do começo até `ate` segundos e congela
    parar.congelar = (ate) => {
      root.cancelAnimationFrame(id);
      medir();
      parts.length = 0;
      chamas = null;
      placa = null;
      t0 = 0;
      for (let f = 0; f <= ate * 60; f++) quadroAnim(0, f / 60);
    };
    return parar;
  }

  root.DND_DESPERTAR_CANVAS = {
    jin: (box, quadro, opcoes) => cena(CORES.jin, box, quadro, { ...opcoes, heroi: 'jin', folhas: ['', ''] }),
    // Sieghart: Sol de um lado, Lua do outro
    sieg: (box, quadro, opcoes) => cena(CORES.sieg, box, quadro, { ...opcoes, heroi: 'sieghart', semDragao: true, folhas: ['', 'violeta'], eclipse: true }),
    dio: (box, quadro, opcoes) => cena(CORES.dio, box, quadro, { ...opcoes, heroi: 'dio', semDragao: true, vidro: true }),
  };
})(typeof window !== 'undefined' ? window : globalThis);

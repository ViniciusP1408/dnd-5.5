/*
 * VFX em canvas da cena de Despertar (25/12): pedido do usuário, "voce realmente não tem nada que gere umas imagens
 * e um vfx bem trabalhado ?". Por enquanto só o Jin: carga de energia, impacto com onda de choque e clarão, coluna de
 * fogo e um dragão que se enrola no retrato (passa por trás e pela frente). Tudo desenhado aqui, sem bibliotecas.
 * DND_DESPERTAR_CANVAS[tema](box, quadro) põe as telas na cena e devolve a função que as para.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const IMPACTO = 0.6; // segundos de carga antes da explosão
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

  function cena(cor, box, quadro, opcoes) {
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

    let W = 0, H = 0, cx = 0, cy = 0, R = 0;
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
      cy = quadro.offsetTop + alvo.offsetTop + (alvo.offsetHeight || 300) / 2;
      R = Math.max(alvo.offsetWidth || 240, 180);
      tracar();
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
      if (pos < 0) {
        // carga: fagulhas correm para o centro e o núcleo cresce
        for (let i = 0; i < 6; i++) {
          const a = rnd(0, TAU), d = rnd(R * 0.9, R * 2.2);
          soltar({ x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.6, vy: -Math.sin(a) * d * 2.6, v: 0, d: 0.34, r: rnd(3, 9), img: OURO, risco: true });
        }
        const k = t / IMPACTO;
        bola(bg, FOGO, cx, cy, R * 1.1 * k, 0.9);
        bola(bg, BRANCO, cx, cy, R * 0.45 * k, k);
      } else {
        // coluna de fogo e brasas
        const forca = lim(1 - (pos - 2.4) / 0.9, 0, 1);
        for (let i = 0; i < 9 * forca; i++)
          soltar({ x: cx + rnd(-R * 0.75, R * 0.75), y: H + 10, vx: rnd(-25, 25), vy: rnd(-H * 1.1, -H * 0.45), v: 0, d: rnd(0.5, 1.15), r: rnd(16, 46), img: Math.random() < 0.3 ? BRASA : FOGO, puxa: true });
        for (let i = 0; i < 3 * forca; i++)
          soltar({ x: rnd(0, W), y: H + 5, vx: rnd(-30, 50), vy: rnd(-420, -140), v: 0, d: rnd(1, 2.2), r: rnd(2, 6), img: OURO, frente: true });
        bola(bg, FOGO, cx, cy, R * 1.45 + Math.sin(t * 13) * 8, 0.42 * forca);
        bola(bg, BRASA, W / 2, H, Math.max(W, H) * 0.55, 0.5 * forca);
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
      if (fixo == null && t < 10) id = root.requestAnimationFrame(quadroAnim);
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
      t0 = 0;
      for (let f = 0; f <= ate * 60; f++) quadroAnim(0, f / 60);
    };
    return parar;
  }

  root.DND_DESPERTAR_CANVAS = {
    jin: (box, quadro, opcoes) => cena(CORES.jin, box, quadro, opcoes),
    sieg: (box, quadro) => cena(CORES.sieg, box, quadro, { semDragao: true }),
    // Dio ainda não tem desenho próprio em canvas: carga e impacto roxos em volta do vídeo, sem dragão
    dio: (box, quadro) => cena(CORES.dio, box, quadro, { semDragao: true }),
  };
})(typeof window !== 'undefined' ? window : globalThis);

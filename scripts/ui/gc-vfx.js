/*
 * VFX da seção Grand Chase (27/12): pedido do usuário, "fazer vfx complexos, bonitos e agradáveis de ver, use o codex
 * pra gerar os assets". As folhas de quadros e os círculos vieram do Codex; aqui é só o movimento, sem bibliotecas.
 *   ambiente(canvas, opcoes) : cenário vivo (luzes, círculo girando, partículas do herói); para sozinho fora da tela
 *   estouro(opcoes)          : efeito curto num ponto da tela (golpe, recurso, cura, nível)
 *   DND_DESPERTAR_CANVAS     : cena de Despertar dos heróis que ainda não tinham desenho próprio em canvas
 * Segue os modos de DND_VFX: Completo anima, Reduzido mostra um quadro parado, Desligado não mostra nada.
 */
(function (root) {
  'use strict';
  const GC = root.DND_GC;
  if (!GC || typeof document === 'undefined') return;
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = (k) => k * k * (3 - 2 * k);
  const modo = () => (root.DND_VFX ? root.DND_VFX.mode() : 'completo');
  const DPR = () => Math.min(1.75, root.devicePixelRatio || 1);

  // ---------- imagens ----------
  const imgs = {};
  /** Imagem já decodificada (fora da linha principal, para não engasgar no primeiro desenho) ou null. */
  function img(src) {
    if (!(src in imgs)) {
      imgs[src] = null;
      const i = new root.Image();
      i.onload = () => root.createImageBitmap(i).then((b) => (imgs[src] = b), () => (imgs[src] = i));
      i.src = src;
    }
    return imgs[src];
  }
  const precarregar = (h) => [h.explosao, h.particulas, h.circulo].forEach(img);

  function tela(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');
  const luzes = {};
  // bola de luz pronta: nada de gradiente novo a cada quadro
  function luz(hex) {
    if (luzes[hex]) return luzes[hex];
    const c = tela(128, 128);
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    const cor = rgb(hex);
    g.addColorStop(0, 'rgba(' + cor + ',1)');
    g.addColorStop(0.3, 'rgba(' + cor + ',0.45)');
    g.addColorStop(0.65, 'rgba(' + cor + ',0.12)');
    g.addColorStop(1, 'rgba(' + cor + ',0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return (luzes[hex] = c);
  }
  const raiosProntos = {};
  // leque de raios de luz, desenhado uma vez e depois só girado
  function raios(hex) {
    if (raiosProntos[hex]) return raiosProntos[hex];
    const c = tela(512, 512);
    const x = c.getContext('2d');
    x.translate(256, 256);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * TAU + Math.sin(i * 7.3) * 0.12;
      const l = 0.03 + (0.5 + 0.5 * Math.sin(i * 3.7)) * 0.07;
      const r = 150 + (0.5 + 0.5 * Math.cos(i * 5.1)) * 106;
      const g = x.createRadialGradient(0, 0, 20, 0, 0, r);
      g.addColorStop(0, 'rgba(' + rgb(hex) + ',0.55)');
      g.addColorStop(1, 'rgba(' + rgb(hex) + ',0)');
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(0, 0);
      x.arc(0, 0, r, a - l, a + l);
      x.fill();
    }
    return (raiosProntos[hex] = c);
  }
  const partes = {};
  // o círculo do herói em duas camadas com borda esfumada: o miolo fica de pé e o anel de fora gira
  function camadas(h) {
    if (partes[h.id]) return partes[h.id];
    const im = img(h.circulo);
    if (!im) return null;
    const N = im.width;
    const corte = (fora) => {
      const c = tela(N, N);
      const x = c.getContext('2d');
      x.drawImage(im, 0, 0);
      x.globalCompositeOperation = 'destination-in';
      const g = x.createRadialGradient(N / 2, N / 2, N * 0.335, N / 2, N / 2, N * 0.375);
      g.addColorStop(0, 'rgba(0,0,0,' + (fora ? 0 : 1) + ')');
      g.addColorStop(1, 'rgba(0,0,0,' + (fora ? 1 : 0) + ')');
      x.fillStyle = g;
      x.fillRect(0, 0, N, N);
      return c;
    };
    return (partes[h.id] = { miolo: corte(false), anel: corte(true) });
  }

  function bola(ctx, hex, x, y, r, a) {
    if (r <= 0 || a <= 0.003) return;
    ctx.globalAlpha = lim(a, 0, 1);
    ctx.drawImage(luz(hex), x - r, y - r, r * 2, r * 2);
  }
  function circulo(ctx, h, x, y, r, a, ang) {
    const c = camadas(h);
    if (!c || r <= 1 || a <= 0.003) return;
    ctx.globalAlpha = lim(a, 0, 1);
    ctx.drawImage(c.miolo, x - r, y - r, r * 2, r * 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.drawImage(c.anel, -r, -r, r * 2, r * 2);
    ctx.restore();
  }
  function leque(ctx, hex, x, y, r, a, ang) {
    if (a <= 0.003) return;
    ctx.save();
    ctx.globalAlpha = lim(a, 0, 1);
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.drawImage(raios(hex), -r, -r, r * 2, r * 2);
    ctx.restore();
  }
  /** Quadro `k` (0 a 1) da folha de explosão, misturando com o seguinte para o movimento ficar fluido. */
  function explosao(ctx, h, x, y, tam, k, a, gira) {
    const im = img(h.explosao);
    if (!im || k < 0 || k >= 1) return;
    const f = k * 15;
    const n = Math.floor(f);
    const w = im.width / 4;
    ctx.save();
    ctx.translate(x, y);
    if (gira) ctx.rotate(gira);
    for (const [q, peso] of [[n, 1 - (f - n)], [Math.min(15, n + 1), f - n]]) {
      ctx.globalAlpha = lim(a * peso, 0, 1);
      if (ctx.globalAlpha > 0.004) ctx.drawImage(im, (q % 4) * w + 1, Math.floor(q / 4) * w + 1, w - 2, w - 2, -tam / 2, -tam / 2, tam, tam);
    }
    ctx.restore();
  }
  function sprite(ctx, h, n, x, y, tam, a, ang, fino) {
    const im = img(h.particulas);
    if (a <= 0.004) return;
    if (!im) return bola(ctx, h.luz, x, y, tam * 0.35, a);
    const w = im.width / 4;
    ctx.save();
    ctx.globalAlpha = lim(a, 0, 1);
    ctx.translate(x, y);
    if (ang) ctx.rotate(ang);
    if (fino !== 1) ctx.scale(fino, 1);
    ctx.drawImage(im, (n % 4) * w, Math.floor(n / 4) * w, w, w, -tam / 2, -tam / 2, tam, tam);
    ctx.restore();
  }

  // ---------- partículas com o jeito de cada herói ----------
  /*
   * z: 0 (longe) a 1 (perto). Cada movimento devolve { x, y, a (brilho), ang, fino (largura ao girar) } num instante,
   * em função do tempo: assim nada acumula erro e um quadro parado mostra a cena inteira.
   */
  const volta = (v, n) => ((v % n) + n) % n;
  const some = (k, m) => lim(Math.min(k, 1 - k) / m, 0, 1); // aparece e some nas pontas do caminho
  const MOV = {
    sobe(p, t, W, H) {
      const k = volta(p.f + t * p.v * 0.075, 1);
      return { x: p.x * W + Math.sin(t * p.w + p.o) * 26 * (0.4 + p.z), y: H * (1.08 - k * 1.16), a: some(k, 0.18), ang: Math.sin(t * p.w * 0.8 + p.o) * 0.35, fino: 1 };
    },
    cai(p, t, W, H) {
      const k = volta(p.f + t * p.v * 0.055, 1);
      const vento = Math.sin(t * 0.35 + p.o * 0.3) * 60 + k * 90;
      return { x: volta(p.x * W + vento * (0.4 + p.z) + Math.sin(t * p.w + p.o) * 30, W * 1.1) - W * 0.05, y: H * (-0.08 + k * 1.16), a: some(k, 0.14), ang: p.o + t * p.g, fino: 0.25 + 0.75 * Math.abs(Math.cos(t * p.w * 1.3 + p.o)) };
    },
    // borboletas: caminho em laços e bater de asas em rajadas
    voa(p, t, W, H) {
      const s = t * 0.14 * p.v;
      const x = (0.5 + 0.56 * Math.sin(s * 1.3 + p.o) * Math.cos(s * 0.41 + p.f * TAU)) * W + (p.x - 0.5) * W * 0.5;
      const y = (0.5 + 0.5 * Math.sin(s * 1.7 + p.f * TAU)) * H * 0.9 + Math.sin(t * p.w * 2 + p.o) * 10;
      // a folha da Lire traz o bater de asas quadro a quadro
      return { x, y, a: 0.75 + 0.25 * Math.sin(t + p.o), ang: Math.cos(s * 1.3 + p.o) * 0.45, fino: 1, n: Math.floor(t * (11 + p.z * 5) + p.n) % 16 };
    },
    // em volta do foco, numa elipse inclinada: quem passa por trás fica menor e mais apagado
    orbita(p, t, W, H, foco) {
      const a = p.o + t * p.v * 0.22;
      const r = 0.34 + p.f * 0.72;
      const perto = Math.sin(a);
      const R = Math.max(H * 0.62, Math.min(W * 0.42, H * 1.2));
      return { x: foco.x + Math.cos(a) * r * R * 1.25, y: foco.y + perto * r * R * 0.5 + Math.sin(t * p.w + p.o) * 9, a: 0.5 + 0.5 * (perto * 0.5 + 0.5), ang: Math.sin(t * 0.7 + p.o) * 0.3, fino: 1, esc: 0.72 + 0.4 * (perto * 0.5 + 0.5) };
    },
    flutua(p, t, W, H) {
      return { x: volta(p.x * W + t * p.v * 7 * (0.3 + p.z), W * 1.1) - W * 0.05, y: p.f * H + Math.sin(t * p.w * 0.6 + p.o) * 18, a: 0.8, ang: p.o + t * p.g * 0.6, fino: 1, brilho: Math.pow(Math.max(0, Math.sin(t * 0.9 + p.o)), 18) };
    },
    // cortes que cruzam a tela na diagonal, em rajadas
    risca(p, t, W, H) {
      const k = volta(p.f + t * p.v * 0.13, 1);
      const x = (p.x * 1.5 - 0.5 + k * 0.55) * W;
      return { x, y: H * (1.05 - k * 1.1), a: some(k, 0.25) * (0.55 + 0.45 * Math.sin(t * 3 + p.o)), ang: -0.6 + Math.sin(p.o) * 0.5 + t * p.g * 0.3, fino: 1 };
    },
    cintila(p, t, W, H) {
      const k = volta(p.f + t * p.v * 0.045, 1);
      const pisca = Math.pow(0.5 + 0.5 * Math.sin(t * p.w * 1.6 + p.o), 2);
      return { x: p.x * W + Math.sin(t * 0.4 + p.o) * 14, y: H * (-0.05 + k * 1.1), a: some(k, 0.15) * (0.25 + 0.75 * pisca), ang: Math.sin(p.o) * 0.2, fino: 1, esc: 0.7 + 0.45 * pisca };
    },
  };
  const novaParticula = (z) => ({ z, n: (Math.random() * 16) | 0, x: Math.random(), f: Math.random(), o: rnd(0, TAU), v: rnd(0.6, 1.5) * (0.6 + z * 0.8), w: rnd(0.7, 1.7), g: rnd(-0.7, 0.7) });
  const bando = (n) => Array.from({ length: n }, (_, i) => novaParticula(Math.pow((i + 0.5) / n, 1.6)));
  function desenharBando(ctx, h, lista, t, W, H, foco, base, forca, filtro) {
    const mov = MOV[h.mov] || MOV.flutua;
    for (const p of lista) {
      if (filtro && !filtro(p)) continue;
      const e = mov(p, t, W, H, foco);
      const tam = base * (0.35 + p.z * 1.05) * (e.esc || 1);
      const a = e.a * forca * (0.35 + p.z * 0.6);
      sprite(ctx, h, e.n != null ? e.n : p.n, e.x + (foco.dx || 0) * p.z, e.y + (foco.dy || 0) * p.z, tam, a, e.ang, e.fino);
      if (e.brilho > 0.05) bola(ctx, h.luz, e.x, e.y, tam * 0.7, e.brilho * forca * 0.7);
    }
  }

  // ---------- cenário vivo ----------
  /**
   * opcoes: { heroi, n (partículas), tam, foco:[x,y] em partes da tela, circulo (raio em alturas; 0 = sem),
   *           forca, aurora, ponteiro (segue o mouse) }. Devolve { parar, trocar(heroi), pulso() }.
   */
  function ambiente(canvas, opcoes) {
    const o = { n: 34, tam: 46, foco: [0.72, 0.52], circulo: 0.62, forca: 1, aurora: 1, ponteiro: true, ...opcoes };
    let h = GC.heroi(o.heroi);
    let velho = null;
    let troca = 1;
    let pulso = 0;
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, id = 0, antes = 0, t = rnd(20, 60), visivel = true, vivo = true;
    let lista = bando(o.n);
    let fagulhas = [];
    const mouse = { x: 0, y: 0, dx: 0, dy: 0, px: null, py: null };
    precarregar(h);
    function medir() {
      const d = DPR();
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      if (!W || !H) return;
      canvas.width = Math.round(W * d);
      canvas.height = Math.round(H * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      const alvo = Math.round(o.n * lim(W / 1100, 0.45, 1.25));
      if (Math.abs(alvo - lista.length) > 3) lista = bando(alvo);
      if (!id) desenhar(0);
    }
    function um(q, forca, dt) {
      if (forca <= 0) return;
      const foco = { x: o.foco[0] * W, y: o.foco[1] * H, dx: mouse.dx * 26, dy: mouse.dy * 18 };
      ctx.globalCompositeOperation = 'lighter';
      if (o.aurora) {
        const f = o.aurora * forca;
        bola(ctx, q.cor, foco.x + Math.sin(t * 0.23) * W * 0.05, foco.y, H * 0.95, 0.42 * f);
        bola(ctx, q.cor2, W * (0.22 + 0.12 * Math.sin(t * 0.17)), H * (0.9 + 0.1 * Math.cos(t * 0.21)), H * 0.8, 0.2 * f);
        bola(ctx, q.cor, W * (0.9 + 0.06 * Math.cos(t * 0.13)), H * 0.05, H * 0.6, 0.18 * f);
      }
      if (o.circulo) {
        const r = o.circulo * H * (1 + 0.012 * Math.sin(t * 0.8) + pulso * 0.06);
        leque(ctx, q.luz, foco.x, foco.y, r * 1.55, (0.2 + pulso * 0.4) * forca, t * 0.05);
        circulo(ctx, q, foco.x + foco.dx * 0.2, foco.y + foco.dy * 0.2, r * (0.86 + 0.14 * suave(forca)), (0.5 + 0.12 * Math.sin(t * 0.9) + pulso * 0.4) * forca * o.forca, t * 0.07 + (1 - forca) * 1.4);
      }
      desenharBando(ctx, q, lista, t, W, H, foco, o.tam, forca * o.forca);
    }
    function desenhar(dt) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);
      if (modo() === 'desligado') return;
      mouse.dx += (mouse.x - mouse.dx) * Math.min(1, dt * 3);
      mouse.dy += (mouse.y - mouse.dy) * Math.min(1, dt * 3);
      if (troca < 1) {
        troca = Math.min(1, troca + dt / 0.7);
        um(velho, 1 - troca, dt);
      }
      um(h, troca, dt);
      pulso = Math.max(0, pulso - dt * 1.6);
      // rastro do ponteiro: o motivo do herói se solta por onde o mouse passa
      fagulhas = fagulhas.filter((f) => (f.v += dt) < f.d);
      for (const f of fagulhas) {
        const k = f.v / f.d;
        sprite(ctx, h, f.n, f.x + f.vx * f.v, f.y + f.vy * f.v + 30 * f.v * f.v, f.tam * (1 - k * 0.5), (1 - k) * 0.85, f.ang + f.v * f.g, 1);
      }
    }
    function passo(agora) {
      id = 0;
      if (!vivo) return;
      const dt = lim((agora - antes) / 1000, 0, 0.05);
      antes = agora;
      t += dt;
      desenhar(dt);
      rodar();
    }
    function rodar() {
      if (!vivo || id) return;
      if (!visivel || document.hidden || modo() !== 'completo') return;
      id = root.requestAnimationFrame(passo);
    }
    const retomar = () => {
      antes = root.performance.now();
      if (modo() !== 'completo') desenhar(0);
      rodar();
    };
    const mover = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (y < -40 || y > H + 40) return;
      mouse.x = lim(x / W - 0.5, -0.5, 0.5) * 2;
      mouse.y = lim(y / H - 0.5, -0.5, 0.5) * 2;
      const longe = mouse.px == null ? 0 : Math.hypot(x - mouse.px, y - mouse.py);
      if (mouse.px != null && longe < 26) return;
      if (longe && longe < 300 && fagulhas.length < 26 && modo() === 'completo') fagulhas.push({ x, y, vx: rnd(-26, 26), vy: rnd(-40, 6), n: (Math.random() * 16) | 0, tam: rnd(14, 30), v: 0, d: rnd(0.5, 1), ang: rnd(-1, 1), g: rnd(-2, 2) });
      mouse.px = x;
      mouse.py = y;
    };
    const ro = new root.ResizeObserver(medir);
    ro.observe(canvas);
    const io = new root.IntersectionObserver((l) => {
      visivel = l[l.length - 1].isIntersecting;
      if (visivel) retomar();
    });
    io.observe(canvas);
    document.addEventListener('visibilitychange', retomar);
    // o modo de efeitos muda pelo atributo do <html>
    const mo = new root.MutationObserver(retomar);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-vfx'] });
    if (o.ponteiro) root.addEventListener('pointermove', mover, { passive: true });
    medir();
    // sem animação, o quadro parado precisa esperar as imagens
    const espera = setInterval(() => {
      if (![h.particulas, h.circulo].every((s) => imgs[s])) return;
      clearInterval(espera);
      if (!id) desenhar(0);
    }, 200);
    retomar();
    return {
      parar() {
        vivo = false;
        root.cancelAnimationFrame(id);
        clearInterval(espera);
        ro.disconnect();
        io.disconnect();
        mo.disconnect();
        document.removeEventListener('visibilitychange', retomar);
        root.removeEventListener('pointermove', mover);
      },
      trocar(novo) {
        const q = GC.heroi(novo);
        if (!q || q === h) return;
        precarregar(q);
        velho = h;
        h = q;
        troca = modo() === 'completo' ? 0 : 1;
        pulso = 1;
        retomar();
        if (modo() !== 'completo') setTimeout(() => vivo && desenhar(0), 500);
      },
      pulso() {
        pulso = 1;
      },
      /** Para conferência: desenha um instante parado. */
      quadro(seg) {
        t += seg || 0;
        desenhar(seg || 0.016);
      },
    };
  }

  // ---------- efeitos curtos por cima da página ----------
  let palco = null; // { canvas, ctx, W, H, id, vivos }
  function abrirPalco() {
    if (palco) return palco;
    const canvas = document.createElement('canvas');
    canvas.className = 'gc-fx no-print';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    palco = { canvas, ctx: canvas.getContext('2d'), W: 0, H: 0, id: 0, antes: 0, vivos: [] };
    const medir = () => {
      const d = DPR();
      palco.W = root.innerWidth;
      palco.H = root.innerHeight;
      canvas.width = palco.W * d;
      canvas.height = palco.H * d;
      palco.ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    medir();
    root.addEventListener('resize', medir);
    return palco;
  }
  function animarPalco(agora) {
    const p = palco;
    const dt = lim((agora - p.antes) / 1000, 0, 0.05);
    p.antes = agora;
    p.ctx.globalCompositeOperation = 'source-over';
    p.ctx.globalAlpha = 1;
    p.ctx.clearRect(0, 0, p.W, p.H);
    p.vivos = p.vivos.filter((e) => (e.t += dt) < e.dura);
    for (const e of p.vivos) {
      p.ctx.globalCompositeOperation = 'lighter';
      e.desenhar(p.ctx, e.t, dt);
    }
    p.id = p.vivos.length ? root.requestAnimationFrame(animarPalco) : 0;
    p.canvas.style.display = p.vivos.length ? '' : 'none';
  }
  function centro(alvo) {
    if (!alvo) return { x: root.innerWidth / 2, y: root.innerHeight / 2 };
    if (typeof alvo.getBoundingClientRect !== 'function') return alvo;
    const r = alvo.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  /**
   * opcoes: { heroi, em (elemento ou {x,y}), tam, tipo: 'golpe' | 'recurso' | 'cura' | 'apice', selo: ['classe', id] }
   * golpe: explosão; recurso: selo que se forma e solta o motivo; cura: motivo que sobe; apice: tudo, maior.
   */
  function estouro(opcoes) {
    const h = GC.heroi(opcoes.heroi);
    if (!h || modo() !== 'completo' || document.hidden) return false;
    const p = abrirPalco();
    if (p.vivos.length >= 6) return false; // mesmo teto dos outros efeitos do site
    precarregar(h);
    const tipo = opcoes.tipo || 'golpe';
    const tam = opcoes.tam || 380;
    const { x, y } = centro(opcoes.em);
    const s = opcoes.selo && GC.selo(...opcoes.selo);
    if (s) img(s.src);
    const cura = tipo === 'cura';
    const apice = tipo === 'apice';
    const gira = tipo === 'golpe' && h.mov === 'risca' ? rnd(-0.5, 0.5) : 0;
    const soltas = Array.from({ length: apice ? 44 : cura ? 16 : 22 }, (_, i) => {
      const a = cura ? rnd(-2.2, -0.9) : rnd(0, TAU);
      const v = tam * (cura ? rnd(0.25, 0.7) : rnd(0.5, 1.5));
      return { a, vx: Math.cos(a) * v, vy: Math.sin(a) * v, n: i % 16, tam: tam * rnd(0.05, 0.15), g: rnd(-3, 3), o: rnd(0, TAU), d: rnd(0.75, 1.35), x0: cura ? rnd(-0.35, 0.35) * tam : 0 };
    });
    const dura = s ? 1.75 : apice ? 1.8 : 1.4;
    p.vivos.push({
      t: 0,
      dura,
      desenhar(ctx, t) {
        const fim = lim((dura - t) / 0.35, 0, 1);
        // clarão curto
        bola(ctx, h.cor, x, y, tam * (0.5 + t * 0.5), Math.exp(-t * 4) * (cura ? 0.35 : 0.75));
        if (!cura) bola(ctx, h.luz, x, y, tam * 0.28, Math.exp(-t * 9));
        // círculo que se abre
        if (!cura) {
          const k = 1 - Math.pow(1 - lim(t / 0.5, 0, 1), 3);
          circulo(ctx, h, x, y, tam * (0.18 + 0.4 * k) * (1 + t * 0.06), 0.8 * lim(1.25 - t * 1.05, 0, 1) * fim, t * 1.2);
          if (apice || s) leque(ctx, h.luz, x, y, tam * 0.95, 0.6 * lim(1.2 - t * 0.8, 0, 1) * lim(t * 5, 0, 1), t * 0.35);
        }
        if (!cura) explosao(ctx, h, x, y, tam * (apice ? 1.5 : 1.12), t / (apice ? 1.1 : 0.8), 1, gira);
        // ondas de choque
        if (!cura)
          for (const [atraso, cor] of [[0, h.luz], [0.1, h.cor]]) {
            const k = (t - atraso) / 0.55;
            if (k <= 0 || k >= 1) continue;
            const e = 1 - Math.pow(1 - k, 3);
            ctx.globalAlpha = (1 - k) * 0.8;
            ctx.strokeStyle = cor;
            ctx.lineWidth = 1 + 9 * (1 - k);
            ctx.beginPath();
            ctx.arc(x, y, tam * (0.12 + 0.56 * e), 0, TAU);
            ctx.stroke();
          }
        // motivo do herói se espalhando, com freio de ar
        for (const f of soltas) {
          const k = t / (f.d * (dura / 1.4));
          if (k >= 1) continue;
          const anda = (1 - Math.exp(-t * 3.2)) / 3.2;
          const px = x + f.x0 + f.vx * anda * 1.7 + Math.sin(t * 5 + f.o) * 6;
          const py = y + f.vy * anda * 1.7 + (cura ? -tam * 0.18 * t : tam * 0.14 * t * t);
          sprite(ctx, h, h.mov === 'voa' ? (f.n + Math.floor(t * 14)) % 16 : f.n, px, py, f.tam * lim(t * 9, 0, 1), Math.pow(1 - k, 0.8), h.mov === 'voa' ? f.g * 0.2 : f.g * t, 1);
        }
        // a medalha da classe, subclasse ou espécie bate no centro e some
        const im = s && img(s.src);
        if (im) {
          const k = lim(t / 0.28, 0, 1);
          const esc = k < 1 ? 1.9 - 0.9 * suave(k) : 1 + 0.03 * Math.sin(t * 5);
          const lado = tam * 0.36 * esc;
          const w = im.width / 4, hh = im.height / 3;
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = lim(k * 1.4, 0, 1) * lim((dura - 0.25 - t) / 0.4, 0, 1);
          ctx.drawImage(im, s.col * w, s.lin * hh, w, hh, x - lado / 2, y - lado / 2, lado, lado);
          ctx.globalCompositeOperation = 'lighter';
          bola(ctx, h.luz, x, y, lado * 0.8, Math.exp(-Math.abs(t - 0.28) * 12) * 0.9);
        }
      },
    });
    p.canvas.style.display = '';
    if (!p.id) {
      p.antes = root.performance.now();
      p.id = root.requestAnimationFrame(animarPalco);
    }
    return true;
  }

  /**
   * Põe um desenho na camada de efeitos, com o mesmo teto de 6 (30/12: tipos de dano e golpes das armas, em golpes.js).
   * desenhar(ctx, t, dt) roda por `dura` segundos com luz somada; quem trocar o modo de mistura devolve no fim.
   */
  function entrar(dura, desenhar) {
    if (modo() !== 'completo' || document.hidden) return false;
    const p = abrirPalco();
    if (p.vivos.length >= 6) return false;
    p.vivos.push({ t: 0, dura, desenhar });
    p.canvas.style.display = '';
    if (!p.id) {
      p.antes = root.performance.now();
      p.id = root.requestAnimationFrame(animarPalco);
    }
    return true;
  }

  // ---------- cena de Despertar ----------
  const CARGA = 0.6; // igual ao de despertar-canvas.js: o texto e o retrato contam com esse tempo
  /**
   * Abertura comum a todos os Despertares (27/12, pedido: "essa abertura do circulo também pode ser usado pro jin dio e
   * sieghart pra padronizar os efeitos"): o círculo se desenha, puxa o motivo do herói em espiral e implode no impacto.
   */
  function abertura(h) {
    precarregar(h);
    const espiral = Array.from({ length: 46 }, (_, i) => ({ a: rnd(0, TAU), r: rnd(0.7, 1.7), n: i % 16, d: rnd(0, 0.55), tam: rnd(18, 48) }));
    return {
      /** Antes do impacto. `nucleo` é a força da luz no centro (menor quando já há algo ali). */
      abrir(ctx, t, IMPACTO, cx, cy, R, nucleo = 1) {
        const k = lim(t / IMPACTO, 0, 1);
        const some1 = lim((IMPACTO - t) / 0.16, 0, 1);
        const raio = R * (1.5 - 0.35 * suave(k)) * (0.08 + 0.92 * suave(some1));
        bola(ctx, h.cor, cx, cy, R * (0.6 + 1.3 * k), 0.55 * k);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        const abre = suave(lim(t / (IMPACTO * 0.72), 0, 1)) * TAU;
        ctx.arc(cx, cy, raio * 1.2, -Math.PI / 2, -Math.PI / 2 + abre);
        ctx.closePath();
        if (abre < TAU - 0.01) ctx.clip();
        circulo(ctx, h, cx, cy, raio, 0.55 + 0.45 * k, k * k * 2.6);
        ctx.restore();
        if (abre < TAU - 0.01) {
          const a = -Math.PI / 2 + abre;
          for (const q of [0.42, 0.7, 0.92]) bola(ctx, h.luz, cx + Math.cos(a) * raio * q, cy + Math.sin(a) * raio * q, R * 0.13, 0.95);
        }
        for (const e of espiral) {
          const q = lim((k - e.d) / (1 - e.d), 0, 1);
          if (q <= 0) continue;
          const r = R * 1.9 * e.r * Math.pow(1 - q, 1.5);
          const a = e.a + q * q * 5;
          sprite(ctx, h, e.n, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, e.tam * (1.1 - q * 0.7), lim(q * 4, 0, 1), a, 1);
        }
        bola(ctx, h.luz, cx, cy, R * (0.08 + 0.42 * k * k), k * nucleo);
        bola(ctx, '#ffffff', cx, cy, R * 0.22 * k * k, k * k * nucleo);
      },
      /** Depois do impacto: o círculo volta aberto atrás do herói, com um eco que se alarga e some. */
      depois(ctx, pos, cx, cy, R, forca = 1) {
        const calma = 0.55 + 0.45 * Math.exp(-pos * 1.8);
        const m = lim(pos / 0.45, 0, 1);
        const salto = 1 - Math.pow(1 - m, 3) + Math.sin(m * Math.PI) * 0.18;
        circulo(ctx, h, cx, cy, R * 1.42 * salto, (0.95 * calma + 0.12 * (0.5 + 0.5 * Math.sin(pos * 3.1))) * forca, pos * 0.24 + 2.6);
        if (pos < 1.1) circulo(ctx, h, cx, cy, R * (1.4 + pos * 2.4), (1 - pos / 1.1) * 0.5 * forca, -pos * 0.8);
      },
    };
  }

  function cenaHeroi(h, box, quadro, opcoes) {
    const IMPACTO = CARGA + ((opcoes && opcoes.abertura) || 0);
    const abre = abertura(h);
    const criar = (cls) => {
      const c = document.createElement('canvas');
      c.className = 'desp__tela ' + cls;
      c.setAttribute('aria-hidden', 'true');
      box.insertBefore(c, cls === 'desp__tela--atras' ? quadro : null);
      return c;
    };
    const atras = criar('desp__tela--atras');
    const frente = criar('desp__tela--frente');
    const bg = atras.getContext('2d');
    const fg = frente.getContext('2d');
    const fundo = bando(64);
    const perto = bando(16);
    const saida = Array.from({ length: 60 }, (_, i) => ({ a: (i / 60) * TAU + rnd(-0.1, 0.1), v: rnd(0.5, 1.6), n: i % 16, tam: rnd(24, 76), g: rnd(-4, 4), d: rnd(0.8, 1.7) }));
    // golpes de apoio depois do impacto: segundo, x e y em partes da tela, tamanho
    const REPIQUES = [[0.32, 0.12, 0.3, 0.6], [0.5, 0.9, 0.72, 0.7], [1.15, 0.88, 0.2, 0.5], [1.5, 0.1, 0.78, 0.65], [2.35, 0.62, 0.1, 0.5], [2.9, 0.06, 0.45, 0.6]];
    let W = 0, H = 0, cx = 0, cy = 0, R = 300, id = 0, t0 = null;
    function medir() {
      const d = DPR();
      W = box.clientWidth;
      H = box.clientHeight;
      for (const c of [atras, frente]) {
        c.width = W * d;
        c.height = H * d;
        c.getContext('2d').setTransform(d, 0, 0, d, 0, 0);
      }
      const alvo = quadro.querySelector('.desp__retrato') || quadro;
      cx = quadro.offsetLeft + alvo.offsetLeft + (alvo.offsetWidth || 240) / 2;
      cy = quadro.offsetTop + alvo.offsetTop + (alvo.offsetHeight || 300) / 2;
      R = lim(Math.max(alvo.offsetWidth, alvo.offsetHeight) * 0.62, 170, Math.max(W, H) * 0.42);
    }
    function pintar(t) {
      for (const ctx of [bg, fg]) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
      }
      const pos = t - IMPACTO;
      const foco = { x: cx, y: cy };
      if (pos < 0) {
        abre.abrir(fg, t, IMPACTO, cx, cy, R);
      } else {
        // 2. impacto e 3. o herói no centro do próprio poder
        const calma = 0.55 + 0.45 * Math.exp(-pos * 1.8);
        const pulsa = 0.5 + 0.5 * Math.sin(pos * 3.1);
        bola(bg, h.cor, cx, cy, R * 2.3, 0.62 * calma + 0.06 * pulsa);
        bola(bg, h.cor2, W * 0.85, H, Math.max(W, H) * 0.5, 0.3 * calma);
        bola(bg, h.cor, W * 0.1, H * 0.95, Math.max(W, H) * 0.45, 0.34 * calma);
        leque(bg, h.luz, cx, cy, R * 3.1, 0.55 * calma, pos * 0.12);
        leque(bg, h.cor, cx, cy, R * 2.6, 0.5 * calma, -pos * 0.17 + 1);
        abre.depois(bg, pos, cx, cy, R);
        explosao(bg, h, cx, cy, R * 4.1, pos / 1.15, 1, 0);
        explosao(fg, h, cx, cy, R * 3, pos / 0.55, 0.55, 0.5);
        for (const [quando, x, y, tam] of REPIQUES) explosao(bg, h, x * W, y * H, tam * Math.min(W, H) * 1.15, (pos - quando) / 1.05, 0.9, x * 3);
        // o motivo salta do centro...
        for (const s of saida) {
          const k = pos / s.d;
          if (k >= 1) continue;
          const d = (1 - Math.exp(-pos * 3)) * s.v * Math.max(W, H) * 0.52;
          sprite(k < 0.5 && s.v > 1.1 ? fg : bg, h, s.n, cx + Math.cos(s.a) * d, cy + Math.sin(s.a) * d * 0.8 + 60 * pos * pos, s.tam * (0.5 + pos), Math.pow(1 - k, 0.7), s.g * pos, 1);
        }
        // ...e depois fica no ar, no jeito de cada um
        const chega = lim(pos / 0.9, 0, 1);
        desenharBando(bg, h, fundo, 30 + t, W, H, foco, 78, chega);
        // na frente, só nas beiradas: não cobre o rosto nem o texto
        fg.save();
        fg.beginPath();
        fg.rect(0, 0, W, H * 0.16);
        fg.rect(0, H * 0.86, W, H * 0.14);
        fg.clip();
        desenharBando(fg, h, perto, 90 + t * 1.3, W, H, foco, 120, chega * 0.85);
        fg.restore();
        // linhas de impacto e ondas de choque
        if (pos < 0.8) {
          bg.strokeStyle = h.luz;
          for (let i = 0; i < 54; i++) {
            const a = (i / 54) * TAU + (i % 5) * 0.05;
            const ini = R * (0.95 + (i % 7) * 0.09) + pos * R * 2.8;
            const l = R * (0.5 + (i % 4) * 0.35);
            bg.globalAlpha = (1 - pos / 0.8) * 0.75;
            bg.lineWidth = 1 + (i % 4);
            bg.beginPath();
            bg.moveTo(cx + Math.cos(a) * ini, cy + Math.sin(a) * ini);
            bg.lineTo(cx + Math.cos(a) * (ini + l), cy + Math.sin(a) * (ini + l));
            bg.stroke();
          }
        }
        for (const [atraso, cor] of [[0, h.luz], [0.12, h.cor], [0.26, h.cor2]]) {
          const k = (pos - atraso) / 0.65;
          if (k <= 0 || k >= 1) continue;
          const e = 1 - Math.pow(1 - k, 3);
          fg.globalAlpha = (1 - k) * 0.9;
          fg.strokeStyle = cor;
          fg.lineWidth = 2 + 24 * (1 - k);
          fg.beginPath();
          fg.ellipse(cx, cy, e * Math.max(W, H) * 0.78, e * Math.max(W, H) * 0.6, 0, 0, TAU);
          fg.stroke();
        }
        if (pos < 0.3) {
          fg.globalCompositeOperation = 'source-over';
          fg.globalAlpha = Math.pow(1 - pos / 0.3, 1.4) * 0.85;
          fg.fillStyle = h.luz;
          fg.fillRect(0, 0, W, H);
        }
      }
      const treme = pos >= 0 && pos < 0.45 ? (1 - pos / 0.45) * 12 : 0;
      quadro.style.translate = treme ? rnd(-treme, treme).toFixed(1) + 'px ' + rnd(-treme, treme).toFixed(1) + 'px' : '';
    }
    function passo(agora) {
      if (t0 === null) t0 = agora;
      const t = (agora - t0) / 1000;
      pintar(t);
      if (t < 12) id = root.requestAnimationFrame(passo);
    }
    medir();
    root.addEventListener('resize', medir);
    // o retrato só tem altura depois de abrir
    const arte = quadro.querySelector('img.desp__retrato');
    if (arte && !arte.complete) arte.addEventListener('load', medir, { once: true });
    id = root.requestAnimationFrame(passo);
    const parar = () => {
      root.cancelAnimationFrame(id);
      root.removeEventListener('resize', medir);
    };
    parar.congelar = (ate) => {
      root.cancelAnimationFrame(id);
      medir();
      pintar(ate);
    };
    return parar;
  }
  const canvasDesp = (root.DND_DESPERTAR_CANVAS = root.DND_DESPERTAR_CANVAS || {});
  for (const h of GC.HEROIS) if (!canvasDesp[h.id] && !['sieghart', 'dio', 'jin'].includes(h.id)) canvasDesp[h.id] = (box, quadro, o) => cenaHeroi(h, box, quadro, o);

  root.DND_GCVFX = { entrar, img, bola, centro, ambiente, estouro, abertura: (id) => abertura(GC.heroi(id)), precarregar, modo, pronta: (src) => !!imgs[src], palco: () => palco };
})(typeof window !== 'undefined' ? window : globalThis);

/*
 * Efeitos dos golpes na ficha (30/12), pedidos do usuário nas sugestões 1 e 3:
 *   - cada tipo de dano tem o próprio efeito, em qualquer ficha (gelo cristaliza, raio ramifica, necrótico suga...);
 *   - golpe com nome da arma ganha uma cena curta com a própria arma (a Holy aqui; os outros em golpes-armas.js).
 * As folhas de 16 quadros vieram do Codex (images/golpes/); aqui é só o movimento. Desenha na camada de gc-vfx.js, atrás
 * do cartão de rolagem. Segue DND_VFX: só o modo Completo anima.
 */
(function (root) {
  'use strict';
  const FX = root.DND_GCVFX;
  const R = root.DND_ROLLS;
  if (typeof document === 'undefined') return;
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const IMG = 'images/golpes/';
  const GC = 'images/grandchase/explosao-';

  // solta: o que se espalha · anel: ondas de choque · chao: a folha nasce da base do quadro, não do centro
  const TIPOS = {
    igneo: { src: 'images/despertar/fogo-explosao.webp', cor: '#ff6a1a', luz: '#ffe0a8', solta: 'brasa', chao: 0.32 },
    gelido: { src: IMG + 'gelido.webp', cor: '#3f9bff', luz: '#dff4ff', solta: 'caco' },
    eletrico: { src: IMG + 'eletrico.webp', cor: '#3d7dff', luz: '#fff6b0', solta: 'raio' },
    acido: { src: IMG + 'acido.webp', cor: '#a4d61a', luz: '#f0ff9a', solta: 'gota' },
    venenoso: { src: IMG + 'venenoso.webp', cor: '#5f9e2c', luz: '#c58bff', solta: 'fumo' },
    necrotico: { src: IMG + 'necrotico.webp', cor: '#8a2be2', luz: '#c9a6ff', solta: 'suga' },
    radiante: { src: GC + 'holy.webp', cor: '#ffc94d', luz: '#fff3c4', solta: 'brilho', anel: 1 },
    trovejante: { src: IMG + 'trovejante.webp', cor: '#7fa6d8', luz: '#eef6ff', solta: 'risco', anel: 3 },
    psiquico: { src: IMG + 'psiquico.webp', cor: '#ff5fb8', luz: '#c8f2ff', solta: 'brilho' },
    energetico: { src: GC + 'arme.webp', cor: '#a04bff', luz: '#e4c8ff', solta: 'brilho', anel: 1 },
    cortante: { src: IMG + 'cortante.webp', cor: '#9fc4ea', luz: '#ffffff', solta: 'risco' },
    perfurante: { src: IMG + 'perfurante.webp', cor: '#ffd98a', luz: '#ffffff', solta: 'risco' },
    contundente: { src: IMG + 'contundente.webp', cor: '#ff9a3c', luz: '#fff0d0', solta: 'lasca', anel: 1 },
  };
  const limpo = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  /** Tipos de dano citados no texto, na ordem ("Radiante e Necrótico" = os dois; "Ígneo ou Gélido" = o primeiro). */
  function tipos(texto) {
    const t = limpo(texto);
    const achados = Object.keys(TIPOS).map((k) => [t.indexOf(k), k]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
    return / ou |,/.test(t) ? achados.slice(0, 1) : achados.slice(0, 2);
  }

  /** Espera as imagens (no máximo `teto` ms) para o efeito não começar vazio na primeira vez. */
  function pronto(srcs, fn, teto) {
    const fim = Date.now() + (teto || 700);
    const olhar = () => (srcs.every((s) => FX.img(s)) || Date.now() > fim ? fn() : setTimeout(olhar, 30));
    olhar();
  }

  /** Quadro `k` (0 a 1) de uma folha 4 x 4, misturado com o seguinte. */
  function folha(ctx, src, x, y, tam, k, a, chao) {
    const im = FX.img(src);
    if (!im || k < 0 || k >= 1 || a <= 0.004) return;
    const f = k * 15;
    const n = Math.floor(f);
    const w = im.width / 4;
    const h = im.height / 4;
    const lw = tam;
    const lh = (tam * h) / w;
    for (const [q, peso] of [[n, 1 - (f - n)], [Math.min(15, n + 1), f - n]]) {
      ctx.globalAlpha = lim(a * peso, 0, 1);
      if (ctx.globalAlpha > 0.004) ctx.drawImage(im, (q % 4) * w + 1, Math.floor(q / 4) * h + 1, w - 2, h - 2, x - lw / 2, y - lh / 2 - lh * (chao || 0), lw, lh);
    }
  }
  function anel(ctx, x, y, r, cor, k, grosso, achata) {
    if (k <= 0 || k >= 1) return;
    ctx.globalAlpha = (1 - k) * 0.8;
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1 + grosso * (1 - k);
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1 - Math.pow(1 - k, 3)), r * (1 - Math.pow(1 - k, 3)) * (achata || 1), 0, 0, TAU);
    ctx.stroke();
  }

  // ---------- o que se espalha ----------
  /** Cada pedaço: posição em função do tempo; `forma` decide a física e o desenho. */
  function soltar(forma, n, tam) {
    return Array.from({ length: n }, () => {
      const a = rnd(0, TAU);
      return { a, v: tam * rnd(0.35, 1.05), l: tam * rnd(0.012, 0.034), g: rnd(-7, 7), o: rnd(0, TAU), d: rnd(0.65, 1.15), forma };
    });
  }
  function pedaco(ctx, p, x, y, t, tam, tipo) {
    const k = t / p.d;
    if (k <= 0 || k >= 1) return;
    const freio = (1 - Math.exp(-t * 3.4)) / 3.4 * 1.9;
    let px = x + Math.cos(p.a) * p.v * freio;
    let py = y + Math.sin(p.a) * p.v * freio;
    const some = Math.pow(1 - k, 0.7);
    ctx.globalAlpha = lim(some, 0, 1);
    ctx.fillStyle = ctx.strokeStyle = tipo.luz;
    switch (p.forma) {
      case 'brasa':
        py -= tam * 0.5 * t * t;
        px += Math.sin(t * 6 + p.o) * 7;
        FX.bola(ctx, tipo.cor, px, py, p.l * 1.9 * some, 0.9);
        return FX.bola(ctx, tipo.luz, px, py, p.l * 0.8 * some, 1);
      case 'caco':
      case 'lasca': {
        py += tam * 0.75 * t * t;
        const l = p.l * (p.forma === 'caco' ? 1 : 0.8);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.o + p.g * t);
        ctx.fillStyle = Math.sin(t * 14 + p.o) > 0.2 ? tipo.luz : tipo.cor;
        ctx.beginPath();
        if (p.forma === 'caco') [[0, -1.7], [0.6, 0], [0, 1.7], [-0.6, 0]].forEach(([i, j]) => ctx.lineTo(i * l, j * l));
        else [[-1, -0.5], [0.2, -1], [1, 0.1], [0.2, 0.9], [-0.8, 0.6]].forEach(([i, j]) => ctx.lineTo(i * l, j * l));
        ctx.closePath();
        ctx.fill();
        return ctx.restore();
      }
      case 'gota':
        py += tam * 1.1 * t * t - tam * 0.25 * t;
        FX.bola(ctx, tipo.cor, px, py, p.l * 1.4, some);
        ctx.globalAlpha = some;
        ctx.beginPath();
        ctx.arc(px, py, p.l * 0.42, 0, TAU);
        return ctx.fill();
      case 'fumo':
        return FX.bola(ctx, p.g > 0 ? tipo.cor : tipo.luz, px + Math.sin(t * 2 + p.o) * 14, py - tam * 0.16 * t, p.l * 4 * (0.6 + k), some * 0.32);
      case 'suga': {
        // tudo cai para dentro, em espiral
        const r = p.v * 0.62 * Math.pow(1 - k, 1.4);
        const ang = p.a + k * 3.2;
        const q = (d) => [x + Math.cos(ang - d) * (r + d * tam * 0.12), y + Math.sin(ang - d) * (r + d * tam * 0.12)];
        ctx.lineWidth = p.l * 0.4;
        ctx.lineCap = 'round';
        ctx.strokeStyle = p.g > 0 ? tipo.cor : tipo.luz;
        ctx.globalAlpha = lim(Math.min(k * 5, 1), 0, 1) * 0.85;
        ctx.beginPath();
        ctx.moveTo(...q(0));
        ctx.lineTo(...q(0.12));
        ctx.lineTo(...q(0.24));
        return ctx.stroke();
      }
      case 'raio': {
        // forma nova a cada instante, como descarga
        if (Math.sin(Math.floor(t * 24) * 3.1 + p.o) < -0.1) return;
        const passo = Math.floor(t * 24);
        ctx.lineWidth = Math.max(1, p.l * 0.22);
        ctx.strokeStyle = p.g > 0 ? tipo.luz : '#9fc6ff';
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let i = 1; i < 4; i++) ctx.lineTo(px + Math.cos(p.a) * i * p.l * 1.6 + Math.sin(passo * 7 + i * 5 + p.o) * p.l, py + Math.sin(p.a) * i * p.l * 1.6 + Math.cos(passo * 5 + i * 3 + p.o) * p.l);
        return ctx.stroke();
      }
      case 'risco': {
        const l = p.l * 4 * (1 - k);
        ctx.lineWidth = Math.max(1, p.l * 0.26);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - Math.cos(p.a) * l, py - Math.sin(p.a) * l);
        return ctx.stroke();
      }
      default: {
        // brilho: estrela de quatro pontas que pisca
        const l = p.l * 1.5 * (0.6 + 0.4 * Math.sin(t * 16 + p.o)) * some;
        py -= tam * 0.12 * t;
        FX.bola(ctx, tipo.cor, px, py, l * 1.4, 0.6 * some);
        ctx.globalAlpha = some;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 ? l * 0.22 : l;
          ctx.lineTo(px + Math.cos((i / 8) * TAU) * r, py + Math.sin((i / 8) * TAU) * r);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function explodir(id, x, y, tam, crit) {
    const tipo = TIPOS[id];
    const soltas = soltar(tipo.solta, crit ? 46 : 26, tam);
    const dura = crit ? 1.55 : 1.25;
    return FX.entrar(dura, (ctx, t) => {
      FX.bola(ctx, tipo.cor, x, y, tam * (0.45 + t * 0.4), Math.exp(-t * 3.6) * 0.7);
      FX.bola(ctx, tipo.luz, x, y, tam * 0.3, Math.exp(-t * 10));
      for (let i = 0; i < (tipo.anel || 0) + (crit ? 1 : 0); i++) anel(ctx, x, y, tam * 0.72, i % 2 ? tipo.cor : tipo.luz, (t - i * 0.11) / 0.6, 9);
      folha(ctx, tipo.src, x, y, tam * 1.18, t / (crit ? 1.15 : 0.95), 1, tipo.chao);
      for (const p of soltas) pedaco(ctx, p, x, y, t, tam, tipo);
    });
  }

  /** Tremor curto da folha, só em golpe pesado. */
  function tremer() {
    const el = document.querySelector('.paper');
    if (!el || !el.animate) return;
    el.animate([{ translate: '0 0' }, { translate: '-6px 4px' }, { translate: '5px -4px' }, { translate: '-3px 2px' }, { translate: '0 0' }], { duration: 300, easing: 'ease-out' });
  }
  const animado = () => !!FX && FX.modo() === 'completo' && !document.hidden;

  /** Efeito do dano rolado: `total` aumenta um pouco o tamanho; crítico é maior e treme. */
  function dano(texto, opcoes) {
    const ids = tipos(texto);
    if (!ids.length || !animado()) return false;
    const o = opcoes || {};
    pronto(ids.map((i) => TIPOS[i].src), () => {
      const { x, y } = FX.centro(o.em);
      const tam = Math.min(root.innerWidth * 1.25, (o.crit ? 760 : 520) + Math.min(60, o.total || 0) * 4);
      ids.forEach((id, i) => explodir(id, x + (ids.length > 1 ? (i ? 1 : -1) * tam * 0.2 : 0), y, ids.length > 1 ? tam * 0.85 : tam, o.crit));
      if (o.crit) tremer();
    });
    return true;
  }

  /** Um efeito avulso sobre um elemento (ex.: salvaguarda contra morte). */
  function solto(id, alvo, tam) {
    if (!alvo || !animado()) return;
    pronto([TIPOS[id].src], () => {
      const { x, y } = FX.centro(alvo);
      if (y > -tam && y < root.innerHeight + tam) explodir(id, x, y, tam, false);
    });
  }

  // ---------- golpes com a própria arma ----------
  const MARTELO = 'images/armas/Martelo_Holy_Serenity_Lime.webp';
  const RACHA = IMG + 'racha-holy.webp'; // o chão que se parte (Codex)
  const suave = (k) => k * k * (3 - 2 * k);
  /**
   * Martelada da Holy. O martelo é a arte oficial, inteira e rígida: só gira em torno da mão e desce.
   * o: { vezes: quantas marteladas, escala, ceu: cai do alto girando em vez de ser brandido }
   */
  function martelada(o) {
    const W = root.innerWidth;
    const H = root.innerHeight;
    const im = FX.img(MARTELO);
    if (!im) return false;
    // medidas na imagem de 440 x 883: mão no cabo, centro das cabeças e face que bate
    const MAO = [220, 720];
    const FACE = [-190, -513]; // da mão até a face esquerda
    const s = Math.min((W * 0.4) / 513, (H * 0.62) / 883) * (o.escala || 1);
    const alvo = { x: W * (W < 700 ? 0.34 : 0.46), y: H * 0.68 };
    const maoX = alvo.x - FACE[1] * s;
    const maoY = alvo.y + FACE[0] * s;
    const tam = 620 * Math.max(0.55, s / 0.55);
    const GOLPE = 0.17;
    const PREPARO = 0.2;
    const n = o.vezes || 1;
    const passo = 0.3;
    const batidas = Array.from({ length: n }, (_, i) => PREPARO + GOLPE + i * passo);
    const ultimo = batidas[n - 1];
    const dura = ultimo + 1.25;
    const soltas = soltar('brilho', 30, tam).concat(soltar('lasca', 16, tam * 0.8));
    const tipo = TIPOS.radiante;
    const ALTO = W < 700 ? 0.2 : 0.75; // inclinado para trás, antes de descer; no celular, menos, para caber
    const BAIXO = -Math.PI / 2; // deitado: a face esquerda no chão
    /** Ângulo do martelo no instante t. */
    const angulo = (t) => {
      if (t < PREPARO) return ALTO * 0.35 + ALTO * 0.65 * suave(t / PREPARO);
      for (let i = 0; i < n; i++) {
        const fim = batidas[i];
        if (t < fim) {
          const k = lim((t - (fim - GOLPE)) / GOLPE, 0, 1);
          return ALTO + (BAIXO - ALTO) * k * k * k;
        }
        if (i < n - 1 && t < batidas[i + 1] - GOLPE) return BAIXO + (ALTO - BAIXO) * suave((t - fim) / (passo - GOLPE));
      }
      const q = t - ultimo;
      return BAIXO + 0.1 * Math.exp(-q * 9) * Math.sin(q * 26); // o cabo vibra e para
    };
    const pose = (ctx, t, a, claro) => {
      if (a <= 0.004) return;
      ctx.save();
      ctx.globalAlpha = lim(a, 0, 1);
      if (o.ceu) {
        const k = lim(t / ultimo, 0, 1);
        const y = alvo.y - (1 - k * k) * H * 1.1;
        ctx.translate(alvo.x, y);
        ctx.rotate(Math.PI + (1 - k) * 9);
        ctx.scale(s, s);
        ctx.drawImage(im, -220, -107, 440, 883); // de cabeça para baixo: o topo das cabeças toca o chão
        if (claro) ctx.drawImage(im, -220, -107, 440, 883);
      } else {
        ctx.translate(maoX, maoY);
        ctx.rotate(angulo(t));
        ctx.scale(s, s);
        ctx.drawImage(im, -MAO[0], -MAO[1], 440, 883);
      }
      ctx.restore();
    };
    batidas.forEach((b, i) => setTimeout(() => animado() && tremer(), b * 1000 + i));
    return FX.entrar(dura, (ctx, t) => {
      // luz que junta na arma
      const cheio = lim(t / 0.16, 0, 1) * lim((dura - 0.35 - t) / 0.35, 0, 1);
      // chão: rachaduras e ondas, por baixo do martelo
      const q = t - ultimo;
      if (q > 0) folha(ctx, RACHA, alvo.x, alvo.y, tam * 1.5, q / 1.2, 1);
      batidas.forEach((b, i) => {
        const e = t - b;
        if (e <= 0) return;
        const fim = i === n - 1;
        const z = fim ? 1 : 0.55;
        FX.bola(ctx, tipo.luz, alvo.x, alvo.y, tam * 0.5 * z, Math.exp(-e * 8));
        FX.bola(ctx, tipo.cor, alvo.x, alvo.y, tam * (0.6 + e * 0.5) * z, Math.exp(-e * 3.4) * 0.7);
        for (const [d, c] of [[0, tipo.luz], [0.09, tipo.cor]]) anel(ctx, alvo.x, alvo.y, tam * 0.85 * z, c, (e - d) / 0.55, 12 * z, 0.34);
        folha(ctx, IMG + 'contundente.webp', alvo.x, alvo.y, tam * 0.75 * z, e / 0.55, 0.85);
        if (fim) folha(ctx, tipo.src, alvo.x, alvo.y, tam * 1.35, e / 1.05, 1, 0.27);
      });
      // o martelo é objeto, não luz: cobre o que está atrás
      ctx.globalCompositeOperation = 'source-over';
      const andando = o.ceu ? t < ultimo : batidas.some((b) => t > b - GOLPE && t < b + 0.03);
      if (andando) for (let i = 7; i >= 1; i--) pose(ctx, t - i * 0.011, cheio * 0.09 * (8 - i) * 0.7);
      pose(ctx, t, cheio, o.ceu);
      ctx.globalCompositeOperation = 'lighter';
      // no fim ele se desfaz em luz
      const some = 1 - lim((dura - 0.35 - t) / 0.35, 0, 1);
      if (some > 0) pose(ctx, t, some * lim((dura - t) / 0.35, 0, 1) * 0.6);
      if (q > 0) for (const p of soltas) pedaco(ctx, p, alvo.x, alvo.y, q, tam, tipo);
    });
  }

  const HOLY = {
    imagens: () => [MARTELO, RACHA, IMG + 'contundente.webp', TIPOS.radiante.src],
    cena: martelada,
    golpes: { 'golpe-de-luz': {}, 'onda-sagrada': { vezes: 3 }, julgamento: { escala: 1.45 }, milagre: { ceu: true, escala: 1.15 }, 'revelacao-divina': { ceu: true, escala: 1.35 } },
  };
  // por id da arma (homebrew.js); as outras vêm de golpes-armas.js
  const ARMAS = { 'luz-de-serdin': HOLY };
  /** O golpe tem cena própria e ela vai tocar agora? */
  const tem = (armaId, golpeId) => animado() && !!(ARMAS[armaId] && ARMAS[armaId].golpes[golpeId]);
  /** Cena do golpe; devolve false quando não há (aí vale o efeito do tipo de dano). */
  function arma(armaId, golpeId) {
    const a = ARMAS[armaId];
    if (!tem(armaId, golpeId)) return false;
    const g = a.golpes[golpeId];
    pronto(a.imagens(g), () => a.cena(g));
    return true;
  }

  if (R && FX) {
    const rolar = R.damage;
    R.damage = (o) => {
      const t = rolar(o);
      if (t != null && o.kind === 'dano' && !o.golpe) dano(o.type, { total: t, crit: o.crit, em: cartao() });
      return t;
    };
  }
  /** O efeito nasce atrás do cartão, para nunca cobrir o resultado. */
  function cartao() {
    const c = document.querySelector('.roll-card');
    return c && !c.hidden ? c : null;
  }

  root.DND_GOLPES = { TIPOS, tipos, dano, solto, arma, tem, ARMAS, util: { folha, anel, soltar, pedaco, lim, suave, tremer, animado, TIPOS } };
})(typeof window !== 'undefined' ? window : globalThis);

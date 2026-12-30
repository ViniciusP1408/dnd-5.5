/*
 * Golpes com a própria arma (30/12): "achei maneirissimo [...] use o codex pra fazer os assets [...] e depois faça o dos outros herois".
 * Cada golpe com nome tem uma cena curta: a arma do herói faz um movimento e o efeito dele estoura no impacto.
 *   - images/golpes/heroi-*.webp: folhas de 16 quadros feitas no Codex, uma por herói (racha-holy é o chão da Holy);
 *   - images/golpes/arma-*.webp: recortes da arte oficial (uma arma só, em pé e sem serrilhado), para as que são pequenas ou vêm em par;
 *   - rastro, flecha, feixe (brancos, tingidos na hora) e meteoro: também do Codex;
 *   - as outras armas usam a arte oficial de images/armas/.
 * A arma é sempre uma peça rígida: só anda, gira e muda de tamanho. Quem toca é golpes.js (DND_GOLPES.arma).
 */
(function (root) {
  'use strict';
  const FX = root.DND_GCVFX;
  const G = root.DND_GOLPES;
  if (!FX || !G || typeof document === 'undefined') return;
  const { folha, anel, soltar, pedaco, lim, suave, tremer, animado, TIPOS } = G.util;
  const TAU = Math.PI * 2;
  const IMG = 'images/golpes/';
  const H_ = (id) => IMG + 'heroi-' + id + '.webp';

  /*
   * src, mao: ponto que a mão segura, em fração da imagem; giro: quanto girar para a ponta ficar para cima;
   * tam: comprimento na tela em relação ao padrão. cor, luz e solta: o que se espalha. chao: a folha nasce do chão.
   */
  const ARMAS = {
    grandark: { src: 'images/armas/grandark.webp', mao: [0.5, 0.12], giro: Math.PI, tam: 1.1, heroi: 'grandark', cor: '#4fd11c', luz: '#d6ff9a', solta: 'lasca', chao: 0.3 },
    ceifadora: { src: 'images/armas/ceifadora.webp', mao: [0.62, 0.72], giro: 0, tam: 1.1, heroi: 'dio', cor: '#8a2be2', luz: '#d3b0ff', solta: 'risco' },
    soluna: { src: IMG + 'arma-soluna.webp', mao: [0.6, 0.86], giro: 0, heroi: 'sieghart', cor: '#ffb02e', luz: '#e3c4ff', solta: 'brasa' },
    ssanggeom: { src: 'images/armas/ssanggeom.webp', mao: [0.5, 0.88], giro: 0, tam: 0.85, heroi: 'elesis', cor: '#ff4a1a', luz: '#ffdf8a', solta: 'brasa', chao: 0.3 },
    'arco-eryuell': { src: 'images/armas/arco-eryuell.webp', mao: [0.38, 0.46], giro: -Math.PI / 2, tam: 0.8, heroi: 'lire', cor: '#17b8a6', luz: '#d9ffe6', solta: 'risco' },
    'cajado-violeta': { src: 'images/armas/cajado-violeta.webp', mao: [0.5, 0.7], giro: 0, heroi: 'arme', cor: '#a04bff', luz: '#ffe7a0', solta: 'brilho' },
    nodachi: { src: IMG + 'arma-nodachi.webp', mao: [0.5, 0.9], giro: 0, tam: 1.1, heroi: 'lass', cor: '#2f7dff', luz: '#d6e6ff', solta: 'risco' },
    'laminas-tempestade': { src: 'images/armas/laminas-tempestade.webp', mao: [0.5, 0.85], giro: 0, tam: 0.95, heroi: 'ryan', cor: '#3fae3a', luz: '#ffd29a', solta: 'risco' },
    tyrfing: { src: IMG + 'arma-tyrfing.webp', mao: [0.5, 0.9], giro: 0, heroi: 'ronan', cor: '#1fa4c9', luz: '#d8f4ff', solta: 'brilho' },
    chakrani: { src: 'images/armas/chakrani.webp', mao: [0.5, 0.5], giro: 0, tam: 0.6, heroi: 'amy', cor: '#ff4fa0', luz: '#ffe9a0', solta: 'brilho' },
    vajra: { src: IMG + 'arma-vajra.webp', mao: [0.5, 0.5], giro: 0, tam: 0.7, heroi: 'jin', cor: '#ff6a1a', luz: '#ffe0a0', solta: 'brasa' },
    maverick: { src: IMG + 'arma-maverick.webp', mao: [0.2, 0.6], giro: -Math.PI / 2, tam: 0.62, heroi: 'mari', cor: '#2b8cff', luz: '#d8f0ff', solta: 'risco' },
    'cetro-aurora': { src: 'images/armas/cetro-aurora.webp', mao: [0.5, 0.95], giro: 0, tam: 0.62, heroi: 'lin', cor: '#ffc46a', luz: '#f3fff2', solta: 'brilho' },
    'bastao-raposa': { src: IMG + 'arma-vembrassa.webp', mao: [0.5, 0.3], giro: Math.PI, tam: 0.7, heroi: 'azin', cor: '#3f8dff', luz: '#ffd3ea', solta: 'brasa' },
    geada: { src: 'images/armas/geada.webp', mao: [0.86, 0.5], giro: Math.PI / 2, tam: 1.05, heroi: 'edel', cor: '#58b7ee', luz: '#f0fbff', solta: 'caco' },
  };

  /*
   * mov: movimento · vezes: quantos golpes · escala: tamanho do efeito · tipo: folha do tipo de dano que toca junto
   * so: true = só a folha do tipo, sem a do herói (golpe que é outro elemento, como a Nevasca da Arme)
   */
  const GOLPES = {
    grandark: { perda: { mov: 'cortar', escala: 0.8, tipo: 'necrotico' }, talho: { mov: 'cravar' }, orquidea: { mov: 'cravar', escala: 0.85 }, esmagar: { mov: 'abater', tipo: 'cortante', escala: 1.15 }, 'dominio-zero': { mov: 'cravar', escala: 1.3, ceu: true }, 'territorio-zero': { mov: 'convergir', vezes: 5, tipo: 'necrotico', escala: 1.15 }, 'grande-escuridao': { mov: 'cravar', ceu: true, tipo: 'necrotico', escala: 1.45 } },
    ceifadora: { 'foice-da-morte': { mov: 'cortar', escala: 0.85 }, 'estrela-da-morte': { mov: 'arremessar', tipo: 'cortante' }, 'mao-rasgadora': { mov: 'cortar', vezes: 2 }, 'choque-maligno': { mov: 'conjurar', tipo: 'necrotico' }, 'zona-da-morte': { mov: 'cravar', tipo: 'necrotico' }, 'espaco-negro': { mov: 'girar', tipo: 'necrotico', escala: 1.25 }, 'medo-inocente': { mov: 'conjurar', tipo: 'psiquico', escala: 1.25 }, julgamento: { mov: 'abater', escala: 1.45, tipo: 'necrotico' } },
    soluna: { 'lamina-flamejante': { mov: 'cortar', escala: 0.85 }, investida: { mov: 'estocar', tipo: 'cortante' }, 'sol-e-luna': { mov: 'cortar', vezes: 2 }, 'quebra-alma': { mov: 'abater', escala: 1.2 }, soberano: { mov: 'convergir', vezes: 8, escala: 1.45 }, 'fases-de-luna': { mov: 'convergir', vezes: 4, tipo: 'necrotico', escala: 1.15 }, 'sol-a-pino': { mov: 'abater', tipo: 'radiante', escala: 1.35 } },
    ssanggeom: { 'onda-sonica': { mov: 'cortar', escala: 0.85 }, 'golpe-do-dragao': { mov: 'estocar' }, 'quebra-chao': { mov: 'cravar', tipo: 'contundente' }, feixe: { mov: 'cortar', vezes: 2, tipo: 'energetico', escala: 1.1 }, circulo: { mov: 'girar', escala: 1.2 }, genocidio: { mov: 'girar', escala: 1.45, tipo: 'contundente' } },
    'arco-eryuell': { 'tiro-carregado': { mov: 'atirar', escala: 0.85 }, tempestade: { mov: 'chover', vezes: 9, escala: 1.1 }, leque: { mov: 'atirar', vezes: 5 }, explosao: { mov: 'atirar', feixe: true, escala: 1.25 }, ressonancia: { mov: 'atirar', tipo: 'necrotico', escala: 1.4 } },
    'cajado-violeta': { raio: { mov: 'conjurar', tipo: 'eletrico' }, nuvem: { mov: 'conjurar', tipo: 'venenoso', so: true }, nevasca: { mov: 'conjurar', tipo: 'gelido', escala: 1.2 }, 'impacto-profundo': { mov: 'chover', vezes: 7, bola: true, tipo: 'igneo', escala: 1.25 }, 'fim-absoluto': { mov: 'chover', vezes: 10, bola: true, tipo: 'igneo', escala: 1.3 }, 'meteoro-final': { mov: 'chover', vezes: 1, bola: true, grande: true, tipo: 'igneo', escala: 1.5 } },
    nodachi: { 'furia-fatal': { mov: 'cortar', escala: 0.85 }, corrente: { mov: 'estocar', tipo: 'cortante', escala: 0.9 }, 'lamina-ilimitada': { mov: 'cortar', vezes: 3 }, cortador: { mov: 'estocar', atravessa: true, escala: 1.25 }, 'chama-eterna': { mov: 'cravar', ceu: true, escala: 1.45 } },
    'laminas-tempestade': { 'quebra-magica': { mov: 'cortar', escala: 0.85 }, 'impacto-de-alma': { mov: 'cravar', tipo: 'trovejante' }, 'lanca-xenocida': { mov: 'estocar', atravessa: true, tipo: 'eletrico', escala: 1.2 }, 'ira-da-natureza': { mov: 'girar', tipo: 'trovejante', escala: 1.45 } },
    tyrfing: { 'espiral-runica': { mov: 'cortar', escala: 0.85 }, 'espada-infinita': { mov: 'convergir', vezes: 6 }, 'ferrao-tornado': { mov: 'girar', tipo: 'necrotico', escala: 1.2 }, determinacao: { mov: 'convergir', vezes: 10, escala: 1.45 } },
    chakrani: { 'soco-timido': { mov: 'arremessar', escala: 0.8 }, 'pop-rocks': { mov: 'arremessar', tipo: 'trovejante' }, 'fim-de-show': { mov: 'chover', vezes: 6, tipo: 'trovejante', escala: 1.2 }, 'brilho-da-estrela': { mov: 'girar', escala: 1.25 }, pandora: { mov: 'arremessar', tipo: 'psiquico', escala: 1.45 } },
    vajra: { 'punho-flamejante': { mov: 'estocar', escala: 0.8 }, 'gancho-do-dragao': { mov: 'subir', escala: 0.95 }, 'mil-infernos': { mov: 'estocar', vezes: 6, tipo: 'contundente' }, 'cortador-asura': { mov: 'arremessar', tipo: 'igneo', escala: 1.15 }, 'macaco-branco': { mov: 'girar', escala: 1.35 } },
    maverick: { buster: { mov: 'atirar', escala: 0.85 }, eraser: { mov: 'atirar', feixe: true }, 'raio-do-caos': { mov: 'atirar', feixe: true, grande: true, escala: 1.25 }, extincao: { mov: 'chover', vezes: 8, tipo: 'gelido', escala: 1.2 }, 'alem-do-horizonte': { mov: 'chover', vezes: 10, feixe: true, escala: 1.45 } },
    'cetro-aurora': { 'toque-de-luz': { mov: 'arremessar', escala: 0.8 }, 'raio-de-aurora': { mov: 'cortar' }, santuario: { mov: 'girar', escala: 1.15 }, aurora: { mov: 'conjurar', tipo: 'radiante', escala: 1.3 }, 'choque-poderes': { mov: 'conjurar', tipo: 'necrotico', escala: 1.45 } },
    'bastao-raposa': { mordida: { mov: 'estocar', escala: 0.85 }, 'fogo-fatuo': { mov: 'atirar', soco: true }, 'tempestade-raposa': { mov: 'estocar', vezes: 6 }, 'nove-caudas': { mov: 'conjurar', escala: 1.35 }, 'dragao-agua': { mov: 'cravar', ceu: true, tipo: 'trovejante', escala: 1.4 } },
    geada: { 'estocada-fria': { mov: 'estocar', escala: 0.8 }, 'tiro-de-cobertura': { mov: 'atirar', semArma: true, tipo: 'perfurante', so: true, escala: 0.9 }, 'lamina-de-gelo': { mov: 'estocar', atravessa: true, tipo: 'gelido' }, 'nevasca-de-serdin': { mov: 'cortar', vezes: 2, tipo: 'gelido', escala: 1.15 }, inverno: { mov: 'cravar', tipo: 'gelido', escala: 1.3 }, conviccao: { mov: 'convergir', vezes: 6, tipo: 'gelido', escala: 1.45 } },
  };

  // ---------- desenho da arma ----------
  /** p: { x, y, r, s } posição da mão, rumo da ponta (0 = para cima) e tamanho em px. */
  function por(ctx, a, im, p, alfa, brilha) {
    if (!p || alfa <= 0.004) return;
    const e = p.s / Math.max(im.width, im.height);
    ctx.save();
    ctx.globalAlpha = lim(alfa, 0, 1);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r + (p.livre ? 0 : a.giro));
    ctx.scale(e, e);
    if (brilha) {
      // contorno de luz: arma escura não some no fundo escuro
      ctx.shadowColor = a.cor;
      ctx.shadowBlur = 16;
    }
    ctx.drawImage(im, -im.width * a.mao[0], -im.height * a.mao[1]);
    ctx.restore();
  }
  const forte = (k) => k * k * k;
  const sai = (k) => 1 - Math.pow(1 - k, 3);
  const fase = (t, a, b) => lim((t - a) / (b - a), 0, 1);

  /*
   * Movimentos. Recebem o palco { W, H, L, x, y, solo } (L = comprimento da arma; solo = altura do chão) e o golpe.
   * Devolvem { bate: [instantes], alvo, poses(t) -> [pose], extra(ctx, t), fica: segundos da arma depois do fim }.
   */
  const MOV = {
    /** Varre a tela, passando pelo alvo; golpes seguidos alternam o lado. */
    cortar(c, g) {
      const n = g.vezes || 1;
      const D = 0.2;
      const passo = 0.27;
      const ini = 0.2;
      const base = { x: c.x, y: c.y + c.L * 0.6, s: c.L };
      const lado = (i) => (i % 2 ? -1 : 1);
      const A = 1.45;
      return {
        bate: Array.from({ length: n }, (_, i) => ini + D * 0.55 + i * passo),
        poses(t) {
          if (t < ini) return [{ ...base, r: A * 0.6 + A * 0.4 * suave(t / ini) }];
          const i = Math.min(n - 1, Math.floor((t - ini) / passo));
          const k = lim((t - ini - i * passo) / D, 0, 1);
          return [{ ...base, x: base.x - lado(i) * c.L * 0.1 * (k - 0.5), r: lado(i) * A * (1 - 2 * suave(k)) }];
        },
        // rastro da lâmina: meia-lua de luz que fica para trás e some
        extra(ctx, t, a) {
          for (let i = 0; i < n; i++) {
            const q = t - ini - i * passo;
            if (q < 0 || q > 0.42) continue;
            const an = A * (1 - 2 * suave(lim(q / D, 0, 1)));
            const e = (c.L * 0.97) / 456;
            ctx.save();
            ctx.translate(base.x, base.y);
            ctx.scale(lado(i) * e, e);
            // só o pedaço por onde a lâmina já passou
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, 560, an - Math.PI / 2 - 0.12, A - Math.PI / 2 + 0.05);
            ctx.closePath();
            ctx.clip();
            ctx.rotate(an + Math.PI / 2);
            tingir(ctx, IMG + 'rastro.webp', a, -505, -568, 1000, 667, 1 - fase(q, 0.16, 0.42));
            ctx.restore();
          }
        },
      };
    },
    /** Desce por cima, como a martelada. */
    abater(c) {
      const fino = c.W < 700; // no celular, menor e mais à esquerda, para a arma caber antes de descer
      const L = c.L * (fino ? 0.85 : 1);
      const alvo = { x: fino ? c.W * 0.32 : c.x, y: c.solo };
      const mao = { x: alvo.x + L * 0.62, y: c.solo - L * 0.06, s: L };
      const alto = fino ? 0.1 : 0.7;
      const f = 0.42;
      return {
        alvo,
        bate: [f],
        poses(t) {
          if (t < 0.24) return [{ ...mao, r: alto * (0.35 + 0.65 * suave(t / 0.24)) }];
          if (t < f) return [{ ...mao, r: alto - (alto + Math.PI / 2) * forte(fase(t, 0.24, f)) }];
          return [{ ...mao, r: -Math.PI / 2 + 0.09 * Math.exp(-(t - f) * 9) * Math.sin((t - f) * 26) }];
        },
      };
    },
    /** Cai de ponta e fica cravada no chão. ceu: vem girando do alto. */
    cravar(c, g) {
      const f = g.ceu ? 0.46 : 0.34;
      const alvo = { x: c.x, y: c.solo };
      const y1 = c.solo - c.L * (1 - Math.abs(c.maoBase)) + c.L * 0.1;
      return {
        alvo,
        bate: [f],
        poses(t) {
          const k = lim(t / f, 0, 1);
          const q = Math.max(0, t - f);
          return [{ x: c.x, y: y1 - (1 - forte(k)) * (g.ceu ? c.H * 1.05 : c.L * 0.45), s: c.L, r: Math.PI + (g.ceu ? (1 - k) * 8 : 0) + 0.06 * Math.exp(-q * 9) * (q ? Math.sin(q * 34) : 0) }];
        },
      };
    },
    /** Recua e estoca da esquerda para a direita. atravessa: cruza a tela inteira. */
    estocar(c, g) {
      const n = g.vezes || 1;
      const passo = 0.12;
      const ini = 0.22;
      const D = 0.09;
      const longe = c.L * 0.55;
      const px = c.x - c.L * (1 - Math.abs(c.maoBase)) * 0.8;
      const dy = (i) => (n > 1 ? [0, -0.17, 0.15, -0.09, 0.19, 0.02][i % 6] * c.L * 1.3 : 0);
      return {
        bate: Array.from({ length: n }, (_, i) => ini + D + i * passo),
        poses(t) {
          const i = lim(Math.floor((t - ini) / passo), 0, n - 1);
          if (t < ini) return [{ x: px - longe * (0.4 + 0.6 * suave(t / ini)), y: c.y, r: Math.PI / 2, s: c.L }];
          const k = lim((t - ini - i * passo) / D, 0, 1);
          let x = px - longe * (1 - sai(k));
          if (g.atravessa && t > ini + D) x += (t - ini - D) * c.W * 3.4;
          const volta = n > 1 && i < n - 1 ? 1 : 0;
          return [{ x: x - volta * longe * 0.25 * fase(t, ini + i * passo + D, ini + (i + 1) * passo), y: c.y + dy(i), r: Math.PI / 2 - dy(i) / (c.L * 3), s: c.L }];
        },
        extra: g.atravessa && ((ctx, t, a) => risco(ctx, 0, c.y, c.W, c.y, 26, a, t - ini - D)),
      };
    },
    /** Sobe em gancho de baixo para cima. */
    subir(c) {
      const f = 0.36;
      return { bate: [f], poses: (t) => [{ x: c.x + c.L * 0.3 * (1 - sai(lim(t / f, 0, 1))), y: t < 0.18 ? c.H + c.L * 0.1 : c.y + (c.H - c.y + c.L * 0.1) * (1 - sai(fase(t, 0.18, f))) - Math.max(0, t - f) * c.H * 0.35, s: c.L, r: -3 * Math.max(0, t - 0.18) }] };
    },
    /** Voa girando até o alvo, corta ali e volta. */
    arremessar(c) {
      const vai = 0.36;
      const corta = 0.34;
      const de = { x: -c.L * 0.5, y: c.y + c.H * 0.22 };
      return {
        bate: [vai, vai + 0.14, vai + corta],
        some: vai + corta + 0.32,
        poses(t) {
          const k = t < vai ? sai(t / vai) : t < vai + corta ? 1 : 1 - forte(fase(t, vai + corta, vai + corta + 0.3));
          return [{ x: de.x + (c.x - de.x) * k, y: de.y + (c.y - de.y) * k - Math.sin(k * Math.PI) * c.H * 0.08, s: c.L, r: t * 24, centro: true }];
        },
      };
    },
    /** Mira, carrega e dispara. feixe: raio contínuo; soco: a luva dá o golpe e a chama voa. */
    atirar(c, g) {
      const n = g.vezes || 1;
      const mira = g.grande || g.feixe ? 0.42 : 0.32;
      const voo = 0.13;
      const px = c.W < 700 ? c.W * 0.16 : c.x - Math.max(c.L * 1.15, c.W * 0.24);
      const boca = px + c.L * (1 - Math.abs(c.maoBase)) * 0.9;
      const alvo = { x: c.W < 700 ? c.W * 0.62 : c.x + c.W * 0.06, y: c.y };
      const passo = 0.07;
      const abre = (i) => (n > 1 ? (i - (n - 1) / 2) * 0.13 : 0);
      return {
        alvo,
        bate: Array.from({ length: n }, (_, i) => mira + voo + i * passo),
        poses(t) {
          const e = t - mira;
          const coice = e > 0 ? Math.exp(-e * 11) * (g.soco ? -0.3 : 0.16) * c.L : 0;
          return [{ x: px - coice - (t < mira ? c.L * 0.1 * suave(t / mira) : 0), y: c.y, r: Math.PI / 2 + (e > 0 && !g.soco ? -Math.exp(-e * 11) * 0.12 : 0), s: c.L }];
        },
        extra(ctx, t, a) {
          if (t < mira) {
            const k = t / mira;
            FX.bola(ctx, a.cor, boca, c.y, c.L * (0.1 + 0.22 * k), 0.8 * k);
            FX.bola(ctx, a.luz, boca, c.y, c.L * 0.1 * k, k);
            for (let i = 0; i < 9; i++) {
              const q = (k * 1.6 + i / 9) % 1;
              const an = i * 2.4;
              FX.bola(ctx, a.luz, boca + Math.cos(an) * c.L * 0.45 * (1 - q), c.y + Math.sin(an) * c.L * 0.45 * (1 - q), 5, q * k);
            }
            return;
          }
          if (g.feixe) return risco(ctx, boca, c.y, c.W * 1.05, c.y, g.grande ? 120 : 58, a, t - mira, 0.5);
          for (let i = 0; i < n; i++) {
            const k = (t - mira - i * passo) / voo;
            if (k < 0 || k > 1) continue;
            const an = abre(i);
            const d = (alvo.x - boca) * k;
            const x = boca + Math.cos(an) * d;
            const y = c.y + Math.sin(an) * d;
            traco(ctx, x, y, an, c.L * 0.5, 11, a);
          }
        },
      };
    },
    /** A arma aponta para o alto e o ataque cai do céu. bola: meteoros; feixe: colunas de luz. */
    chover(c, g) {
      const n = g.vezes || 6;
      const ini = 0.34;
      const cai = 0.24;
      const passo = n > 1 ? 0.62 / n : 0;
      const alvo = { x: c.x, y: c.solo };
      const larg = Math.min(c.W * 0.42, 330);
      const onde = Array.from({ length: n }, (_, i) => ({ x: n > 1 ? c.x + larg * Math.sin(i * 2.4) * (0.35 + 0.65 * ((i * 0.618) % 1)) : c.x, y: c.solo + Math.cos(i * 1.7) * 22 * (n > 1), t: ini + cai + i * passo }));
      return {
        alvo,
        bate: [onde[n - 1].t],
        menores: onde.slice(0, -1),
        poses: (t) => [{ x: c.x, y: c.H * 0.62 - c.L * 0.18 * suave(lim(t / ini, 0, 1)), s: c.L * 0.8, r: 0 }],
        some: ini + 0.3,
        extra(ctx, t, a) {
          for (const o of onde) {
            const k = 1 - (o.t - t) / cai;
            if (g.feixe && t > o.t) coluna(ctx, o.x, o.y, a, t - o.t);
            if (k < 0 || k > 1) continue;
            const x = o.x + (1 - k) * c.H * 0.28;
            const y = o.y - (1 - k) * c.H * 0.95;
            const an = Math.atan2(0.95, -0.28);
            if (g.bola) {
              const im = FX.img(IMG + 'meteoro.webp');
              const l = g.grande ? c.L * 1.5 : c.L * 0.55;
              if (!im) continue;
              ctx.save();
              ctx.translate(x, y);
              ctx.rotate(an - Math.PI * 0.75); // na imagem ele cai em 45 graus
              ctx.globalAlpha = 1;
              ctx.globalCompositeOperation = 'source-over';
              ctx.drawImage(im, -l * 0.24, -l * 0.735, l, l);
              ctx.restore();
            } else traco(ctx, x, y, an, c.L * 0.5, 9, a);
          }
        },
      };
    },
    /** Ergue a arma no meio da tela e o efeito abre em volta. */
    conjurar(c) {
      const f = 0.44;
      const alvo = { x: c.x, y: c.y };
      const ponta = c.L * (1 - Math.abs(c.maoBase)) * 0.75;
      return {
        alvo,
        bate: [f],
        poses: (t) => [{ x: c.x, y: c.y + ponta + (1 - sai(lim(t / 0.3, 0, 1))) * c.L * 0.7 - 14 * Math.sin(Math.min(t, 1.2) * 3), s: c.L, r: t < f ? 0.12 * Math.sin(t * 9) : 0 }],
        extra(ctx, t, a) {
          if (t < f) FX.bola(ctx, a.luz, c.x, c.y, c.L * 0.3 * (t / f), t / f);
        },
      };
    },
    /** Várias cópias da arma cercam o alvo e avançam juntas. */
    convergir(c, g) {
      const n = g.vezes || 6;
      const f = 0.62;
      const s = c.L * (n > 6 ? 0.6 : 0.74);
      const R = Math.min(c.W * 0.46, c.H * 0.3, c.W * 0.32);
      return {
        bate: [f],
        some: f + 0.12,
        rastro: false,
        poses: (t) =>
          Array.from({ length: n }, (_, i) => {
            const nasce = (i / n) * 0.24;
            if (t < nasce) return null;
            const an = (i / n) * TAU + 0.35 * sai(fase(t, 0, f));
            const r = R * (1 + 0.18 * suave(fase(t, 0.3, 0.46))) * (1 - forte(fase(t, 0.46, f)) * 0.86) + s * 0.4;
            return { x: c.x + Math.sin(an) * r, y: c.y - Math.cos(an) * r, r: an + Math.PI, s, a: fase(t, nasce, nasce + 0.1), centro: true };
          }),
      };
    },
    /** Gira em volta do alvo, cada vez mais rápido. */
    girar(c) {
      const f = 0.55;
      return {
        bate: [f, f + 0.3],
        principal: 0,
        some: f + 0.75,
        poses: (t) => [{ x: c.x, y: c.y, s: c.L * (0.75 + 0.25 * lim(t / f, 0, 1)), r: 10 * t + 16 * Math.min(t, 1) * Math.min(t, 1), centro: c.roda }],
      };
    },
  };

  // ---------- rastro, flecha e feixe ----------
  // Desenhos brancos do Codex, tingidos com a cor do herói e com o miolo ainda claro.
  const tintas = new Map();
  function tingir(ctx, src, a, x, y, w, h, alfa) {
    const im = FX.img(src);
    if (!im || alfa <= 0.004) return;
    const chave = src + a.cor;
    if (!tintas.has(chave)) {
      const c = document.createElement('canvas');
      c.width = im.width;
      c.height = im.height;
      const x2 = c.getContext('2d');
      x2.drawImage(im, 0, 0);
      x2.globalCompositeOperation = 'source-in';
      x2.fillStyle = a.cor;
      x2.fillRect(0, 0, c.width, c.height);
      tintas.set(chave, c);
    }
    ctx.globalAlpha = lim(alfa, 0, 1);
    ctx.drawImage(tintas.get(chave), x, y, w, h);
    ctx.globalAlpha = lim(alfa * 0.5, 0, 1);
    ctx.drawImage(im, x, y, w, h);
  }
  /** Projétil com a ponta em (x, y), voando no rumo `an`. */
  function traco(ctx, x, y, an, comp, larg, a) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(an);
    const h = comp * 0.24 + larg * 3;
    tingir(ctx, IMG + 'flecha.webp', a, -comp * 0.98, -h * 0.49, comp, h, 1);
    ctx.restore();
  }
  /** Feixe reto que abre de uma vez e afina até sumir. */
  function risco(ctx, x1, y1, x2, y2, larg, a, t, dura) {
    const k = t / (dura || 0.34);
    if (k < 0 || k > 1) return;
    const l = larg * 2.6 * Math.min(1, 0.3 + k * 9) * Math.pow(1 - k, 0.6);
    const comp = Math.hypot(x2 - x1, y2 - y1);
    const passo = Math.floor(t * 28);
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(Math.atan2(y2 - y1, x2 - x1));
    ctx.scale(1, passo % 2 ? -1 : 1); // o plasma treme
    tingir(ctx, IMG + 'feixe.webp', a, 0, -l / 2, comp * (1 + (passo % 3) * 0.12), l, Math.min(1, (1 - k) * 2));
    ctx.restore();
    FX.bola(ctx, a.cor, x1, y1, larg * 1.7, (1 - k) * 0.8);
    FX.bola(ctx, a.luz, x1, y1, larg * 0.9, 1 - k);
  }
  const coluna = (ctx, x, y, a, t) => risco(ctx, x, y, x, -40, 34, a, t, 0.32);

  // ---------- a cena ----------
  function cena(armaId, g) {
    const a = ARMAS[armaId];
    const im = FX.img(a.src);
    if (!im) return false;
    const W = root.innerWidth;
    const H = root.innerHeight;
    const L = Math.min(H * 0.56, W * 0.82, 560) * (a.tam || 1);
    // distância da mão à ponta de trás, em fração do comprimento, no eixo da arma
    const eixo = Math.abs(Math.sin(a.giro)) > 0.5 ? (a.giro < 0 ? a.mao[0] : 1 - a.mao[0]) : a.giro ? a.mao[1] : 1 - a.mao[1];
    const c = { W, H, L, x: W * 0.5, y: H * 0.46, solo: H * 0.7, maoBase: eixo, roda: a.mao[0] === 0.5 && a.mao[1] === 0.5 };
    const m = MOV[g.mov](c, g);
    const alvo = m.alvo || { x: c.x, y: c.y };
    const esc = g.escala || 1;
    const tam = Math.min(W * 1.25, 660 * esc, H * 1.05);
    const fim = m.bate[m.principal === 0 ? 0 : m.bate.length - 1];
    const dura = Math.max(fim + 1.2, (m.some || 0) + 0.1);
    const some = m.some || dura - 0.3;
    const soltas = soltar(a.solta, esc > 1.2 ? 40 : 26, tam);
    const tipo = g.tipo && TIPOS[g.tipo];
    const chao = alvo.y === c.solo;
    const centro = { ...a, mao: [0.5, 0.5] };
    const posar = (ctx, t, alfa, brilha) => {
      if (g.semArma) return; // golpe com outra arma, sem arte (a pistola da Edel): só o tiro
      for (const p of m.poses(t)) if (p) por(ctx, p.centro ? centro : a, im, p, alfa * (p.a == null ? 1 : p.a), brilha);
    };
    m.bate.forEach((b, i) => (i === m.bate.length - 1 || m.bate.length < 4 ? setTimeout(() => animado() && tremer(), b * 1000) : 0));
    return FX.entrar(dura, (ctx, t) => {
      const cheio = lim(t / 0.12, 0, 1) * lim((some + 0.28 - t) / 0.28, 0, 1);
      // batidas menores: clarão, anel e a folha do tipo pequena
      const pequenas = (m.menores || []).concat(m.bate.filter((b) => b !== fim).map((b, i) => ({ t: b, x: alvo.x + (g.mov === 'estocar' ? tam * 0.12 : 0), y: alvo.y + (g.mov === 'estocar' ? [0, -0.12, 0.1, -0.06, 0.13][i % 5] * tam : 0) })));
      for (const o of pequenas) {
        const e = t - o.t;
        if (e <= 0 || e > 0.7) continue;
        FX.bola(ctx, a.luz, o.x, o.y, tam * 0.2, Math.exp(-e * 11));
        FX.bola(ctx, a.cor, o.x, o.y, tam * 0.3, Math.exp(-e * 6) * 0.6);
        const p = tipo || (g.mov === 'cortar' || g.mov === 'arremessar' ? TIPOS.cortante : { src: H_(a.heroi), chao: a.chao });
        folha(ctx, p.src, o.x, o.y, tam * 0.5, 0.12 + e / 0.62, 0.95, p.chao);
      }
      const e = t - fim;
      if (e > 0) {
        FX.bola(ctx, a.luz, alvo.x, alvo.y, tam * 0.5, Math.exp(-e * 8));
        FX.bola(ctx, a.cor, alvo.x, alvo.y, tam * (0.55 + e * 0.5), Math.exp(-e * 3.4) * 0.65);
        for (const [d, cor] of [[0, a.luz], [0.1, a.cor]]) anel(ctx, alvo.x, alvo.y, tam * 0.75, cor, (e - d) / 0.55, 11, chao ? 0.34 : 1);
        if (tipo) folha(ctx, tipo.src, alvo.x, alvo.y, tam * (g.so ? 1.15 : 0.95), 0.08 + 0.92 * Math.pow(e / 1.05, 0.75), g.so ? 1 : 0.6, tipo.chao);
      }
      // a arma cobre o que está atrás; o efeito do herói abre na frente dela
      ctx.globalCompositeOperation = 'source-over';
      const mexe = m.rastro !== false && t < fim + 0.06;
      if (mexe) for (let i = 6; i >= 1; i--) posar(ctx, Math.max(0, t - i * 0.012), cheio * 0.07 * (7 - i));
      posar(ctx, t, cheio, true);
      ctx.globalCompositeOperation = 'lighter';
      if (t > some) posar(ctx, t, lim((some + 0.28 - t) / 0.28, 0, 1) * 0.5);
      if (m.extra) m.extra(ctx, t, a);
      if (e <= 0) return;
      // folhas que nascem do chão sobem a partir dele; no ar, ficam centradas
      if (!g.so) folha(ctx, H_(a.heroi), alvo.x, alvo.y + (a.chao && !chao ? tam * 0.3 : 0), tam * 1.15, 0.12 + 0.88 * Math.pow(e / 1.1, 0.78), 1, a.chao || (chao ? 0.18 : 0));
      for (const p of soltas) pedaco(ctx, p, alvo.x, alvo.y, e, tam, a);
    });
  }

  for (const [id, golpes] of Object.entries(GOLPES)) {
    const a = ARMAS[id];
    G.ARMAS[id] = { golpes, cena: (g) => cena(id, g), imagens: (g) => [a.src, H_(a.heroi), g.tipo && TIPOS[g.tipo].src, TIPOS.cortante.src, g.mov === 'cortar' && IMG + 'rastro.webp', IMG + 'flecha.webp', IMG + 'feixe.webp', g.bola && IMG + 'meteoro.webp'].filter(Boolean) };
  }
  G.CENAS = { ARMAS, GOLPES, MOV: Object.keys(MOV) };
})(typeof window !== 'undefined' ? window : globalThis);

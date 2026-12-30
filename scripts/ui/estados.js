/*
 * Estados do personagem na tela (30/12), pedidos do usuário nas sugestões 2, 4 e 5:
 *   - 0 PV: a tela perde a cor e pulsa como um coração; cada salvaguarda contra morte tem resposta; voltar à vida clareia;
 *   - condições, Concentração e Fúria aparecem no retrato;
 *   - Descanso Longo: anoitece e amanhece em menos de 3 segundos.
 * Só enfeite: nada aqui bloqueia clique nem muda dado. Completo anima, Reduzido mostra a cor parada, Desligado não mostra.
 */
(function (root) {
  'use strict';
  if (typeof document === 'undefined') return;
  const raiz = document.documentElement;
  const modo = () => (root.DND_VFX ? root.DND_VFX.mode() : 'desligado');
  const el = (cls, pai) => {
    const x = document.createElement('div');
    x.className = cls + ' no-print';
    x.setAttribute('aria-hidden', 'true');
    pai.appendChild(x);
    return x;
  };
  const golpe = (id, alvo, tam) => root.DND_GOLPES && root.DND_GOLPES.solto(id, alvo, tam);

  // ---------- 0 PV ----------
  /** 'vivo' | 'caido' | 'estavel' | 'morto' */
  function vida(c) {
    const st = c.state;
    const m = st.deathSaves || { ok: 0, fail: 0 };
    if ((Number(st.exhaustion) || 0) >= 6) return 'morto';
    if (st.hp == null || st.hp > 0) return 'vivo';
    return m.fail >= 3 ? 'morto' : m.ok >= 3 ? 'estavel' : 'caido';
  }
  let queda = null;
  let antes = null; // { id, vida, ok, fail }

  function pintarQueda(v, falhas) {
    if (v === 'vivo') {
      if (queda) queda.dataset.vida = 'vivo';
      return;
    }
    if (!queda) {
      queda = el('fx-queda', document.body);
      queda.innerHTML = '<i class="fx-queda__veu"></i><i class="fx-queda__pulso"></i>';
      void queda.offsetWidth; // para o véu entrar aos poucos
    }
    queda.dataset.vida = v;
    queda.style.setProperty('--falhas', falhas);
  }
  function clarao(tipo) {
    if (modo() !== 'completo') return;
    const x = el('fx-clarao fx-clarao--' + tipo, document.body);
    setTimeout(() => x.remove(), 1500);
  }

  // ---------- condições no retrato ----------
  const CONDICOES = {
    Agarrado: 'agarrado', Amedrontado: 'amedrontado', Atordoado: 'atordoado', Caído: 'caido', Cego: 'cego', Contido: 'contido', Enfeitiçado: 'enfeiticado', Envenenado: 'envenenado',
    Imobilizado: 'imobilizado', Incapacitado: 'incapacitado', Inconsciente: 'inconsciente', Invisível: 'invisivel', Paralisado: 'paralisado', Petrificado: 'petrificado', Surdo: 'surdo',
  };
  function condicoes(c) {
    const l = (c.state.conditions || []).map((n) => CONDICOES[n]).filter(Boolean);
    if (c.state.concentration) l.push('concentrando');
    if (c.state.raging) l.push('furia');
    return l;
  }
  function vestir(c) {
    const l = modo() === 'desligado' ? [] : condicoes(c);
    if (l.length) raiz.dataset.conds = l.join(' ');
    else delete raiz.dataset.conds;
    // a ficha é redesenhada a cada clique: as camadas voltam no retrato novo; na faixa do herói só mudam quando a lista muda
    const chave = l.join(' ');
    for (const [sel, cls] of [['.portrait', 'fx-cond'], ['.gc-topo__miolo', 'fx-cond fx-c--faixa']]) {
      const alvo = document.querySelector(sel);
      if (!alvo) continue;
      let caixa = alvo.querySelector(':scope > .fx-cond');
      if (caixa && caixa.dataset.chave === chave) continue;
      if (caixa) caixa.remove();
      if (!l.length) continue;
      caixa = el(cls, alvo);
      caixa.dataset.chave = chave;
      caixa.innerHTML = l.map((n) => '<i class="fx-c fx-c--' + n + '"></i>').join('');
    }
  }

  // ---------- Descanso Longo ----------
  function descanso() {
    if (modo() !== 'completo' || document.hidden || document.querySelector('.fx-noite')) return;
    const x = el('fx-noite', document.body);
    x.innerHTML = '<i class="fx-noite__ceu"></i><i class="fx-noite__estrelas"></i><img class="fx-noite__lua" src="images/despertar/astro-lua.webp" alt="" /><i class="fx-noite__aurora"></i><img class="fx-noite__sol" src="images/despertar/astro-sol.webp" alt="" />';
    setTimeout(() => raiz.classList.add('fx-enchendo'), 1650);
    setTimeout(() => raiz.classList.remove('fx-enchendo'), 2900);
    setTimeout(() => x.remove(), 2750);
  }

  /** Chamado depois de cada desenho da ficha. calado = a mudança veio do Desfazer ou é a primeira pintura. */
  function atualizar(c, calado) {
    vestir(c);
    const m = c.state.deathSaves || { ok: 0, fail: 0 };
    const agora = { id: c.id, vida: vida(c), ok: m.ok, fail: m.fail };
    if (modo() === 'desligado') {
      if (queda) queda.remove();
      queda = null;
      antes = agora;
      return;
    }
    pintarQueda(agora.vida, m.fail);
    const a = antes;
    antes = agora;
    if (calado || !a || a.id !== c.id) return;
    if (a.vida === 'vivo' && agora.vida !== 'vivo') return clarao('queda');
    if (a.vida !== 'vivo' && agora.vida === 'vivo') return clarao('volta');
    if (agora.vida === 'vivo') return;
    const caixa = document.querySelector('.vit--death');
    if (agora.fail > a.fail) {
      clarao('falha');
      golpe('necrotico', caixa, 300);
    } else if (agora.ok > a.ok) golpe('radiante', caixa, 300);
  }

  root.DND_ESTADOS = { atualizar, descanso, vida, condicoes, CONDICOES };
})(typeof window !== 'undefined' ? window : globalThis);
